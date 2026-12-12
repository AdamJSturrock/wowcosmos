import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';

const searchInput = document.querySelector('[data-gallery-search]');
const sourceButtons = Array.from(document.querySelectorAll('[data-gallery-source]'));
const categoryButtons = Array.from(document.querySelectorAll('[data-gallery-category]'));
const cards = Array.from(document.querySelectorAll('[data-gallery-card]'));
const toursById = new Map(JSON.parse(document.getElementById('gallery-tours-data')?.textContent || '[]'));
const countEl = document.querySelector('[data-gallery-count]');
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

let activeSource = 'all';
let activeCategory = 'all';
let activeCard;
let opener;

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

for (const card of cards) {
  const img = card.querySelector('.gallery-card-img');
  if (!img) continue;
  img.addEventListener('load', () => {
    delete card.dataset.imgError;
    delete img.dataset.retryCount;
  });
  img.addEventListener('error', () => {
    retryCardImage(card, img);
  });
  if (img.complete && img.naturalWidth === 0) {
    retryCardImage(card, img, true);
  }
}

function visibleCards() {
  return cards.filter(card => !card.hidden);
}

function applyFilters(query) {
  const terms = catalogueSearchText(query).split(/\s+/).filter(Boolean);
  let visible = 0;
  for (const card of cards) {
    const srcMatch = activeSource === 'all' || card.dataset.source === activeSource;
    const cat = card.dataset.category || '';
    const style = card.dataset.style || '';
    const catMatch = activeCategory === 'all'
      || cat === activeCategory
      || style === activeCategory;
    const searchMatch = terms.every(term => (card.dataset.search || '').includes(term));
    const show = srcMatch && catMatch && searchMatch;
    card.hidden = !show;
    if (show) {
      // Keep above-the-fold cards free of content-visibility: auto after filtering
      card.classList.toggle('gallery-card-deferred', visible >= 12);
      const img = card.querySelector('.gallery-card-img');
      if (img) {
        if (img.complete && img.naturalWidth === 0 && Number(img.dataset.retryCount || 0) < MAX_IMG_RETRIES) {
          retryCardImage(card, img, true);
        }
      }
      visible += 1;
    }
  }

  if (countEl) {
    countEl.textContent = countEl.dataset.countFormat.replace('{shown}', visible);
  }
  if (emptyEl) {
    emptyEl.hidden = visible > 0;
    if (visible === 0 && emptyCopyEl) {
      emptyCopyEl.textContent = activeSource === 'community' && !terms.length ? emptyCopyEl.dataset.community : emptyCopy;
    }
  }
  if (dialog?.open) {
    if (activeCard?.hidden) dialog.close();
    else syncLightboxButtons();
  }
}

function updateFilters({ sync = true } = {}) {
  for (const btn of sourceButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.gallerySource === activeSource));
  }
  for (const btn of categoryButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.galleryCategory === activeCategory));
  }
  const query = searchInput?.value.trim() || '';
  applyFilters(query);
  if (sync) syncCatalogueFilters({
    source: activeSource === 'all' ? '' : activeSource,
    type: activeCategory === 'all' ? '' : activeCategory,
    q: query,
  });
}

for (const btn of sourceButtons) {
  btn.addEventListener('click', () => {
    activeSource = btn.dataset.gallerySource;
    updateFilters();
  });
}

for (const btn of categoryButtons) {
  btn.addEventListener('click', () => {
    activeCategory = btn.dataset.galleryCategory;
    updateFilters();
  });
}

searchInput?.addEventListener('input', () => updateFilters());

resetBtn?.addEventListener('click', () => {
  activeSource = 'all';
  activeCategory = 'all';
  if (searchInput) searchInput.value = '';
  updateFilters();
  searchInput?.focus();
});

function syncLightboxButtons() {
  const hasOtherCards = visibleCards().length > 1;
  dialogPrev.disabled = dialogNext.disabled = !hasOtherCards;
}

function loadLightboxImage(card, retry = false) {
  if (!dialogImg || !card) return;
  const preview = card.querySelector('.gallery-card-img');
  const url = new URL(preview.currentSrc || preview.src);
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

function openLightboxForCard(card, trigger) {
  if (!dialog || !card) return;
  opener = trigger;
  populateLightbox(card);
  if (typeof dialog.showModal === 'function' && !dialog.open) {
    dialog.showModal();
    syncLightboxButtons();
  }
}

function stepLightbox(delta) {
  const shown = visibleCards();
  if (shown.length < 2) return;
  const index = shown.indexOf(activeCard);
  populateLightbox(shown[(index + delta + shown.length) % shown.length]);
}

for (const card of cards) {
  const trigger = card.querySelector('[data-gallery-open]');
  trigger?.addEventListener('click', () => openLightboxForCard(card, trigger));
}

dialogPrev?.addEventListener('click', () => stepLightbox(-1));
dialogNext?.addEventListener('click', () => stepLightbox(1));
dialogRetry?.addEventListener('click', () => loadLightboxImage(activeCard, true));
dialogImg?.addEventListener('error', () => {
  if (!dialog.open) return;
  dialogImg.hidden = true;
  dialogError.hidden = false;
});

dialog?.addEventListener('keydown', event => {
  if (!dialog.open || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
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
  activeCard = null;
  if (opener?.closest('[hidden]')) searchInput?.focus();
  else opener?.focus({ preventScroll: true });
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
  activeSource = sourceButtons.some(b => b.dataset.gallerySource === source) ? source : 'all';
  activeCategory = categoryButtons.some(b => b.dataset.galleryCategory === category) ? category : 'all';
  if (searchInput) searchInput.value = params.get('q') || '';
  updateFilters({ sync: false });
}
window.addEventListener('popstate', readFilters);
readFilters();
