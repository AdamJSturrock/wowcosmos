import { achievementById, achievementCategories } from './achievements-data.js';
import { achFormat, achLabel, resetSaveFailureNotice, unsavedProgressNotice } from './achievements-i18n.js';
import { presentAchievementToast, setGameAchievementProgress } from './achievement-toast.js';
import { brandIcon } from './brand-icons.js';
import { sightings } from './celestial-sightings-data.js';
import { escape } from './cartography.js';
import { getLocale, localeMeta } from './i18n.js';

const iconKeys = new Set([
  'compass', 'portal', 'frost', 'maelstrom', 'leaf',
  'star', 'anchor', 'sun', 'veil', 'wing',
  'crystal', 'crown', 'cosmos', 'hourglass', 'shield',
  'medal', 'book', 'scroll', 'headphones', 'starship',
  'dungeon', 'raid',
]);

const crestUrl = new URL('./ach-crest.webp', import.meta.url).href;
const shieldEarnedUrl = new URL('./ach-points-shield.webp', import.meta.url).href;
const shieldLockedUrl = new URL('./ach-points-shield-locked.webp', import.meta.url).href;

const categoryIcons = {
  exploration: 'compass',
  instances: 'dungeon',
  lore: 'book',
  'audio-tours': 'headphones',
  starships: 'starship',
};

function iconUrl(name) {
  const key = iconKeys.has(name) ? name : 'shield';
  return new URL(`./ach-icon-${key}.webp`, import.meta.url).href;
}

function iconMarkup(name, size = 48) {
  return `<img class="ach-icon-img" src="${escape(iconUrl(name))}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`;
}

function shieldBadgeMarkup(points, earned = true) {
  const src = earned ? shieldEarnedUrl : shieldLockedUrl;
  return `
    <div class="ach-shield${earned ? ' is-earned' : ''}" aria-hidden="true">
      <img class="ach-shield-bg" src="${escape(src)}" alt="" width="50" height="56" decoding="async">
      <span class="ach-shield-value">${points}</span>
    </div>`;
}

function formatEarnedDate(ts) {
  if (ts == null) return '';
  const date = new Date(ts);
  if (!Number.isFinite(date.getTime())) return '';
  try {
    const bcp47 = localeMeta(getLocale()).bcp47;
    return new Intl.DateTimeFormat(bcp47, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

export function createAchievementsUI({
  progress,
  navigateRoute,
  startAudioTour,
  openCollectionBook,
  getSoundEnabled = () => false,
}) {
  setGameAchievementProgress(progress);
  const L = text => achLabel(text, getLocale());
  const launchers = [...document.querySelectorAll('.achievements-launch')];

  const cuePaths = {
    discover: new URL('./collection-discovery.mp3', import.meta.url).href,
    complete: new URL('./collection-completion.mp3', import.meta.url).href,
  };
  let playing;
  function playCue(meta = false) {
    if (!getSoundEnabled() || navigator.userActivation?.hasBeenActive === false) return;
    playing?.pause();
    playing = new Audio(meta ? cuePaths.complete : cuePaths.discover);
    playing.volume = 0.42;
    playing.play().catch(() => {});
  }

  // ── Modal Dialog ───────────────────────────────────────────────────────
  const dialog = document.createElement('dialog');
  dialog.id = 'achievements-dialog';
  dialog.className = 'achievements-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'achievements-title');
  dialog.innerHTML = `
    <header class="ach-hero">
      <div class="ach-hero-top">
        <div class="ach-crest" aria-hidden="true">
          <img class="ach-crest-img" src="${escape(crestUrl)}" alt="" width="74" height="74" decoding="async">
          <span class="ach-crest-points">0</span>
        </div>
        <div class="ach-hero-copy">
          <p class="ach-hero-kicker">WoWCosmos Codex</p>
          <h2 id="achievements-title">${escape(L('Achievements'))}</h2>
          <p class="ach-hero-meta"></p>
        </div>
        <form method="dialog">
          <button class="ach-close" type="submit" aria-label="${escape(L('Close achievements'))}" autofocus>×</button>
        </form>
      </div>
      <div class="ach-overall-bar">
        <div class="ach-overall-track">
          <progress max="1" value="0"></progress>
          <span class="ach-overall-gloss" aria-hidden="true"></span>
        </div>
        <span class="ach-overall-label"></span>
      </div>
      <div class="ach-tablist-wrap">
        <div class="ach-tablist" role="tablist" focusgroup="tablist nomemory" aria-label="${escape(L('Achievement categories'))}"></div>
      </div>
    </header>
    <div class="ach-body">
      <div class="ach-toolbar" hidden>
        <div class="ach-filters" role="group" aria-label="${escape(L('Filter achievements'))}">
          <button type="button" data-ach-filter="all" aria-pressed="true">${escape(L('All'))}</button>
          <button type="button" data-ach-filter="earned" aria-pressed="false">${escape(L('Earned'))}</button>
          <button type="button" data-ach-filter="incomplete" aria-pressed="false">${escape(L('In Progress'))}</button>
        </div>
        <div class="ach-category-actions"></div>
      </div>
      <div class="ach-panels"></div>
    </div>
    <footer class="ach-footer">
      <p class="ach-save-notice" hidden></p>
      <button type="button" class="ach-button ach-reset" aria-controls="ach-reset-confirm" aria-expanded="false" hidden>${escape(L('Reset progress'))}</button>
      <button type="button" class="ach-button ach-undo" hidden>${escape(L('Undo reset'))}</button>
      <div id="ach-reset-confirm" class="ach-reset-confirm" role="group" aria-label="${escape(L('Confirm reset'))}" hidden>
        <p>${escape(L('Clear visited places, lore, audio tours, and game achievement progress? Ship sightings stay in Collections.'))}</p>
        <button type="button" class="ach-button ach-cancel-reset">${escape(L('Keep progress'))}</button>
        <button type="button" class="ach-button ach-confirm-reset">${escape(L('Reset progress'))}</button>
      </div>
    </footer>`;

  async function closeDialogAnimated() {
    if (!dialog.open || dialog.hasAttribute('data-closing')) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations?.({ subtree: true }) || [];
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map(a => a.finished)),
          new Promise(r => setTimeout(r, 600)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  dialog.addEventListener('cancel', event => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeDialogAnimated();
    }
  });

  dialog.querySelector('form[method="dialog"]')?.addEventListener('submit', event => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeDialogAnimated();
    }
  });

  // Light-dismiss fallback for browsers without closedby (Safari).
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height
        && rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
      if (!inside) closeDialogAnimated();
    });
  }

  // ── Toast Notification Region (popover="manual") ───────────────────────
  const toastRegion = document.createElement('div');
  toastRegion.className = 'ach-toast-region';
  toastRegion.setAttribute('role', 'region');
  toastRegion.setAttribute('aria-label', L('Achievement notifications'));

  const liveRegion = document.createElement('p');
  liveRegion.className = 'ach-live';
  liveRegion.setAttribute('role', 'status');
  liveRegion.setAttribute('aria-atomic', 'true');

  const modalLive = liveRegion.cloneNode();
  dialog.append(modalLive);
  document.body.append(dialog, toastRegion, liveRegion);

  const crestPoints = dialog.querySelector('.ach-crest-points');
  const heroMeta = dialog.querySelector('.ach-hero-meta');
  const overallProgress = dialog.querySelector('.ach-overall-bar progress');
  const overallLabel = dialog.querySelector('.ach-overall-label');
  const tablist = dialog.querySelector('.ach-tablist');
  const toolbar = dialog.querySelector('.ach-toolbar');
  const categoryActions = dialog.querySelector('.ach-category-actions');
  const panelsHost = dialog.querySelector('.ach-panels');
  const closeBtn = dialog.querySelector('.ach-close');
  const resetBtn = dialog.querySelector('.ach-reset');
  const undoBtn = dialog.querySelector('.ach-undo');
  const saveNotice = dialog.querySelector('.ach-save-notice');
  const resetConfirm = dialog.querySelector('#ach-reset-confirm');
  const cancelResetBtn = dialog.querySelector('.ach-cancel-reset');
  const confirmResetBtn = dialog.querySelector('.ach-confirm-reset');

  let activeTab = 'summary';
  let activeFilter = 'all';
  let expandedId = null;
  let opener = null;
  let toastQueue = [];
  let activeToastEl = null;
  let activeToastTimer = null;

  function announce(message) {
    if (typeof document.ariaNotify === 'function') {
      try {
        document.ariaNotify(message);
        return;
      } catch { /* fall back to live region */ }
    }
    const target = dialog.open ? modalLive : liveRegion;
    target.textContent = '';
    requestAnimationFrame(() => { target.textContent = message; });
  }

  function anyModalOpen() {
    return Boolean(document.querySelector('dialog[open]'));
  }

  function showNextToast() {
    if (activeToastEl || !toastQueue.length || anyModalOpen()) return;
    const item = toastQueue.shift();
    const toast = document.createElement('aside');
    toast.className = `ach-toast${item.meta ? ' ach-toast--meta' : ''}`;
    const title = L(item.title);
    const kicker = L('Achievement Earned');
    toast.innerHTML = `
      <span class="ach-toast-sheen" aria-hidden="true"></span>
      <span class="ach-toast-corner ach-toast-corner--tl" aria-hidden="true"></span>
      <span class="ach-toast-corner ach-toast-corner--tr" aria-hidden="true"></span>
      <span class="ach-toast-corner ach-toast-corner--bl" aria-hidden="true"></span>
      <span class="ach-toast-corner ach-toast-corner--br" aria-hidden="true"></span>
      <div class="ach-toast-icon">
        <span class="ach-toast-burst" aria-hidden="true"></span>
        <div class="ach-icon-frame ach-icon-frame--earned">${iconMarkup(item.icon, 52)}</div>
      </div>
      <button type="button" class="ach-toast-body">
        <span class="ach-toast-kicker"><span class="ach-pip" aria-hidden="true">✦</span> ${escape(kicker)} <span class="ach-pip" aria-hidden="true">✦</span></span>
        <strong class="ach-toast-title">${escape(title)}</strong>
        ${item.rewardTitle ? `<span class="ach-toast-reward">${brandIcon('star', { size: 13 })} ${escape(L('Reward Title'))}: ${escape(L(item.rewardTitle))}</span>` : ''}
      </button>
      <div class="ach-toast-points" aria-hidden="true">${shieldBadgeMarkup(item.points, true)}</div>`;

    let dismissing = false;
    const dismiss = async () => {
      if (dismissing) return;
      dismissing = true;
      clearTimeout(activeToastTimer);

      toast.setAttribute('data-closing', '');
      const animations = typeof toast.getAnimations === 'function' ? toast.getAnimations() : [];
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map(a => a.finished)),
          new Promise(r => setTimeout(r, 480)),
        ]);
      }

      toast.remove();
      if (activeToastEl === toast) activeToastEl = null;
      if (toastQueue.length) setTimeout(showNextToast, 260);
    };

    const scheduleDismiss = (ms = 5600) => {
      clearTimeout(activeToastTimer);
      activeToastTimer = setTimeout(() => {
        const hovered = window.matchMedia('(hover: hover)').matches && toast.matches(':hover');
        if (!hovered && !toast.matches(':focus-within')) dismiss();
      }, ms);
    };

    toast.querySelector('.ach-toast-body').addEventListener('click', () => {
      dismiss();
      open(undefined, item.id);
    });
    toast.addEventListener('pointerleave', () => scheduleDismiss(2400));
    toast.addEventListener('focusout', () => scheduleDismiss(2400));

    toastRegion.append(toast);
    activeToastEl = toast;
    presentAchievementToast(toast);
    playCue(Boolean(item.meta));
    announce(`${kicker}. ${title}. ${item.points} ${L('pts')}.`);
    scheduleDismiss(5800);
  }

  function notifyUnlocked(newlyUnlocked) {
    if (!newlyUnlocked?.length) return;
    refreshLaunchers();
    if (dialog.open) renderContent();
    toastQueue.push(...newlyUnlocked);
    showNextToast();
  }

  // Replay queued toasts once any modal dialog closes.
  document.addEventListener('close', () => {
    if (toastQueue.length && !anyModalOpen()) setTimeout(showNextToast, 320);
  }, true);

  function renderTabs(all) {
    tablist.innerHTML = achievementCategories.map(cat => {
      const selected = cat.id === activeTab;
      let countBadge = '';
      if (cat.id !== 'summary' && all) {
        const items = all.filter(a => a.category === cat.id);
        const done = items.filter(a => a.complete).length;
        countBadge = `<span class="ach-tab-count${done === items.length && items.length > 0 ? ' is-complete' : ''}">${done}/${items.length}</span>`;
      }
      return `<button type="button" role="tab" id="ach-tab-${cat.id}" data-ach-tab="${cat.id}"
        aria-selected="${selected}" tabindex="${selected ? '0' : '-1'}"${selected ? ' focusgroupstart' : ''}>
        <span>${escape(L(cat.label))}</span>${countBadge}
      </button>`;
    }).join('');
  }

  function renderAchievementCard(item) {
    const expanded = expandedId === item.id;
    const pct = item.target > 0 ? Math.round((item.current / item.target) * 100) : 0;
    const hasCriteria = Boolean(item.criteriaStatus?.length);
    const earnedDate = formatEarnedDate(item.earnedAt);
    const title = L(item.title);
    const desc = L(item.description);
    return `
      <article class="ach-card${item.complete ? ' is-earned' : ''}${item.meta ? ' is-meta' : ''}${expanded ? ' is-expanded' : ''}" data-ach-id="${escape(item.id)}">
        <div class="ach-card-main" ${hasCriteria ? `role="button" tabindex="0" aria-expanded="${expanded}" data-ach-toggle="${escape(item.id)}"` : 'tabindex="-1"'}>
          <div class="ach-card-icon">
            <div class="ach-icon-frame${item.complete ? ' ach-icon-frame--earned' : ''}">${iconMarkup(item.icon, 52)}</div>
          </div>
          <div class="ach-card-copy">
            <div class="ach-card-head">
              <h3>${escape(title)}</h3>
              ${item.rewardTitle ? `<span class="ach-title-tag">${brandIcon('star', { size: 13 })} ${escape(L('Reward Title'))}: ${escape(L(item.rewardTitle))}</span>` : ''}
            </div>
            <p class="ach-card-desc">${escape(desc)}</p>
            <div class="ach-card-progress-row">
              ${item.complete
                ? `<span class="ach-earned-date"><span class="ach-earned-check" aria-hidden="true">✓</span> ${escape(earnedDate ? achFormat('earnedOn', d => `Earned ${d}`, earnedDate) : L('Earned'))}</span>`
                : `<div class="ach-mini-bar"><span style="width:${pct}%"></span></div>
                   <span class="ach-count">${escape(achFormat('progressLabel', (c, m) => `${c} / ${m}`, item.current, item.target))}</span>`}
              ${hasCriteria ? `<span class="ach-expand-hint" aria-hidden="true">${expanded ? '▴' : '▾'}</span>` : ''}
            </div>
          </div>
          <div class="ach-card-shield" title="${item.points} ${escape(L('pts'))}">
            ${shieldBadgeMarkup(item.points, item.complete)}
          </div>
        </div>
        ${hasCriteria && expanded ? `
          <ul class="ach-criteria">
            ${item.criteriaStatus.map(c => {
              const labelText = (c.names && c.names[getLocale()]) || L(c.label);
              const interactive = c.tourId || c.route || c.achievementId;
              return `<li class="${c.done ? 'is-done' : ''}">
                <span class="ach-check" aria-hidden="true">${c.done ? '✓' : '○'}</span>
                ${interactive
                  ? `<button type="button" class="ach-criterion-link"
                      ${c.route ? `data-ach-route="${escape(c.route)}"` : ''}
                      ${c.tourId ? `data-ach-tour="${escape(c.tourId)}"` : ''}
                      ${c.stopId ? `data-ach-stop="${escape(c.stopId)}"` : ''}
                      ${c.achievementId ? `data-ach-jump="${escape(c.achievementId)}"` : ''}>${escape(labelText)}</button>`
                  : `<span>${escape(labelText)}</span>`}
              </li>`;
            }).join('')}
          </ul>` : ''}
      </article>`;
  }

  function renderSummaryPanel(summary, all) {
    const categories = achievementCategories.filter(c => c.id !== 'summary');
    return `
      <div class="ach-summary">
        <div class="ach-stats">
          <div class="ach-stat">
            <div class="ach-stat-icon">${iconMarkup('compass', 36)}</div>
            <div class="ach-stat-copy"><strong>${summary.visitedCount}</strong><span>${escape(L('Places Visited'))}</span></div>
          </div>
          <div class="ach-stat">
            <div class="ach-stat-icon">${iconMarkup('book', 36)}</div>
            <div class="ach-stat-copy"><strong>${summary.loreReadCount}</strong><span>${escape(L('Lore Read'))}</span></div>
          </div>
          <div class="ach-stat">
            <div class="ach-stat-icon">${iconMarkup('headphones', 36)}</div>
            <div class="ach-stat-copy"><strong>${summary.audioStopsCount}</strong><span>${escape(L('Tour Stops Heard'))}</span></div>
          </div>
          <div class="ach-stat">
            <div class="ach-stat-icon">${iconMarkup('starship', 36)}</div>
            <div class="ach-stat-copy"><strong>${summary.sightingsCount} / ${sightings.length}</strong><span>${escape(L('Starships Found'))}</span></div>
          </div>
        </div>
        ${summary.titles.length ? `
          <section class="ach-section">
            <h3>${escape(L('Earned Titles'))}</h3>
            <div class="ach-titles-list">
              ${summary.titles.map(t => `<span class="ach-title-pill">${brandIcon('star', { size: 13 })} ${escape(L(t))}</span>`).join('')}
            </div>
          </section>` : ''}
        <section class="ach-section">
          <h3>${escape(L('Category Progress'))}</h3>
          <div class="ach-cat-grid">
            ${categories.map(cat => {
              const items = all.filter(a => a.category === cat.id);
              const done = items.filter(a => a.complete).length;
              const pct = items.length ? Math.round((done / items.length) * 100) : 0;
              const catIcon = categoryIcons[cat.id] || 'shield';
              return `<button type="button" class="ach-cat-tile${done === items.length && items.length > 0 ? ' is-complete' : ''}" data-ach-open-cat="${cat.id}">
                <div class="ach-cat-tile-top">
                  <div class="ach-cat-tile-icon">${iconMarkup(catIcon, 32)}</div>
                  <div class="ach-cat-tile-head">
                    <strong>${escape(L(cat.label))}</strong>
                    <span>${done} / ${items.length}</span>
                  </div>
                </div>
                <div class="ach-mini-bar"><span style="width:${pct}%"></span></div>
              </button>`;
            }).join('')}
          </div>
        </section>
        <section class="ach-section">
          <h3>${escape(L('Recent Achievements'))}</h3>
          ${summary.recent.length
            ? `<div class="ach-list">${summary.recent.map(renderAchievementCard).join('')}</div>`
            : `<p class="ach-empty">${escape(L('No achievements earned yet. Explore continents, read lore, listen to audio tours, or hunt for Draenei starships!'))}</p>`}
        </section>
      </div>`;
  }

  function renderContent({ keepFocus = true } = {}) {
    const focused = dialog.contains(document.activeElement) ? document.activeElement : null;
    const card = focused?.closest('[data-ach-id]');
    const selector = (el, attr) => el.hasAttribute(attr) ? `[${attr}="${CSS.escape(el.getAttribute(attr))}"]` : '';
    const keyAttrs = ['data-ach-tab', 'data-ach-open-cat', 'data-ach-toggle', 'data-ach-jump', 'data-ach-route', 'data-ach-tour', 'data-ach-stop'];
    const focusSelector = focused && (
      focused.matches('.ach-open-collection') ? '.ach-open-collection' :
        (card ? selector(card, 'data-ach-id') + ' ' : '') +
        (keyAttrs.map(attr => selector(focused, attr)).join('') || (card ? '.ach-card-main' : ''))
    );
    const all = progress.evaluateAll();
    const summary = progress.getSummary(all);

    crestPoints.textContent = String(summary.points);
    heroMeta.textContent = `${summary.points} / ${summary.totalPoints} ${L('pts')} · ${summary.earnedCount} / ${summary.totalCount} ${L('Achievements')}`;
    overallProgress.max = summary.totalCount || 1;
    overallProgress.value = summary.earnedCount;
    overallLabel.textContent = `${Math.round((summary.earnedCount / (summary.totalCount || 1)) * 100)}%`;

    renderTabs(all);

    const isSummary = activeTab === 'summary';
    toolbar.hidden = isSummary;
    if (!isSummary) {
      for (const btn of toolbar.querySelectorAll('[data-ach-filter]')) {
        btn.setAttribute('aria-pressed', String(btn.dataset.achFilter === activeFilter));
      }
      if (activeTab === 'starships' && openCollectionBook) {
        categoryActions.innerHTML = `<button type="button" class="ach-button ach-open-collection">${escape(L('Open Starships Collection'))} →</button>`;
      } else {
        categoryActions.innerHTML = '';
      }
    }

    if (isSummary) {
      panelsHost.innerHTML = `<div role="tabpanel" aria-labelledby="ach-tab-summary">${renderSummaryPanel(summary, all)}</div>`;
    } else {
      const items = all.filter(item => {
        if (item.category !== activeTab) return false;
        if (activeFilter === 'earned') return item.complete;
        if (activeFilter === 'incomplete') return !item.complete;
        return true;
      });
      panelsHost.innerHTML = `<div role="tabpanel" aria-labelledby="ach-tab-${activeTab}">
        ${items.length
          ? `<div class="ach-list">${items.map(renderAchievementCard).join('')}</div>`
          : `<p class="ach-empty">${escape(L('No achievements match this filter.'))}</p>`}
      </div>`;
    }

    resetBtn.hidden = !progress.hasProgress;
    undoBtn.hidden = !progress.canUndoReset;
    saveNotice.hidden = !progress.hasUnsavedProgress && !progress.resetSaveFailed;
    saveNotice.textContent = L(progress.resetSaveFailed ? resetSaveFailureNotice : unsavedProgressNotice);
    if (!progress.hasProgress) showResetConfirm(false);
    if (keepFocus && focused && (!focused.isConnected || focused.closest('[hidden]'))) {
      const replacement = focusSelector && dialog.querySelector(focusSelector);
      const active = tablist.querySelector('[aria-selected="true"]');
      (replacement || active || closeBtn).focus({ preventScroll: true });
    }
  }

  function showResetConfirm(show) {
    resetConfirm.hidden = !show;
    resetBtn.setAttribute('aria-expanded', String(show));
  }

  function refreshLaunchers() {
    const summary = progress.getSummary();
    const aria = achFormat(
      'countLabel',
      (pts, e, t) => `Achievements, ${pts} points, ${e} of ${t} earned`,
      summary.points,
      summary.earnedCount,
      summary.totalCount,
    );
    const titleLabel = L('Achievements');
    for (const launcher of launchers) {
      launcher.setAttribute('aria-label', aria);
      if (launcher.hasAttribute('title')) launcher.title = titleLabel;
      const badge = launcher.querySelector('.achievements-points');
      if (badge) {
        badge.textContent = String(summary.points);
        badge.hidden = summary.points === 0;
      }
      const textNode = launcher.querySelector('.achievements-label');
      if (textNode) textNode.textContent = titleLabel;
    }
  }

  function selectTab(tabId) {
    activeTab = tabId;
    renderContent({ keepFocus: false });
    const tab = tablist.querySelector(`[data-ach-tab="${tabId}"]`);
    if (tab) {
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      tab.focus({ preventScroll: true });
    }
  }

  function open(trigger, achievementId) {
    if (achievementId) {
      const def = achievementById.get(achievementId);
      if (def) {
        activeTab = def.category;
        activeFilter = 'all';
        expandedId = def.id;
      }
    }
    progress.refresh();
    renderContent({ keepFocus: !achievementId });
    const wasOpen = dialog.open;
    if (!wasOpen) {
      dialog.removeAttribute('data-closing');
      showResetConfirm(false);
      opener = trigger || document.activeElement;
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    const card = achievementId && panelsHost.querySelector(`[data-ach-id="${CSS.escape(achievementId)}"]`);
    if (card) {
      card.scrollIntoView({ block: 'nearest' });
      card.querySelector('.ach-card-main').focus({ preventScroll: true });
    } else if (!wasOpen) closeBtn.focus({ preventScroll: true });
  }

  // ── Event Wiring ───────────────────────────────────────────────────────
  for (const launcher of launchers) {
    launcher.addEventListener('click', () => open(launcher));
  }

  tablist.addEventListener('click', event => {
    const btn = event.target.closest('[data-ach-tab]');
    if (btn) selectTab(btn.dataset.achTab);
  });

  tablist.addEventListener('keydown', event => {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(document.activeElement);
    if (index === -1) return;
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next !== -1) {
      event.preventDefault();
      selectTab(tabs[next].dataset.achTab);
    }
  });

  toolbar.addEventListener('click', event => {
    const filterBtn = event.target.closest('[data-ach-filter]');
    if (filterBtn) {
      activeFilter = filterBtn.dataset.achFilter;
      renderContent();
      return;
    }
    if (event.target.closest('.ach-open-collection')) {
      dialog.close();
      openCollectionBook?.();
    }
  });

  panelsHost.addEventListener('click', event => {
    const catTile = event.target.closest('[data-ach-open-cat]');
    if (catTile) {
      selectTab(catTile.dataset.achOpenCat);
      return;
    }
    const criterionBtn = event.target.closest('.ach-criterion-link');
    if (criterionBtn) {
      if (criterionBtn.dataset.achJump) {
        open(undefined, criterionBtn.dataset.achJump);
        return;
      }
      if (criterionBtn.dataset.achTour) {
        const tourId = criterionBtn.dataset.achTour;
        const stopId = criterionBtn.dataset.achStop || null;
        dialog.close();
        startAudioTour?.(tourId, stopId);
        return;
      }
      if (criterionBtn.dataset.achRoute) {
        const route = criterionBtn.dataset.achRoute;
        dialog.close();
        navigateRoute?.(route);
        return;
      }
    }
    const cardMain = event.target.closest('.ach-card-main[role="button"]');
    if (cardMain) {
      const id = cardMain.closest('.ach-card')?.dataset.achId;
      expandedId = expandedId === id ? null : id;
      renderContent();
      if (id) panelsHost.querySelector(`[data-ach-toggle="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    }
  });

  panelsHost.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const cardMain = event.target.closest('.ach-card-main[role="button"]');
    if (!cardMain) return;
    event.preventDefault();
    const id = cardMain.closest('.ach-card')?.dataset.achId;
    expandedId = expandedId === id ? null : id;
    renderContent();
    if (id) panelsHost.querySelector(`[data-ach-toggle="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  });

  resetBtn.addEventListener('click', () => {
    showResetConfirm(resetConfirm.hidden);
    if (!resetConfirm.hidden) cancelResetBtn.focus();
  });
  cancelResetBtn.addEventListener('click', () => {
    showResetConfirm(false);
    resetBtn.focus();
  });
  confirmResetBtn.addEventListener('click', () => {
    showResetConfirm(false);
    const didReset = progress.reset();
    if (didReset) toastQueue = toastQueue.filter(item => item.category === 'starships');
    refreshLaunchers();
    renderContent({ keepFocus: false });
    (undoBtn.hidden ? closeBtn : undoBtn).focus();
    if (didReset) announce(L(progress.hasUnsavedProgress ? unsavedProgressNotice : 'Achievement progress cleared.'));
    else if (progress.resetSaveFailed) announce(L(resetSaveFailureNotice));
  });
  undoBtn.addEventListener('click', () => {
    const didUndo = progress.undoReset();
    refreshLaunchers();
    renderContent({ keepFocus: false });
    (resetBtn.hidden ? closeBtn : resetBtn).focus();
    if (didUndo) announce(L(progress.hasUnsavedProgress ? unsavedProgressNotice : 'Previous achievement progress restored.'));
    else if (progress.resetSaveFailed) announce(L(resetSaveFailureNotice));
  });

  dialog.addEventListener('close', () => {
    if (opener?.isConnected && opener.getClientRects().length && !opener.disabled && !opener.closest('[inert]')) {
      opener.focus({ preventScroll: true });
    }
  });

  refreshLaunchers();
  function refreshExternalProgress() {
    progress.refresh();
    refreshLaunchers();
    if (dialog.open) renderContent();
  }
  window.addEventListener('wowcosmos:achievement-unlocked', refreshExternalProgress);
  window.addEventListener('pageshow', event => {
    if (event.persisted) refreshExternalProgress();
  });
  return {
    open,
    close() {
      if (dialog?.open) dialog.close();
    },
    notifyUnlocked,
    refresh() {
      refreshLaunchers();
      if (dialog.open) renderContent();
    },
  };
}
