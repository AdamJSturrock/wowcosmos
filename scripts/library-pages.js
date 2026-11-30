import { renderCataloguePage } from './catalogue-page.js';
import { escape } from '../src/cartography.js';
import { amazonListing, bookPath, libraryPath } from '../src/library-paths.js';
import { bookPreviews, bookTopics, booksById, libraryBooks, libraryCategories, libraryCategoryLabels, placesForBook } from './library-catalog.js';
import { libraryHead, libraryTitle } from './library-metadata.js';
import { readerRating } from './library-ratings.js';
import { coverGeometry, coverPath, coverWidths, downloadableCover } from './library-cover-sources.js';

const categoryLabel = category => libraryCategoryLabels[category] || category;
const creditNames = book => book.authors.join(', ');
const yearFor = book => book.edition.published?.slice(0, 4);

function cover(book, optimizedCovers, placement = 'shelf') {
  const theme = libraryCategories.indexOf(book.category);
  const eager = placement !== 'shelf';
  const describe = placement === 'detail';
  const alt = describe ? (book.cover?.kind === 'product-photo' ? 'Collector’s Edition packaging and booklet' : `Front cover of ${book.title}`) : '';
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
  return `<span class="book-cover" data-theme="${theme}"${ratio}${describe ? '' : ' aria-hidden="true"'}>
    <span class="book-cover-fallback" aria-hidden="true"><span>${escape(book.series || categoryLabel(book.category))}</span>
      <strong>${escape(book.title)}</strong><span>${escape(book.authors[0] || '')}</span></span>
    ${source ? `<img src="${escape(source)}"${responsive}${faceWidth && faceHeight ? ` width="${faceWidth}" height="${faceHeight}"` : ''}${crop && !optimized ? ` style="${crop}"` : ''} alt="${escape(alt)}" loading="${eager ? 'eager' : 'lazy'}"${['detail', 'hero-primary'].includes(placement) ? ' fetchpriority="high"' : ''} decoding="async" referrerpolicy="no-referrer">` : ''}
  </span>`;
}

function pairedCovers(panels, detail = false) {
  return `<span class="paired-covers">${panels.map(({ name, url, thumbnail, width, height }) => {
    const loading = detail ? 'eager' : 'lazy';
    return `<span class="paired-cover">
      <span class="book-cover" style="--cover-ratio:${width / height}">
        <img src="${escape(detail ? url : thumbnail)}" width="${width}" height="${height}"
          alt="${detail ? escape(name + ' cover') : ''}" loading="${loading}" decoding="async">
      </span>${detail ? `<span>${escape(name)}</span>` : ''}
    </span>`;
  }).join('')}</span>`;
}

function bookTile(book, optimizedCovers) {
  const { characters = [], factions = [], eras = [], collections = [] } = bookTopics[book.id] || {};
  const search = [book.title, creditNames(book), book.series, categoryLabel(book.category), book.edition.isbn13, book.edition.isbn10,
    yearFor(book), ...characters, ...factions, ...eras, ...collections].filter(Boolean).join(' ');
  const attrs = { search, title: book.title, published: book.edition.published, series: book.series,
    authors: JSON.stringify(book.authors), character: JSON.stringify(characters), faction: JSON.stringify(factions),
    era: JSON.stringify(eras), collection: JSON.stringify(collections) };
  return `<li class="library-book" data-book ${Object.entries(attrs).map(([key, value]) => `data-${key}="${escape(value)}"`).join(' ')}>
    <a href="${bookPath(book.id)}">
      <span class="book-stand${book.cover?.panels ? ' book-stand--paired' : ''}">${book.cover?.panels ? pairedCovers(book.cover.panels) : cover(book, optimizedCovers)}</span>
      <span class="book-tile-title">${escape(book.title)}</span>
      ${book.authors.length ? `<small>${escape(creditNames(book))}</small>` : ''}
    </a>
  </li>`;
}

function libraryHome(optimizedCovers) {
  const featured = ['chronicle-volume-1', 'blood-ties', 'exploring-azeroth-eastern-kingdoms']
    .map(id => booksById.get(id)).filter(Boolean);
  const shelves = libraryCategories.map(category => ({ category, books: libraryBooks.filter(book => book.category === category) }))
    .filter(shelf => shelf.books.length);
  return `
    <header class="library-hero">
      <div class="library-hero-copy">
        <h1>${libraryTitle}</h1>
        <p>Find the novels, comics, and histories behind the places you explore in the atlas.</p>
        <a class="library-button" href="#bookshelves">Browse the shelves <span aria-hidden="true">↓</span></a>
      </div>
      <div class="library-featured" aria-label="Featured books">
        ${featured.map((book, index) => `<a href="${bookPath(book.id)}" aria-label="${escape(book.title)}">${cover(book, optimizedCovers, index === 1 ? 'hero-primary' : 'hero')}</a>`).join('')}
      </div>
    </header>
    <div class="library-content" id="bookshelves">
      <div class="library-controls" hidden>
        <div class="library-search">
          <label for="library-search">Find a book</label>
          <input id="library-search" type="search" placeholder="Title, author, or ISBN">
        </div>
        <fieldset class="library-filters">
          <legend>Browse by category</legend>
          <button type="button" data-filter="all" aria-pressed="true">All books</button>
          ${shelves.map(({ category }) => `<button type="button" data-filter="${escape(category)}" aria-pressed="false">${escape(categoryLabel(category))}</button>`).join('')}
        </fieldset>
        <div class="library-selects">
          <label class="library-select" for="library-group">Group shelves by
            <select id="library-group">
              <option value="category">Category</option><option value="series">Series</option><option value="author">Author</option>
              <option value="collection">Collected editions</option><option value="year">Publication year</option>
              <option value="character">Character</option><option value="faction">Faction</option><option value="era">Warcraft timeline</option>
            </select>
          </label>
          <label class="library-select" for="library-sort">Sort books by
            <select id="library-sort"><option value="title">Title A–Z</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
          </label>
        </div>
        <p class="library-count" role="status"></p>
      </div>
      <div class="library-shelves">${shelves.map(({ category, books }, index) => `<section class="library-shelf" data-category="${escape(category)}" aria-labelledby="shelf-${index}">
        <h2 id="shelf-${index}">${escape(categoryLabel(category))}</h2>
        <ul>${books.map(book => bookTile(book, optimizedCovers)).join('')}</ul>
      </section>`).join('')}</div>
      <p class="library-empty" hidden>No books match your filters.</p>
    </div>`;
}

function publisherDate(date) {
  if (!date || date.length === 4) return date;
  const format = { month: 'long', year: 'numeric', timeZone: 'UTC' };
  if (date.length > 7) format.day = 'numeric';
  return new Intl.DateTimeFormat('en-GB', format).format(new Date(date.length === 7 ? date + '-01' : date));
}

function publisherPrice(price) {
  return price && new Intl.NumberFormat('en-GB', { style: 'currency', currency: price.currency, currencyDisplay: 'symbol' }).format(price.amount);
}

function browseShelf(group, shelf) {
  const query = new URLSearchParams({ group, shelf });
  return `<a href="${escape(libraryPath + '?' + query + '#bookshelves')}">${escape(shelf)}</a>`;
}

function bookRating(book) {
  const rating = readerRating(book.id);
  if (!rating) return '<p class="book-rating-empty">No reader ratings available.</p>';
  const { score, count, sources } = rating;
  const countLabel = value => new Intl.NumberFormat('en-GB').format(value);
  const scoreLabel = score.toFixed(1);
  return `<div class="book-rating">
    <p>
      <span class="book-rating-stars" role="img" aria-label="${scoreLabel} out of 5 stars">
        <span aria-hidden="true">★★★★★</span><span aria-hidden="true" style="inline-size:${(score * 20).toFixed(2)}%">★★★★★</span>
      </span>
      <strong aria-hidden="true">${scoreLabel}/5</strong>
      <span>${countLabel(count)} ${count === 1 ? 'reader rating' : 'reader ratings'}</span>
    </p>
    <ul aria-label="Rating sources">${sources.map(({ name, score, count, url }) => `<li>
      <a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${name} <span>${score.toFixed(1)}/5 · ${countLabel(count)}</span></a>
    </li>`).join('')}</ul>
  </div>`;
}

function bookDetail(book, optimizedCovers) {
  const { edition } = book;
  const listing = amazonListing(book);
  const places = placesForBook(book);
  const coverSource = book.cover?.sourceUrl;
  const coverLabel = book.cover?.kind === 'reconstructed-front' ? 'Box set front · AI reconstruction'
    : book.cover?.kind === 'product-photo' ? 'Collector’s Edition photo'
    : coverSource?.startsWith('https://openlibrary.org/') ? 'Cover from Open Library' : 'Cover source';
  const preview = bookPreviews[book.id];
  const { characters = [], factions = [], eras = [], collections = [] } = bookTopics[book.id] || {};
  const topics = [
    ['character', 'Characters', characters],
    ['faction', 'Factions', factions],
    ['era', 'Warcraft timeline', eras],
    ['collection', 'Collections', collections],
  ].filter(([, , labels]) => labels.length);
  const credits = [
    ['Publisher', edition.publisher],
    ['Publication date', publisherDate(edition.published)],
    ['Format', edition.format],
    ['Length', edition.pages && `${edition.pages} pages`],
    ['ISBN', edition.isbn13 || edition.isbn10],
    ['Publisher list price', publisherPrice(edition.listPrice)],
  ].filter(([, value]) => value);
  return `
    <div class="library-content library-detail">
      <a class="library-back" href="${libraryPath}"><span aria-hidden="true">←</span> All books</a>
      <article class="book-detail">
        <div class="book-display${book.cover?.panels ? ' book-display--paired' : ''}">
          ${book.cover?.panels ? pairedCovers(book.cover.panels, true) : cover(book, optimizedCovers, 'detail')}
          ${coverSource ? `<a class="cover-credit" href="${escape(coverSource)}" target="_blank" rel="noopener noreferrer">${coverLabel} <span aria-hidden="true">↗</span></a>` : ''}
        </div>
        <div class="book-copy">
          <p class="book-category">${escape(categoryLabel(book.category))}${book.series ? ` <span aria-hidden="true">·</span> ${browseShelf('series', book.series)}` : ''}</p>
          <h1>${escape(book.title)}</h1>
          ${bookRating(book)}
          ${book.description ? `<p class="book-description">${escape(book.description)}</p>` : ''}
          <dl class="book-edition">
            ${book.authors.length ? `<div><dt>${book.authors.length > 1 ? 'Authors' : 'Author'}</dt><dd>${book.authors.map(author => browseShelf('author', author)).join(', ')}</dd></div>` : ''}
            ${credits.map(([key, value]) => `<div><dt>${key}</dt><dd>${escape(value)}</dd></div>`).join('')}
          </dl>
          <div class="book-actions">
            ${listing ? `<a class="library-button" href="${escape(listing.url)}" target="_blank" rel="noopener noreferrer">${listing.label} <span aria-hidden="true">↗</span></a>` : ''}
            ${preview ? `<a href="${escape(preview.url)}" class="library-preview-open" data-preview-provider="${preview.provider}" target="_blank" rel="noopener noreferrer">Read a preview</a>` : ''}
            ${book.sourceUrl ? `<a href="${escape(book.sourceUrl)}" target="_blank" rel="noopener noreferrer">Edition source <span aria-hidden="true">↗</span></a>` : ''}
          </div>
          <div class="book-share" hidden>
            <button type="button"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m8.6 10.6 6.8-4.2m-6.8 7 6.8 4.2"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></svg> Share book</button>
            <span role="status"></span>
            <input type="url" aria-label="Book link" readonly hidden>
          </div>
          ${book.category === 'Tabletop' ? '<p class="book-continuity">Tabletop roleplaying material belongs to a separate continuity from the games.</p>' : ''}
        </div>
      </article>
      ${book.cover?.packagePhoto ? `<figure class="edition-package">
        <img src="${escape(book.cover.packagePhoto)}" alt="Battle for Azeroth Collector’s Edition box, book, and extras"
          width="1120" height="630" loading="lazy" decoding="async">
        <figcaption>Battle for Azeroth Collector’s Edition</figcaption>
      </figure>` : ''}
      ${preview ? `<dialog class="library-preview" aria-labelledby="library-preview-title">
        <header><h2 id="library-preview-title">Book preview</h2>
          <form method="dialog"><button type="submit" autofocus aria-label="Close preview">×</button></form>
        </header>
        <div class="library-preview-viewer"></div>
        <p class="library-preview-status" role="status"></p>
        <a class="library-preview-source" href="${escape(preview.url)}" target="_blank" rel="noopener noreferrer">${preview.provider === 'google' ? 'Open in Google Books' : 'Open publisher preview'} <span aria-hidden="true">↗</span></a>
      </dialog>` : ''}
      ${topics.length ? `<section class="book-topics" aria-labelledby="book-topics-title">
        <h2 id="book-topics-title">Explore related books</h2>
        <dl>${topics.map(([group, label, labels]) => `<div><dt>${label}</dt><dd>${labels.map(name => browseShelf(group, name)).join('')}</dd></div>`).join('')}</dl>
      </section>` : ''}
      ${places.length ? `<section class="book-places" aria-labelledby="book-places-title">
        <h2 id="book-places-title">Places in this book</h2>
        <ul>${places.map(({ name, href, note }) => `<li><a href="${href}">${escape(name)} <span aria-hidden="true">↗</span></a><p>${escape(note)}</p></li>`).join('')}</ul>
      </section>` : ''}
    </div>`;
}

export function renderLibraryPage(origin, book, optimizedCovers) {
  const assets = [
    '<script type="module" src="/src/library-covers.js"></script>',
    book ? '<script type="module" src="/src/library-share.js"></script>'
      : '<link rel="stylesheet" href="/src/library-browse.css"><script type="module" src="/src/library-page.js"></script>',
    book && bookPreviews[book.id] ? '<script type="module" src="/src/library-preview.js"></script>' : '',
  ].filter(Boolean).join('\n  ');
  return renderCataloguePage({
    page: book ? undefined : 'Library',
    head: libraryHead(origin, book),
    assets,
    body: book ? bookDetail(book, optimizedCovers) : libraryHome(optimizedCovers),
  });
}
