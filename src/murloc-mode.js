const CANONICAL_ENTRIES = [
  // Canonical Blizzard Azmerloth / Mrrglblight lore & characters
  ['Azeroth', 'Azmerloth'],
  ['Dragonblight', 'Mrrglblight'],
  ['Wyrmrest Temple', 'Ergbrgls Flrgmrbbl'],
  ['Wintergrasp', 'Mrgbrrrs'],
  ['Icecrown Citadel', 'Brrrrrgl Citadrrgl'],
  ['Icecrown', 'Brrrrrgl'],
  ['Naxxramas', 'Glmrgglrms'],
  ['Agmar’s Hammer', 'Dorgglls Splrky'],
  ['Azjol-Nerub', 'Mrshy Blggrb'],
  ['Icemist Village', 'Bjorrlurglki'],
  ['Stars’ Rest', 'Splurbl'],
  ['Moa’ki Harbor', 'Fllrgkr'],
  ['New Hearthglen', 'Mgl Fllrkr'],
  ['The Forgotten Shore', 'Fllrshy'],
  ['Venomspite', 'Gibbleglbbl'],
  ['Wintergarde Keep', 'Mrgbrrgl Mglgee'],
  ['Light’s Trust', 'Grglliky'],
  ['The Crystal Vice', 'Bmurglgr'],
  ['Galakrond’s Rest', 'Glrlurglokr'],
  ['Varian Wrynn', 'Varian Wryngrrlgulgll'],
  ['Anduin Wrynn', 'Finduin Wryngrrlgulgll'],
  ['Thrall', 'Thrallgrulgulgul'],
  ['Deathwing', 'Deathwingurlugull'],
  ['Gul’dan', 'Gill’dan'],
  ['Illidan', 'Gillidan'],
  ['Alexstrasza', 'Alulgultasza de Urgl-Blalul'],
  ['Kirin Tor', 'Krrrn Trr'],
  ['Cenarion Circle', 'Cenrrrn Cirrgl'],
  ['SI:7', 'MR-7'],
  ['Alliance', 'Finlliance'],
  ['Horde', 'Mrrglde'],

  // Curated major worlds, continents, realms, capitals, moons & timeways
  ['Great Dark Beyond', 'Great Drrgl Beyrrgld'],
  ['Kalimdor', 'Kalimrrgl'],
  ['Eastern Kingdoms', 'Eastern Kingdrrgls'],
  ['Northrend', 'Northrrgl'],
  ['Pandaria', 'Pandarrgla'],
  ['Broken Isles', 'Brokrrgl Isles'],
  ['Kul Tiras', 'Grrl Tiras'],
  ['Zandalar', 'Zandrrglar'],
  ['Dragon Isles', 'Mrrglon Isles'],
  ['Khaz Algar', 'Khaz Mrrglar'],
  ['Quel’Thalas', 'Grrl’Thalas'],
  ['The Maelstrom', 'The Mrrglstrom'],
  ['Outland', 'Outlrrgl'],
  ['Draenor', 'Draenrrgl'],
  ['Argus', 'Argrrgl'],
  ['Shadowlands', 'Shadrrgllands'],
  ['Emerald Dream', 'Emerrgld Drgglm'],
  ['K’aresh', 'K’arrglsh'],
  ['Predacea', 'Predrrglea'],
  ['Caverns of Time', 'Cavrrgls of Mrrgl'],
  ['Stormwind City', 'Stormwrrgl City'],
  ['Stormwind', 'Stormwrrgl'],
  ['Orgrimmar', 'Orgrimmrrgl'],
  ['Ironforge', 'Ironfrrgl'],
  ['Thunder Bluff', 'Thundrrgl Blrrgl'],
  ['Darnassus', 'Darnrrglsus'],
  ['Undercity', 'Underrglcity'],
  ['Silvermoon City', 'Silvermrrgl City'],
  ['Silvermoon', 'Silvermrrgl'],
  ['Dalaran', 'Dalarrgl'],
  ['Valdrakken', 'Valdrrglken'],
  ['Dornogal', 'Dornrrgl'],
  ['Shattrath City', 'Shattrrgl City'],
  ['Oribos', 'Oribblgl'],
  ['Boralus', 'Borrrglus'],
  ['Dazar’alor', 'Dazarrglor'],
  ['The Exodar', 'The Exodrrgl'],
  ['Thaldraszus', 'Thaldrrglszus'],
  ['Tanaris', 'Tanarrgls'],
  ['Elwynn Forest', 'Elwrrgl Forrglst'],
  ['Durotar', 'Durrgltar'],
  ['Zaralek Cavern', 'Zarrgllek Cavrrgl'],
  ['Azmerloth', 'Azmerloth'],
  ['Mrrglblight', 'Mrrglblight'],
  ['Azmourne', 'Azmrrglne'],
  ['End Time', 'End Mrrgl'],
  ['Dragon Soul', 'Mrrglon Srrgl'],
  ['Hour of Twilight', 'Hrrgl of Twilrrgl'],
  ['The Deaths of Chromie', 'The Drrglths of Chrmrrgl'],
  ['White Lady', 'White Mrrgldy'],
  ['Blue Child', 'Blrrgl Chrrgld'],
  ['Sun', 'Srrgl'],
  ['Worlds', 'Wrrglds'],
  ['The worldsoul', 'The mrrglsoul'],
  ['Murloc timeline · Mrrglblight', 'Mrrgl timeline · Mrrglblight'],
];

const CONNECTORS = new Set([
  'of', 'the', 'to', 'in', 'and', 'for', 'on', 'at', 'de', 'la', 'le', 'el',
  'der', 'die', 'das', 'di', 'a', 'an', 'by', 'from', 'with', 'into',
  'or', 'as', 'is', 'its', 'per', 'via', 'vs', 'del', 'des', 'du',
  'les', 'los', 'las', 'un', 'une', 'und', 'im', 'am', 'al', 'il', 'lo', 'gli', 'au', 'aux',
]);

const ALREADY_MURLOC_RE = /mrrgl|rrgl|grrl|rgbr|flrg|blggr|glmr|gulg|urlug|splr|mglg|mrsh|bmur|rggl|urgl|splur|fllr|glbbl|grgl|rrrn|bblgl|mrrg/i;
const ROMAN_NUMERAL_RE = /^[IVXLCDM]+$/;
const VOWEL_GROUPS_RE = /[aeiouyà-öø-ÿ]+/gi;
const WORD_TOKEN_RE = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;
const SEGMENT_SPLIT_RE = /(\s*(?:·|→|↔|\/)\s*)/;

const MURLOC_CLUSTERS = ['rrgl', 'rrgl', 'rrgl', 'urgl', 'grrl', 'mrrgl'];

function normalizeKey(text) {
  return text.replace(/'/g, '’').toLowerCase();
}

function escapePattern(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]");
}

const phraseMap = new Map();
for (const [source, target] of CANONICAL_ENTRIES) {
  phraseMap.set(normalizeKey(source), target);
}
// Protect canonical outputs so repeated murlocize() calls stay strictly idempotent.
for (const [, target] of CANONICAL_ENTRIES) {
  const key = normalizeKey(target);
  if (!phraseMap.has(key)) phraseMap.set(key, target);
}

const sortedKeys = [...phraseMap.keys()].sort((a, b) => b.length - a.length);
const PHRASE_RE = new RegExp(
  `(?<![A-Za-zÀ-ÖØ-öø-ÿ0-9])(${sortedKeys.map(escapePattern).join('|')})(['’]s?)?(?![A-Za-zÀ-ÖØ-öø-ÿ0-9])`,
  'gi',
);

function hashWord(word) {
  let hash = 2166136261;
  for (let i = 0; i < word.length; i++) {
    hash ^= word.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function matchCasing(source, replacement) {
  const letters = source.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  if (letters.length >= 2 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()) {
    return replacement.toUpperCase();
  }
  if (letters.length > 0 && letters === letters.toLowerCase() && letters !== letters.toUpperCase()) {
    return replacement.toLowerCase();
  }
  return replacement;
}

function applyWordCase(original, transformed) {
  if (original.length >= 2 && original === original.toUpperCase() && original !== original.toLowerCase()) {
    return transformed.toUpperCase();
  }
  if (original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()) {
    return transformed[0].toUpperCase() + transformed.slice(1);
  }
  return transformed;
}

function murlocizeCoreWord(word) {
  if (word.length < 3) return word;
  const lower = word.toLowerCase();
  if (CONNECTORS.has(lower)) return word;
  if (word === word.toUpperCase() && ROMAN_NUMERAL_RE.test(word)) return word;
  if (ALREADY_MURLOC_RE.test(lower)) return word;

  const cluster = MURLOC_CLUSTERS[hashWord(lower) % MURLOC_CLUSTERS.length];
  const groups = [];
  VOWEL_GROUPS_RE.lastIndex = 0;
  let match;
  while ((match = VOWEL_GROUPS_RE.exec(lower)) !== null) {
    groups.push({ start: match.index, end: match.index + match[0].length, text: match[0] });
  }

  // Prefer non-silent vowel groups when a word has earlier vowels.
  let candidates = groups;
  if (groups.length > 1) {
    const last = groups.at(-1);
    const trailingSilentE = (last.text === 'e' && last.end === lower.length)
      || (last.text === 'e' && lower.endsWith('es') && last.start === lower.length - 2);
    if (trailingSilentE) candidates = groups.slice(0, -1);
  }

  let result;
  if (!candidates.length) {
    result = lower + cluster;
  } else {
    const target = candidates.length >= 2 ? candidates[1] : candidates[0];
    if (candidates.length === 1 && target.start === 0) {
      // Keep the leading vowel so short vowel-initial words stay readable (e.g. Isle -> Irrglsle).
      result = lower.slice(0, target.end) + cluster + lower.slice(target.end);
    } else {
      let before = lower.slice(0, target.start);
      const after = lower.slice(target.end);
      if (before.endsWith('r') && cluster.startsWith('r')) before = before.slice(0, -1);
      result = before + cluster + after;
    }
  }
  return applyWordCase(word, result);
}

function murlocizeToken(token) {
  if (token.length < 3) return token;
  if (ALREADY_MURLOC_RE.test(token)) return token;
  const exact = phraseMap.get(normalizeKey(token));
  if (exact) return matchCasing(token, exact);

  const possessive = token.match(/^(.+?)(['’]s?)$/);
  if (possessive && possessive[1].length >= 3) {
    const [, stem, suffix] = possessive;
    const stemMatch = phraseMap.get(normalizeKey(stem));
    if (stemMatch) return matchCasing(stem, stemMatch) + suffix;
    return murlocizeToken(stem) + suffix;
  }

  if (/['’]/.test(token)) {
    const parts = token.split(/(['’])/);
    let longestIndex = -1;
    let longestLength = 0;
    for (let i = 0; i < parts.length; i += 2) {
      if (parts[i].length >= longestLength) {
        longestLength = parts[i].length;
        longestIndex = i;
      }
    }
    if (longestIndex >= 0 && parts[longestIndex].length >= 3) {
      parts[longestIndex] = murlocizeCoreWord(parts[longestIndex]);
      return parts.join('');
    }
    return token;
  }

  return murlocizeCoreWord(token);
}

function murlocizeFallback(text) {
  return text.replace(WORD_TOKEN_RE, murlocizeToken);
}

function murlocizeSegment(segment) {
  if (!segment) return segment;
  const edge = segment.match(/^(\s*)(.*?)(\s*)$/s);
  if (!edge || !edge[2]) return segment;
  const [, lead, core, trail] = edge;

  const exact = phraseMap.get(normalizeKey(core));
  if (exact) return lead + matchCasing(core, exact) + trail;

  PHRASE_RE.lastIndex = 0;
  let out = '';
  let lastIndex = 0;
  let match;
  while ((match = PHRASE_RE.exec(core)) !== null) {
    if (match.index > lastIndex) {
      out += murlocizeFallback(core.slice(lastIndex, match.index));
    }
    const phrase = match[1];
    const possessive = match[2] || '';
    const replacement = phraseMap.get(normalizeKey(phrase));
    out += matchCasing(phrase, replacement) + possessive;
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < core.length) {
    out += murlocizeFallback(core.slice(lastIndex));
  }
  return lead + out + trail;
}

export function murlocize(text) {
  if (!text || typeof text !== 'string') return text;
  const edge = text.match(/^(\s*)(.*?)(\s*)$/s);
  if (!edge || !edge[2]) return text;
  const [, lead, core, trail] = edge;

  const exact = phraseMap.get(normalizeKey(core));
  if (exact) return lead + matchCasing(core, exact) + trail;

  const pieces = core.split(SEGMENT_SPLIT_RE);
  const translated = pieces.map((piece, index) => (index % 2 === 1 ? piece : murlocizeSegment(piece))).join('');
  return lead + translated + trail;
}

let enabled = false;
const listeners = new Set();

export function isMurlocMode() {
  return enabled;
}

export function setMurlocMode(next) {
  const value = Boolean(next);
  if (value === enabled) return enabled;
  enabled = value;
  for (const listener of [...listeners]) {
    listener(enabled);
  }
  return enabled;
}

export function toggleMurlocMode() {
  return setMurlocMode(!enabled);
}

export function subscribeMurlocMode(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
