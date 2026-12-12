import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';

const gallery = document.querySelector('[data-gallery-root]');
const grid = gallery.querySelector('[data-gallery-grid]');
const searchInput = gallery.querySelector('[data-gallery-search]');
const sourceButtons = Array.from(document.querySelectorAll('[data-gallery-source]'));
const categoryButtons = Array.from(document.querySelectorAll('[data-gallery-category]'));
const filterSummary = document.querySelector('[data-gallery-filter-summary]');
const initialCards = [...grid.querySelectorAll('[data-gallery-card]')];
const initialById = new Map(initialCards.map(card => [card.id, card]));
const pageSize = Number(gallery.dataset.galleryPageSize);
const number = new Intl.NumberFormat(document.documentElement.lang);
const pagination = gallery.querySelector('[data-gallery-pagination]');
const moreButton = gallery.querySelector('[data-gallery-more]');
const clearButton = gallery.querySelector('[data-gallery-clear]');
const loadStatus = gallery.querySelector('[data-gallery-load-status]');
const retryButton = gallery.querySelector('[data-gallery-retry]');
const toursById = new Map(JSON.parse(document.getElementById('gallery-tours-data')?.textContent || '[]'));
const countEl = document.querySelector('[data-gallery-count]');
const initialCount = countEl.textContent;
const emptyEl = document.querySelector('[data-gallery-empty]');
const emptyCopyEl = document.querySelector('[data-gallery-empty-copy]');
const emptyCopy = emptyCopyEl?.textContent;
const resetBtn = document.querySelector('[data-gallery-reset]');

const dialog = document.getElementById('gallery-lightbox');
const dialogTitle = document.getElementById('gallery-lightbox-title');
const dialogImg = dialog?.querySelector('[data-lightbox-img]');
const dialogBadge = dialog?.querySelector('[data-lightbox-badge]');
const dialogCredit = dialog?.querySelector('[data-lightbox-credit]');
const dialogSourceLink = dialog?.querySelector('[data-lightbox-source-link]');
const dialogTours = dialog?.querySelector('[data-lightbox-tours]');
const dialogPrev = dialog?.querySelector('[data-lightbox-prev]');
const dialogNext = dialog?.querySelector('[data-lightbox-next]');
const dialogError = dialog?.querySelector('[data-lightbox-error]');
const dialogRetry = dialog?.querySelector('[data-lightbox-retry]');
const dialogCopy = dialog?.querySelector('[data-lightbox-copy]');
const dialogCopied = dialog?.querySelector('[data-lightbox-copied]');
const dialogLink = dialog?.querySelector('[data-lightbox-link]');

let activeSource = 'all';
let activeCategory = 'all';
let activeCard;
let opener;
let modalDeck = initialCards;
let matches = initialCards;
let limit = pageSize;
let requestId = 0;
let catalogueRequest;
let fullCatalogue;
let retryCatalogue;

const MAX_IMG_RETRIES = 2;

function retryCardImage(card, img, immediate = false) {
  if (!card || !img) return;
  const baseSrc = img.getAttribute('src');
  if (!baseSrc) return;
  const attempt = Number(img.dataset.retryCount || 0) + 1;
  if (attempt > MAX_IMG_RETRIES) {
    card.dataset.imgError = 'true';
    return;
  }
  img.dataset.retryCount = String(attempt);
  delete card.dataset.imgError;
  const delay = immediate ? 0 : attempt === 1 ? 350 : 1200;
  window.setTimeout(() => {
    if (img.complete && img.naturalWidth > 0) return;
    const sep = baseSrc.includes('?') ? '&' : '?';
    img.src = attempt === 1 ? baseSrc : `${baseSrc}${sep}retry=${attempt}`;
  }, delay);
}

grid.addEventListener('load', event => {
  if (!event.target.matches('.gallery-card-img')) return;
  delete event.target.closest('[data-gallery-card]').dataset.imgError;
  delete event.target.dataset.retryCount;
}, true);

grid.addEventListener('error', event => {
  if (event.target.matches('.gallery-card-img')) {
    retryCardImage(event.target.closest('[data-gallery-card]'), event.target);
  }
}, true);

function loadCatalogue() {
  if (!catalogueRequest) {
    catalogueRequest = fetch(gallery.dataset.galleryCatalogue)
      .then(response => {
        if (!response.ok) throw new Error('Catalogue unavailable');
        return response.json();
      })
      .then(({ cardsHtml, tours }) => {
        const template = document.createElement('template');
        template.innerHTML = cardsHtml;
        const cards = [...template.content.querySelectorAll('[data-gallery-card]')]
          .map(card => initialById.get(card.id) || card);
        if (!cards.length) throw new Error('Catalogue empty');
        for (const [id, tour] of tours) toursById.set(id, tour);
        fullCatalogue = cards;
        return cards;
      })
      .catch(error => {
        catalogueRequest = undefined;
        throw error;
      });
  }
  return catalogueRequest;
}

function paintCards(cards) {
  if (grid.children.length !== cards.length || cards.some((card, index) => grid.children[index] !== card)) {
    grid.replaceChildren(...cards);
  }
  cards.forEach((card, index) => {
    card.classList.toggle('gallery-card-deferred', index >= 12);
    const image = card.querySelector('.gallery-card-img');
    if (image?.complete && !image.naturalWidth && !image.dataset.retryCount) retryCardImage(card, image, true);
  });
}

function renderResults(filtered, terms = []) {
  const page = filtered ? matches.slice(0, limit) : initialCards;
  paintCards(page);
  if (pagination) pagination.hidden = filtered;
  if (filtered) {
    countEl.textContent = countEl.dataset.countFormat
      .replace('{shown}', number.format(page.length)).replace('{total}', number.format(matches.length));
  } else {
    countEl.textContent = initialCount;
  }
  moreButton.hidden = !filtered || page.length >= matches.length;
  emptyEl.hidden = !filtered || matches.length > 0;
  if (!emptyEl.hidden) {
    emptyCopyEl.textContent = activeSource === 'community' && !terms.length ? emptyCopyEl.dataset.community : emptyCopy;
  }
}

function setLoadState(message = '', retry = null) {
  if (loadStatus.textContent !== message) loadStatus.textContent = message;
  const loading = message === loadStatus.dataset.loading;
  if (loading) grid.setAttribute('aria-busy', 'true');
  else grid.removeAttribute('aria-busy');
  moreButton.disabled = loading;
  retryCatalogue = retry;
  retryButton.hidden = !retry;
}

function updateControls(filtered) {
  for (const button of sourceButtons) button.setAttribute('aria-pressed', String(button.dataset.gallerySource === activeSource));
  for (const button of categoryButtons) button.setAttribute('aria-pressed', String(button.dataset.galleryCategory === activeCategory));
  const selected = [
    activeSource !== 'all' && sourceButtons.find(button => button.dataset.gallerySource === activeSource),
    activeCategory !== 'all' && categoryButtons.find(button => button.dataset.galleryCategory === activeCategory),
  ].filter(Boolean).map(button => button.querySelector('[data-gallery-filter-name]').textContent);
  filterSummary.textContent = selected.join(' · ');
  clearButton.hidden = !filtered;
}

async function updateGallery({ sync = true, followHash = false } = {}) {
  const currentRequest = ++requestId;
  const query = searchInput.value.trim();
  const terms = catalogueSearchText(query).split(/\s+/).filter(Boolean);
  const filtered = activeSource !== 'all' || activeCategory !== 'all' || terms.length > 0;
  const artworkId = followHash && location.hash.startsWith('#artwork-') ? location.hash.slice(1) : '';
  updateControls(filtered);
  if (sync) syncCatalogueFilters({
    source: activeSource === 'all' ? '' : activeSource,
    type: activeCategory === 'all' ? '' : activeCategory,
    q: query,
  });
  let records = initialCards;
  if (filtered || (artworkId && !initialById.has(artworkId))) {
    try {
      if (!fullCatalogue) setLoadState(loadStatus.dataset.loading);
      records = fullCatalogue || await loadCatalogue();
    } catch {
      if (currentRequest === requestId) setLoadState(loadStatus.dataset.error, () => updateGallery({ sync: false, followHash }));
      return;
    }
  }
  if (currentRequest !== requestId) return;
  setLoadState();
  limit = pageSize;
  matches = filtered ? records.filter(({ dataset }) =>
    (activeSource === 'all' || dataset.source === activeSource)
    && (activeCategory === 'all' || dataset.category === activeCategory || dataset.style === activeCategory)
    && terms.every(term => dataset.search.includes(term))) : initialCards;
  renderResults(filtered, terms);

  if (!followHash) return;
  if (!artworkId) {
    if (dialog?.open) dialog.close();
    return;
  }
  const card = records.find(item => item.id === artworkId);
  if (!card) {
    if (dialog?.open) dialog.close();
    setLoadState(loadStatus.dataset.missing);
    return;
  }
  const deck = matches.includes(card) ? matches : records;
  if (dialog && (!dialog.open || activeCard !== card)) openLightboxForCard(card, card.querySelector('[data-gallery-open]'), deck);
}

for (const button of sourceButtons) {
  button.addEventListener('click', () => { activeSource = button.dataset.gallerySource; updateGallery(); });
}
for (const button of categoryButtons) {
  button.addEventListener('click', () => { activeCategory = button.dataset.galleryCategory; updateGallery(); });
}

function clearFilters() {
  activeSource = 'all';
  activeCategory = 'all';
  searchInput.value = '';
  updateGallery();
  searchInput.focus();
}

searchInput.addEventListener('input', () => updateGallery());
resetBtn.addEventListener('click', clearFilters);
clearButton.addEventListener('click', clearFilters);
retryButton.addEventListener('click', () => {
  searchInput.focus({ preventScroll: true });
  retryCatalogue?.();
});
moreButton.addEventListener('click', () => {
  const first = matches[limit];
  limit += pageSize;
  renderResults(true);
  first?.querySelector('[data-gallery-open]')?.focus();
});

function syncLightboxButtons() {
  dialogPrev.disabled = dialogNext.disabled = modalDeck.length < 2;
}

function loadLightboxImage(card, retry = false) {
  if (!dialogImg || !card) return;
  const preview = card.querySelector('.gallery-card-img');
  const url = new URL(preview.currentSrc || preview.getAttribute('src'), location.origin);
  if (retry) url.searchParams.set('retry', Date.now());
  if (dialogRetry === document.activeElement) dialog.querySelector('.gallery-lightbox-close')?.focus();
  dialogImg.hidden = false;
  dialogError.hidden = true;
  dialogImg.alt = preview.alt;
  dialogImg.src = url.href;
}

function populateLightbox(card) {
  if (!dialog || !card) return;
  activeCard = card;
  const title = card.querySelector('.gallery-card-title').textContent;
  const sourceType = card.dataset.source || 'official';
  const sourceLabel = card.querySelector('.gallery-badge[data-source]').textContent;
  const creditElement = card.querySelector('.gallery-card-credit-row').firstElementChild;
  const credit = creditElement.firstChild.textContent.trim();
  const sourceUrl = creditElement.getAttribute('href');

  if (dialogTitle) dialogTitle.textContent = title;
  loadLightboxImage(card);
  if (dialogBadge) {
    dialogBadge.dataset.source = sourceType;
    dialogBadge.textContent = sourceLabel;
  }
  if (dialogCredit) {
    dialogCredit.textContent = credit;
  }
  if (dialogSourceLink) {
    if (sourceUrl) {
      dialogSourceLink.href = sourceUrl;
      dialogSourceLink.hidden = false;
    } else {
      dialogSourceLink.removeAttribute('href');
      dialogSourceLink.hidden = true;
    }
  }
  if (dialogTours) {
    dialogTours.innerHTML = '';
    const tours = card.dataset.tours.split(' ').map(id => toursById.get(id)).filter(Boolean);
    if (tours.length) {
      const label = document.createElement('span');
      label.className = 'gallery-lightbox-tours-label';
      label.textContent = dialogTours.dataset.label;
      dialogTours.append(label);
      for (const tour of tours) {
        const link = document.createElement('a');
        link.className = 'gallery-tour-pill';
        link.href = tour.href;
        link.textContent = `${tour.title} →`;
        dialogTours.append(link);
      }
      dialogTours.hidden = false;
    } else {
      dialogTours.hidden = true;
    }
  }
}

function showCardLink(card) {
  syncCatalogueFilters({}, { hash: card.id });
  dialogCopied.hidden = true;
  dialogLink.hidden = true;
}

function openLightboxForCard(card, trigger, deck) {
  if (!dialog || !card) return;
  modalDeck = deck;
  opener = trigger;
  populateLightbox(card);
  if (typeof dialog.showModal === 'function' && !dialog.open) {
    dialog.showModal();
  }
  if (dialog.open) {
    syncLightboxButtons();
    showCardLink(card);
  }
}

function stepLightbox(delta) {
  if (modalDeck.length < 2) return;
  const index = modalDeck.indexOf(activeCard);
  const card = modalDeck[(index + delta + modalDeck.length) % modalDeck.length];
  populateLightbox(card);
  showCardLink(card);
}

grid.addEventListener('click', event => {
  const trigger = event.target.closest('[data-gallery-open]');
  if (trigger) openLightboxForCard(trigger.closest('[data-gallery-card]'), trigger, matches);
});

dialogPrev?.addEventListener('click', () => stepLightbox(-1));
dialogNext?.addEventListener('click', () => stepLightbox(1));
dialogRetry?.addEventListener('click', () => loadLightboxImage(activeCard, true));
dialogCopy?.addEventListener('click', async () => {
  const card = activeCard;
  if (!card) return;
  const url = new URL(gallery.dataset.galleryHome, location.origin);
  url.hash = card.id;
  try {
    await navigator.clipboard.writeText(url.href);
    if (dialog.open && activeCard === card) dialogCopied.hidden = false;
  } catch {
    if (!dialog.open || activeCard !== card) return;
    dialogLink.value = url.href;
    dialogLink.hidden = false;
    dialogLink.focus();
    dialogLink.select();
  }
});

dialogImg?.addEventListener('error', () => {
  if (!dialog.open) return;
  dialogImg.hidden = true;
  dialogError.hidden = false;
});

dialog?.addEventListener('keydown', event => {
  if (!dialog.open || event.target === dialogLink || event.defaultPrevented
    || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepLightbox(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepLightbox(1);
  }
});

dialog?.addEventListener('close', () => {
  if (dialog.open) return;
  dialog.returnValue = '';
  if (location.hash === '#' + activeCard?.id) syncCatalogueFilters({}, { hash: '' });
  activeCard = null;
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  else searchInput.focus({ preventScroll: true });
  opener = null;
});

// Fallback light-dismiss for browsers without native closedby="any" support (e.g. Safari)
if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype) && dialog) {
  const outside = (e, el) => {
    const r = el.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside;
  dialog.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0) pressedOutside = outside(e, dialog) ? e.pointerId : undefined;
  });
  dialog.addEventListener('pointerup', e => {
    if (pressedOutside !== e.pointerId) return;
    pressedOutside = undefined;
    if (outside(e, dialog)) dialog.close();
  });
  dialog.addEventListener('pointercancel', e => {
    if (pressedOutside === e.pointerId) pressedOutside = undefined;
  });
}

function readFilters() {
  const params = new URLSearchParams(location.search);
  const source = params.get('source');
  const category = params.get('type');
  activeSource = source === 'community' || sourceButtons.some(b => b.dataset.gallerySource === source) ? source : 'all';
  activeCategory = categoryButtons.some(b => b.dataset.galleryCategory === category) ? category : 'all';
  if (searchInput) searchInput.value = params.get('q') || '';
  updateGallery({ sync: false, followHash: true });
}
window.addEventListener('popstate', readFilters);
window.addEventListener('hashchange', readFilters);
readFilters();
