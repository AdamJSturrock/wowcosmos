import { brandIcon } from './brand-icons.js';
import { getLocale, loadLocale, localizePath, tr } from './i18n.js';
import { instanceAliasFor } from './instances.js';
import { atlasRootPath, audibleListing, bookPath, libraryPath } from './library-paths.js';
import { illidanBookUrl } from './lore-sources.js';

const PENDING_TOUR_KEY = 'wowcosmos-pending-tour';

const NOVEL_BOOK_IDS = new Set([
  'day-of-the-dragon',
  'lord-of-the-clans',
  'the-last-guardian',
  'the-well-of-the-eternity',
  'the-demon-soul',
  'the-sundering',
  'cycle-of-hatred',
  'rise-of-the-horde',
  'tides-of-darkness',
  'beyond-the-dark-portal',
  'night-of-the-dragon',
  'arthas-rise-of-the-lich-king',
  'stormrage',
  'the-shattering',
  'thrall-twilight-of-the-aspects',
  'wolfheart',
  'jaina-proudmoore-tides-of-war',
  'voljin-shadows-of-the-horde',
  'dawn-of-the-aspects',
  'war-crimes',
  'illidan',
  'before-the-storm',
  'shadows-rising',
  'sylvanas',
  'war-of-the-scaleborn',
  'blood-ties',
  'traveler',
  'traveler-the-spiral-path',
  'traveler-the-shining-blade',
]);

const citations = [
  ['illidan', (_label, url) => url === illidanBookUrl],
  ['chronicle-volume-1', (label, url) => /chronicle,? volume i\b/i.test(label) ||
    url === 'https://images.darkhorse.com/darkhorse/newsletter/2016blasts/WoWChronicleSample.pdf'],
  ['beyond-the-dark-portal', label => /^Beyond the Dark Portal\b/i.test(label)],
  ['blood-ties', (label, url) => /^Blood Ties\b/i.test(label) && url?.includes('penguinrandomhouse.com/')],
  ['the-last-guardian', label => /^The Last Guardian\b/i.test(label)],
  ['magic-and-mayhem', label => /^Magic & Mayhem\b/i.test(label)],
];

export function bookCitationPath(label, url, locale = getLocale()) {
  const citation = citations.find(([, matches]) => matches(label, url));
  return citation && localizePath(bookPath(citation[0]), locale);
}

export const libraryIcon = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 13.5h12M3 11V3h2.5v8M7 11V3h2.5v8m2 0 1.7-.4L11.5 3l-1.7.4"/></svg>';

export function createLibraryLink(locale = getLocale()) {
  const link = document.createElement('a');
  link.className = 'lore-library-link';
  link.href = localizePath(libraryPath, locale);
  link.innerHTML = libraryIcon;
  link.append(tr('Library', locale));
  return link;
}

let libraryIndex;
let toursByPlacePromise;
const visiblePlace = new WeakMap();

function loadToursByPlace() {
  toursByPlacePromise ||= import('./audio-tours-data.js')
    .then(({ audioTours }) => {
      const byPlace = new Map();
      for (const tour of audioTours) {
        const seenToursForPlace = new Set();
        for (const stop of tour.stops || []) {
          if (!stop.placeId) continue;
          const key = `${stop.placeId}::${tour.id}`;
          if (seenToursForPlace.has(key)) continue;
          seenToursForPlace.add(key);
          if (!byPlace.has(stop.placeId)) byPlace.set(stop.placeId, []);
          byPlace.get(stop.placeId).push({ tour, stop });
        }
      }
      return byPlace;
    })
    .catch(() => {
      toursByPlacePromise = undefined;
      return new Map();
    });
  return toursByPlacePromise;
}

export function createPlaceAudioTourSection(matches, locale = getLocale()) {
  if (!matches?.length) return null;
  const wrap = document.createElement('div');
  wrap.className = 'lore-audio-tours';

  const label = document.createElement('p');
  label.className = 'lore-audio-tours-kicker';
  label.innerHTML = `${brandIcon('headphones', { size: 14 })} `;
  label.append(tr('Featured in Audio Tour', locale));
  wrap.append(label);

  const list = document.createElement('div');
  list.className = 'lore-audio-tour-pills';
  for (const { tour, stop } of matches.slice(0, 3)) {
    const link = document.createElement('a');
    link.className = 'lore-audio-tour-pill';
    const params = new URLSearchParams({
      tour: tour.id,
      stop: stop.id,
      autoplay: '1',
    });
    link.href = `${localizePath(atlasRootPath, locale)}?${params.toString()}`;
    link.addEventListener('click', () => {
      try {
        sessionStorage.setItem(PENDING_TOUR_KEY, JSON.stringify({
          tourId: tour.id,
          stopId: stop.id,
          autoplay: true,
          at: Date.now(),
        }));
      } catch { /* ignore storage errors */ }
    });
    const icon = document.createElement('span');
    icon.className = 'lore-audio-tour-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = brandIcon('play', { size: 12 });
    const title = document.createElement('span');
    title.className = 'lore-audio-tour-title';
    title.textContent = tr(tour.title, locale);
    link.append(icon, title);
    list.append(link);
  }
  wrap.append(list);
  return wrap;
}

function relatedPlaceLookupIds(id) {
  if (!id) return [];
  const ids = [id];
  const aliasId = instanceAliasFor(id)?.instanceId;
  if (aliasId && !ids.includes(aliasId)) ids.push(aliasId);
  if (aliasId === 'firelands' && !ids.includes('firelands-raid')) ids.push('firelands-raid');
  if (id === 'molten-front' && !ids.includes('firelands')) ids.push('firelands');
  return ids;
}

function mergeTourMatches(toursByPlace, id) {
  const seen = new Set();
  const merged = [];
  for (const placeId of relatedPlaceLookupIds(id)) {
    for (const entry of toursByPlace.get(placeId) || []) {
      if (seen.has(entry.tour.id)) continue;
      seen.add(entry.tour.id);
      merged.push(entry);
    }
  }
  return merged;
}

export function mergeBookLinks(index, id) {
  const seen = new Set();
  const merged = [];
  for (const placeId of relatedPlaceLookupIds(id)) {
    for (const book of index[placeId] || []) {
      if (seen.has(book.id)) continue;
      seen.add(book.id);
      merged.push(book);
    }
  }
  return merged;
}

export function renderPlaceAudioTourLinks(container, id, locale = getLocale()) {
  if (!container) return;
  loadToursByPlace().then(byPlace => {
    const matches = mergeTourMatches(byPlace, id);
    const section = createPlaceAudioTourSection(matches, locale);
    if (section) {
      container.replaceChildren(section);
      container.hidden = false;
    } else {
      container.replaceChildren();
      container.hidden = true;
    }
  });
}

export function renderPlaceBookLinks(container, id, references = [], locale = getLocale()) {
  if (visiblePlace.get(container) !== id) {
    container.replaceChildren();
    container.hidden = true;
  }
  visiblePlace.set(container, id);
  libraryIndex ||= import('./library-index.js').then(({ default: index }) => index).catch(() => {
    libraryIndex = undefined;
    return {};
  });
  const catalogReady = locale && locale !== 'en' ? loadLocale(locale, ['catalogue']) : Promise.resolve();
  Promise.all([libraryIndex, loadToursByPlace(), catalogReady]).then(([index, toursByPlace]) => {
    if (visiblePlace.get(container) !== id) return;
    const links = mergeBookLinks(index, id);
    const cited = new Set(references.map(({ label, rawLabel, url }) => bookCitationPath(rawLabel || label, url, locale)).filter(Boolean));
    const books = links.filter(book => !cited.has(localizePath(bookPath(book.id), locale)));
    const tourMatches = mergeTourMatches(toursByPlace, id);

    const nodes = [];
    const audioTourSection = createPlaceAudioTourSection(tourMatches, locale);
    if (audioTourSection) nodes.push(audioTourSection);

    if (books.length) {
      const heading = document.createElement('h3');
      heading.textContent = tr('On the bookshelf', locale);
      const list = document.createElement('ul');
      list.className = 'lore-book-cards';
      for (const book of books) {
        const item = document.createElement('li');
        item.className = 'lore-book-card';

        const bookHref = localizePath(bookPath(book.id), locale);
        const bookTitle = tr(book.title, locale);

        const thumbLink = document.createElement('a');
        thumbLink.className = 'lore-book-thumb';
        thumbLink.href = bookHref;
        thumbLink.setAttribute('aria-label', bookTitle);
        const img = document.createElement('img');
        img.src = `/covers/${book.id}-256.webp`;
        img.alt = '';
        img.width = 44;
        img.height = 66;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.addEventListener('error', () => {
          thumbLink.remove();
          item.classList.add('lore-book-card--no-thumb');
        });
        thumbLink.append(img);

        const body = document.createElement('div');
        body.className = 'lore-book-body';

        const titleRow = document.createElement('div');
        titleRow.className = 'lore-book-title-row';

        const link = document.createElement('a');
        link.className = 'lore-book-title';
        link.href = bookHref;
        link.textContent = bookTitle;
        titleRow.append(link);

        const audibleBook = book.category || book.edition
          ? book
          : { ...book, category: NOVEL_BOOK_IDS.has(book.id) ? 'Novel' : undefined };
        const audible = audibleListing(audibleBook, locale);
        if (audible) {
          const badge = document.createElement('a');
          badge.className = 'lore-book-audible-pill';
          badge.href = audible.url;
          badge.target = '_blank';
          badge.rel = 'sponsored noopener noreferrer';
          badge.title = audible.label;
          badge.innerHTML = `${brandIcon('headphones', { size: 13 })} Audible`;
          titleRow.append(badge);
        }

        const note = document.createElement('p');
        note.className = 'lore-book-note';
        note.textContent = tr(book.note, locale);

        body.append(titleRow, note);
        item.append(thumbLink, body);
        list.append(item);
      }
      nodes.push(heading, list);
    }

    container.replaceChildren(...nodes);
    container.hidden = !nodes.length;
  });
}
