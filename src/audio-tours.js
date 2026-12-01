import { audioTours, audioTourVoice } from './audio-tours-data.js';
import { escape } from './cartography.js';

export function captionSegments(text) {
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [text];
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

export function createAudioTours({ panel, openButtons = [], beacon, mapShell, navigateStop, onPlayingChange, onStopHeard, isStopHeard }) {
  const audio = new Audio();
  audio.preload = 'metadata';

  let open = false;
  let activeTour = null;
  let stopIndex = 0;
  let segments = [];
  let autoAdvance = true;
  let scrubbing = false;
  let statusMessage = '';

  const pickerView = panel.querySelector('.audio-tours-picker');
  const playerView = panel.querySelector('.audio-tours-player');
  const tourList = panel.querySelector('.audio-tours-list');
  const voiceCredit = panel.querySelector('.audio-tours-voice');
  const titleEl = panel.querySelector('.audio-tour-title');
  const progressLabel = panel.querySelector('.audio-tour-progress');
  const stopTitleEl = panel.querySelector('.audio-tour-stop-title');
  const stopPlaceEl = panel.querySelector('.audio-tour-stop-place');
  const stopsStrip = panel.querySelector('.audio-tour-stops');
  const captionsEl = panel.querySelector('.audio-tour-captions');
  const prevBtn = panel.querySelector('[data-audio-tour="prev"]');
  const playBtn = panel.querySelector('[data-audio-tour="play"]');
  const nextBtn = panel.querySelector('[data-audio-tour="next"]');
  const scrubber = panel.querySelector('.audio-tour-scrubber');
  const currentTimeEl = panel.querySelector('.audio-tour-current');
  const durationEl = panel.querySelector('.audio-tour-duration');
  const autoAdvanceInput = panel.querySelector('.audio-tour-auto input');
  const statusEl = panel.querySelector('.audio-tour-status');

  if (voiceCredit) voiceCredit.textContent = `Narrated by ${audioTourVoice.name.split(' - ')[0]}`;

  tourList.innerHTML = audioTours.map(tour => `
    <li class="audio-tour-card">
      <div class="audio-tour-card-head">
        <span class="audio-tour-region">${escape(tour.regionLabel)}</span>
        <span class="audio-tour-meta">${escape(tour.durationLabel)}</span>
      </div>
      <h3>${escape(tour.title)}</h3>
      <p>${escape(tour.summary)}</p>
      <button type="button" class="audio-tour-start" data-start-tour="${escape(tour.id)}">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4.5 2.75 13 8l-8.5 5.25Z"/></svg>
        Start tour
      </button>
    </li>
  `).join('');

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

  function updatePlayState() {
    const playing = !audio.paused && !audio.ended;
    playBtn.textContent = playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', String(playing));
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
    if (!activeTour || !stop) {
      updateBeacon();
      return;
    }

    titleEl.textContent = activeTour.title;
    progressLabel.textContent = `Stop ${stopIndex + 1} of ${activeTour.stops.length}`;
    stopPlaceEl.textContent = stop.placeName;
    stopTitleEl.textContent = stop.title;
    prevBtn.disabled = stopIndex <= 0;
    nextBtn.disabled = stopIndex >= activeTour.stops.length - 1;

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

    segments = captionSegments(stop.narration);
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
    const stop = currentStop();
    statusMessage = '';
    navigateStop?.(stop);
    audio.pause();
    audio.src = stop.audio;
    audio.currentTime = 0;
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

  function startTour(tourId) {
    const tour = audioTours.find(item => item.id === tourId);
    if (!tour) return;
    activeTour = tour;
    setOpen(true);
    loadStop(0, { autoplay: true });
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
    else if (action === 'back') {
      audio.pause();
      activeTour = null;
      renderPlayer();
      updatePlayState();
    } else if (action === 'prev' && stopIndex > 0) {
      loadStop(stopIndex - 1, { autoplay: true });
    } else if (action === 'next' && activeTour && stopIndex < activeTour.stops.length - 1) {
      loadStop(stopIndex + 1, { autoplay: true });
    } else if (action === 'play') {
      if (audio.paused || audio.ended) {
        if (audio.ended) audio.currentTime = 0;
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
      if (ratio >= 0.35 || audio.currentTime >= 5) markCurrentStopHeard();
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
