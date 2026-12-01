import { formatTemplate, renderCataloguePage } from './catalogue-page.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localeMeta, localizePath, tr } from '../src/i18n.js';
import { amazonListing, AUDIBLE_TRIAL_URL, audibleListing, bookPath, libraryPath, regionForLocale, STORE_REGIONS } from '../src/library-paths.js';
import { bookPreviews, bookTopics, booksById, libraryBooks, libraryCategories, libraryCategoryLabels, placesForBook } from './library-catalog.js';
import { libraryHead, libraryTitle } from './library-metadata.js';
import { readerRating } from './library-ratings.js';
import { coverGeometry, coverPath, coverWidths, downloadableCover } from './library-cover-sources.js';

const categoryLabel = category => libraryCategoryLabels[category] || category;
const creditNames = book => book.authors.join(', ');
const yearFor = book => book.edition.published?.slice(0, 4);
const audioIconSvg = '<svg class="library-audio-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="2" y="13" width="4" height="7" rx="1.5"/><rect x="18" y="13" width="4" height="7" rx="1.5"/></svg>';

function cover(book, optimizedCovers, placement = 'shelf', locale = DEFAULT_LOCALE) {
  const theme = libraryCategories.indexOf(book.category);
  const eager = placement !== 'shelf';
  const describe = placement === 'detail';
  const title = tr(book.title, locale);
  const alt = describe
    ? (book.cover?.kind === 'product-photo'
      ? tr('Collector’s Edition packaging and booklet', locale)
      : formatTemplate('library.book.coverAlt', 'Front cover of {title}', { title }, locale))
    : '';
  const media = coverGeometry(book.id);
  const [left, top, faceWidth, faceHeight] = media?.crop || [0, 0, media?.width, media?.height];
  const ratio = faceWidth && faceHeight ? ` style="--cover-ratio:${faceWidth / faceHeight}"` : '';
  const crop = media?.crop ? [
    `--image-left:${-100 * left / faceWidth}%`, `--image-top:${-100 * top / faceHeight}%`,
    `--image-width:${100 * media.width / faceWidth}%`, `--image-height:${100 * media.height / faceHeight}%`,
  ].join(';') : '';
  const optimized = optimizedCovers ? optimizedCovers.has(book.id) : Boolean(downloadableCover(book));
  const source = optimized ? coverPath(book.id, coverWidths[0]) : book.cover?.url;
  const sizes = describe ? '(max-width: 540px) 160px, 242px' : eager ? '(max-width: 700px) 120px, 190px' : '(max-width: 700px) 122px, 150px';
  const responsive = optimized ? ` srcset="${coverWidths.map(width => `${coverPath(book.id, width)} ${width}w`).join(', ')}" sizes="${sizes}" data-cover-original="${escape(book.cover.url)}"${crop ? ` data-cover-crop="${crop}"` : ''}` : '';
  const fallbackLabel = book.series ? tr(book.series, locale) : tr(categoryLabel(book.category), locale);
  return `<span class="book-cover" data-theme="${theme}"${ratio}${describe ? '' : ' aria-hidden="true"'}>
    <span class="book-cover-fallback" aria-hidden="true"><span>${escape(fallbackLabel)}</span>
      <strong>${escape(title)}</strong><span>${escape(book.authors[0] || '')}</span></span>
    ${source ? `<img src="${escape(source)}"${responsive}${faceWidth && faceHeight ? ` width="${faceWidth}" height="${faceHeight}"` : ''}${crop && !optimized ? ` style="${crop}"` : ''} alt="${escape(alt)}" loading="${eager ? 'eager' : 'lazy'}"${['detail', 'hero-primary'].includes(placement) ? ' fetchpriority="high"' : ''} decoding="async" referrerpolicy="no-referrer">` : ''}
  </span>`;
}

function pairedCovers(panels, detail = false, locale = DEFAULT_LOCALE) {
  return `<span class="paired-covers">${panels.map(({ name, url, thumbnail, width, height }) => {
    const loading = detail ? 'eager' : 'lazy';
    const title = tr(name, locale);
    const alt = detail ? formatTemplate('library.book.panelCoverAlt', '{title} cover', { title }, locale) : '';
    return `<span class="paired-cover">
      <span class="book-cover" style="--cover-ratio:${width / height}">
        <img src="${escape(detail ? url : thumbnail)}" width="${width}" height="${height}"
          alt="${escape(alt)}" loading="${loading}" decoding="async">
      </span>${detail ? `<span>${escape(title)}</span>` : ''}
    </span>`;
  }).join('')}</span>`;
}

function bookTile(book, optimizedCovers, locale = DEFAULT_LOCALE) {
  const topic = bookTopics[book.id] || {};
  const mapList = list => (list || []).map(item => tr(item, locale));
  const title = tr(book.title, locale);
  const series = book.series ? tr(book.series, locale) : undefined;
  const characters = mapList(topic.characters);
  const factions = mapList(topic.factions);
  const eras = mapList(topic.eras);
  const collections = mapList(topic.collections);
  const categoryText = tr(categoryLabel(book.category), locale);
  const search = [...new Set([
    title, book.title, creditNames(book), series, book.series, categoryText,
    book.edition.isbn13, book.edition.isbn10, yearFor(book),
    ...characters, ...factions, ...eras, ...collections,
  ].filter(Boolean))].join(' ');
  const attrs = { search, title, published: book.edition.published, series,
    authors: JSON.stringify(book.authors), character: JSON.stringify(characters), faction: JSON.stringify(factions),
    era: JSON.stringify(eras), collection: JSON.stringify(collections) };
  return `<li class="library-book" data-book ${Object.entries(attrs).map(([key, value]) => `data-${key}="${escape(value)}"`).join(' ')}>
    <a href="${escape(localizePath(bookPath(book.id), locale))}">
      <span class="book-stand${book.cover?.panels ? ' book-stand--paired' : ''}">${book.cover?.panels ? pairedCovers(book.cover.panels, false, locale) : cover(book, optimizedCovers, 'shelf', locale)}</span>
      <span class="book-tile-title">${escape(title)}</span>
      ${book.authors.length ? `<small>${escape(creditNames(book))}</small>` : ''}
    </a>
  </li>`;
}

function libraryHome(optimizedCovers, locale = DEFAULT_LOCALE) {
  const featured = ['chronicle-volume-1', 'blood-ties', 'exploring-azeroth-eastern-kingdoms']
    .map(id => booksById.get(id)).filter(Boolean);
  const compareTitles = locale === DEFAULT_LOCALE ? undefined : new Intl.Collator(localeMeta(locale).bcp47, { numeric: true, sensitivity: 'base' }).compare;
  const shelves = libraryCategories.map(category => {
    const books = libraryBooks.filter(book => book.category === category);
    if (compareTitles) books.sort((a, b) => compareTitles(tr(a.title, locale), tr(b.title, locale)));
    return { category, books };
  }).filter(shelf => shelf.books.length);
  return `
    <header class="library-hero">
      <div class="library-hero-copy">
        <h1>${escape(tr(libraryTitle, locale))}</h1>
        <p>${escape(tr('Find the novels, comics, and histories behind the places you explore in the atlas.', locale))}</p>
        <div class="library-hero-actions">
          <a class="library-button" href="#bookshelves">${escape(tr('Browse the shelves', locale))} <span aria-hidden="true">↓</span></a>
          <a class="library-button library-button--audible" data-library-audible-cta href="${escape(AUDIBLE_TRIAL_URL)}" target="_blank" rel="sponsored noopener">${audioIconSvg} ${escape(tr('Explore Audible', locale))} <span aria-hidden="true">↗</span></a>
        </div>
        <p class="library-hero-disclosure">${escape(tr('As an Amazon Associate we earn from qualifying purchases.', locale))}</p>
      </div>
      <div class="library-featured" aria-label="${escape(tr('Featured books', locale))}">
        ${featured.map((book, index) => `<a href="${escape(localizePath(bookPath(book.id), locale))}" aria-label="${escape(tr(book.title, locale))}">${cover(book, optimizedCovers, index === 1 ? 'hero-primary' : 'hero', locale)}</a>`).join('')}
      </div>
    </header>
    <div class="library-content" id="bookshelves">
      <div class="library-controls" hidden>
        <div class="library-search">
          <label for="library-search">${escape(tr('Find a book', locale))}</label>
          <input id="library-search" type="search" placeholder="${escape(tr('Title, author, or ISBN', locale))}">
        </div>
        <fieldset class="library-filters">
          <legend>${escape(tr('Browse by category', locale))}</legend>
          <button type="button" data-filter="all" aria-pressed="true">${escape(tr('All books', locale))}</button>
          ${shelves.map(({ category }) => `<button type="button" data-filter="${escape(category)}" aria-pressed="false">${escape(tr(categoryLabel(category), locale))}</button>`).join('')}
        </fieldset>
        <div class="library-selects">
          <label class="library-select" for="library-group">${escape(tr('Group shelves by', locale))}
            <select id="library-group">
              <option value="category">${escape(tr('Category', locale))}</option><option value="series">${escape(tr('Series', locale))}</option><option value="author">${escape(tr('Author', locale))}</option>
              <option value="collection">${escape(tr('Collected editions', locale))}</option><option value="year">${escape(tr('Publication year', locale))}</option>
              <option value="character">${escape(tr('Character', locale))}</option><option value="faction">${escape(tr('Faction', locale))}</option><option value="era">${escape(tr('Warcraft timeline', locale))}</option>
            </select>
          </label>
          <label class="library-select" for="library-sort">${escape(tr('Sort books by', locale))}
            <select id="library-sort"><option value="title">${escape(tr('Title A–Z', locale))}</option><option value="newest">${escape(tr('Newest first', locale))}</option><option value="oldest">${escape(tr('Oldest first', locale))}</option></select>
          </label>
        </div>
        <p class="library-count" role="status"></p>
      </div>
      <div class="library-shelves">${shelves.map(({ category, books }, index) => `<section class="library-shelf" data-category="${escape(category)}" aria-labelledby="shelf-${index}">
        <h2 id="shelf-${index}">${escape(tr(categoryLabel(category), locale))}</h2>
        <ul>${books.map(book => bookTile(book, optimizedCovers, locale)).join('')}</ul>
      </section>`).join('')}</div>
      <p class="library-empty" hidden>${escape(tr('No books match your filters.', locale))}</p>
    </div>`;
}

function publisherDate(date, locale = DEFAULT_LOCALE) {
  if (!date || date.length === 4) return date;
  const format = { month: 'long', year: 'numeric', timeZone: 'UTC' };
  if (date.length > 7) format.day = 'numeric';
  return new Intl.DateTimeFormat(localeMeta(locale).bcp47, format).format(new Date(date.length === 7 ? date + '-01' : date));
}

function publisherPrice(price, locale = DEFAULT_LOCALE) {
  return price && new Intl.NumberFormat(localeMeta(locale).bcp47, { style: 'currency', currency: price.currency, currencyDisplay: 'symbol' }).format(price.amount);
}

function browseShelf(group, shelf, locale = DEFAULT_LOCALE, translateLabel = true) {
  const label = translateLabel ? tr(shelf, locale) : shelf;
  const query = new URLSearchParams({ group, shelf: label });
  return `<a href="${escape(localizePath(libraryPath, locale) + '?' + query + '#bookshelves')}">${escape(label)}</a>`;
}

function bookRating(book, locale = DEFAULT_LOCALE) {
  const rating = readerRating(book.id);
  if (!rating) return `<p class="book-rating-empty">${escape(tr('No reader ratings available.', locale))}</p>`;
  const { score, count, sources } = rating;
  const countLabel = value => new Intl.NumberFormat(localeMeta(locale).bcp47).format(value);
  const scoreLabel = score.toFixed(1);
  const ratingAria = formatTemplate('library.book.rating', '{rating} out of 5 stars', { rating: scoreLabel }, locale);
  const countText = count === 1
    ? formatTemplate('library.book.ratingCountOne', '1 reader rating', undefined, locale)
    : formatTemplate('library.book.ratingCount', '{count} reader ratings', { count: countLabel(count) }, locale);
  return `<div class="book-rating">
    <p>
      <span class="book-rating-stars" role="img" aria-label="${escape(ratingAria)}">
        <span aria-hidden="true">★★★★★</span><span aria-hidden="true" style="inline-size:${(score * 20).toFixed(2)}%">★★★★★</span>
      </span>
      <strong aria-hidden="true">${scoreLabel}/5</strong>
      <span>${escape(countText)}</span>
    </p>
    <ul aria-label="${escape(tr('Rating sources', locale))}">${sources.map(({ name, score, count, url }) => `<li>
      <a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(name)} <span>${score.toFixed(1)}/5 · ${countLabel(count)}</span></a>
    </li>`).join('')}</ul>
  </div>`;
}

function bookDetail(book, optimizedCovers, locale = DEFAULT_LOCALE) {
  const { edition } = book;
  const { amazonName } = localeMeta(locale);
  const listing = amazonListing(book, locale);
  const audible = audibleListing(book, locale);
  const places = placesForBook(book).map(place => ({
    ...place,
    name: tr(place.name, locale),
    note: tr(place.note, locale),
    href: localizePath(place.href, locale),
  }));
  if (locale !== DEFAULT_LOCALE) {
    const compare = new Intl.Collator(localeMeta(locale).bcp47, { numeric: true, sensitivity: 'base' }).compare;
    places.sort((a, b) => compare(a.name, b.name));
  }
  const preview = bookPreviews[book.id];
  const { characters = [], factions = [], eras = [], collections = [] } = bookTopics[book.id] || {};
  const topics = [
    ['character', tr('Characters', locale), characters],
    ['faction', tr('Factions', locale), factions],
    ['era', tr('Warcraft timeline', locale), eras],
    ['collection', tr('Collections', locale), collections],
  ].filter(([, , labels]) => labels.length);
  const credits = [
    [tr('Publisher', locale), edition.publisher],
    [tr('Publication date', locale), publisherDate(edition.published, locale)],
    [tr('Format', locale), edition.format && tr(edition.format, locale)],
    [tr('Length', locale), edition.pages && formatTemplate('library.book.pages', '{count} pages', { count: edition.pages }, locale)],
    [tr('ISBN', locale), edition.isbn13 || edition.isbn10],
    [tr('Publisher list price', locale), publisherPrice(edition.listPrice, locale)],
    [tr('Edition language', locale), tr('English', locale)],
  ].filter(([, value]) => value);
  const languageNotice = locale !== DEFAULT_LOCALE ? `<aside class="book-language-notice" role="note">
    <span class="book-language-notice-icon" aria-hidden="true">!</span>
    <p>${escape(formatTemplate('library.book.languageNotice', 'Note: The edition details and ISBN listed on this page are for the English-language edition. Translated editions may also exist, so please check the language on {store} before purchasing.', { store: amazonName }, locale))}</p>
  </aside>` : '';
  return `
    <div class="library-content library-detail">
      <a class="library-back" href="${escape(localizePath(libraryPath, locale))}"><span aria-hidden="true">←</span> ${escape(tr('All books', locale))}</a>
      <article class="book-detail">
        <div class="book-display${book.cover?.panels ? ' book-display--paired' : ''}">
          ${book.cover?.panels ? pairedCovers(book.cover.panels, true, locale) : cover(book, optimizedCovers, 'detail', locale)}
          ${book.cover?.kind === 'reconstructed-front' ? `<p class="cover-caption">${escape(tr('Box set front · AI reconstruction', locale))}</p>` : ''}
        </div>
        <div class="book-copy">
          <p class="book-category">${escape(tr(categoryLabel(book.category), locale))}${book.series ? ` <span aria-hidden="true">·</span> ${browseShelf('series', book.series, locale)}` : ''}</p>
          <h1>${escape(tr(book.title, locale))}</h1>
          ${bookRating(book, locale)}
          ${book.description ? `<p class="book-description">${escape(tr(book.description, locale))}</p>` : ''}
          <dl class="book-edition">
            ${book.authors.length ? `<div><dt>${escape(tr(book.authors.length > 1 ? 'Authors' : 'Author', locale))}</dt><dd>${book.authors.map(author => browseShelf('author', author, locale, false)).join(', ')}</dd></div>` : ''}
            ${credits.map(([key, value]) => `<div><dt>${escape(key)}</dt><dd>${escape(value)}</dd></div>`).join('')}
          </dl>
          ${languageNotice}
          <div class="book-actions">
            ${listing ? `<a class="library-button" data-book-amazon-link data-isbn="${escape(edition.isbn13 || edition.isbn10 || '')}" data-title="${escape(book.title)}" href="${escape(listing.url)}" target="_blank" rel="sponsored noopener">${escape(listing.label)} <span aria-hidden="true">↗</span></a>` : ''}
            ${audible ? `<a class="library-button library-button--audible" data-book-audible-link href="${escape(audible.url)}" target="_blank" rel="sponsored noopener">${audioIconSvg} ${escape(audible.label)} <span aria-hidden="true">↗</span></a>` : ''}
            ${preview ? `<a href="${escape(preview.url)}" class="library-preview-open" data-preview-provider="${preview.provider}" target="_blank" rel="noopener noreferrer">${escape(tr('Read a preview', locale))}</a>` : ''}
            ${book.sourceUrl ? `<a href="${escape(book.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escape(tr('Edition source', locale))} <span aria-hidden="true">↗</span></a>` : ''}
          </div>
          ${listing || audible ? `<p class="book-affiliate-note">${escape(tr('As an Amazon Associate we earn from qualifying purchases.', locale))}</p>` : ''}
          <div class="book-share" hidden>
            <button type="button"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m8.6 10.6 6.8-4.2m-6.8 7 6.8 4.2"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></svg> ${escape(tr('Share book', locale))}</button>
            <span role="status"></span>
            <input type="url" aria-label="${escape(tr('Book link', locale))}" readonly hidden>
          </div>
          ${book.category === 'Tabletop' ? `<p class="book-continuity">${escape(tr('Tabletop roleplaying material belongs to a separate continuity from the games.', locale))}</p>` : ''}
        </div>
      </article>
      ${book.cover?.packagePhoto ? `<figure class="edition-package">
        <img src="${escape(book.cover.packagePhoto)}" alt="${escape(tr('Battle for Azeroth Collector’s Edition box, book, and extras', locale))}"
          width="1120" height="630" loading="lazy" decoding="async">
        <figcaption>${escape(tr('Battle for Azeroth Collector’s Edition', locale))}</figcaption>
      </figure>` : ''}
      ${preview ? `<dialog class="library-preview" aria-labelledby="library-preview-title">
        <header><h2 id="library-preview-title">${escape(tr('Book preview', locale))}</h2>
          <form method="dialog"><button type="submit" autofocus aria-label="${escape(tr('Close preview', locale))}">×</button></form>
        </header>
        <div class="library-preview-viewer"></div>
        <p class="library-preview-status" role="status"></p>
        <a class="library-preview-source" href="${escape(preview.url)}" target="_blank" rel="noopener noreferrer">${escape(tr(preview.provider === 'google' ? 'Open in Google Books' : 'Open publisher preview', locale))} <span aria-hidden="true">↗</span></a>
      </dialog>` : ''}
      ${topics.length ? `<section class="book-topics" aria-labelledby="book-topics-title">
        <h2 id="book-topics-title">${escape(tr('Explore related books', locale))}</h2>
        <dl>${topics.map(([group, label, labels]) => `<div><dt>${escape(label)}</dt><dd>${labels.map(name => browseShelf(group, name, locale)).join('')}</dd></div>`).join('')}</dl>
      </section>` : ''}
      ${places.length ? `<section class="book-places" aria-labelledby="book-places-title">
        <h2 id="book-places-title">${escape(tr('Places in this book', locale))}</h2>
        <ul>${places.map(({ name, href, note }) => `<li><a href="${escape(href)}">${escape(name)} <span aria-hidden="true">↗</span></a><p>${escape(note)}</p></li>`).join('')}</ul>
      </section>` : ''}
    </div>`;
}

export function renderLibraryPage(origin, book, optimizedCovers, locale = DEFAULT_LOCALE) {
  const assets = [
    '<script type="module" src="/src/library-covers.js"></script>',
    book ? '<script type="module" src="/src/library-share.js"></script>'
      : '<link rel="stylesheet" href="/src/library-browse.css"><script type="module" src="/src/library-page.js"></script>',
    book && bookPreviews[book.id] ? '<script type="module" src="/src/library-preview.js"></script>' : '',
  ].filter(Boolean).join('\n  ');
  return renderCataloguePage({
    page: book ? undefined : 'Library',
    basePath: book ? bookPath(book.id) : libraryPath,
    locale,
    head: libraryHead(origin, book, locale),
    assets,
    body: book ? bookDetail(book, optimizedCovers, locale) : libraryHome(optimizedCovers, locale),
  });
}
