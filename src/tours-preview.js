import { syncCatalogueFilters } from './catalogue-filters.js';

const filterButtons = [...document.querySelectorAll('[data-tour-filter]')];
const tourCards = [...document.querySelectorAll('[data-tour-category]')];
const searchInput = document.querySelector('[data-tour-search]');
const emptyNotice = document.querySelector('[data-tour-empty]');

if (tourCards.length) {
  let activeCategory = 'all';
  const validCategories = new Set(filterButtons.map(btn => btn.dataset.tourFilter));

  const applyFilters = (sync = true) => {
    const query = (searchInput?.value || '').trim().toLowerCase();
    let visibleCount = 0;
    for (const card of tourCards) {
      const matchesCategory = activeCategory === 'all' || card.dataset.tourCategory === activeCategory;
      const matchesQuery = !query || card.textContent.toLowerCase().includes(query);
      const visible = matchesCategory && matchesQuery;
      card.hidden = !visible;
      if (visible) visibleCount++;
    }
    if (emptyNotice) emptyNotice.hidden = visibleCount > 0;
    if (sync) syncCatalogueFilters({
      category: activeCategory === 'all' ? '' : activeCategory,
      q: searchInput.value.trim(),
    });
  };

  const setCategory = (category, sync = true) => {
    activeCategory = validCategories.has(category) ? category : 'all';
    for (const btn of filterButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.tourFilter === activeCategory));
    }
    applyFilters(sync);
  };

  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      setCategory(button.dataset.tourFilter);
    });
  }

  if (searchInput) {
    const readFilters = () => {
      const params = new URLSearchParams(location.search);
      searchInput.value = params.get('q') || '';
      setCategory(params.get('category'), false);
    };
    searchInput.addEventListener('input', () => applyFilters());
    window.addEventListener('popstate', readFilters);
    readFilters();
  }

  // Hydrate heard-chapter progress badges from localStorage
  try {
    const raw = localStorage.getItem('wowcosmos-achievements-v1');
    const saved = raw ? JSON.parse(raw) : null;
    const stops = Array.isArray(saved?.audioTourStops) ? saved.audioTourStops : [];
    if (stops.length) {
      const counts = new Map();
      for (const entry of stops) {
        if (typeof entry !== 'string') continue;
        const slash = entry.indexOf('/');
        if (slash <= 0) continue;
        const tourId = entry.slice(0, slash);
        counts.set(tourId, (counts.get(tourId) || 0) + 1);
      }
      for (const card of tourCards) {
        const tourId = card.dataset.tourId;
        const total = Number(card.dataset.tourStops || 0);
        const heard = counts.get(tourId) || 0;
        const badge = card.querySelector('[data-tour-progress]');
        if (badge && heard > 0 && total > 0) {
          const clamped = Math.min(heard, total);
          badge.textContent = `${clamped}/${total} heard`;
          badge.classList.toggle('is-complete', clamped >= total);
          badge.hidden = false;
        }
      }
    }
  } catch { /* ignore storage errors */ }
}

const previewRoot = document.querySelector('[data-tour-preview]');
if (previewRoot) {
  const src = previewRoot.dataset.tourPreview;
  const tourId = previewRoot.dataset.tourId || '';
  const playBtn = previewRoot.querySelector('[data-preview-play]');
  const range = previewRoot.querySelector('[data-preview-range]');
  const timeEl = previewRoot.querySelector('[data-preview-time]');
  const statusEl = previewRoot.querySelector('[data-preview-status]');
  const playLabel = playBtn.getAttribute('aria-label');
  const audio = new Audio(src);
  audio.preload = 'metadata';
  let attempt = 0;
  let loadFailed = false;

  const fmt = seconds => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  };

  const syncButton = () => {
    const playing = !loadFailed && !audio.paused && !audio.ended;
    playBtn.setAttribute('aria-pressed', String(playing));
    playBtn.setAttribute('aria-label', playing ? playBtn.dataset.pauseLabel : playLabel);
    playBtn.innerHTML = playing
      ? '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="4.5" y="3.8" width="4" height="12.4" rx="1"/><rect x="11.5" y="3.8" width="4" height="12.4" rx="1"/></svg>'
      : '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>';
  };

  const syncTime = () => {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    range.disabled = loadFailed || duration <= 0;
    timeEl.textContent = `${fmt(audio.currentTime)} / ${fmt(duration)}`;
    if (duration > 0) range.value = String(Math.round((audio.currentTime / duration) * 1000));
  };

  function showPreviewError() {
    loadFailed = true;
    statusEl.textContent = statusEl.dataset.errorLabel;
    syncButton();
    syncTime();
  }

  playBtn.addEventListener('click', () => {
    const currentAttempt = ++attempt;
    if (audio.paused || audio.ended || loadFailed) {
      if (loadFailed) audio.load();
      loadFailed = false;
      statusEl.textContent = '';
      audio.play().catch(error => {
        if (currentAttempt === attempt && error.name !== 'AbortError') showPreviewError();
      });
    } else {
      audio.pause();
    }
  });

  range?.addEventListener('input', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = (Number(range.value) / 1000) * audio.duration;
      syncTime();
    }
  });

  audio.addEventListener('play', () => {
    syncButton();
    window.wowcosmosTrack?.('audio_preview_play', { tour_id: tourId });
  });
  audio.addEventListener('pause', syncButton);
  audio.addEventListener('ended', syncButton);
  audio.addEventListener('error', showPreviewError);
  audio.addEventListener('loadedmetadata', syncTime);
  audio.addEventListener('timeupdate', syncTime);
}

const PENDING_TOUR_KEY = 'wowcosmos-pending-tour';

document.addEventListener('click', event => {
  const link = event.target?.closest?.('a[href*="tour="]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  try {
    const url = new URL(link.href, location.href);
    const tourId = url.searchParams.get('tour');
    if (!tourId) return;
    const stopId = url.searchParams.get('stop') || null;
    const autoplay = url.searchParams.get('autoplay') !== '0';
    sessionStorage.setItem(PENDING_TOUR_KEY, JSON.stringify({
      tourId,
      stopId,
      autoplay,
      at: Date.now(),
    }));
  } catch { /* ignore storage/URL errors */ }
});
