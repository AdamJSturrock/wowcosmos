// Curated mapping from every WoWCosmos Audio Tour (all 106 tours across Raid Lore,
// Character Sagas, World Chronicles, and Expansion Stories) to the atlas views where
// its contextual "Take audio tour" button appears next to "Read more lore".
//
// Design constraints:
// - Every tour in `audioTours` is surfaced on its canonical raid, signature zone/city,
//   continent/realm, or era globe.
// - No single atlas view ever exceeds 3 simultaneous tours (almost all have 1 or 2),
//   keeping `.map-actions` focused and uncluttered.
// - Priority order on multi-tour views: raid-chronicle → character-saga → world-chronicle → expansion-story.

import { audioTourById, audioTours } from './audio-tours-data.js';

const CATEGORY_PRIORITY = {
  'raid-chronicle': 0,
  'character-saga': 1,
  'world-chronicle': 2,
  'expansion-story': 3,
};

/**
 * Each entry maps a `tourId` to an array of atlas view descriptors:
 * - `{ kind: 'worlds' }` — Great Dark Beyond overview (`state.worlds === true`)
 * - `{ kind: 'world', expansions?: string[] }` — Azeroth globe (`!state.worlds && !state.region && !state.zone && !state.city`)
 * - `{ kind: 'region', id: string, expansions?: string[] }` — Continent, realm, or standalone instance (`state.region === id && !state.zone && !state.city`)
 * - `{ kind: 'zone', id: string, expansions?: string[] }` — Zone or instance subchart (`state.zone === id && !state.city`)
 * - `{ kind: 'city', id: string, expansions?: string[] }` — Capital city (`state.city === id`)
 */
export const audioTourPlacements = {
  // ── Expansion Stories (12) ────────────────────────────────────────────────
  // Mutually exclusive by active era on the Azeroth globe, plus signature continent(s)
  // so visitors exploring Retail can discover every expansion story on its home landmass.
  'expansion-classic': [
    { kind: 'world', expansions: ['classic', 'forever'] },
    { kind: 'region', id: 'eastern-kingdoms' },
    { kind: 'region', id: 'kalimdor', expansions: ['classic', 'forever'] },
  ],
  'expansion-burning-crusade': [
    { kind: 'world', expansions: ['burning-crusade'] },
    { kind: 'region', id: 'outland' },
  ],
  'expansion-wrath': [
    { kind: 'world', expansions: ['wrath'] },
    { kind: 'region', id: 'northrend' },
  ],
  'expansion-cataclysm': [
    { kind: 'world', expansions: ['cataclysm'] },
    { kind: 'region', id: 'the-maelstrom' },
    { kind: 'region', id: 'vashjir' },
  ],
  'expansion-mists': [
    { kind: 'world', expansions: ['mists'] },
    { kind: 'region', id: 'pandaria' },
  ],
  'expansion-warlords': [
    { kind: 'world', expansions: ['warlords'] },
    { kind: 'region', id: 'draenor' },
  ],
  'expansion-legion': [
    { kind: 'world', expansions: ['legion'] },
    { kind: 'region', id: 'broken-isles' },
    { kind: 'region', id: 'argus' },
  ],
  'expansion-battle-for-azeroth': [
    { kind: 'world', expansions: ['battle-for-azeroth'] },
    { kind: 'region', id: 'kul-tiras' },
    { kind: 'region', id: 'zandalar' },
    { kind: 'region', id: 'nazjatar' },
  ],
  'expansion-shadowlands': [
    { kind: 'world', expansions: ['shadowlands'] },
    { kind: 'region', id: 'shadowlands' },
  ],
  'expansion-dragonflight': [
    { kind: 'world', expansions: ['dragonflight'] },
    { kind: 'region', id: 'dragon-isles' },
    { kind: 'region', id: 'emerald-dream' },
  ],
  'expansion-the-war-within': [
    { kind: 'world', expansions: ['the-war-within'] },
    { kind: 'region', id: 'khaz-algar' },
    { kind: 'region', id: 'karesh' },
  ],
  'expansion-midnight': [
    { kind: 'world', expansions: ['midnight'] },
    { kind: 'region', id: 'quelthalas' },
    { kind: 'region', id: 'harandar' },
    { kind: 'region', id: 'predacea' },
  ],

  // ── Character Sagas (12) ──────────────────────────────────────────────────
  // Each hero anchors on 2–3 signature zones, capitals, or realms directly tied
  // to their story, with zero Character Saga-to-Character Saga collisions.
  'arthas-menethil': [
    { kind: 'zone', id: 'icecrown' },
    { kind: 'zone', id: 'eastern-plaguelands' },
  ],
  'bronzebeard-legacy': [
    { kind: 'city', id: 'ironforge' },
    { kind: 'zone', id: 'the-ringing-deeps' },
  ],
  'sylvanas-windrunner': [
    { kind: 'city', id: 'undercity' },
    { kind: 'zone', id: 'the-maw' },
  ],
  'thrall-son-of-frostwolf': [
    { kind: 'city', id: 'orgrimmar' },
    { kind: 'zone', id: 'frostfire-ridge' },
  ],
  'anduin-wrynn': [
    { kind: 'city', id: 'stormwind-city' },
    { kind: 'city', id: 'stormwind' }, // Forever edition capital ID
    { kind: 'zone', id: 'hallowfall' },
  ],
  'illidan-stormrage': [
    { kind: 'zone', id: 'shadowmoon-valley' },
    { kind: 'region', id: 'mardum' },
    { kind: 'zone', id: 'felwood' },
  ],
  'jaina-proudmoore': [
    { kind: 'city', id: 'boralus' },
    { kind: 'zone', id: 'dustwallow-marsh' },
  ],
  'medivh-last-guardian': [
    { kind: 'zone', id: 'deadwind-pass' },
    { kind: 'region', id: 'black-morass' },
  ],
  'queen-azshara': [
    { kind: 'region', id: 'nazjatar' },
    { kind: 'region', id: 'well-of-eternity' },
  ],
  'deathwing-earth-warder': [
    { kind: 'region', id: 'deepholm' },
    { kind: 'zone', id: 'twilight-highlands' },
  ],
  'kaelthas-sunstrider': [
    { kind: 'city', id: 'silvermoon-city' },
    { kind: 'zone', id: 'netherstorm' },
  ],
  'xalatath-harbinger': [
    { kind: 'zone', id: 'azj-kahet' },
    { kind: 'region', id: 'karesh' },
  ],

  // ── World Chronicles (18) ─────────────────────────────────────────────────
  'fall-of-lordaeron': [
    { kind: 'zone', id: 'tirisfal-glades' },
    { kind: 'zone', id: 'western-plaguelands' },
    { kind: 'zone', id: 'eastern-plaguelands' },
  ],
  'ancient-kalimdor': [
    { kind: 'region', id: 'kalimdor' },
    { kind: 'zone', id: 'ashenvale' },
    { kind: 'zone', id: 'mount-hyjal' },
  ],
  'stormwind-first-war': [
    { kind: 'zone', id: 'elwynn-forest' },
    { kind: 'zone', id: 'blasted-lands' },
    { kind: 'zone', id: 'deadwind-pass' },
    { kind: 'city', id: 'stormwind-city' },
    { kind: 'city', id: 'stormwind' }, // Forever edition capital ID
  ],
  'shattered-outland': [
    { kind: 'region', id: 'outland' },
    { kind: 'zone', id: 'hellfire-peninsula' },
    { kind: 'zone', id: 'nagrand' },
  ],
  'northrend-frozen-roof': [
    { kind: 'region', id: 'northrend' },
    { kind: 'zone', id: 'howling-fjord' },
    { kind: 'zone', id: 'grizzly-hills' },
  ],
  'pandaria-mists': [
    { kind: 'region', id: 'pandaria' },
    { kind: 'zone', id: 'the-jade-forest' },
    { kind: 'zone', id: 'kun-lai-summit' },
  ],
  'broken-isles-legion': [
    { kind: 'region', id: 'broken-isles' },
    { kind: 'zone', id: 'azsuna' },
    { kind: 'zone', id: 'valsharah' },
    { kind: 'zone', id: 'highmountain' },
    { kind: 'zone', id: 'stormheim' },
  ],
  'great-sea-empires': [
    { kind: 'region', id: 'kul-tiras' },
    { kind: 'region', id: 'zandalar' },
    { kind: 'zone', id: 'drustvar' },
    { kind: 'zone', id: 'zuldazar' },
    { kind: 'zone', id: 'voldun' },
  ],
  'dragon-isles-awakening': [
    { kind: 'region', id: 'dragon-isles' },
    { kind: 'region', id: 'emerald-dream' },
    { kind: 'region', id: 'emerald-dream-echo' },
    { kind: 'zone', id: 'the-waking-shores' },
    { kind: 'zone', id: 'ohnahran-plains' },
    { kind: 'zone', id: 'the-azure-span' },
  ],
  'khaz-algar-worldsoul': [
    { kind: 'region', id: 'khaz-algar' },
    { kind: 'zone', id: 'isle-of-dorn' },
    { kind: 'zone', id: 'the-ringing-deeps' },
    { kind: 'zone', id: 'azj-kahet' },
  ],
  'realms-of-death-and-elements': [
    { kind: 'region', id: 'shadowlands' },
    { kind: 'zone', id: 'oribos' },
    { kind: 'zone', id: 'bastion' },
    { kind: 'zone', id: 'maldraxxus' },
    { kind: 'zone', id: 'ardenweald' },
    { kind: 'zone', id: 'revendreth' },
  ],
  'great-dark-beyond': [
    { kind: 'worlds' },
    { kind: 'region', id: 'argus' },
    { kind: 'zone', id: 'krokuun' },
    { kind: 'zone', id: 'eredath-macaree' },
  ],
  'sargeras-burning-crusade': [
    { kind: 'worlds' },
    { kind: 'region', id: 'mardum' },
    { kind: 'region', id: 'seat-of-the-pantheon' },
  ],
  'titan-pantheon-facilities': [
    { kind: 'region', id: 'elunaria' },
    { kind: 'region', id: 'seat-of-the-pantheon' },
    { kind: 'zone', id: 'badlands' },
    { kind: 'zone', id: 'uldum' },
    { kind: 'zone', id: 'the-storm-peaks' },
    { kind: 'zone', id: 'thaldraszus' },
    { kind: 'city', id: 'dornogal' },
  ],
  'elemental-lords-planes': [
    { kind: 'region', id: 'deepholm' },
    { kind: 'region', id: 'firelands' },
    { kind: 'region', id: 'vortex-pinnacle' },
    { kind: 'region', id: 'throne-of-the-four-winds' },
    { kind: 'region', id: 'throne-of-the-tides' },
    { kind: 'region', id: 'throne-of-neptulon' },
    { kind: 'zone', id: 'abyssal-depths' },
  ],
  'cosmic-void': [
    { kind: 'region', id: 'karesh' },
    { kind: 'region', id: 'telogrus-rift' },
    { kind: 'region', id: 'netherlight-temple' },
    { kind: 'region', id: 'predacea' },
    { kind: 'zone', id: 'hallowfall' },
  ],
  'old-gods-black-empire': [
    { kind: 'zone', id: 'ahnqiraj-the-fallen-kingdom' },
    { kind: 'zone', id: 'silithus-before-the-wound' },
    { kind: 'zone', id: 'silithus' },
    { kind: 'zone', id: 'vale-of-eternal-blossoms' },
    { kind: 'zone', id: 'the-storm-peaks' },
    { kind: 'zone', id: 'nazmir' },
    { kind: 'zone', id: 'stormsong-valley' },
  ],
  'war-of-the-three-hammers': [
    { kind: 'zone', id: 'dun-morogh' },
    { kind: 'zone', id: 'the-hinterlands' },
    { kind: 'zone', id: 'searing-gorge' },
    { kind: 'zone', id: 'burning-steppes' },
    { kind: 'zone', id: 'twilight-highlands' },
    { kind: 'city', id: 'ironforge' },
  ],

  // ── Raid Lore Tours (64 — 100% of all 66 raid maps) ───────────────────────
  // Exclusively anchored on their raid chart(s), including multi-chart Firelands,
  // zone-mounted Antorus, and Classic/Forever Naxxramas & Onyxia's Lair.
  'raid-molten-core': [{ kind: 'region', id: 'molten-core' }],
  'raid-blackwing-lair': [{ kind: 'region', id: 'blackwing-lair' }],
  'raid-temple-of-ahnqiraj': [{ kind: 'region', id: 'temple-of-ahnqiraj' }],
  'raid-ruins-of-ahnqiraj': [{ kind: 'region', id: 'ruins-of-ahnqiraj' }],
  'raid-blackrock-depths': [{ kind: 'region', id: 'blackrock-depths-raid' }],
  'raid-zulgurub': [{ kind: 'region', id: 'zulgurub-classic' }],
  'raid-karazhan': [{ kind: 'region', id: 'karazhan' }],
  'raid-black-temple': [{ kind: 'region', id: 'black-temple' }],
  'raid-sunwell-plateau': [{ kind: 'region', id: 'sunwell-plateau' }],
  'raid-serpentshrine-cavern': [{ kind: 'region', id: 'serpentshrine-cavern' }],
  'raid-the-eye': [{ kind: 'region', id: 'the-eye' }],
  'raid-battle-for-mount-hyjal': [{ kind: 'region', id: 'battle-for-mount-hyjal' }],
  'raid-zulaman': [{ kind: 'region', id: 'zulaman-tbc' }],
  'raid-gruuls-lair': [{ kind: 'region', id: 'gruuls-lair' }],
  'raid-magtheridons-lair': [{ kind: 'region', id: 'magtheridons-lair' }],
  'raid-naxxramas': [
    { kind: 'region', id: 'naxxramas' },
    { kind: 'region', id: 'naxxramas-classic' },
  ],
  'raid-ulduar': [{ kind: 'region', id: 'ulduar' }],
  'raid-icecrown-citadel': [{ kind: 'region', id: 'icecrown-citadel' }],
  'raid-trial-of-the-crusader': [{ kind: 'region', id: 'trial-of-the-crusader' }],
  'raid-vault-of-archavon': [{ kind: 'region', id: 'vault-of-archavon' }],
  'raid-the-obsidian-sanctum': [{ kind: 'region', id: 'the-obsidian-sanctum' }],
  'raid-the-eye-of-eternity': [{ kind: 'region', id: 'the-eye-of-eternity' }],
  'raid-onyxias-lair': [
    { kind: 'region', id: 'onyxias-lair' },
    { kind: 'region', id: 'onyxias-lair-classic' },
  ],
  'raid-the-ruby-sanctum': [{ kind: 'region', id: 'the-ruby-sanctum' }],
  'raid-firelands': [
    { kind: 'region', id: 'firelands' },
    { kind: 'zone', id: 'firelands-raid' },
    { kind: 'zone', id: 'anvil-of-conflagration' },
    { kind: 'zone', id: 'sulfuron-keep' },
  ],
  'raid-dragon-soul': [{ kind: 'region', id: 'dragon-soul' }],
  'raid-blackwing-descent': [{ kind: 'region', id: 'blackwing-descent' }],
  'raid-the-bastion-of-twilight': [{ kind: 'region', id: 'the-bastion-of-twilight' }],
  'raid-baradin-hold': [{ kind: 'region', id: 'baradin-hold' }],
  'raid-throne-of-the-four-winds': [{ kind: 'region', id: 'throne-of-the-four-winds' }],
  'raid-throne-of-thunder': [{ kind: 'region', id: 'throne-of-thunder' }],
  'raid-siege-of-orgrimmar': [{ kind: 'region', id: 'siege-of-orgrimmar' }],
  'raid-mogushan-vaults': [{ kind: 'region', id: 'mogushan-vaults' }],
  'raid-heart-of-fear': [{ kind: 'region', id: 'heart-of-fear' }],
  'raid-terrace-of-endless-spring': [{ kind: 'region', id: 'terrace-of-endless-spring' }],
  'raid-blackrock-foundry': [{ kind: 'region', id: 'blackrock-foundry' }],
  'raid-hellfire-citadel': [{ kind: 'region', id: 'hellfire-citadel' }],
  'raid-highmaul': [{ kind: 'region', id: 'highmaul' }],
  'raid-the-nighthold': [{ kind: 'region', id: 'the-nighthold' }],
  'raid-tomb-of-sargeras': [{ kind: 'region', id: 'tomb-of-sargeras' }],
  'raid-antorus': [{ kind: 'zone', id: 'antorus' }],
  'raid-the-emerald-nightmare': [{ kind: 'region', id: 'the-emerald-nightmare' }],
  'raid-trial-of-valor': [{ kind: 'region', id: 'trial-of-valor' }],
  'raid-the-eternal-palace': [{ kind: 'region', id: 'the-eternal-palace' }],
  'raid-nyalotha': [{ kind: 'region', id: 'nyalotha-the-waking-city' }],
  'raid-battle-of-dazaralor': [{ kind: 'region', id: 'battle-of-dazaralor' }],
  'raid-uldir': [{ kind: 'region', id: 'uldir' }],
  'raid-crucible-of-storms': [{ kind: 'region', id: 'crucible-of-storms' }],
  'raid-castle-nathria': [{ kind: 'region', id: 'castle-nathria' }],
  'raid-sepulcher': [{ kind: 'region', id: 'sepulcher-of-the-first-ones' }],
  'raid-sanctum-of-domination': [{ kind: 'region', id: 'sanctum-of-domination' }],
  'raid-amirdrassil': [{ kind: 'region', id: 'amirdrassil-the-dreams-hope' }],
  'raid-vault-of-the-incarnates': [{ kind: 'region', id: 'vault-of-the-incarnates' }],
  'raid-aberrus-the-shadowed-crucible': [{ kind: 'region', id: 'aberrus-the-shadowed-crucible' }],
  'raid-nerub-ar-palace': [{ kind: 'region', id: 'nerub-ar-palace' }],
  'raid-manaforge-omega': [{ kind: 'region', id: 'manaforge-omega' }],
  'raid-liberation-of-undermine': [{ kind: 'region', id: 'liberation-of-undermine' }],
  'raid-the-voidspire': [{ kind: 'region', id: 'the-voidspire' }],
  'raid-march-on-queldanas': [{ kind: 'region', id: 'march-on-queldanas' }],
  'raid-the-dreamrift': [{ kind: 'region', id: 'the-dreamrift' }],
  'raid-sporefall': [{ kind: 'region', id: 'sporefall' }],
  'raid-the-tidebound-grotto': [{ kind: 'region', id: 'the-tidebound-grotto' }],
  'raid-the-venomous-abyss': [{ kind: 'region', id: 'the-venomous-abyss' }],
  'raid-the-unbinding-of-kithix': [{ kind: 'region', id: 'the-unbinding-of-kithix' }],
};

// Precomputed reverse index keyed by `${kind}:${id || ''}` -> [{ tour, expansions }]
const indexByKey = new Map();

function addPlacement(key, entry) {
  let list = indexByKey.get(key);
  if (!list) {
    list = [];
    indexByKey.set(key, list);
  }
  list.push(entry);
}

for (const [tourId, targets] of Object.entries(audioTourPlacements)) {
  const tour = audioTourById.get(tourId);
  if (!tour) continue;
  for (const target of targets) {
    const key = target.kind === 'worlds' || target.kind === 'world'
      ? target.kind
      : `${target.kind}:${target.id}`;
    addPlacement(key, {
      tour,
      expansions: target.expansions ? new Set(target.expansions) : null,
    });
  }
}

function compareTours(a, b) {
  const pa = CATEGORY_PRIORITY[a.category] ?? 99;
  const pb = CATEGORY_PRIORITY[b.category] ?? 99;
  if (pa !== pb) return pa - pb;
  return audioTours.indexOf(a) - audioTours.indexOf(b);
}

/**
 * Resolves the contextual Audio Tours to surface in `.map-actions` for the active atlas view.
 *
 * @param {object} view
 * @param {boolean} [view.worlds]
 * @param {string|null} [view.region]
 * @param {string|null} [view.zone]
 * @param {string|null} [view.city]
 * @param {string|null} [view.expansionId]
 * @returns {Array<object>} Ordered, deduplicated list of audio tour objects.
 */
export function audioToursForView({ worlds = false, region = null, zone = null, city = null, expansionId = null } = {}) {
  const key = worlds
    ? 'worlds'
    : city
      ? `city:${city}`
      : zone
        ? `zone:${zone}`
        : region
          ? `region:${region}`
          : 'world';
  const entries = indexByKey.get(key);
  if (!entries?.length) return [];

  const seen = new Set();
  const matches = [];
  for (const { tour, expansions } of entries) {
    if (expansions && (!expansionId || !expansions.has(expansionId))) continue;
    if (seen.has(tour.id)) continue;
    seen.add(tour.id);
    matches.push(tour);
  }
  return matches.sort(compareTours);
}
