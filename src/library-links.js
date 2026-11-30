import { getLocale, loadLocale, localizePath, tr } from './i18n.js';
import { bookPath, libraryPath } from './library-paths.js';
import { illidanBookUrl } from './lore-sources.js';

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
const visiblePlace = new WeakMap();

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
  Promise.all([libraryIndex, catalogReady]).then(([index]) => {
    if (visiblePlace.get(container) !== id) return;
    const links = index[id] || [];
    const cited = new Set(references.map(({ label, rawLabel, url }) => bookCitationPath(rawLabel || label, url, locale)).filter(Boolean));
    const books = links.filter(book => !cited.has(localizePath(bookPath(book.id), locale)));
    const heading = document.createElement('h3');
    heading.textContent = tr('On the bookshelf', locale);
    const list = document.createElement('ul');
    for (const book of books) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = localizePath(bookPath(book.id), locale);
      link.textContent = tr(book.title, locale);
      const note = document.createElement('p');
      note.textContent = tr(book.note, locale);
      item.append(link, note);
      list.append(item);
    }
    container.replaceChildren(heading, list);
    container.hidden = !books.length;
  });
}
