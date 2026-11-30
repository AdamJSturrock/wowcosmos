const bookIcon = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5h13a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2v-13Zm0 13a2 2 0 0 1 2-2h13m-8-8 .7 2.2 2.3.8-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.8.7-2.2Z"/></svg>`;

const awardIcon = `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="32" stroke-width="1" stroke-dasharray="2 6"/><ellipse cx="50" cy="50" rx="48" ry="16" transform="rotate(-30 50 50)" stroke-width="1.3"/><ellipse cx="50" cy="50" rx="48" ry="16" transform="rotate(30 50 50)" stroke-width="1.3"/><path d="M50 23l6 21 21 6-21 6-6 21-6-21-21-6 21-6 6-21Z" stroke-width="2"/><path d="M50 40v20m-10-10h20" stroke-width="1.2"/></svg>`;

function artwork(entry, defer = false) {
  const art = document.createElement('span');
  art.className = 'collection-art';
  if (entry.art) {
    const image = document.createElement('img');
    image.src = entry.art;
    image.alt = '';
    image.decoding = 'async';
    if (defer) image.loading = 'lazy';
    art.append(image);
  } else {
    art.innerHTML = bookIcon;
  }
  return art;
}

export function createCollectionBook({
  entries, getProgress, playSound, getHint = () => null,
  openHunt, canOpenHunt = () => Boolean(openHunt),
  getSoundEnabled = () => true, setSoundEnabled = () => {},
}) {
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const launchers = [...document.querySelectorAll('.collection-launch')];
  const dialog = document.createElement('dialog');
  dialog.className = 'collection-book';
  dialog.id = 'collection-book';
  dialog.setAttribute('aria-labelledby', 'collection-title');
  dialog.setAttribute('aria-describedby', 'collection-intro');
  dialog.innerHTML = `
    <header class="collection-hero">
      <form method="dialog"><button class="collection-close" type="submit" aria-label="Close collections" autofocus>×</button></form>
      <span class="collection-hero-icon">${bookIcon}</span>
      <h2 id="collection-title">Can you find them all?</h2>
      <p id="collection-intro">Explore The Great Dark Beyond, learn a little lore and help recover the lost Draenei ships along the way!</p>
      <div class="collection-hero-controls">
        <div class="collection-progress">
          <label for="collection-progress">Sightings</label>
          <output for="collection-progress"></output>
          <progress id="collection-progress" max="${entries.length}" value="0"></progress>
        </div>
        <button class="collection-button collection-continue" type="button" hidden></button>
      </div>
    </header>
    <div class="collection-achievement" hidden>
      <div class="collection-achievement-crest">${awardIcon}</div>
      <div><p>Achievement unlocked</p><h3>Keeper of the Starways</h3></div>
      <div class="collection-rings" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>
    <div class="collection-pages">
      <section class="collection-detail" aria-labelledby="collection-detail-title">
        <div class="collection-detail-art"></div>
        <div class="collection-detail-copy">
          <p class="collection-category"></p>
          <h3 id="collection-detail-title"></h3>
          <p class="collection-description"></p>
        </div>
      </section>
      <ul class="collection-slots" aria-label="Collection sightings"></ul>
    </div>
    <footer class="collection-footer">
      <p id="collection-hint" class="collection-hint" aria-live="polite" hidden></p>
      <button class="collection-button collection-hint-toggle" type="button" aria-controls="collection-hint" aria-expanded="false" hidden>Show a hint</button>
      <a class="collection-source" href="https://hearthstone.wiki.gg/wiki/Starship#Starships" target="_blank" rel="noopener noreferrer" hidden>Read about Hearthstone’s starships ↗</a>
      <button class="collection-button collection-sound" type="button" aria-label="Discovery sound" aria-pressed="true">
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h3l4-3v10l-4-3H3z"/><path class="collection-sound-waves" d="M13 8a3 3 0 0 1 0 4m2-6a6 6 0 0 1 0 8"/><path class="collection-sound-slash" d="m13 8 4 4m0-4-4 4"/></svg>
        Sound
      </button>
      <form method="dialog"><button class="collection-button" type="submit">Back to the atlas</button></form>
    </footer>`;

  const close = dialog.querySelector('.collection-close');
  const continueHunt = dialog.querySelector('.collection-continue');
  const counter = dialog.querySelector('output');
  const progress = dialog.querySelector('progress');
  const slots = dialog.querySelector('.collection-slots');
  const detail = dialog.querySelector('.collection-detail');
  const detailArt = dialog.querySelector('.collection-detail-art');
  const detailTitle = dialog.querySelector('#collection-detail-title');
  const category = dialog.querySelector('.collection-category');
  const description = dialog.querySelector('.collection-description');
  const hint = dialog.querySelector('.collection-hint');
  const hintButton = dialog.querySelector('.collection-hint-toggle');
  const soundButton = dialog.querySelector('.collection-sound');
  const achievement = dialog.querySelector('.collection-achievement');
  const sourceLink = dialog.querySelector('.collection-source');

  const live = document.createElement('p');
  live.className = 'collection-live';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');

  const toast = document.createElement('aside');
  toast.className = 'collection-toast';
  toast.hidden = true;
  toast.innerHTML = `<div class="collection-toast-art"></div>
    <div class="collection-toast-copy">
      <p>Sighting recorded</p>
      <button class="collection-toast-open" type="button"></button>
      <button class="collection-toast-hunt" type="button" hidden>Continue the hunt <span aria-hidden="true">↗</span></button>
    </div>
    <button class="collection-toast-dismiss" type="button" aria-label="Dismiss discovery">×</button>`;
  const toastOpen = toast.querySelector('.collection-toast-open');
  const toastHunt = toast.querySelector('.collection-toast-hunt');
  const toastArt = toast.querySelector('.collection-toast-art');

  const modalLive = live.cloneNode();
  dialog.append(modalLive);
  document.body.append(dialog, live, toast);

  let opener;
  let continuing = false;
  let selected;
  let hintText;
  let toastTimer;
  let toastAnimation;
  let toastEntry;
  const tiles = new Map();

  for (const entry of entries) {
    const item = document.createElement('li');
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'collection-slot';
    tile.style.setProperty('--sighting', entry.accent || 'var(--chrome-focus)');
    const caption = document.createElement('span');
    caption.className = 'collection-slot-caption';
    tile.append(artwork(entry, true), caption);
    tile.addEventListener('click', () => select(entry.id));

    item.append(tile);
    slots.append(item);
    tiles.set(entry.id, { tile, caption });
  }

  function select(id) {
    if (selected === id && detailArt.hasChildNodes()) return;
    selected = id;
    const entry = byId.get(id);
    detail.style.setProperty('--sighting', entry?.accent || 'var(--chrome-focus)');
    detail.toggleAttribute('data-known', Boolean(entry));
    detailArt.replaceChildren();
    if (entry) detailArt.append(artwork(entry));
    else detailArt.innerHTML = awardIcon;
    category.hidden = !entry?.category;
    category.textContent = entry?.category || '';
    detailTitle.textContent = entry?.name || 'No sightings recorded';
    description.textContent = entry?.description || 'Watch for visitors near the worlds of The Great Dark Beyond.';
    for (const [tileId, { tile }] of tiles) tile.setAttribute('aria-pressed', String(tileId === id));
  }

  function refresh() {
    const collected = new Set(getProgress().filter(id => byId.has(id)));
    const complete = collected.size === entries.length;
    counter.textContent = `${collected.size} / ${entries.length}`;
    progress.value = collected.size;
    continueHunt.hidden = !openHunt || complete || (!collected.size && !canOpenHunt());
    continueHunt.textContent = collected.size ? 'Continue the hunt' : 'Open hunt map';
    for (const launcher of launchers) {
      const count = launcher.querySelector('.collection-count');
      count.textContent = collected.size;
      count.hidden = collected.size === 0;
      launcher.setAttribute('aria-label', `Collections, ${collected.size} of ${entries.length} recorded`);
      launcher.toggleAttribute('data-complete', complete);
    }
    for (const entry of entries) {
      const { tile, caption } = tiles.get(entry.id);
      const known = collected.has(entry.id);
      tile.disabled = !known;
      tile.toggleAttribute('data-found', known);
      caption.hidden = !known;
      caption.textContent = known ? entry.name : '';
      tile.setAttribute('aria-label', known ? entry.name : 'Undiscovered sighting');
    }
    if (!collected.has(selected)) select([...collected].at(-1));
    hintText = complete ? null : getHint();
    hintButton.hidden = !hintText;
    if (hint.hidden || !hintText) {
      hint.hidden = true;
      hintButton.textContent = 'Show a hint';
      hintButton.setAttribute('aria-expanded', 'false');
    } else hint.textContent = hintText;
    const soundEnabled = getSoundEnabled();
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundButton.title = soundEnabled ? 'Sound on' : 'Sound off';
    sourceLink.hidden = !complete;
    achievement.hidden = !complete;
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastAnimation?.cancel();
    toast.hidden = true;
  }

  function open(trigger, id) {
    refresh();
    if (id && getProgress().includes(id)) select(id);
    hideToast();
    if (dialog.open) return;
    opener = trigger;
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
  }

  function showToast(entry) {
    toastEntry = entry.id;
    toast.style.setProperty('--sighting', entry.accent || 'var(--chrome-focus)');
    toastArt.replaceChildren(artwork(entry));
    toastOpen.textContent = entry.name;
    toastOpen.setAttribute('aria-label', `Open ${entry.name} in Collections`);
    toastHunt.hidden = !openHunt;
    toast.hidden = false;
    toastAnimation?.cancel();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      toastAnimation = toast.animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }],
        { duration: 360, easing: 'cubic-bezier(.16, .71, .3, 1)' });
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (!toast.matches(':hover, :focus-within')) hideToast();
    }, 4800);
  }

  function discovered(id, { first, complete, trigger } = {}) {
    const entry = byId.get(id);
    if (!entry) return;
    refresh();
    playSound?.(complete ? 'complete' : 'discover');
    if (first || complete || dialog.open) {
      open(trigger, id);
      const { tile } = tiles.get(id);
      tile.classList.remove('collection-discovered');
      requestAnimationFrame(() => tile.classList.add('collection-discovered'));
      if (complete) {
        achievement.classList.remove('collection-earned');
        requestAnimationFrame(() => achievement.classList.add('collection-earned'));
      }
    } else showToast(entry);
    const status = dialog.open ? modalLive : live;
    status.textContent = complete
      ? 'Keeper of the Starways. All sightings recorded.'
      : `${entry.name} recorded. ${progress.value} of ${entries.length} sightings found.`;
  }

  for (const launcher of launchers) launcher.addEventListener('click', () => open(launcher));
  dialog.addEventListener('close', () => {
    achievement.classList.remove('collection-earned');
    for (const { tile } of tiles.values()) tile.classList.remove('collection-discovered');
    if (continuing) {
      continuing = false;
      return;
    }
    if (opener?.isConnected && opener.getClientRects().length && !opener.disabled && !opener.closest('[inert]')) {
      opener.focus({ preventScroll: true });
    } else {
      launchers.find(button => button.getClientRects().length)?.focus({ preventScroll: true });
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
  toastOpen.addEventListener('click', () => open(undefined, toastEntry));
  function goToHunt() {
    hideToast();
    if (dialog.open) {
      continuing = true;
      opener = undefined;
      dialog.close();
    }
    openHunt?.();
  }
  continueHunt.addEventListener('click', goToHunt);
  toastHunt.addEventListener('click', goToHunt);
  toast.querySelector('.collection-toast-dismiss').addEventListener('click', () => {
    hideToast();
    launchers.find(button => button.getClientRects().length)?.focus({ preventScroll: true });
  });
  function scheduleToastDismiss() {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (!toast.matches(':hover, :focus-within')) hideToast();
    }, 2200);
  }
  toast.addEventListener('pointerleave', scheduleToastDismiss);
  toast.addEventListener('focusout', scheduleToastDismiss);
  soundButton.addEventListener('click', () => {
    setSoundEnabled(!getSoundEnabled());
    refresh();
  });
  hintButton.addEventListener('click', () => {
    hint.hidden = !hint.hidden;
    hint.textContent = hintText || '';
    hintButton.textContent = hint.hidden ? 'Show a hint' : 'Hide hint';
    hintButton.setAttribute('aria-expanded', String(!hint.hidden));
  });

  refresh();
  return { open, discovered, refresh };
}
