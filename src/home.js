const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const MOTION_KEY = 'wowcosmos-home-motion-paused';

if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
}

// ── Responsive Mobile Popover Navigation ────────────────────────────────────
const navMenu = document.getElementById('home-nav-menu');
const navToggle = document.querySelector('.home-menu-toggle');
if (navMenu && navToggle) {
  const wideNav = matchMedia('(min-width: 860px)');
  const syncNavMode = () => {
    if (wideNav.matches) {
      navMenu.removeAttribute('popover');
      navToggle.setAttribute('aria-expanded', 'false');
    } else {
      navMenu.setAttribute('popover', 'auto');
      navToggle.setAttribute('aria-expanded', navMenu.matches(':popover-open') ? 'true' : 'false');
    }
  };
  syncNavMode();
  wideNav.addEventListener('change', syncNavMode);
  navMenu.addEventListener('toggle', (event) => {
    navToggle.setAttribute('aria-expanded', event.newState === 'open' ? 'true' : 'false');
  });
}

// ── Language Switcher Dismissal (click-outside & Escape) ────────────────────
const langSwitcher = document.querySelector('[data-lang-switcher]');
if (langSwitcher) {
  document.addEventListener('click', (event) => {
    if (langSwitcher.open && !langSwitcher.contains(event.target)) {
      langSwitcher.open = false;
    }
  });
  langSwitcher.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && langSwitcher.open) {
      langSwitcher.open = false;
      langSwitcher.querySelector('summary')?.focus();
    }
  });
}

function isMotionPaused() {
  return reducedMotion.matches || root.dataset.motionPaused === 'true';
}

// ── Ambient Motion Pause Control (WCAG 2.2.2) + World Card Video Loops ────
const cardVideos = [...document.querySelectorAll('[data-card-video]')];
let videosActivated = false;

const startCardVideos = () => {
  if (isMotionPaused()) return;
  videosActivated = true;
  for (const video of cardVideos) {
    if (video.preload === 'none') video.preload = 'metadata';
    video.play().catch(() => {});
  }
};

const scheduleCardVideos = () => {
  if (videosActivated || isMotionPaused() || !cardVideos.length) return;
  const runWhenIdle = () => {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => startCardVideos(), { timeout: 1500 });
    } else {
      setTimeout(() => startCardVideos(), 250);
    }
  };
  if (document.readyState === 'complete') {
    runWhenIdle();
  } else {
    window.addEventListener('load', runWhenIdle, { once: true });
  }
};

const syncCardVideos = (paused, immediate = false) => {
  for (const video of cardVideos) {
    if (paused) {
      video.pause();
    } else if (immediate || videosActivated) {
      videosActivated = true;
      if (video.preload === 'none') video.preload = 'metadata';
      video.play().catch(() => {});
    }
  }
  if (!paused && !immediate && !videosActivated) {
    scheduleCardVideos();
  }
};
for (const video of cardVideos) {
  const reveal = () => video.classList.add('is-ready');
  if (video.readyState >= 2) reveal();
  else video.addEventListener('loadeddata', reveal, { once: true });
}

const motionToggle = document.querySelector('[data-motion-toggle]');
if (motionToggle) {
  const labelEl = motionToggle.querySelector('[data-motion-label]');
  const pauseText = motionToggle.dataset.pauseLabel || 'Pause motion';
  const resumeText = motionToggle.dataset.resumeLabel || 'Resume motion';

  const applyPaused = (paused, immediate = false) => {
    if (paused) root.dataset.motionPaused = 'true';
    else delete root.dataset.motionPaused;
    motionToggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
    if (labelEl) labelEl.textContent = paused ? resumeText : pauseText;
    syncCardVideos(paused, immediate);
    try { sessionStorage.setItem(MOTION_KEY, paused ? '1' : '0'); } catch {}
  };

  let initialPaused = false;
  try { initialPaused = sessionStorage.getItem(MOTION_KEY) === '1'; } catch {}
  if (reducedMotion.matches) initialPaused = true;
  applyPaused(initialPaused, false);

  motionToggle.addEventListener('click', () => {
    applyPaused(root.dataset.motionPaused !== 'true', true);
  });
} else {
  scheduleCardVideos();
}

// ── 3D Perspective Tilt & Specular Sheen for World Cards ───────────────────
const worldCards = [...document.querySelectorAll('.world-card')];
if (finePointer.matches && worldCards.length) {
  for (const card of worldCards) {
    let frame = 0;
    let targetX = 50;
    let targetY = 30;
    let rotX = 0;
    let rotY = 0;

    const commit = () => {
      frame = 0;
      card.style.setProperty('--mx', `${targetX.toFixed(1)}%`);
      card.style.setProperty('--my', `${targetY.toFixed(1)}%`);
      card.style.setProperty('--rx', `${rotX.toFixed(2)}deg`);
      card.style.setProperty('--ry', `${rotY.toFixed(2)}deg`);
    };

    card.addEventListener('pointermove', (event) => {
      if (isMotionPaused()) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      targetX = px * 100;
      targetY = py * 100;
      rotY = (px - 0.5) * 9;
      rotX = (0.5 - py) * 7;
      if (!frame) frame = requestAnimationFrame(commit);
    });

    card.addEventListener('pointerleave', () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    });
  }
}

// ── Scroll-Reveal Fallback for Browsers Without CSS View Timelines ─────────
const supportsViewTimeline = typeof CSS !== 'undefined' &&
  CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

if (!supportsViewTimeline && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const revealItems = [...document.querySelectorAll('.reveal-item')];
  if (revealItems.length && 'IntersectionObserver' in window) {
    for (const item of revealItems) item.dataset.reveal = 'pending';
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.dataset.reveal = 'visible';
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    for (const item of revealItems) observer.observe(item);
  }
}

// ── Interactive Audio Tour Preview Player & Art Switcher ───────────────────
const tourHud = document.querySelector('[data-tour-hud]');
const tourPills = [...document.querySelectorAll('[data-tour-preview]')];
const tourTitle = document.querySelector('[data-tour-title]');
const tourMeta = document.querySelector('[data-tour-meta]');
const tourArt = document.querySelector('[data-tour-art]');
const tourLink = document.querySelector('[data-tour-link]');
const tourPlayBtn = document.querySelector('[data-tour-play]');
const tourAudio = document.querySelector('[data-tour-audio]');
const tourFill = document.querySelector('[data-tour-progress-fill]');
const tourTrack = document.querySelector('[data-tour-progress-track]');
const tourTime = document.querySelector('[data-tour-time]');

function formatClock(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

if (tourHud && tourPills.length && tourTitle && tourMeta && tourPlayBtn && tourAudio) {
  const playIcon = '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>';
  const pauseIcon = '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>';

  const syncPlayState = (playing) => {
    tourHud.dataset.playing = playing ? 'true' : 'false';
    tourPlayBtn.innerHTML = playing ? pauseIcon : playIcon;
    tourPlayBtn.setAttribute('aria-label', playing ? 'Pause audio preview' : 'Play audio preview');
  };

  const selectTour = (pill, autoPlay = false) => {
    for (const other of tourPills) other.setAttribute('aria-pressed', other === pill ? 'true' : 'false');
    tourTitle.textContent = pill.dataset.title || '';
    tourMeta.textContent = pill.dataset.meta || '';
    if (tourLink && pill.dataset.href) {
      tourLink.setAttribute('href', pill.dataset.href);
    }
    if (tourArt && pill.dataset.art && tourArt.getAttribute('src') !== pill.dataset.art) {
      tourArt.classList.add('is-swapping');
      const nextSrc = pill.dataset.art;
      const nextAlt = pill.dataset.artAlt || '';
      const finishSwap = () => {
        tourArt.classList.remove('is-swapping');
      };
      tourArt.addEventListener('load', finishSwap, { once: true });
      tourArt.src = nextSrc;
      tourArt.alt = nextAlt;
      if (tourArt.complete) finishSwap();
    }
    const nextAudio = pill.dataset.audio || '';
    const wasPlaying = !tourAudio.paused;
    if (tourAudio.getAttribute('src') !== nextAudio) {
      tourAudio.src = nextAudio;
      if (tourFill) tourFill.style.width = '0%';
      if (tourTime) tourTime.textContent = '0:00';
    }
    if (autoPlay || wasPlaying) {
      tourAudio.play().catch(() => syncPlayState(false));
    } else {
      syncPlayState(false);
    }
  };

  tourPlayBtn.addEventListener('click', () => {
    if (tourAudio.paused) {
      tourAudio.play().catch(() => syncPlayState(false));
    } else {
      tourAudio.pause();
    }
  });

  tourAudio.addEventListener('play', () => syncPlayState(true));
  tourAudio.addEventListener('pause', () => syncPlayState(false));
  tourAudio.addEventListener('ended', () => {
    syncPlayState(false);
    if (tourFill) tourFill.style.width = '0%';
  });
  tourAudio.addEventListener('timeupdate', () => {
    if (!tourAudio.duration) return;
    const pct = Math.min(100, (tourAudio.currentTime / tourAudio.duration) * 100);
    if (tourFill) tourFill.style.width = `${pct.toFixed(1)}%`;
    if (tourTime) tourTime.textContent = `${formatClock(tourAudio.currentTime)} / ${formatClock(tourAudio.duration)}`;
  });
  tourAudio.addEventListener('loadedmetadata', () => {
    if (tourTime && tourAudio.duration) {
      tourTime.textContent = `0:00 / ${formatClock(tourAudio.duration)}`;
    }
  });

  if (tourTrack) {
    tourTrack.addEventListener('click', (event) => {
      if (!tourAudio.duration) return;
      const rect = tourTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      tourAudio.currentTime = ratio * tourAudio.duration;
    });
  }

  for (const pill of tourPills) {
    pill.addEventListener('click', () => selectTour(pill, false));
  }
}

// ── "Welcome Back, Explorer" Continuity Bar ────────────────────────────────
const continuityBar = document.getElementById('home-continuity-bar');
if (continuityBar) {
  const DISMISS_KEY = 'wowcosmos-continuity-dismissed';
  const readJson = (key) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  let dismissed = false;
  try { dismissed = sessionStorage.getItem(DISMISS_KEY) === '1'; } catch {}

  if (!dismissed) {
    const resumeMap = readJson('wowcosmos-audio-resume-v1');
    const achData = readJson('wowcosmos-achievements-v1');
    const sightingsData = readJson('wowcosmos-sightings-v2') || readJson('wowcosmos-sightings-v1');

    const resumeEntries = resumeMap && typeof resumeMap === 'object'
      ? Object.entries(resumeMap).filter(([, idx]) => Number.isInteger(idx) && idx >= 0)
      : [];
    const unlockedIds = achData?.unlocked && typeof achData.unlocked === 'object'
      ? Object.keys(achData.unlocked)
      : [];
    const foundShips = Array.isArray(sightingsData?.found)
      ? sightingsData.found.filter(id => typeof id === 'string')
      : [];

    if (resumeEntries.length || unlockedIds.length || foundShips.length) {
      Promise.all([
        resumeEntries.length ? import('./audio-tours-data.js').catch(() => null) : null,
        unlockedIds.length ? import('./achievements-data.js').catch(() => null) : null,
        foundShips.length ? import('./celestial-sightings-data.js').catch(() => null) : null,
      ]).then(([toursMod, achMod, sightingsMod]) => {
        const atlasHref = continuityBar.dataset.atlasHref || '/atlas/';
        const welcomeLabel = continuityBar.dataset.welcome || 'Welcome Back, Explorer';
        const continueLabel = continuityBar.dataset.continue || 'Continue';
        const dismissLabel = continuityBar.dataset.dismiss || 'Dismiss';

        let resumeTour = null;
        let resumeStop = null;
        let resumeChapter = 1;
        if (toursMod?.audioTours && resumeEntries.length) {
          const byId = new Map(toursMod.audioTours.map(t => [t.id, t]));
          for (let i = resumeEntries.length - 1; i >= 0; i--) {
            const [tourId, stopIdx] = resumeEntries[i];
            const tour = byId.get(tourId);
            if (tour && tour.stops?.length) {
              const clamped = Math.min(stopIdx, tour.stops.length - 1);
              resumeTour = tour;
              resumeStop = tour.stops[clamped];
              resumeChapter = clamped + 1;
              break;
            }
          }
        }

        let earnedPoints = 0;
        let totalPoints = 0;
        if (achMod?.achievementById && unlockedIds.length) {
          totalPoints = achMod.totalAchievementPoints || 0;
          for (const id of unlockedIds) {
            earnedPoints += achMod.achievementById.get(id)?.points || 0;
          }
        }

        const totalShips = sightingsMod?.sightings?.length || 8;
        if (!resumeTour && !earnedPoints && !foundShips.length) return;

        const lead = document.createElement('div');
        lead.className = 'home-continuity-lead';
        const badge = document.createElement('span');
        badge.className = 'home-continuity-kicker';
        badge.textContent = `✦ ${welcomeLabel}`;
        lead.append(badge);

        const stats = document.createElement('div');
        stats.className = 'home-continuity-stats';
        if (earnedPoints > 0) {
          const pill = document.createElement('span');
          pill.className = 'home-continuity-stat';
          pill.textContent = totalPoints
            ? `🏆 ${earnedPoints} / ${totalPoints} pts`
            : `🏆 ${earnedPoints} pts`;
          stats.append(pill);
        }
        if (foundShips.length > 0) {
          const pill = document.createElement('span');
          pill.className = 'home-continuity-stat';
          pill.textContent = `✦ ${foundShips.length} / ${totalShips} Starships`;
          stats.append(pill);
        }
        if (stats.childElementCount) lead.append(stats);

        const actions = document.createElement('div');
        actions.className = 'home-continuity-actions';
        if (resumeTour && resumeStop) {
          const link = document.createElement('a');
          link.className = 'home-continuity-cta';
          const params = new URLSearchParams({
            tour: resumeTour.id,
            stop: resumeStop.id,
            autoplay: '1',
          });
          link.href = `${atlasHref}?${params.toString()}`;
          link.textContent = `${continueLabel} ${resumeTour.title} (Ch. ${resumeChapter}/${resumeTour.stops.length}) →`;
          actions.append(link);
        } else {
          const link = document.createElement('a');
          link.className = 'home-continuity-cta';
          link.href = atlasHref;
          link.textContent = `${continueLabel} →`;
          actions.append(link);
        }

        const dismissBtn = document.createElement('button');
        dismissBtn.type = 'button';
        dismissBtn.className = 'home-continuity-dismiss';
        dismissBtn.setAttribute('aria-label', dismissLabel);
        dismissBtn.textContent = '✕';
        dismissBtn.addEventListener('click', () => {
          continuityBar.hidden = true;
          try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch {}
        });
        actions.append(dismissBtn);

        continuityBar.replaceChildren(lead, actions);
        continuityBar.hidden = false;
      });
    }
  }
}
