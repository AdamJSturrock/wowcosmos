const locales = new Set(['en', 'de', 'es', 'fr', 'it']);
export const searchTypes = ['atlas', 'guide', 'model', 'video', 'tour', 'gallery', 'library', 'archive', 'item', 'news', 'site'];
export const pageSize = 12;
export const queryLimit = 96;

const aliases = new Map([
  ['aq', ['ahn qiraj']],
  ['bfa', ['battle for azeroth']],
  ['bt', ['black temple']],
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

export function cleanQuery(value) {
  return String(value ?? '').trim().replace(/\s+/gu, ' ').slice(0, queryLimit);
}

export function foldSearchText(value) {
  return String(value ?? '').toLowerCase().normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/['’‘]/gu, '')
    .replace(/æ/gu, 'ae').replace(/œ/gu, 'oe').replace(/ß/gu, 'ss')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function localPath(value) {
  return typeof value === 'string' && /^\/(?![\/\\])[^\\\s]*$/u.test(value);
}

export function prepareSearchIndex(records) {
  const urls = new Set();
  const recordsByTitle = new Map();
  const wordsByTitle = new Map();
  const entries = [];
  for (const entry of records) {
    if (!entry || !localPath(entry.url) || !searchTypes.includes(entry.type) || urls.has(entry.url)) continue;
    const title = foldSearchText(entry.title);
    if (!title) continue;
    urls.add(entry.url);
    if (title.length >= 4 && title.length <= 38 && !recordsByTitle.has(title)) recordsByTitle.set(title, entry.title);
    for (const word of entry.title.match(/[\p{L}\p{M}'’]+/gu) ?? []) {
      const folded = foldSearchText(word);
      if (folded.length >= 5 && !wordsByTitle.has(folded)) wordsByTitle.set(folded, word);
    }
    const hasEntityPath = entry.type === 'atlas' || entry.type === 'guide';
    const segment = entry.url.split(/[?#]/u)[0].split('/').filter(Boolean).at(-1);
    entries.push({
      entry,
      title,
      routeName: hasEntityPath ? foldSearchText(segment) : '',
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
      const routeScore = record.routeName === phrase ? 410 : record.routeName.startsWith(`${phrase} `) ? 120 : 0;
      score = Math.max(score, titleScore, routeScore);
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

export function readSearchState(params) {
  const type = params.get('type');
  const sort = params.get('sort');
  const rawPage = params.get('page') ?? '';
  return {
    query: cleanQuery(params.get('q')),
    type: searchTypes.includes(type) ? type : '',
    sort: sort === 'az' || sort === 'recent' ? sort : 'relevance',
    page: /^\d{1,6}$/u.test(rawPage) ? Math.max(1, Number(rawPage)) : 1,
  };
}

export function searchHref(path, { query, type, sort, page }) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (type) params.set('type', type);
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
