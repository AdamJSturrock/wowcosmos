import { achievementById, achievementCategories } from './achievements-data.js';
import { achFormat, achLabel } from './achievements-i18n.js';
import { escape } from './cartography.js';
import { getLocale, localeMeta } from './i18n.js';

const icons = {
  compass: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.6 13.6 8.5 15.5 10.4 10.4 15.5 8.5"/></svg>',
  portal: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20V11a7 7 0 0 1 14 0v9"/><ellipse cx="12" cy="12" rx="3.5" ry="5.5"/><path d="M3 20h18"/></svg>',
  frost: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/><circle cx="12" cy="12" r="2.5"/></svg>',
  maelstrom: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 12c0-2 1.8-3.5 3.8-3.5 2.6 0 4.7 2.2 4.7 5 0 3.7-3.2 6.5-7.5 6.5-5 0-9-3.8-9-8.8C4 6 8.2 2.5 13.5 2.5c3 0 5.5 1 7.2 2.8"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19c4-4 8-7 13-11"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2.5 2.7 6.3 6.8.7-5.1 4.5 1.5 6.7L12 17.2 6.1 20.7l1.5-6.7-5.1-4.5 6.8-.7L12 2.5Z"/></svg>',
  anchor: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2.2"/><path d="M12 7.5V20M8 10h8M5 14a7 7 0 0 0 14 0"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
  veil: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9c0-4.2-3.4-9-9-9Z"/><path d="M12 7a5 5 0 0 0 0 10 3.5 3.5 0 0 1 0-10Z"/></svg>',
  wing: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 5c-6 0-11 3-14 8l-2 6 6-2c5-3 10-7 10-12Z"/><path d="M9 15c2.5-1.5 5-4 7-7"/></svg>',
  crystal: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 18 8 15 21 9 21 6 8 12 2"/><path d="M12 2v19M6 8h12"/></svg>',
  crown: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Z"/><path d="M4 21h16"/></svg>',
  cosmos: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-24 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(24 12 12)"/></svg>',
  hourglass: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12M6 21h12M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4"/></svg>',
  shield: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z"/></svg>',
  medal: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="6"/><path d="M8.5 3h7l-2 5.2h-3L8.5 3Z"/><path d="m12 11.5.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3.9-1.8Z"/></svg>',
  book: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6a7.5 7.5 0 0 0-8-1.5v13A7.5 7.5 0 0 1 12 19a7.5 7.5 0 0 1 8-1.5v-13A7.5 7.5 0 0 0 12 6v13"/></svg>',
  scroll: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a3 3 0 0 1 4-2.8V17a1 1 0 0 0 1 1h1"/><path d="M11 9h6M11 13h5"/></svg>',
  headphones: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="3.5" height="6" rx="1.5"/><rect x="17.5" y="13" width="3.5" height="6" rx="1.5"/></svg>',
  starship: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 16 12l4 4-8 2-8-2 4-4 4-9Z"/><path d="M12 18v3"/></svg>',
};

function iconSvg(name) {
  return icons[name] || icons.shield;
}

function formatEarnedDate(ts) {
  if (!ts) return '';
  try {
    const bcp47 = localeMeta(getLocale()).bcp47;
    return new Intl.DateTimeFormat(bcp47, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

export function createAchievementsUI({
  progress,
  navigateRoute,
  startAudioTour,
  openCollectionBook,
  getSoundEnabled = () => true,
}) {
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
        <div class="ach-crest" aria-hidden="true">${icons.shield}<span class="ach-crest-points">0</span></div>
        <div class="ach-hero-copy">
          <h2 id="achievements-title">${escape(L('Achievements'))}</h2>
          <p class="ach-hero-meta"></p>
        </div>
        <form method="dialog">
          <button class="ach-close" type="submit" aria-label="${escape(L('Close achievements'))}" autofocus>×</button>
        </form>
      </div>
      <div class="ach-overall-bar">
        <progress max="1" value="0"></progress>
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
      <button type="button" class="ach-button ach-reset" aria-controls="ach-reset-confirm" aria-expanded="false" hidden>${escape(L('Reset progress'))}</button>
      <button type="button" class="ach-button ach-undo" hidden>${escape(L('Undo reset'))}</button>
      <div id="ach-reset-confirm" class="ach-reset-confirm" role="group" aria-label="${escape(L('Confirm reset'))}" hidden>
        <p>${escape(L('Clear visited places, lore read, and audio tour progress? (Draenei ship sightings are managed in Collections.)'))}</p>
        <button type="button" class="ach-button ach-cancel-reset">${escape(L('Keep progress'))}</button>
        <button type="button" class="ach-button ach-confirm-reset">${escape(L('Reset progress'))}</button>
      </div>
    </footer>`;

  // Light-dismiss fallback for browsers without closedby (Safari).
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height
        && rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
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

  const supportsPopover = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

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
    if (supportsPopover) toast.setAttribute('popover', 'manual');
    const title = L(item.title);
    const kicker = L('Achievement Earned');
    toast.innerHTML = `
      <div class="ach-toast-icon">${iconSvg(item.icon)}</div>
      <button type="button" class="ach-toast-body">
        <span class="ach-toast-kicker">${escape(kicker)}</span>
        <strong class="ach-toast-title">${escape(title)}</strong>
        ${item.rewardTitle ? `<span class="ach-toast-reward">${escape(L('Reward Title'))}: ${escape(L(item.rewardTitle))}</span>` : ''}
      </button>
      <div class="ach-toast-points" aria-hidden="true">${item.points}</div>
      <button type="button" class="ach-toast-dismiss" aria-label="${escape(L('Dismiss notification'))}">×</button>`;

    const dismiss = () => {
      clearTimeout(activeToastTimer);
      if (supportsPopover) {
        try { toast.hidePopover(); } catch { /* ignore */ }
      }
      toast.remove();
      if (activeToastEl === toast) activeToastEl = null;
      if (toastQueue.length) setTimeout(showNextToast, 220);
    };

    const scheduleDismiss = (ms = 5200) => {
      clearTimeout(activeToastTimer);
      activeToastTimer = setTimeout(() => {
        if (!toast.matches(':hover, :focus-within')) dismiss();
      }, ms);
    };

    toast.querySelector('.ach-toast-dismiss').addEventListener('click', dismiss);
    toast.querySelector('.ach-toast-body').addEventListener('click', () => {
      dismiss();
      open(undefined, item.id);
    });
    toast.addEventListener('pointerleave', () => scheduleDismiss(2400));
    toast.addEventListener('focusout', () => scheduleDismiss(2400));

    toastRegion.append(toast);
    activeToastEl = toast;
    if (supportsPopover) {
      try { toast.showPopover(); } catch { /* ignore */ }
    }
    playCue(Boolean(item.meta));
    announce(`${kicker}: ${title}. ${item.points} ${L('pts')}.`);
    scheduleDismiss(5400);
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

  function renderTabs() {
    tablist.innerHTML = achievementCategories.map(cat => {
      const selected = cat.id === activeTab;
      return `<button type="button" role="tab" id="ach-tab-${cat.id}" data-ach-tab="${cat.id}"
        aria-selected="${selected}" tabindex="${selected ? '0' : '-1'}"${selected ? ' focusgroupstart' : ''}>
        <span>${escape(L(cat.label))}</span>
      </button>`;
    }).join('');
  }

  function renderAchievementCard(item) {
    const expanded = expandedId === item.id;
    const pct = item.target > 0 ? Math.round((item.current / item.target) * 100) : 0;
    const hasCriteria = Boolean(item.criteriaStatus?.length);
    const title = L(item.title);
    const desc = L(item.description);
    return `
      <article class="ach-card${item.complete ? ' is-earned' : ''}${item.meta ? ' is-meta' : ''}${expanded ? ' is-expanded' : ''}" data-ach-id="${escape(item.id)}">
        <div class="ach-card-main" ${hasCriteria ? `role="button" tabindex="0" aria-expanded="${expanded}"` : ''}>
          <div class="ach-card-icon">${iconSvg(item.icon)}</div>
          <div class="ach-card-copy">
            <div class="ach-card-head">
              <h3>${escape(title)}</h3>
              ${item.rewardTitle ? `<span class="ach-title-tag">${escape(L('Reward Title'))}: ${escape(L(item.rewardTitle))}</span>` : ''}
            </div>
            <p class="ach-card-desc">${escape(desc)}</p>
            <div class="ach-card-progress-row">
              ${item.complete
                ? `<span class="ach-earned-date">✓ ${escape(achFormat('earnedOn', d => `Earned ${d}`, formatEarnedDate(item.earnedAt)))}</span>`
                : `<div class="ach-mini-bar"><span style="width:${pct}%"></span></div>
                   <span class="ach-count">${escape(achFormat('progressLabel', (c, m) => `${c} / ${m}`, item.current, item.target))}</span>`}
              ${hasCriteria ? `<span class="ach-expand-hint" aria-hidden="true">${expanded ? '▴' : '▾'}</span>` : ''}
            </div>
          </div>
          <div class="ach-shield" title="${item.points} ${escape(L('pts'))}">
            <span>${item.points}</span>
          </div>
        </div>
        ${hasCriteria && expanded ? `
          <ul class="ach-criteria">
            ${item.criteriaStatus.map(c => {
              const labelText = L(c.label);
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
          <div class="ach-stat"><strong>${summary.visitedCount}</strong><span>${escape(L('Places Visited'))}</span></div>
          <div class="ach-stat"><strong>${summary.loreReadCount}</strong><span>${escape(L('Lore Read'))}</span></div>
          <div class="ach-stat"><strong>${summary.audioStopsCount}</strong><span>${escape(L('Tour Stops Heard'))}</span></div>
          <div class="ach-stat"><strong>${summary.sightingsCount} / 10</strong><span>${escape(L('Starships Found'))}</span></div>
        </div>
        ${summary.titles.length ? `
          <section class="ach-section">
            <h3>${escape(L('Earned Titles'))}</h3>
            <div class="ach-titles-list">
              ${summary.titles.map(t => `<span class="ach-title-pill">★ ${escape(L(t))}</span>`).join('')}
            </div>
          </section>` : ''}
        <section class="ach-section">
          <h3>${escape(L('Category Progress'))}</h3>
          <div class="ach-cat-grid">
            ${categories.map(cat => {
              const items = all.filter(a => a.category === cat.id);
              const done = items.filter(a => a.complete).length;
              const pct = items.length ? Math.round((done / items.length) * 100) : 0;
              return `<button type="button" class="ach-cat-tile" data-ach-open-cat="${cat.id}">
                <div class="ach-cat-tile-head">
                  <strong>${escape(L(cat.label))}</strong>
                  <span>${done} / ${items.length}</span>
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

  function renderContent() {
    const summary = progress.getSummary();
    const all = progress.evaluateAll();

    crestPoints.textContent = String(summary.points);
    heroMeta.textContent = `${summary.points} / ${summary.totalPoints} ${L('pts')} · ${summary.earnedCount} / ${summary.totalCount} ${L('Achievements')}`;
    overallProgress.max = summary.totalCount || 1;
    overallProgress.value = summary.earnedCount;
    overallLabel.textContent = `${Math.round((summary.earnedCount / (summary.totalCount || 1)) * 100)}%`;

    renderTabs();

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
    if (!progress.hasProgress) showResetConfirm(false);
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

  function selectTab(tabId, moveFocus = false) {
    activeTab = tabId;
    renderContent();
    const tab = tablist.querySelector(`[data-ach-tab="${tabId}"]`);
    if (tab) {
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (moveFocus) tab.focus();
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
    renderContent();
    if (dialog.open) return;
    showResetConfirm(false);
    opener = trigger || document.activeElement;
    dialog.showModal();
    dialog.scrollTop = 0;
    if (achievementId) {
      const card = dialog.querySelector(`[data-ach-id="${CSS.escape(achievementId)}"]`);
      card?.scrollIntoView({ block: 'nearest' });
    }
    closeBtn.focus({ preventScroll: true });
  }

  // ── Event Wiring ───────────────────────────────────────────────────────
  for (const launcher of launchers) {
    launcher.addEventListener('click', () => open(launcher));
  }

  tablist.addEventListener('click', event => {
    const btn = event.target.closest('[data-ach-tab]');
    if (btn) selectTab(btn.dataset.achTab, false);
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
      selectTab(tabs[next].dataset.achTab, true);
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
      selectTab(catTile.dataset.achOpenCat, false);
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
    progress.reset();
    refreshLaunchers();
    renderContent();
    announce(L('Achievement progress cleared.'));
  });
  undoBtn.addEventListener('click', () => {
    progress.undoReset();
    refreshLaunchers();
    renderContent();
    announce(L('Previous achievement progress restored.'));
  });

  dialog.addEventListener('close', () => {
    if (opener?.isConnected && opener.getClientRects().length && !opener.disabled && !opener.closest('[inert]')) {
      opener.focus({ preventScroll: true });
    }
  });

  refreshLaunchers();
  return {
    open,
    notifyUnlocked,
    refresh() {
      refreshLaunchers();
      if (dialog.open) renderContent();
    },
  };
}
