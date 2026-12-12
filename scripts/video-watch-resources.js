import { audioTourById, audioTours } from '../src/audio-tours-data.js';
import { audioTourPlacements } from '../src/audio-tour-placements.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, tr } from '../src/i18n.js';
import { instanceById } from '../src/instances.js';
import { bookPath, modelsPath, tourPath, videoWatchPath } from '../src/library-paths.js';
import { creatorById, loreVideos, youtubeThumbUrl } from '../src/lore-videos.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { bookPreviews, booksById } from './library-catalog.js';
import { renderBookThumbnail } from './library-cover-sources.js';
import { watchText } from './video-watch-details.js';

const featuredReading = {
  '2gzICQiAVmY': {
    'chronicle-volume-1': {
      en: 'Start with the Titans, ancient Azeroth, and the Sundering.',
      fr: 'Commencez par les Titans, l’ancien Azeroth et la Grande Fracture.',
      es: 'Empieza por los titanes, el antiguo Azeroth y el Gran Cataclismo.',
      de: 'Der Einstieg in die Geschichte der Titanen, des frühen Azeroth und der Großen Teilung.',
      it: 'Inizia dai Titani, dall’antica Azeroth e dalla Grande Frattura.',
    },
    'chronicle-volume-2': {
      en: 'Read about Draenor, the rise of the Horde, and the opening of the Dark Portal.',
      fr: 'Retrouvez Draenor, la naissance de la Horde et l’ouverture de la Porte des ténèbres.',
      es: 'Explora Draenor, el auge de la Horda y la apertura del Portal Oscuro.',
      de: 'Lies über Draenor, den Aufstieg der Horde und die Öffnung des Dunklen Portals.',
      it: 'Leggi di Draenor, dell’ascesa dell’Orda e dell’apertura del Portale Oscuro.',
    },
    'chronicle-volume-3': {
      en: 'Pick up at the Third War and follow the story of Azeroth through Cataclysm.',
      fr: 'Reprenez à la Troisième Guerre et suivez l’histoire d’Azeroth jusqu’à Cataclysm.',
      es: 'Retoma la historia de Azeroth desde la Tercera Guerra hasta Cataclysm.',
      de: 'Steig beim Dritten Krieg ein und verfolge die Geschichte Azeroths bis Cataclysm.',
      it: 'Riprendi dalla Terza Guerra e segui la storia di Azeroth fino a Cataclysm.',
    },
  },
  QHBwFlFPDDY: {
    'the-demon-soul': {
      en: 'The second novel in the trilogy follows the weapon that gives the recap its name.',
      fr: 'Le deuxième roman de la trilogie suit l’arme qui donne son nom à ce résumé.',
      es: 'La segunda novela de la trilogía narra la historia del arma que da nombre a este resumen.',
      de: 'Der zweite Roman der Trilogie erzählt die Geschichte der Waffe aus diesem Video.',
      it: 'Il secondo romanzo della trilogia racconta la storia dell’arma che dà il nome al video.',
    },
    'war-of-the-ancients-archive': {
      en: 'Start at the beginning of the War of the Ancients with all three novels in one volume.',
      fr: 'Reprenez la guerre des Anciens depuis le début avec les trois romans réunis en un volume.',
      es: 'Vuelve al inicio de la Guerra de los Ancestros con las tres novelas en un solo volumen.',
      de: 'Erlebe den Krieg der Ahnen von Anfang an mit allen drei Romanen in einem Band.',
      it: 'Riparti dall’inizio della Guerra degli Antichi con tutti e tre i romanzi in un volume.',
    },
    'the-sundering': {
      en: 'Continue with the final volume, where the resistance makes its stand at the Well of Eternity.',
      fr: 'Poursuivez avec le dernier tome, où la résistance livre son ultime bataille au Puits d’éternité.',
      es: 'Continúa con el último volumen, en el que la resistencia lucha en el Pozo de la Eternidad.',
      de: 'Lies im Abschlussband weiter, in dem der Widerstand am Brunnen der Ewigkeit kämpft.',
      it: 'Continua con l’ultimo volume, in cui la resistenza combatte al Pozzo dell’Eternità.',
    },
  },
  b3pro8KJfuw: {
    'arthas-rise-of-the-lich-king': {
      en: 'Follow the choices Arthas makes in Lordaeron and the price he pays for taking up Frostmourne in Northrend.',
      fr: 'Suivez les choix d’Arthas à Lordaeron et le prix qu’il paie pour s’emparer de Deuillegivre en Norfendre.',
      es: 'Sigue las decisiones de Arthas en Lordaeron y el precio que paga por empuñar Agonía de Escarcha en Rasganorte.',
      de: 'Verfolge Arthas’ Entscheidungen in Lordaeron und den Preis, den er in Nordend für Frostgram zahlt.',
      it: 'Segui le scelte di Arthas a Lordaeron e il prezzo che paga per impugnare Gelidanima a Nordania.',
    },
  },
};

const primaryRecaps = new Map([
  ['the-demon-soul', 'QHBwFlFPDDY'],
  ['chronicle-volume-3', 'I7cm999EX-8'],
]);
const broadPlaces = new Set(['azeroth', 'worlds', 'kalimdor', 'eastern-kingdoms']);
const broadTopics = new Set(['overview', 'timeline', 'zones', 'characters', 'villains', 'books', 'official', 'trailers']);
const journeysByPlace = new Map();
for (const entry of canonicalSocialEntries()) {
  if (!entry.placeId) continue;
  const entries = journeysByPlace.get(entry.placeId) || [];
  entries.push(entry);
  journeysByPlace.set(entry.placeId, entries);
}

export function renderWatchBooks(video, locale = DEFAULT_LOCALE, optimizedCovers) {
  const books = (video.books || []).map(id => booksById.get(id)).filter(Boolean);
  if (!books.length) return '';
  const cards = books.map(book => {
    const category = book.category === 'Film' ? 'Film universe' : book.category;
    const subject = primaryRecaps.get(book.id) === video.id ? watchText('bookRecap', locale) : tr(category, locale);
    const description = featuredReading[video.id]?.[book.id]?.[locale] || tr(book.description, locale);
    const cover = renderBookThumbnail(book, optimizedCovers);
    return `<li><a class="watch-book-card" href="${escape(bookPath(book.id, locale))}">
      <span class="watch-book-cover" aria-hidden="true">${cover}</span>
      <span class="watch-book-copy">
        <span class="watch-card-label">${escape(subject)}</span>
        <strong class="watch-card-title">${escape(tr(book.title, locale))}</strong>
        ${book.authors.length ? `<span class="watch-card-meta">${escape(book.authors.join(', '))}</span>` : ''}
        ${description ? `<span class="watch-card-description">${escape(description)}</span>` : ''}
        <span class="watch-card-action">${escape(watchText('viewBook', locale))} <span aria-hidden="true">→</span></span>
        ${bookPreviews[book.id] ? `<span class="watch-card-meta">${escape(watchText('previewAvailable', locale))}</span>` : ''}
      </span>
    </a></li>`;
  });
  return `<section class="watch-section watch-resource-section watch-reading" id="watch-reading" aria-labelledby="watch-reading-title">
    <h2 id="watch-reading-title">${escape(watchText('readNext', locale))}</h2>
    <ul class="watch-resource-grid watch-book-grid">${cards.join('')}</ul>
  </section>`;
}

function atlasEntry(video, placeId) {
  const entries = journeysByPlace.get(placeId) || [];
  const era = video.expansion;
  const edition = era === 'forever' || era === 'classic' ? era : 'retail';
  return (era && entries.find(entry => entry.expansion === era && entry.edition === edition))
    || (edition !== 'retail' && entries.find(entry => entry.edition === edition))
    || entries.find(entry => entry.edition === 'retail' && !entry.hash.startsWith('#retail/era/'))
    || entries.find(entry => entry.edition === 'retail') || entries[0];
}

export function renderWatchAtlas(video, locale = DEFAULT_LOCALE, archivePlaces = []) {
  const places = [...new Set(video.places || [])]
    .sort((a, b) => Number(broadPlaces.has(a)) - Number(broadPlaces.has(b)))
    .map(id => atlasEntry(video, id)).filter(Boolean).slice(0, 3);
  const archiveEntries = archivePlaces.map(({ id }) => atlasEntry(video, id)).filter(Boolean);
  const entries = new Map([...archiveEntries, ...places].map(place => [place.placeId, place]));
  if (!entries.size) return '';
  return `<section class="watch-section watch-resource-section watch-atlas" id="watch-atlas" aria-labelledby="watch-atlas-title">
    <h2 id="watch-atlas-title">${escape(watchText('atlasPlaces', locale))}</h2>
    <ul class="watch-resource-grid watch-atlas-grid">${[...entries.values()].map(place => {
      const kind = instanceById.get(place.placeId)?.kind;
    const type = kind === 'raid' ? tr('Raid', locale) : kind === 'dungeon' ? tr('Dungeon', locale) : '';
    const spot = place.art || place.backdrop;
      const art = /^src\/[a-z0-9-]+\.webp$/.test(spot || '') ? `/${spot}` : '';
      return `<li><a class="watch-atlas-card" href="${escape(localizePath(socialPath(place), locale))}">
        ${art ? `<span class="watch-atlas-media"><img src="${escape(art)}" alt="" width="384" height="216" loading="lazy" decoding="async"></span>` : ''}
        <span class="watch-atlas-copy">${type ? `<span class="watch-card-label">${escape(type)}</span>` : ''}<strong class="watch-card-title">${escape(tr(place.title, locale))}</strong><span aria-hidden="true">→</span></span>
      </a></li>`;
    }).join('')}</ul>
  </section>`;
}

const featuredCharacters = [
  [/\barthas\b/i, 'Arthas Menethil', 'arthas-lich-king', 'arthas-menethil'],
  [/\bsylvanas\b/i, 'Sylvanas Windrunner', 'sylvanas-windrunner', 'sylvanas-windrunner'],
  [/\billidan\b/i, 'Illidan Stormrage', 'illidan-stormrage', 'illidan-stormrage'],
  [/\bjaina\b/i, 'Jaina Proudmoore', 'jaina-proudmoore', 'jaina-proudmoore'],
  [/\bazshara\b/i, 'Queen Azshara', 'queen-azshara', 'queen-azshara'],
  [/\bkael[’']?thas\b/i, 'Kael’thas Sunstrider', 'kaelthas-sunstrider', 'kaelthas-sunstrider'],
  [/\bxal[’']?atath\b/i, 'Xal’atath', 'xalatath', 'xalatath-harbinger'],
  [/\bragnaros\b/i, 'Ragnaros', 'ragnaros-molten-core', undefined],
];
const modelSlugs = new Set(canonicalModelEntries.map(entry => entry.slug));
const toursByPlace = new Map();

for (const tour of audioTours) {
  if (!['raid-chronicle', 'world-chronicle'].includes(tour.category)) continue;
  for (const { id } of audioTourPlacements[tour.id] || []) {
    if (!id || broadPlaces.has(id)) continue;
    const existing = toursByPlace.get(id) || [];
    existing.push(tour.id);
    toursByPlace.set(id, existing);
  }
}

function characterMatches(video) {
  return featuredCharacters.filter(([name]) => name.test(`${video.title} ${video.summary}`));
}

function renderWatchLinks(id, title, links) {
  if (!links.length) return '';
  return `<section class="watch-section" id="${id}" aria-labelledby="${id}-title">
    <h2 id="${id}-title">${escape(title)}</h2>
    <ul class="watch-resource-grid watch-atlas-grid">${links.map(({ href, title, label }) => `<li>
      <a class="watch-atlas-card" href="${escape(href)}"><span class="watch-atlas-copy">
        ${label ? `<span class="watch-card-label">${escape(label)}</span>` : ''}
        <strong class="watch-card-title">${escape(title)}</strong><span aria-hidden="true">→</span>
      </span></a>
    </li>`).join('')}</ul>
  </section>`;
}

export function renderWatchCharacters(video, locale = DEFAULT_LOCALE) {
  const links = characterMatches(video).filter(([, , slug]) => modelSlugs.has(slug))
    .map(([, name, slug]) => ({ href: localizePath(`${modelsPath}${slug}/`, locale), title: tr(name, locale) }));
  return renderWatchLinks('watch-characters', watchText('characters', locale), links);
}

export function renderWatchTours(video, locale = DEFAULT_LOCALE) {
  const places = (video.places || []).flatMap(placeId => toursByPlace.get(placeId) || []);
  const characterTours = characterMatches(video).map(([, , , tourId]) => tourId).filter(Boolean);
  const tourIds = new Set([...characterTours, `expansion-${video.expansion}`, ...places]);
  const links = [...tourIds].map(id => audioTourById.get(id)).filter(Boolean).slice(0, 3)
    .map(tour => ({
      href: tourPath(tour.id, locale),
      title: tr(tour.title, locale),
      label: tour.category === 'raid-chronicle' ? tr('Raid', locale) : '',
    }));
  return renderWatchLinks('watch-audio-tours', watchText('audioTours', locale), links);
}

function pairedSeries(video, candidate) {
  return Boolean(video.series && candidate.series === video.series && video.creator === candidate.creator
    && (video.collection === 'blizzard-shorts' || ['Forsaken Kingdom', 'The Burdens of Shaohao'].includes(video.series)));
}

function relatedScore(video, candidate) {
  const series = pairedSeries(video, candidate);
  const places = (video.places || []).filter(place => !broadPlaces.has(place) && candidate.places?.includes(place)).length;
  const books = (video.books || []).filter(book => candidate.books?.includes(book));
  const specificBooks = books.filter(book => !book.startsWith('chronicle-volume-')).length;
  const topics = (video.topics || []).filter(topic => !broadTopics.has(topic) && candidate.topics?.includes(topic)).length;
  const sharedOverview = video.collection === 'start-here' && candidate.collection === 'start-here';
  if (!series && !places && !specificBooks && !topics && !sharedOverview && !books.length) return 0;
  return (series ? 30 : 0) + (sharedOverview ? 12 : 0) + places * 5 + books.length + specificBooks * 5 + topics * 3
    + Number(video.creator === candidate.creator);
}

function recommendationsFor(video) {
  const position = loreVideos.findIndex(item => item.id === video.id);
  const following = loreVideos.slice(position + 1).find(candidate => pairedSeries(video, candidate));
  const related = loreVideos.filter(candidate => candidate.id !== video.id && candidate !== following)
    .map(candidate => ({ candidate, score: relatedScore(video, candidate) }))
    .filter(entry => entry.score > 0).sort((a, b) => b.score - a.score)
    .map(entry => entry.candidate);
  if (following) return [following, ...related].slice(0, 3);
  if (related.length || video.collection !== 'expansion-trailers') return related.slice(0, 3);
  return [...loreVideos.slice(position + 1), ...loreVideos.slice(0, position).reverse()]
    .filter(candidate => candidate.collection === video.collection).slice(0, 3);
}

export function renderWatchNext(video, locale = DEFAULT_LOCALE) {
  const candidates = recommendationsFor(video);
  if (!candidates.length) return '';
  return `<section class="watch-section watch-resource-section watch-next" id="watch-next" aria-labelledby="watch-next-title">
    <h2 id="watch-next-title">${escape(watchText('watchNext', locale))}</h2>
    <ul class="watch-resource-grid watch-next-grid">${candidates.map(candidate => `<li>
      <a class="watch-next-card" href="${escape(videoWatchPath(candidate.id, locale))}">
        <span class="watch-next-media"><img src="${escape(youtubeThumbUrl(candidate.id))}" alt="" width="480" height="360" loading="lazy" decoding="async"></span>
        <span class="watch-next-copy">
          ${pairedSeries(video, candidate) ? `<span class="watch-card-label">${escape(watchText('sameSeries', locale))}</span>` : ''}
          <strong class="watch-card-title">${escape(tr(candidate.title, locale))}</strong>
          <span class="watch-card-meta">${escape(tr(creatorById.get(candidate.creator)?.name || candidate.creator, locale))}</span>
        </span>
      </a>
    </li>`).join('')}</ul>
  </section>`;
}

const videosByBook = new Map();
for (const video of loreVideos) {
  for (const id of video.books || []) {
    const entries = videosByBook.get(id) || [];
    entries.push(video);
    videosByBook.set(id, entries);
  }
}

function bookVideoScore(video, book) {
  const name = book.title.replace(/^World of Warcraft:\s*/, '').split(':')[0].toLowerCase();
  const mentionsTitle = name.length >= 5 && video.title.toLowerCase().includes(name);
  return (primaryRecaps.get(book.id) === video.id ? 100 : 0)
    + (mentionsTitle ? 16 : 0)
    + (video.collection === 'novel-recaps' ? 6 : 0)
    + (video.books?.[0] === book.id ? 4 : 0)
    + (video.collection === 'characters-and-villains' ? 2 : 0)
    - (video.collection === 'expansion-trailers' ? 5 : 0);
}

export function renderRelatedBookVideos(book, locale = DEFAULT_LOCALE) {
  const videos = [...(videosByBook.get(book.id) || [])]
    .sort((a, b) => bookVideoScore(b, book) - bookVideoScore(a, book)).slice(0, 3);
  if (!videos.length) return '';
  return `<section class="book-places book-videos" aria-labelledby="book-videos-title">
    <h2 id="book-videos-title">${escape(watchText('relatedVideos', locale))}</h2>
    <ul>${videos.map(video => `<li><a href="${escape(videoWatchPath(video.id, locale))}">${escape(tr(video.title, locale))}</a><p>${escape(tr(video.summary, locale))}</p></li>`).join('')}</ul>
  </section>`;
}
