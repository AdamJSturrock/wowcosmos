const filterButtons = [...document.querySelectorAll('[data-tour-filter]')];
const tourCards = [...document.querySelectorAll('[data-tour-category]')];

if (filterButtons.length && tourCards.length) {
  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      const selected = button.dataset.tourFilter;
      for (const btn of filterButtons) {
        btn.setAttribute('aria-pressed', String(btn === button));
      }
      for (const card of tourCards) {
        card.hidden = selected !== 'all' && card.dataset.tourCategory !== selected;
      }
    });
  }
}

const previewRoot = document.querySelector('[data-tour-preview]');
if (previewRoot) {
  const src = previewRoot.dataset.tourPreview;
  const playBtn = previewRoot.querySelector('[data-preview-play]');
  const range = previewRoot.querySelector('[data-preview-range]');
  const timeEl = previewRoot.querySelector('[data-preview-time]');
  const audio = new Audio(src);
  audio.preload = 'metadata';

  const fmt = seconds => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  };

  const syncButton = () => {
    const playing = !audio.paused && !audio.ended;
    playBtn.setAttribute('aria-pressed', String(playing));
    playBtn.setAttribute('aria-label', playing ? 'Pause chapter preview' : 'Play chapter preview');
    playBtn.innerHTML = playing
      ? '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="4.5" y="3.8" width="4" height="12.4" rx="1"/><rect x="11.5" y="3.8" width="4" height="12.4" rx="1"/></svg>'
      : '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>';
  };

  const syncTime = () => {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    timeEl.textContent = `${fmt(audio.currentTime)} / ${fmt(duration)}`;
    if (duration > 0) range.value = String(Math.round((audio.currentTime / duration) * 1000));
  };

  playBtn?.addEventListener('click', () => {
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  });

  range?.addEventListener('input', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = (Number(range.value) / 1000) * audio.duration;
      syncTime();
    }
  });

  audio.addEventListener('play', syncButton);
  audio.addEventListener('pause', syncButton);
  audio.addEventListener('ended', syncButton);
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
