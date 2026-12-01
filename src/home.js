const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const MOTION_KEY = 'wowcosmos-home-motion-paused';

function isMotionPaused() {
  return reducedMotion.matches || root.dataset.motionPaused === 'true';
}

// ── Ambient Motion Pause Control (WCAG 2.2.2) ──────────────────────────────
const motionToggle = document.querySelector('[data-motion-toggle]');
if (motionToggle) {
  const labelEl = motionToggle.querySelector('[data-motion-label]');
  const pauseText = motionToggle.dataset.pauseLabel || 'Pause motion';
  const resumeText = motionToggle.dataset.resumeLabel || 'Resume motion';

  const applyPaused = (paused) => {
    if (paused) root.dataset.motionPaused = 'true';
    else delete root.dataset.motionPaused;
    if (labelEl) labelEl.textContent = paused ? resumeText : pauseText;
    try { sessionStorage.setItem(MOTION_KEY, paused ? '1' : '0'); } catch {}
  };

  let initialPaused = false;
  try { initialPaused = sessionStorage.getItem(MOTION_KEY) === '1'; } catch {}
  if (reducedMotion.matches) initialPaused = true;
  applyPaused(initialPaused);

  motionToggle.addEventListener('click', () => {
    applyPaused(root.dataset.motionPaused !== 'true');
  });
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

// ── Interactive Audio Tour Preview Switcher ────────────────────────────────
const tourPills = [...document.querySelectorAll('[data-tour-preview]')];
const tourTitle = document.querySelector('[data-tour-title]');
const tourMeta = document.querySelector('[data-tour-meta]');
if (tourPills.length && tourTitle && tourMeta) {
  for (const pill of tourPills) {
    pill.addEventListener('click', () => {
      for (const other of tourPills) other.setAttribute('aria-pressed', other === pill ? 'true' : 'false');
      tourTitle.textContent = pill.dataset.title || '';
      tourMeta.textContent = pill.dataset.meta || '';
    });
  }
}
