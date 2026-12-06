const searchInput = document.querySelector('[data-gallery-search]');
const sourceButtons = Array.from(document.querySelectorAll('[data-gallery-source]'));
const categoryButtons = Array.from(document.querySelectorAll('[data-gallery-category]'));
const cards = Array.from(document.querySelectorAll('[data-gallery-card]'));
const countEl = document.querySelector('[data-gallery-count]');
const emptyEl = document.querySelector('[data-gallery-empty]');
const emptyCopyEl = document.querySelector('[data-gallery-empty-copy]');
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

let activeSource = 'all';
let activeCategory = 'all';
let activeQuery = '';
let activeCardIndex = -1;

const MAX_IMG_RETRIES = 2;

function retryCardImage(card, img, immediate = false) {
  if (!card || !img) return;
  const baseSrc = card.dataset.src || img.getAttribute('src') || '';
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

function applyFilters() {
  const q = activeQuery.trim().toLowerCase();
  let visible = 0;
  for (const card of cards) {
    const srcMatch = activeSource === 'all' || card.dataset.source === activeSource;
    const cat = card.dataset.category || '';
    const style = card.dataset.style || '';
    const catMatch = activeCategory === 'all'
      || cat === activeCategory
      || style === activeCategory;
    const searchMatch = !q || (card.dataset.search || '').includes(q);
    const show = srcMatch && catMatch && searchMatch;
    card.hidden = !show;
    if (show) {
      // Keep above-the-fold cards free of content-visibility: auto after filtering
      card.classList.toggle('gallery-card-deferred', visible >= 12);
      const img = card.querySelector('.gallery-card-img');
      if (img) {
        if (visible < 8 && img.loading === 'lazy') {
          img.loading = 'eager';
        }
        if (img.complete && img.naturalWidth === 0 && Number(img.dataset.retryCount || 0) < MAX_IMG_RETRIES) {
          retryCardImage(card, img, true);
        }
      }
      visible += 1;
    }
  }

  if (countEl) {
    countEl.textContent = `${visible} of ${cards.length} artworks`;
  }
  if (emptyEl) {
    emptyEl.hidden = visible > 0;
    if (visible === 0 && emptyCopyEl) {
      emptyCopyEl.textContent = activeSource === 'community' && !q
        ? 'No community or fan artworks have been added yet. Every submitted piece will be displayed with full artist attribution and a direct portfolio link.'
        : 'Try clearing your search query or switching source and category filters.';
    }
  }
}

function setSource(nextSource) {
  activeSource = nextSource;
  for (const btn of sourceButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.gallerySource === activeSource));
  }
  applyFilters();
}

function setCategory(nextCategory) {
  activeCategory = nextCategory;
  for (const btn of categoryButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.galleryCategory === activeCategory));
  }
  applyFilters();
}

for (const btn of sourceButtons) {
  btn.addEventListener('click', () => setSource(btn.dataset.gallerySource || 'all'));
}

for (const btn of categoryButtons) {
  btn.addEventListener('click', () => setCategory(btn.dataset.galleryCategory || 'all'));
}

searchInput?.addEventListener('input', () => {
  activeQuery = searchInput.value || '';
  applyFilters();
});

resetBtn?.addEventListener('click', () => {
  activeQuery = '';
  if (searchInput) searchInput.value = '';
  setSource('all');
  setCategory('all');
});

function populateLightbox(card) {
  if (!dialog || !card) return;
  const src = card.dataset.src || '';
  const title = card.dataset.title || '';
  const sourceType = card.dataset.source || 'official';
  const sourceLabel = card.dataset.sourceLabel || '';
  const credit = card.dataset.credit || '';
  const sourceUrl = card.dataset.sourceUrl || '';
  const toursJson = card.dataset.tours || '[]';

  if (dialogTitle) dialogTitle.textContent = title;
  if (dialogImg) {
    dialogImg.src = src;
    dialogImg.alt = title;
  }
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
      dialogSourceLink.textContent = 'Original source ↗';
      dialogSourceLink.hidden = false;
    } else {
      dialogSourceLink.removeAttribute('href');
      dialogSourceLink.hidden = true;
    }
  }
  if (dialogTours) {
    dialogTours.innerHTML = '';
    let tours = [];
    try {
      tours = JSON.parse(toursJson);
    } catch {
      tours = [];
    }
    if (tours.length) {
      const label = document.createElement('span');
      label.className = 'gallery-lightbox-tours-label';
      label.textContent = 'Featured in:';
      dialogTours.append(label);
      for (const tour of tours.slice(0, 6)) {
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

function openLightboxForCard(card) {
  if (!dialog || !card) return;
  const shown = visibleCards();
  activeCardIndex = shown.indexOf(card);
  populateLightbox(card);
  if (typeof dialog.showModal === 'function' && !dialog.open) {
    dialog.showModal();
  }
}

function stepLightbox(delta) {
  const shown = visibleCards();
  if (!shown.length) return;
  activeCardIndex = (activeCardIndex + delta + shown.length) % shown.length;
  populateLightbox(shown[activeCardIndex]);
}

for (const card of cards) {
  const trigger = card.querySelector('[data-gallery-open]');
  trigger?.addEventListener('click', () => openLightboxForCard(card));
}

dialogPrev?.addEventListener('click', () => stepLightbox(-1));
dialogNext?.addEventListener('click', () => stepLightbox(1));

dialog?.addEventListener('keydown', event => {
  if (!dialog.open) return;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepLightbox(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepLightbox(1);
  }
});

dialog?.addEventListener('close', () => {
  dialog.returnValue = '';
});

// Fallback light-dismiss for browsers without native closedby="any" support (e.g. Safari)
if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype) && dialog) {
  const outside = (e, el) => {
    const r = el.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', e => {
    pressedOutside = outside(e, dialog);
  });
  dialog.addEventListener('pointerup', e => {
    if (pressedOutside && outside(e, dialog)) dialog.close();
  });
}

// Read URL query params (?source=wowcosmos&q=arthas) for shareable gallery filters
const params = new URLSearchParams(window.location.search);
const initSource = params.get('source');
const initCategory = params.get('type');
const initQuery = params.get('q');
if (initSource && sourceButtons.some(b => b.dataset.gallerySource === initSource)) {
  activeSource = initSource;
  for (const btn of sourceButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.gallerySource === activeSource));
  }
}
if (initCategory && categoryButtons.some(b => b.dataset.galleryCategory === initCategory)) {
  activeCategory = initCategory;
  for (const btn of categoryButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.galleryCategory === activeCategory));
  }
}
if (initQuery) {
  activeQuery = initQuery;
  if (searchInput) searchInput.value = initQuery;
}
applyFilters();
