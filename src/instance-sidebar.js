import { bossPrimaryRender } from './boss-renders.js';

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

function bossPortrait(boss) {
  const portrait = element('span', 'instance-sidebar-portrait', '◆');
  portrait.setAttribute('aria-hidden', 'true');
  const render = bossPrimaryRender(boss);
  if (render) {
    const image = element('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.width = 32;
    image.height = 32;
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = render.url;
    portrait.append(image);
  }
  return portrait;
}

function encounterDetails(boss, floor, { label, onOpenBoss, onOpenModel, canOpenModel, onLocateBoss }) {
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
  if (actions.childElementCount) details.append(actions);
  return details;
}

export function renderInstanceSidebar(container, {
  title,
  kind,
  floors,
  activeFloor,
  selectedBossId,
  label = text => text,
  onSelectFloor,
  onSelectBoss,
  onOpenBoss,
  onOpenModel,
  canOpenModel,
  onLocateBoss,
  onOpenStack,
  onStreetView,
}) {
  const focused = document.activeElement;
  const focusedData = container.contains(focused) ? focused.dataset : null;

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
  for (const floor of floors) {
    if (!floor.bosses?.length) continue;
    const group = element('div', 'instance-sidebar-boss-group');
    group.classList.toggle('is-active', floor.floor === activeFloor);
    if (floors.length > 1) group.append(element('h4', 'instance-sidebar-floor-name', floor.name));
    const bosses = element('ul', 'instance-sidebar-bosses');
    for (const boss of floor.bosses) {
      const item = element('li');
      const selected = selectedBossId != null && String(boss.id) === String(selectedBossId);
      const row = element(onSelectBoss ? 'button' : 'span', 'instance-sidebar-boss');
      row.append(bossPortrait(boss), element('span', '', boss.name));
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
      if (selected) item.append(encounterDetails(boss, floor, { label, onOpenBoss, onOpenModel, canOpenModel, onLocateBoss }));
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
    const control = Array.from(container.querySelectorAll('button, select')).find(node =>
      Object.entries(focusedData).some(([key, value]) => node.dataset[key] === value));
    control?.focus({ preventScroll: true });
  }
}
