const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

function canAnimate() {
  return !motion.matches && document.documentElement.dataset.motionPaused !== 'true';
}

export function enableCardTilt(card) {
  if (!window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches) return;
  let frame = 0;
  card.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !canAnimate()) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const box = card.querySelector('.trivia-deck-stack').getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
      const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
      card.style.setProperty('--pitch', (0.5 - y) * 19 + 'deg');
      card.style.setProperty('--yaw', (x - 0.5) * 24 + 'deg');
      card.style.setProperty('--glare-x', x * 100 + '%');
      card.style.setProperty('--glare-y', y * 100 + '%');
      card.style.setProperty('--foil-angle', 112 + x * 45 - y * 20 + 'deg');
    });
  });
  card.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    for (const property of ['--pitch', '--yaw', '--glare-x', '--glare-y', '--foil-angle']) card.style.removeProperty(property);
  });
}

export function finishCardDeal(arena) {
  arena.querySelector('.trivia-deal')?.remove();
  arena.classList.remove('trivia-is-dealing');
}

export function playCardDeal(arena, cardBack, face, destination, start, onReveal) {
  finishCardDeal(arena);
  if (!canAnimate() || !face.animate) {
    onReveal();
    return;
  }

  const table = arena.getBoundingClientRect();
  const end = destination.getBoundingClientRect();
  const compact = end.width > 2 * end.height;
  const width = compact ? Math.min(start.width, end.height * 1.8) : end.width;
  const height = compact ? width / .71 : end.height;
  const left = end.left - table.left - arena.clientLeft + (end.width - width) / 2;
  const top = end.top - table.top - arena.clientTop + (end.height - height) / 2;

  // Keep both ends of the draw in the table's coordinates so scrolling doesn't detach the card.
  const deal = document.createElement('div');
  deal.className = 'trivia-deal';
  deal.dataset.category = destination.dataset.category;
  deal.setAttribute('aria-hidden', 'true');
  Object.assign(deal.style, {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
  const back = cardBack.cloneNode(false);
  back.removeAttribute('data-trivia-card-back');
  deal.append(back, face.cloneNode(true));
  arena.append(deal);

  const dx = start.left + (start.width - width) / 2 - left;
  const dy = start.top + (start.height - height) / 2 - top;
  const startScale = Math.min(start.width / width, start.height / height);
  const keyframes = [
    { transform: `translate3d(${dx}px, ${dy}px, 0) perspective(740px) rotateZ(0deg) rotateY(0deg) scale(${startScale})` },
    { transform: `translate3d(${dx * .5}px, ${dy * .5 - 26}px, 0) perspective(740px) rotateZ(-5deg) rotateY(-50deg) scale(1.04)`, offset: .36 },
    { transform: 'translate3d(0, 0, 0) perspective(740px) rotateZ(0deg) rotateY(-180deg) scale(1)' },
  ];
  if (compact) {
    keyframes.at(-1).opacity = 0;
    keyframes.splice(2, 0, { ...keyframes.at(-1), opacity: 1, offset: .82 });
  }
  const animation = deal.animate(keyframes, { duration: 580, easing: 'ease-in-out' });
  arena.classList.add('trivia-is-dealing');
  const finish = () => {
    if (!deal.isConnected) return;
    finishCardDeal(arena);
    onReveal();
  };
  animation.onfinish = finish;
  animation.oncancel = finish;
}

export function playSealBurst(gem, finalSeal) {
  if (!canAnimate() || !gem.animate) return;
  // Expand the ring and sparks from the centre of the earned seal.
  const burst = document.createElement('span');
  burst.className = 'trivia-seal-burst';
  burst.setAttribute('aria-hidden', 'true');
  gem.append(burst);

  const sparks = finalSeal ? 18 : 12;
  for (let index = 0; index < sparks; index += 1) {
    const spark = document.createElement('i');
    const angle = index / sparks * Math.PI * 2;
    const radius = 25 + (index % 5) * 7;
    spark.style.setProperty('--spark-x', `${Math.cos(angle) * radius}px`);
    spark.style.setProperty('--spark-y', `${Math.sin(angle) * radius}px`);
    spark.style.setProperty('--spark-angle', `${angle}rad`);
    burst.append(spark);
  }
  const animation = burst.animate([{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: 700 });
  animation.onfinish = () => burst.remove();
  animation.oncancel = animation.onfinish;
}

export function createCardSound(control) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return () => {};
  const key = 'wowcosmos-trivia-sound';
  let enabled = false;
  let context;
  const notes = {
    draw: [[146.8, .09], [220, .1]],
    correct: [[392, .15], [523.25, .19], [659.25, .32]],
    wrong: [[220, .14], [164.8, .22]],
    victory: [[392, .19], [523.25, .22], [659.25, .24], [783.99, .45]],
  };

  try { enabled = localStorage.getItem(key) === 'on'; } catch {}
  function update() {
    control.setAttribute('aria-pressed', String(enabled));
    control.title = enabled ? 'Sound on' : 'Sound off';
  }

  async function play(cue) {
    if (!enabled) return;
    try {
      context ??= new Audio();
      if (context.state === 'suspended') await context.resume();
      if (!enabled || context.state !== 'running') return;
      for (const [index, [frequency, length]] of notes[cue].entries()) {
        const time = context.currentTime + index * .075;
        const tone = context.createOscillator();
        const envelope = context.createGain();
        tone.type = 'sine';
        tone.frequency.value = frequency;
        envelope.gain.setValueAtTime(.001, time);
        envelope.gain.exponentialRampToValueAtTime(.085, time + .016);
        envelope.gain.exponentialRampToValueAtTime(.001, time + length);
        tone.connect(envelope).connect(context.destination);
        tone.start(time);
        tone.stop(time + length);
      }
    } catch {
      // Audio is optional if a browser or device blocks playback.
    }
  }

  update();
  control.hidden = false;
  control.addEventListener('click', () => {
    enabled = !enabled;
    update();
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
    if (enabled) void play('draw');
  });
  return cue => { void play(cue); };
}
