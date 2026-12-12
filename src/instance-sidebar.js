import { bossPrimaryRender } from './boss-renders.js';
import { itemRecordPath } from './library-paths.js';

let journalData;
let journalLoad;
const journalRequests = new WeakMap();
const defeatedByRun = new Map();

export function instanceRunDefeatedBossIds(scope) {
  if (!scope) return new Set();
  if (!defeatedByRun.has(scope)) {
    let defeated = [];
    try {
      const stored = JSON.parse(sessionStorage.getItem(`atlas-instance-run:${scope}`));
      if (Array.isArray(stored)) defeated = stored.filter(id => typeof id === 'string');
    } catch { /* In-memory progress still works if storage is unavailable. */ }
    defeatedByRun.set(scope, new Set(defeated));
  }
  return new Set(defeatedByRun.get(scope));
}

function saveInstanceRun(scope, defeated) {
  defeatedByRun.set(scope, defeated);
  try {
    const key = `atlas-instance-run:${scope}`;
    if (defeated.size) sessionStorage.setItem(key, JSON.stringify([...defeated]));
    else sessionStorage.removeItem(key);
  } catch { /* Keep current-tab progress. */ }
}

export function toggleInstanceRunBoss(scope, bossId) {
  if (!scope || bossId == null) return;
  const defeated = instanceRunDefeatedBossIds(scope);
  const id = String(bossId);
  if (!defeated.delete(id)) defeated.add(id);
  saveInstanceRun(scope, defeated);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function action(name, text, onClick) {
  const button = element('button', 'instance-sidebar-action', text);
  button.type = 'button';
  button.dataset.instanceSidebarAction = name;
  button.addEventListener('click', onClick);
  return button;
}

export function renderInstanceBossPortrait(boss) {
  const portrait = element('span', 'instance-sidebar-portrait', '◆');
  portrait.setAttribute('aria-hidden', 'true');
  const render = bossPrimaryRender(boss);
  if (render) {
    const image = element('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.draggable = false;
    image.width = 32;
    image.height = 32;
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = render.url;
    portrait.append(image);
  }
  return portrait;
}

export function renderInstanceBossJournal(container, journalInstanceId, boss, {
  label = text => text,
  previouslyOpen = new Set(),
} = {}) {
  const request = Symbol();
  journalRequests.set(container, request);
  container.replaceChildren();
  if (!journalInstanceId || !boss) return;
  const render = data => {
    if (journalRequests.get(container) !== request) return;
    const entry = data?.entries[`${journalInstanceId}:${boss.id}`];
    if (!entry) return;
    const [items, spells] = entry;
    const journal = element('div', 'instance-sidebar-journal');
    const groups = [
      ['abilities', label('Abilities'), 'spell', spells, data.spells],
      ['loot', label('Loot'), 'item', items, data.items],
    ];
    for (const [key, title, type, ids, names] of groups) {
      if (!ids.length) continue;
      const section = element('details', 'instance-sidebar-journal-section');
      section.dataset.instanceSidebarJournal = key;
      section.open = previouslyOpen.has(key);
      const summary = element('summary', '', title);
      summary.dataset.instanceSidebarAction = key;
      const list = element('ul', 'instance-sidebar-journal-list');
      for (const id of ids) {
        const row = element('li');
        const link = element('a', '', names[id]);
        link.href = `https://www.wowhead.com/${type}=${id}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        if (type === 'item') {
          link.href = itemRecordPath(id);
          link.removeAttribute('target');
          link.removeAttribute('rel');
        }
        link.dataset.instanceSidebarJournalItem = `${key}:${id}`;
        row.append(link);
        list.append(row);
      }
      section.append(summary, element('p', '', label('Varies by difficulty.')), list);
      journal.append(section);
    }
    if (journal.childElementCount) container.append(journal);
  };

  if (journalData) {
    render(journalData);
  } else {
    journalLoad ??= import('./instance-journal-data.js').then(module => {
      journalData = module.default;
      return journalData;
    }).catch(() => { journalLoad = undefined; });
    journalLoad.then(render);
  }
}

function encounterDetails(boss, floor, {
  label, onOpenBoss, onOpenModel, canOpenModel, onLocateBoss, retailJournalInstanceId, previouslyOpen,
  runScope, isDefeated, onMarkDefeated, edition,
}) {
  const details = element('div', 'instance-sidebar-boss-details');
  details.id = 'instance-sidebar-boss-details';
  if (boss.summary) details.append(element('p', '', boss.summary));

  const actions = element('div', 'instance-sidebar-detail-actions');
  if (onOpenBoss) {
    const open = action('boss-details', label('Boss details'), () => onOpenBoss(boss, floor));
    open.setAttribute('aria-haspopup', 'dialog');
    actions.append(open);
  }
  if (onOpenModel && canOpenModel?.(boss)) {
    const model = action('boss-model', label('View 3D model'), () => onOpenModel(boss, floor));
    model.setAttribute('aria-haspopup', 'dialog');
    actions.append(model);
  }
  if (onLocateBoss && boss.pos?.length === 2 && boss.pos.every(Number.isFinite)) {
    actions.append(action('locate-boss', label('Show on map'), () => onLocateBoss(boss, floor)));
  }
  if (edition) {
    const report = element('button', 'instance-sidebar-action', label('Report an issue'));
    report.type = 'button';
    report.setAttribute('aria-haspopup', 'dialog');
    report.setAttribute('aria-controls', 'report-issue-dialog');
    report.dataset.openReportIssue = '';
    report.dataset.instanceSidebarAction = 'report-boss';
    report.dataset.correctionEntity = `boss-${boss.id}`;
    report.dataset.correctionEdition = edition;
    actions.append(report);
  }
  if (runScope) {
    const mark = element('input');
    mark.type = 'checkbox';
    mark.checked = isDefeated;
    mark.dataset.instanceSidebarAction = 'mark-defeated';
    mark.addEventListener('change', onMarkDefeated);
    const markLabel = element('label', 'instance-sidebar-action instance-sidebar-mark');
    markLabel.append(mark, element('span', '', label('Defeated')));
    actions.append(markLabel);
  }
  if (actions.childElementCount) details.append(actions);
  if (retailJournalInstanceId) {
    const journal = element('div');
    renderInstanceBossJournal(journal, retailJournalInstanceId, boss, { label, previouslyOpen });
    details.append(journal);
  }
  return details;
}

export function renderInstanceSidebar(container, options) {
  const {
    title, kind, floors, activeFloor, selectedBossId, label = text => text,
    onSelectFloor, onSelectBoss, onOpenBoss, onOpenModel, canOpenModel, onLocateBoss, onOpenStack, onStreetView,
    retailJournalInstanceId, runScope, edition,
  } = options;
  const focused = document.activeElement;
  const focusedData = container.contains(focused) ? focused.dataset : null;
  const priorBoss = container.querySelector('[data-instance-sidebar-boss][aria-current="true"]');
  const previouslyOpen = new Set(priorBoss?.dataset.instanceSidebarBoss === String(selectedBossId)
    ? Array.from(container.querySelectorAll('[data-instance-sidebar-journal][open]'), section => section.dataset.instanceSidebarJournal)
    : []);

  container.dataset.instanceKind = kind;
  container.setAttribute('aria-labelledby', 'instance-sidebar-title');
  const head = element('div', 'instance-sidebar-head');
  const titleElement = element('h2', 'instance-sidebar-title', title);
  titleElement.id = 'instance-sidebar-title';
  head.append(element('p', 'instance-sidebar-kind', label(kind === 'raid' ? 'Raid' : 'Dungeon')), titleElement);

  if (onOpenStack || onStreetView) {
    const controls = element('div', 'instance-sidebar-actions');
    if (onOpenStack) {
      const stack = action('stack', label('3D floor view'), onOpenStack);
      stack.setAttribute('aria-haspopup', 'dialog');
      stack.setAttribute('aria-controls', 'instance-floor-view');
      controls.append(stack);
    }
    if (onStreetView) {
      const streetView = action('street-view', label('Street View'), onStreetView);
      streetView.setAttribute('aria-haspopup', 'dialog');
      streetView.setAttribute('aria-controls', 'streetview-dialog');
      controls.append(streetView);
    }
    head.append(controls);
  }

  if (floors.length > 1 && onSelectFloor) {
    const floorLabel = element('label', 'instance-sidebar-floor-control');
    floorLabel.append(element('span', '', label('Floor')));
    const select = element('select');
    select.dataset.instanceSidebarFloor = '';
    for (const floor of floors) {
      const option = element('option', '', floor.name);
      option.value = String(floor.floor);
      option.selected = floor.floor === activeFloor;
      select.append(option);
    }
    select.addEventListener('change', () => {
      const floor = floors.find(item => String(item.floor) === select.value);
      if (floor) onSelectFloor(floor);
    });
    floorLabel.append(select);
    head.append(floorLabel);
  }

  const encounters = element('div', 'instance-sidebar-encounters');
  encounters.append(element('h3', 'instance-sidebar-heading', label('Bosses')));
  const defeated = instanceRunDefeatedBossIds(runScope);
  const bossIds = new Set(floors.flatMap(floor => (floor.bosses || []).map(boss => String(boss.id))));
  if (runScope && bossIds.size) {
    const progress = element('div', 'instance-sidebar-run');
    const defeatedCount = [...bossIds].filter(id => defeated.has(id)).length;
    const runStatus = element('span', '', `${label('Run progress')} · ${defeatedCount}/${bossIds.size}`);
    progress.append(runStatus);
    if (defeatedCount) {
      progress.append(action('reset-run', label('Reset run'), () => {
        saveInstanceRun(runScope, new Set());
        renderInstanceSidebar(container, options);
        const next = container.querySelector('[data-instance-sidebar-boss][aria-current="true"]')
          || container.querySelector('[data-instance-sidebar-boss]');
        next?.focus({ preventScroll: true });
      }));
    }
    encounters.append(progress);
  }
  for (const floor of floors) {
    if (!floor.bosses?.length) continue;
    const group = element('div', 'instance-sidebar-boss-group');
    group.classList.toggle('is-active', floor.floor === activeFloor);
    if (floors.length > 1) group.append(element('h4', 'instance-sidebar-floor-name', floor.name));
    const bosses = element('ul', 'instance-sidebar-bosses');
    for (const boss of floor.bosses) {
      const item = element('li');
      const selected = selectedBossId != null && String(boss.id) === String(selectedBossId);
      const isDefeated = defeated.has(String(boss.id));
      const row = element(onSelectBoss ? 'button' : 'span', 'instance-sidebar-boss');
      row.append(renderInstanceBossPortrait(boss), element('span', '', boss.name));
      if (isDefeated) {
        const check = element('span', 'instance-sidebar-boss-check', '✓');
        check.setAttribute('aria-hidden', 'true');
        row.append(check, element('span', 'visually-hidden', label('Defeated')));
        row.dataset.defeated = 'true';
      }
      if (onSelectBoss) {
        row.type = 'button';
        row.dataset.instanceSidebarBoss = String(boss.id);
        row.addEventListener('click', () => onSelectBoss(boss, floor));
      }
      if (selected) {
        row.setAttribute('aria-current', 'true');
        row.setAttribute('aria-controls', 'instance-sidebar-boss-details');
      }
      item.append(row);
      if (selected) {
        item.append(encounterDetails(boss, floor, {
          label, onOpenBoss, onOpenModel, canOpenModel, onLocateBoss, retailJournalInstanceId,
          previouslyOpen, runScope, isDefeated, edition,
          onMarkDefeated: () => {
            toggleInstanceRunBoss(runScope, boss.id);
            renderInstanceSidebar(container, options);
          },
        }));
      }
      bosses.append(item);
    }
    group.append(bosses);
    encounters.append(group);
  }
  if (encounters.childElementCount === 1) {
    encounters.append(element('p', 'instance-sidebar-empty', label('No encounters listed.')));
  }

  container.replaceChildren(head, encounters);
  if (focusedData) {
    const control = Array.from(container.querySelectorAll('[data-instance-sidebar-action], [data-instance-sidebar-boss], [data-instance-sidebar-floor], [data-instance-sidebar-journal-item]')).find(node =>
      Object.entries(focusedData).some(([key, value]) => node.dataset[key] === value));
    control?.focus({ preventScroll: true });
  }
}
