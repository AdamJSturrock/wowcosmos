import { itemLootDataPath, parseLootItemId } from './item-loot.js';
import { itemRecordPath, itemRecordRoot } from './library-paths.js';

const locales = new Set(['en', 'de', 'es', 'fr', 'it']);
export const searchTypes = ['atlas', 'quest', 'item', 'guide', 'achievement', 'model', 'video', 'tour', 'gallery', 'library', 'archive', 'news', 'site'];
export const searchEditions = ['retail', 'classic', 'forever'];

const editionPreferenceKey = 'wowcosmos-search-edition';
const retailEras = new Set(['midnight', 'the-war-within', 'dragonflight', 'shadowlands', 'battle-for-azeroth',
  'legion', 'warlords', 'mists', 'cataclysm', 'wrath', 'burning-crusade']);
const classicEditions = new Set(['classic', 'tbc-classic', 'mop-classic', 'wrath-classic', 'cataclysm-classic']);
export const pageSize = 12;
export const queryLimit = 96;

const aliases = new Map([
  ['aq', ['ahn qiraj']],
  ['aq40', ['temple of ahn qiraj']],
  ['aotc', ['ahead of the curve']],
  ['3 sisters', ['three sisters']],
  ['bfa', ['battle for azeroth']],
  ['bt', ['black temple']],
  ['black temple entrance', ['black temple']],
  ['icc', ['icecrown citadel']],
  ['mc', ['molten core']],
  ['tbc', ['burning crusade']],
  ['tww', ['the war within']],
  ['wotlk', ['wrath of the lich king']],
  ['dk', ['death knight']],
  ['ogr', ['orgrimmar']],
  ['sw', ['stormwind']],
]);
const indexes = new Map();
const itemShards = new Map();

export function cleanQuery(value) {
  return String(value ?? '').trim().replace(/\s+/gu, ' ').slice(0, queryLimit);
}

export function foldSearchText(value) {
  return String(value ?? '').toLowerCase().normalize('NFKD')
    .replace(/\b(?:mythic|m)\s*\+/gu, 'mythic plus')
    .replace(/\p{M}/gu, '')
    .replace(/['’‘]/gu, '')
    .replace(/æ/gu, 'ae').replace(/œ/gu, 'oe').replace(/ß/gu, 'ss')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function localPath(value) {
  return typeof value === 'string' && /^\/(?![\/\\])[^\\\s]*$/u.test(value);
}

function routeParts(url) {
  const parts = url.split(/[?#]/u)[0].split('/').filter(Boolean);
  if (locales.has(parts[0])) parts.shift();
  return parts;
}

export function searchResultType(url, type) {
  const [section] = routeParts(url);
  if (section === 'quests' || section === 'quest-chains') return 'quest';
  if (section === 'wow-achievements') return 'achievement';
  return type;
}

export function searchResultEdition(url, type) {
  const [section, subsection, chain, variant] = routeParts(url);
  if (type === 'achievement' || (type === 'item' && ['id', 'browse', 'loot', 'compare'].includes(subsection))) return 'retail';
  const version = ['atlas', 'guides', 'talents', 'expansions'].includes(section) ? subsection
    : section === 'quest-chains' ? chain : section === 'quests' ? variant : section;
  if (classicEditions.has(version)) return 'classic';
  if (version === 'forever') return 'forever';
  if (version === 'retail' || retailEras.has(version)) return 'retail';
  return undefined;
}

export function preferredSearchEdition() {
  try {
    const edition = localStorage.getItem(editionPreferenceKey);
    return searchEditions.includes(edition) ? edition : '';
  } catch {
    return '';
  }
}

export function rememberSearchEdition(edition) {
  try {
    if (searchEditions.includes(edition)) localStorage.setItem(editionPreferenceKey, edition);
    else localStorage.removeItem(editionPreferenceKey);
  } catch {
    // Search still works if browser storage is unavailable.
  }
}

export function searchResultEditions(entry) {
  return entry.editions ?? (entry.edition ? [entry.edition] : []);
}

export function groupSearchResults(results, preferredEdition) {
  const groups = [];
  const places = new Map();
  for (const entry of results) {
    const era = entry.era;
    const group = entry.type === 'atlas' && entry.entity && era ? places.get(entry.entity) : undefined;
    if (group && !group.eras.has(era)) {
      group.eras.add(era);
      const current = group.result.entry;
      const currentPreferred = searchResultEditions(current).includes(preferredEdition);
      const nextPreferred = searchResultEditions(entry).includes(preferredEdition);
      if ((!currentPreferred && nextPreferred) || (currentPreferred === nextPreferred && era === 'midnight')) {
        group.result.variants.unshift(current);
        group.result.entry = entry;
      } else {
        group.result.variants.push(entry);
      }
      continue;
    }
    const result = { entry, variants: [] };
    if (entry.type === 'atlas' && entry.entity && era && !group) {
      places.set(entry.entity, { result, eras: new Set([era]) });
    }
    groups.push(result);
  }
  return groups;
}

export function prepareSearchIndex(records) {
  const urls = new Set();
  const recordsByTitle = new Map();
  const wordsByTitle = new Map();
  const entries = [];
  for (const record of records) {
    if (!record || !localPath(record.url) || !searchTypes.includes(record.type) || urls.has(record.url)) continue;
    const type = searchResultType(record.url, record.type);
    const edition = searchEditions.includes(record.edition) ? record.edition : searchResultEdition(record.url, type);
    const knownEditions = Array.isArray(record.editions) ? record.editions.filter(value => searchEditions.includes(value)) : [];
    const editions = knownEditions.length ? [...new Set(knownEditions)] : undefined;
    const entry = { ...record, type, edition, editions };
    const title = foldSearchText(entry.title);
    if (!title) continue;
    urls.add(entry.url);
    if (title.length >= 4 && title.length <= 38 && !recordsByTitle.has(title)) recordsByTitle.set(title, entry.title);
    for (const word of entry.title.match(/[\p{L}\p{M}'’]+/gu) ?? []) {
      const folded = foldSearchText(word);
      if (folded.length >= 5 && !wordsByTitle.has(folded)) wordsByTitle.set(folded, word);
    }
    const hasItemId = entry.type === 'item' && entry.url.startsWith(itemRecordRoot);
    const hasEntityPath = hasItemId || ['atlas', 'guide', 'quest', 'achievement'].includes(type);
    const itemBaseTitle = hasItemId && entry.title.includes(',') ? foldSearchText(entry.title.split(',', 1)[0]) : '';
    const segment = entry.url.split(/[?#]/u)[0].split('/').filter(Boolean).at(-1);
    entries.push({
      entry,
      title,
      routeName: hasEntityPath ? foldSearchText(segment) : '',
      hasItemId,
      itemBaseTitle,
      titleWords: new Set(title.split(' ')),
      context: foldSearchText(entry.context),
      keywords: foldSearchText(Array.isArray(entry.keywords) ? entry.keywords.join(' ') : entry.keywords),
      description: foldSearchText(entry.description),
    });
  }
  return { entries, titles: recordsByTitle, words: wordsByTitle };
}

export function loadSearchIndex(locale) {
  const language = locales.has(locale) ? locale : 'en';
  if (!indexes.has(language)) {
    const pending = fetch(`/search-index/${language}.json`)
      .then(response => {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
      })
      .then(records => {
        if (!Array.isArray(records) || !records.length) throw new Error('Search index invalid');
        return prepareSearchIndex(records);
      })
      .catch(error => {
        indexes.delete(language);
        throw error;
      });
    indexes.set(language, pending);
  }
  return indexes.get(language);
}

export function itemSearchNamePaths(value) {
  const words = foldSearchText(value).match(/\b[a-z0-9]{2}[a-z0-9]*/g) ?? [];
  return [...new Set(words.map(word => `/src/item-loot/search-names-${word.slice(0, 2)}.json`))];
}

function readItemShard(path) {
  if (!itemShards.has(path)) {
    itemShards.set(path, fetch(path).then(response => {
      if (!response.ok) throw new Error('Item search data unavailable');
      return response.json();
    }).catch(() => {
      itemShards.delete(path);
      return null;
    }));
  }
  return itemShards.get(path);
}

async function searchItemCandidates(query, locale) {
  const normalized = foldSearchText(query);
  const id = parseLootItemId(query);
  let rows;
  if (id) {
    const shard = await readItemShard(itemLootDataPath(id));
    const name = shard?.items?.[id]?.[0];
    rows = name ? [[id, name]] : [];
  } else {
    const [path] = itemSearchNamePaths(normalized);
    const shard = path ? await readItemShard(path) : null;
    const words = normalized.split(' ');
    rows = (Array.isArray(shard) ? shard : []).filter(([, name]) => {
      const title = foldSearchText(name);
      return words.every(word => matchesPrefix(title, word));
    });
  }
  return rows.map(([itemId, title]) => ({
    title,
    url: itemRecordPath(itemId),
    type: 'item',
    context: `Retail · #${itemId}`,
    ...(locale !== 'en' && { lang: 'en' }),
  }));
}

export async function searchSite(query, locale = 'en') {
  const [catalogue, items] = await Promise.allSettled([loadSearchIndex(locale), searchItemCandidates(query, locale)]);
  const primary = catalogue.status === 'fulfilled' ? catalogue.value : null;
  const itemIndex = prepareSearchIndex(items.status === 'fulfilled' ? items.value : []);
  if (!primary && !itemIndex.entries.length) throw catalogue.reason;

  const itemURLs = new Set(itemIndex.entries.map(({ entry }) => entry.url));
  const entries = primary?.entries.filter(({ entry }) => !itemURLs.has(entry.url)) ?? [];
  return searchIndex({
    entries: [...entries, ...itemIndex.entries],
    titles: primary?.titles ?? itemIndex.titles,
    words: primary?.words ?? itemIndex.words,
  }, query);
}

function matchesPrefix(field, word) {
  return field.startsWith(word) || field.includes(` ${word}`);
}

function matchScore(record, phrase, words) {
  const { title, titleWords, context, keywords, description } = record;
  let score = 0;
  for (const word of words) {
    if (titleWords.has(word)) score += 20;
    else if (word.length >= 3 && matchesPrefix(title, word)) score += 14;
    else if (word.length < 3) return 0;
    else if (matchesPrefix(context, word)) score += 7;
    else if (matchesPrefix(keywords, word)) score += 6;
    else if (matchesPrefix(description, word)) score += 3;
    else return 0;
  }

  if (title === phrase) return score + 400;
  if (title.startsWith(`${phrase} `)) return score + 96;
  if (matchesPrefix(title, phrase)) return score + 58;
  if (words.length > 1 && matchesPrefix(context, phrase)) return score + 10;
  return score;
}

function editDistance(left, right) {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  let lastRow = row.slice();
  let transpositionRow = lastRow;
  for (let i = 1; i <= left.length; i++) {
    row[0] = i;
    for (let j = 1; j <= right.length; j++) {
      row[j] = Math.min(row[j - 1] + 1, lastRow[j] + 1, lastRow[j - 1] + (left[i - 1] !== right[j - 1]));
      if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
        row[j] = Math.min(row[j], transpositionRow[j - 2] + 1);
      }
    }
    transpositionRow = lastRow;
    lastRow = row.slice();
  }
  return row[right.length];
}

function bestCorrection(titles, phrase) {
  if (phrase.length < 4 || phrase.length > 34) return '';
  let closest = '';
  let distance = phrase.length >= 10 ? 3 : 2;
  let ambiguous = false;
  for (const title of titles.keys()) {
    if (Math.abs(title.length - phrase.length) >= distance + 1) continue;
    const edits = editDistance(phrase, title);
    if (edits < distance) {
      closest = title;
      distance = edits;
      ambiguous = false;
    } else if (edits === distance) {
      ambiguous = true;
    }
  }
  return ambiguous ? '' : closest;
}

function rankedResults(entries, phrases) {
  const queries = phrases.map(phrase => [phrase, [...new Set(phrase.split(' '))]]);
  return entries.flatMap(record => {
    let score = 0;
    for (const [phrase, words] of queries) {
      const titleScore = matchScore(record, phrase, words);
      const routeScore = record.routeName === phrase ? (record.hasItemId ? 650 : 410)
        : record.routeName.startsWith(`${phrase} `) ? 120 : 0;
      const exactItem = record.hasItemId && record.title === phrase ? 42 : 0;
      const qualifiedItem = record.itemBaseTitle === phrase ? 350 : 0;
      const questAnswer = record.entry.type === 'quest' && titleScore > 0 && matchesPrefix(record.title, phrase) ? 26 : 0;
      score = Math.max(score, titleScore + exactItem + qualifiedItem + questAnswer, routeScore);
    }
    const { entry } = record;
    if (!score) return [];
    const editorial = entry.type === 'atlas' || entry.type === 'guide';
    return [{ entry, score: score + (editorial ? 12 : 0) }];
  })
    .sort((left, right) => right.score - left.score || left.entry.title.length - right.entry.title.length ||
      (left.entry.url < right.entry.url ? -1 : 1))
    .map(({ entry }) => entry);
}

export function searchIndex(index, query) {
  const phrase = foldSearchText(cleanQuery(query));
  if (phrase.length < 2) return { results: [], correction: '' };
  const results = rankedResults(index.entries, [phrase, ...(aliases.get(phrase) ?? [])]);
  if (results.length) return { results, correction: '' };
  const corrected = bestCorrection(index.titles, phrase) || (!phrase.includes(' ') ? bestCorrection(index.words, phrase) : '');
  if (!corrected) return { results, correction: '' };
  return {
    results: rankedResults(index.entries, [corrected]),
    correction: index.titles.get(corrected) ?? index.words.get(corrected),
  };
}

export function readSearchState(params, preferredEdition = '') {
  const type = params.get('type');
  const sort = params.get('sort');
  const requestedEdition = params.get('edition') ?? preferredEdition;
  const rawPage = params.get('page') ?? '';
  return {
    query: cleanQuery(params.get('q')),
    type: searchTypes.includes(type) ? type : '',
    ...(searchEditions.includes(requestedEdition) && { edition: requestedEdition }),
    sort: sort === 'az' || sort === 'recent' ? sort : 'relevance',
    page: /^\d{1,6}$/u.test(rawPage) ? Math.max(1, Number(rawPage)) : 1,
  };
}

export function searchHref(path, { query, type, edition, sort, page }) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (type) params.set('type', type);
  if (searchEditions.includes(edition)) params.set('edition', edition);
  if (sort && sort !== 'relevance') params.set('sort', sort);
  if (page > 1) params.set('page', String(page));
  return params.size ? `${path}?${params}` : path;
}

export function orderResults(results, sort, locale) {
  if (sort === 'relevance') return results;
  const compare = new Intl.Collator(locale, { sensitivity: 'base', numeric: true }).compare;
  return [...results].sort((left, right) => {
    if (sort === 'recent') {
      const byDate = (Date.parse(right.date) || 0) - (Date.parse(left.date) || 0);
      if (byDate) return byDate;
    }
    return compare(left.title, right.title) || compare(left.url, right.url);
  });
}
