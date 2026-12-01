import { audioTourCategories, audioTours, voiceForTour } from './audio-tours-data.js';
import { audioTourTimings } from './audio-tours-timings.js';
import { escape } from './cartography.js';

const RESUME_KEY = 'wowcosmos-audio-resume-v1';
const SPEED_OPTIONS = [1, 1.25, 1.5];

export function captionSegments(text, timingKey = null) {
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [text];
  const exact = timingKey ? audioTourTimings[timingKey]?.ranges : null;
  if (Array.isArray(exact) && exact.length === sentences.length) {
    return sentences.map((sentence, idx) => ({
      text: sentence,
      start: exact[idx][0],
      end: exact[idx][1],
    }));
  }
  const total = sentences.reduce((sum, s) => sum + s.length, 0) || 1;
  let cursor = 0;
  return sentences.map(sentence => {
    const start = cursor / total;
    cursor += sentence.length;
    const end = cursor / total;
    return { text: sentence, start, end };
  });
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function loadResumeMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(RESUME_KEY));
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function saveResumeMap(map) {
  try {
    localStorage.setItem(RESUME_KEY, JSON.stringify(map));
  } catch {
    /* Keep session playable without storage. */
  }
}

export function createAudioTours({ panel, openButtons = [], beacon, mapShell, navigateStop, onPlayingChange, onStopHeard, isStopHeard }) {
  const audio = new Audio();
  audio.preload = 'metadata';

  let open = false;
  let activeCategory = 'all';
  let activeTour = null;
  let detailsExpanded = false;
  let stopIndex = 0;
  let segments = [];
  let autoAdvance = true;
  let scrubbing = false;
  let speedIndex = 0;
  let statusMessage = '';
  const resumeMap = loadResumeMap();

  const pickerView = panel.querySelector('.audio-tours-picker');
  const playerView = panel.querySelector('.audio-tours-player');
  const tabsEl = panel.querySelector('.audio-tours-tabs');
  const tourList = panel.querySelector('.audio-tours-list');
  const voiceCredit = panel.querySelector('.audio-tours-voice');
  const titleEl = panel.querySelector('.audio-tour-title');
  const narratorEl = panel.querySelector('.audio-tour-narrator');
  const progressLabel = panel.querySelector('.audio-tour-progress');
  const stopEraEl = panel.querySelector('.audio-tour-stop-era');
  const stopTitleEl = panel.querySelector('.audio-tour-stop-title');
  const stopPlaceEl = panel.querySelector('.audio-tour-stop-place');
  const stopsStrip = panel.querySelector('.audio-tour-stops');
  const captionsEl = panel.querySelector('.audio-tour-captions');
  const prevBtn = panel.querySelector('[data-audio-tour="prev"]');
  const playBtn = panel.querySelector('[data-audio-tour="play"]');
  const nextBtn = panel.querySelector('[data-audio-tour="next"]');
  const speedBtn = panel.querySelector('[data-audio-tour="speed"]');
  const expandBtn = panel.querySelector('[data-audio-tour="toggle-details"]');
  const detailsEl = panel.querySelector('.audio-tour-details');
  const scrubber = panel.querySelector('.audio-tour-scrubber');
  const currentTimeEl = panel.querySelector('.audio-tour-current');
  const durationEl = panel.querySelector('.audio-tour-duration');
  const autoAdvanceInput = panel.querySelector('.audio-tour-auto input');
  const statusEl = panel.querySelector('.audio-tour-status');

  if (voiceCredit) {
    voiceCredit.textContent = `${audioTours.length} narrated tours · Character Sagas & World Chronicles`;
  }

  function tourProgress(tour) {
    const heard = tour.stops.reduce((sum, s) => sum + (isStopHeard?.(tour.id, s.id) ? 1 : 0), 0);
    return { heard, total: tour.stops.length, complete: heard >= tour.stops.length };
  }

  function renderTabs() {
    if (!tabsEl) return;
    tabsEl.innerHTML = audioTourCategories.map(cat => {
      const count = cat.id === 'all'
        ? audioTours.length
        : audioTours.filter(t => t.category === cat.id).length;
      const selected = activeCategory === cat.id;
      return `
        <button type="button" role="tab" class="audio-tours-tab"
          data-audio-category="${escape(cat.id)}"
          aria-selected="${selected ? 'true' : 'false'}">
          ${escape(cat.label)} <span>${count}</span>
        </button>
      `;
    }).join('');
  }

  function renderPicker() {
    renderTabs();
    const visible = activeCategory === 'all'
      ? audioTours
      : audioTours.filter(t => t.category === activeCategory);

    tourList.innerHTML = visible.map(tour => {
      const voice = voiceForTour(tour);
      const prog = tourProgress(tour);
      const savedIdx = Number.isInteger(resumeMap[tour.id]) ? resumeMap[tour.id] : 0;
      const isSaga = tour.category === 'character-saga';
      const ctaLabel = prog.complete
        ? 'Replay tour'
        : savedIdx > 0 && savedIdx < tour.stops.length
          ? `Resume ${isSaga ? 'ch.' : 'stop'} ${savedIdx + 1}`
          : isSaga ? 'Start saga' : 'Start tour';

      return `
        <li class="audio-tour-card${prog.complete ? ' is-complete' : ''}">
          <div class="audio-tour-card-head">
            <span class="audio-tour-kind">${isSaga ? 'Character Saga' : 'World Chronicle'}</span>
            <span class="audio-tour-meta">${escape(tour.durationLabel)}</span>
          </div>
          <h3>${escape(tour.title)}</h3>
          <p class="audio-tour-card-region">${escape(tour.regionLabel)}</p>
          <p>${escape(tour.summary)}</p>
          <div class="audio-tour-card-foot">
            <button type="button" class="audio-tour-start" data-start-tour="${escape(tour.id)}">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4.5 2.75 13 8l-8.5 5.25Z"/></svg>
              ${escape(ctaLabel)}
            </button>
            <div class="audio-tour-card-badges">
              <span class="audio-tour-narrator-pill">${escape(voice.shortName)}${voice.accent?.includes('Scottish') ? ' · Scottish' : ''}</span>
              <span class="audio-tour-progress-pill${prog.complete ? ' is-complete' : ''}">
                ${prog.complete ? '✓ Complete' : `${prog.heard} / ${prog.total} heard`}
              </span>
            </div>
          </div>
        </li>
      `;
    }).join('');
  }

  renderPicker();

  function currentStop() {
    return activeTour?.stops?.[stopIndex] || null;
  }

  function updateBeacon() {
    const stop = currentStop();
    const visible = Boolean(open && stop);
    if (beacon) {
      beacon.hidden = !visible;
      if (visible) {
        beacon.querySelector('.audio-tour-beacon-step').textContent = `${stopIndex + 1} / ${activeTour.stops.length}`;
        beacon.querySelector('.audio-tour-beacon-place').textContent = stop.placeName;
        beacon.querySelector('.audio-tour-beacon-title').textContent = stop.title;
        beacon.dataset.playing = String(!audio.paused && !audio.ended);
      }
    }
    if (mapShell) {
      if (visible) mapShell.dataset.audioTour = audio.paused ? 'paused' : 'playing';
      else delete mapShell.dataset.audioTour;
    }
  }

  function updateDetailsState() {
    if (!activeTour) {
      panel.dataset.mode = 'picker';
      return;
    }
    panel.dataset.mode = detailsExpanded ? 'expanded' : 'minified';
    if (playerView) playerView.dataset.expanded = String(detailsExpanded);
    if (detailsEl) detailsEl.hidden = !detailsExpanded;
    if (expandBtn) {
      expandBtn.setAttribute('aria-expanded', String(detailsExpanded));
      expandBtn.title = detailsExpanded ? 'Hide script & chapters' : 'Show script & chapters';
      const label = expandBtn.querySelector('span');
      if (label) label.textContent = detailsExpanded ? 'Hide' : 'Script';
    }
  }

  function updatePlayState() {
    const playing = !audio.paused && !audio.ended;
    playBtn.dataset.playing = String(playing);
    playBtn.setAttribute('aria-pressed', String(playing));
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    playBtn.title = playing ? 'Pause' : 'Play';
    for (const btn of openButtons) btn.setAttribute('aria-expanded', String(open));
    updateBeacon();
    onPlayingChange?.(playing);
  }

  function updateCaptionsAndScrubber() {
    const duration = audio.duration;
    const current = audio.currentTime;
    const ratio = Number.isFinite(duration) && duration > 0 ? Math.min(1, Math.max(0, current / duration)) : 0;

    if (!scrubbing) {
      scrubber.value = String(Math.round(ratio * 1000));
    }
    currentTimeEl.textContent = formatTime(current);
    durationEl.textContent = Number.isFinite(duration) ? formatTime(duration) : '0:00';

    const spans = captionsEl.querySelectorAll('[data-segment]');
    spans.forEach((span, idx) => {
      const seg = segments[idx];
      if (!seg) return;
      const isCurrent = ratio >= seg.start && (ratio < seg.end || (idx === segments.length - 1 && ratio <= 1));
      const isSpoken = ratio >= seg.end && !isCurrent;
      span.classList.toggle('is-active', isCurrent && (current > 0 || !audio.paused));
      span.classList.toggle('is-spoken', isSpoken);
    });
  }

  function renderPlayer() {
    const stop = currentStop();
    pickerView.hidden = Boolean(activeTour);
    playerView.hidden = !activeTour;
    updateDetailsState();
    if (!activeTour || !stop) {
      renderPicker();
      updateBeacon();
      return;
    }

    const voice = voiceForTour(activeTour);
    const unitLabel = activeTour.category === 'character-saga' ? 'Chapter' : 'Stop';
    titleEl.textContent = activeTour.title;
    if (narratorEl) {
      narratorEl.textContent = `Narrated by ${voice.shortName} · ${voice.accent}`;
    }
    progressLabel.textContent = `${unitLabel} ${stopIndex + 1} of ${activeTour.stops.length}`;
    if (stopEraEl) {
      stopEraEl.textContent = stop.eraLabel || '';
      stopEraEl.hidden = !stop.eraLabel;
    }
    stopPlaceEl.textContent = stop.placeName;
    stopTitleEl.textContent = stop.title;
    prevBtn.disabled = stopIndex <= 0;
    nextBtn.disabled = stopIndex >= activeTour.stops.length - 1;
    if (speedBtn) speedBtn.textContent = `${SPEED_OPTIONS[speedIndex]}×`;

    stopsStrip.innerHTML = activeTour.stops.map((item, idx) => {
      const heard = Boolean(isStopHeard?.(activeTour.id, item.id));
      return `
      <button type="button" class="audio-tour-step${heard ? ' is-heard' : ''}" data-stop-index="${idx}"
        aria-current="${idx === stopIndex ? 'step' : 'false'}">
        <span>${heard ? '✓' : idx + 1}</span>
        <span>${escape(item.placeName)}</span>
      </button>
    `;
    }).join('');

    segments = captionSegments(stop.narration, `${activeTour.id}/${stop.id}`);
    captionsEl.innerHTML = segments.map((seg, idx) =>
      `<button type="button" class="audio-caption-segment" data-segment="${idx}">${escape(seg.text)}</button>`
    ).join(' ');

    statusEl.textContent = statusMessage;
    updateCaptionsAndScrubber();
    updatePlayState();
  }

  function loadStop(index, { autoplay = true } = {}) {
    if (!activeTour) return;
    stopIndex = Math.max(0, Math.min(activeTour.stops.length - 1, index));
    resumeMap[activeTour.id] = stopIndex;
    saveResumeMap(resumeMap);
    const stop = currentStop();
    statusMessage = '';
    navigateStop?.(stop, activeTour);
    audio.pause();
    audio.src = stop.audio;
    audio.currentTime = 0;
    audio.playbackRate = SPEED_OPTIONS[speedIndex];
    scrubber.value = '0';
    renderPlayer();
    if (autoplay) {
      audio.play().catch(error => {
        if (error.name === 'AbortError') return;
        statusMessage = 'Click Play to start narration.';
        statusEl.textContent = statusMessage;
        updatePlayState();
      });
    }
  }

  function startTour(tourId, stopId = null) {
    const tour = audioTours.find(item => item.id === tourId);
    if (!tour) return;
    activeTour = tour;
    detailsExpanded = false;
    setOpen(true);
    let targetIndex = 0;
    if (stopId) {
      const found = tour.stops.findIndex(s => s.id === stopId);
      if (found >= 0) targetIndex = found;
    } else if (Number.isInteger(resumeMap[tour.id]) && resumeMap[tour.id] < tour.stops.length) {
      const prog = tourProgress(tour);
      targetIndex = prog.complete ? 0 : resumeMap[tour.id];
    }
    loadStop(targetIndex, { autoplay: true });
  }

  function setOpen(next) {
    open = next;
    panel.hidden = !open;
    for (const btn of openButtons) btn.setAttribute('aria-expanded', String(open));
    if (!open) {
      audio.pause();
      onPlayingChange?.(false);
    }
    updateBeacon();
  }

  function stop() {
    audio.pause();
    activeTour = null;
    stopIndex = 0;
    setOpen(false);
  }

  panel.addEventListener('click', event => {
    const tabBtn = event.target.closest('[data-audio-category]');
    if (tabBtn) {
      activeCategory = tabBtn.dataset.audioCategory;
      renderPicker();
      return;
    }
    const startBtn = event.target.closest('[data-start-tour]');
    if (startBtn) {
      startTour(startBtn.dataset.startTour);
      return;
    }
    const stepBtn = event.target.closest('[data-stop-index]');
    if (stepBtn) {
      loadStop(Number(stepBtn.dataset.stopIndex), { autoplay: true });
      return;
    }
    const segBtn = event.target.closest('[data-segment]');
    if (segBtn && Number.isFinite(audio.duration) && audio.duration > 0) {
      const seg = segments[Number(segBtn.dataset.segment)];
      if (seg) {
        audio.currentTime = seg.start * audio.duration;
        updateCaptionsAndScrubber();
        if (audio.paused) audio.play().catch(() => {});
      }
      return;
    }
    const action = event.target.closest('[data-audio-tour]')?.dataset.audioTour;
    if (action === 'close') setOpen(false);
    else if (action === 'toggle-details') {
      detailsExpanded = !detailsExpanded;
      updateDetailsState();
    } else if (action === 'back') {
      audio.pause();
      activeTour = null;
      renderPlayer();
      updatePlayState();
    } else if (action === 'prev' && stopIndex > 0) {
      loadStop(stopIndex - 1, { autoplay: true });
    } else if (action === 'next' && activeTour && stopIndex < activeTour.stops.length - 1) {
      loadStop(stopIndex + 1, { autoplay: true });
    } else if (action === 'speed') {
      speedIndex = (speedIndex + 1) % SPEED_OPTIONS.length;
      audio.playbackRate = SPEED_OPTIONS[speedIndex];
      if (speedBtn) speedBtn.textContent = `${SPEED_OPTIONS[speedIndex]}×`;
    } else if (action === 'play') {
      if (audio.paused || audio.ended) {
        if (audio.ended) audio.currentTime = 0;
        audio.playbackRate = SPEED_OPTIONS[speedIndex];
        statusMessage = '';
        statusEl.textContent = '';
        audio.play().catch(() => {
          statusMessage = 'Could not play narration audio.';
          statusEl.textContent = statusMessage;
        });
      } else {
        audio.pause();
      }
    }
  });

  scrubber.addEventListener('pointerdown', () => { scrubbing = true; });
  scrubber.addEventListener('input', () => {
    scrubbing = true;
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const targetTime = (Number(scrubber.value) / 1000) * audio.duration;
      currentTimeEl.textContent = formatTime(targetTime);
    }
  });
  scrubber.addEventListener('change', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = (Number(scrubber.value) / 1000) * audio.duration;
    }
    scrubbing = false;
    updateCaptionsAndScrubber();
  });

  autoAdvanceInput?.addEventListener('change', () => {
    autoAdvance = autoAdvanceInput.checked;
  });

  for (const eventName of ['play', 'pause']) {
    audio.addEventListener(eventName, updatePlayState);
  }
  function markCurrentStopHeard() {
    const stop = currentStop();
    if (!activeTour || !stop || !onStopHeard) return;
    if (isStopHeard?.(activeTour.id, stop.id)) return;
    onStopHeard(activeTour.id, stop.id);
    const stepBtn = stopsStrip.querySelector(`[data-stop-index="${stopIndex}"]`);
    if (stepBtn) {
      stepBtn.classList.add('is-heard');
      const badge = stepBtn.querySelector('span');
      if (badge) badge.textContent = '✓';
    }
  }

  audio.addEventListener('loadedmetadata', updateCaptionsAndScrubber);
  audio.addEventListener('timeupdate', () => {
    updateCaptionsAndScrubber();
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const ratio = audio.currentTime / audio.duration;
      if (ratio >= 0.65 || audio.currentTime >= 25) markCurrentStopHeard();
    }
  });
  audio.addEventListener('ended', () => {
    markCurrentStopHeard();
    if (autoAdvance && activeTour && stopIndex < activeTour.stops.length - 1) {
      loadStop(stopIndex + 1, { autoplay: true });
    } else {
      updateCaptionsAndScrubber();
      updatePlayState();
    }
  });
  audio.addEventListener('error', () => {
    statusMessage = 'Unable to load audio for this stop.';
    statusEl.textContent = statusMessage;
    updatePlayState();
  });

  for (const button of openButtons) {
    button.addEventListener('click', () => {
      setOpen(!open);
      if (open) renderPlayer();
    });
  }

  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      setOpen(false);
    }
  });

  return {
    open: () => { setOpen(true); renderPlayer(); },
    close: () => setOpen(false),
    stop,
    startTour,
    get isOpen() { return open; },
    get isPlaying() { return !audio.paused && !audio.ended; },
  };
}
