import { createInstanceCutawayScene, cutawayBounds, positionOnCutaway } from './instance-cutaway-scene.js';
import { getInstanceFloorMask, isNativeInstanceFloorMask } from './instance-floor-mask.js';
import { instanceFloorLinks } from './instance-floor-links.js';
import { floorStackLayout } from './instance-floor-layout.js';
import { distinctMappedBosses } from './instances.js';
import { createFloorAtlasSettings } from './instance-floor-settings.js';
import { instanceFloorEntrances } from './instance-floor-entrances.js';
import { renderInstanceFloorGuide } from './instance-floor-guide.js';
import { planAlternateInstanceFloorRoute, planInstanceFloorRoute } from './instance-floor-routes.js';
import { createInstanceRouteOverlay } from './instance-route-overlay.js';
import { instanceMinimapFloor, loadLocalInstanceMinimap } from './instance-minimap.js';
import { instanceMinimapContours } from './instance-minimap-contours.js';
import { instanceRunDefeatedBossIds, renderInstanceBossJournal, renderInstanceBossPortrait, toggleInstanceRunBoss } from './instance-sidebar.js';
import { getLocalCascStatus, pickAndConnectLocalCasc } from './streetview-local-casc.js';

const imageWidth = 1002;
const defaultImageHeight = 668;
const startingCamera = { yaw: -29, pitch: 39, zoom: 1, panX: 0, panY: 0 };
const radians = Math.PI / 180;
const activeViews = new WeakMap();

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function button(className, text, accessibleName) {
  const node = element('button', className, text);
  node.type = 'button';
  if (accessibleName) {
    node.setAttribute('aria-label', accessibleName);
    node.title = accessibleName;
  }
  return node;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function coordinatesFor(boss) {
  const [x, y] = boss.pos ?? [];
  if (Number.isFinite(x) && x >= 0 && x <= 1 && Number.isFinite(y) && y >= 0 && y <= 1) return [x, y];
  return null;
}

export function openInstanceFloorView(dialog, {
  title, instanceId, edition, expansionId, retailJournalInstanceId, runScope, floors, activeFloor,
  onSelectFloor, onOpenFloor, onSelectBoss, onStreetView, onRunChange,
  hasBossModel, onOpenBossModel,
  label = value => value,
}) {
  if (!dialog || !floors?.length || dialog.open) return;
  activeViews.get(dialog)?.();
  floors = floors.map(floor => ({ ...floor, bosses: distinctMappedBosses(floor.bosses) }));

  const events = new AbortController();
  const listen = (node, type, handler, options) => node.addEventListener(type, handler, { ...options, signal: events.signal });
  let selectedIndex = Math.max(0, floors.findIndex(floor => floor.floor === activeFloor));
  let isolated = false;
  let exploded = false;
  let separation = 0;
  let separationMotion = null;
  let panMap = false;
  let walls = true;
  let hoveredFloor = null;
  let hoveredPassage = null;
  let selectedBoss = null;
  let routePlan = null;
  let arrival = null;
  let modelRequest = 0;
  let displayArt = false;
  let displayNative = false;
  let nativeRequest = 0;
  let runChanged = false;
  let defeatedBosses = instanceRunDefeatedBossIds(runScope);
  let pendingFrame = 0;
  const pointers = new Map();
  let pinch = null;
  let lastOrbit = -Infinity;
  const camera = { ...startingCamera };
  const settings = createFloorAtlasSettings({ label, onChange: schedulePaint });

  const heading = element('h2', 'floor-atlas-title', title);
  heading.id = `${dialog.id}-title`;
  const close = button('floor-atlas-icon-button floor-atlas-close', '×', label('Close floor atlas'));
  const header = element('header', 'floor-atlas-header');
  const cutawayMode = button('floor-atlas-mode', label('Cutaway'));
  cutawayMode.dataset.floorAtlasMode = 'cutaway';
  const illustratedMode = button('floor-atlas-mode', label('Illustrated'));
  illustratedMode.dataset.floorAtlasMode = 'illustrated';
  const minimapMode = button('floor-atlas-mode', label('Minimap'));
  minimapMode.dataset.floorAtlasMode = 'minimap';
  const modes = element('div', 'floor-atlas-mode-group');
  modes.setAttribute('role', 'group');
  modes.setAttribute('aria-label', label('Map style'));
  modes.append(cutawayMode, illustratedMode, minimapMode);
  const headerActions = element('div', 'floor-atlas-header-actions');
  headerActions.append(modes, settings.element, close);
  header.append(heading, headerActions);
  dialog.setAttribute('aria-labelledby', heading.id);

  const stage = element('div', 'floor-atlas-stage');
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', label('3D floor atlas'));
  const scene = element('div', 'floor-atlas-scene');
  scene.style.setProperty('--floor-atlas-plate-width', `${imageWidth}px`);
  const cutawayCanvas = element('canvas', 'floor-atlas-cutaway');
  cutawayCanvas.setAttribute('aria-hidden', 'true');
  scene.append(cutawayCanvas);
  const cutaway = createInstanceCutawayScene(cutawayCanvas);
  const routeCanvas = element('canvas', 'floor-atlas-route-canvas');
  routeCanvas.hidden = true;
  routeCanvas.setAttribute('aria-hidden', 'true');
  scene.append(routeCanvas);
  const routeOverlay = createInstanceRouteOverlay(routeCanvas);
  const nativeMap = element('img', 'floor-atlas-native-map');
  nativeMap.alt = '';
  nativeMap.hidden = true;
  nativeMap.draggable = false;
  const nativeStatus = element('p', 'floor-atlas-native-status');
  nativeStatus.hidden = true;
  nativeStatus.setAttribute('role', 'status');
  scene.append(nativeMap, nativeStatus);
  const stageCaption = element('div', 'floor-atlas-stage-caption');
  const floorName = element('p', 'floor-atlas-current');
  floorName.setAttribute('aria-live', 'polite');
  floorName.setAttribute('aria-atomic', 'true');
  const sourceLabel = element('p', 'floor-atlas-source');
  stageCaption.append(floorName, sourceLabel);
  const previousFloor = button('floor-atlas-icon-button', '‹', label('Previous floor'));
  const nextFloor = button('floor-atlas-icon-button', '›', label('Next floor'));
  const floorNumber = element('span', 'floor-atlas-position');
  const floorStepper = element('div', 'floor-atlas-stepper');
  floorStepper.hidden = floors.length < 2;
  floorStepper.setAttribute('role', 'group');
  floorStepper.setAttribute('aria-label', label('Floors'));
  floorStepper.append(previousFloor, floorNumber, nextFloor);
  const compass = element('div', 'floor-atlas-compass');
  compass.setAttribute('aria-hidden', 'true');
  const compassRing = element('span', 'floor-atlas-compass-ring');
  compassRing.append(element('span', 'floor-atlas-needle'));
  compass.append(compassRing);
  const hint = element('p', 'floor-atlas-hint');
  hint.id = `${dialog.id}-hint`;
  const dragHint = element('span', '', label('Drag to orbit'));
  hint.append(dragHint, element('span', 'floor-atlas-wheel-hint', label('Scroll to zoom')));
  const keyboardHint = element('span', 'floor-atlas-keyboard-hint', label('Use arrow keys to orbit, plus and minus to zoom, and Home to reset.'));
  keyboardHint.id = `${dialog.id}-keyboard-hint`;
  stage.setAttribute('aria-describedby', `${hint.id} ${keyboardHint.id}`);

  const rotateLeft = button('floor-atlas-icon-button', '↶', label('Rotate left'));
  const rotateRight = button('floor-atlas-icon-button', '↷', label('Rotate right'));
  const zoomOut = button('floor-atlas-icon-button', '−', label('Zoom out'));
  const zoomIn = button('floor-atlas-icon-button', '+', label('Zoom in'));
  const reset = button('floor-atlas-icon-button', '↺', label('Reset view'));
  const pan = button('floor-atlas-icon-button', '✥', label('Pan map'));
  pan.setAttribute('aria-pressed', 'false');
  const stack = button('floor-atlas-control', label('Stack'), label('Stack floors'));
  const explode = button('floor-atlas-control floor-atlas-explode', label('Explode floors'));
  explode.setAttribute('aria-pressed', 'false');
  const isolate = button('floor-atlas-control', label('Isolate floor'));
  isolate.hidden = floors.length < 2;
  isolate.setAttribute('aria-pressed', 'false');
  const showWalls = button('floor-atlas-control floor-atlas-wall-control', label('Walls'));
  showWalls.setAttribute('aria-pressed', 'true');
  const spread = element('input');
  spread.type = 'range';
  spread.min = '0.35';
  spread.max = '1';
  spread.step = '0.05';
  spread.value = '0.85';
  spread.setAttribute('aria-label', label('Floor spacing'));
  const spreadControl = element('label', 'floor-atlas-spread');
  spreadControl.append(element('span', '', label('Spacing')), spread);
  const orbitControls = element('div', 'floor-atlas-control-group');
  orbitControls.append(rotateLeft, rotateRight);
  const zoomControls = element('div', 'floor-atlas-control-group');
  zoomControls.append(zoomOut, zoomIn);
  const controls = element('div', 'floor-atlas-controls');
  const cameraDock = element('div', 'floor-atlas-camera-dock');
  cameraDock.setAttribute('role', 'group');
  cameraDock.setAttribute('aria-label', label('Camera controls'));
  cameraDock.append(orbitControls, zoomControls, pan, reset);
  const presentation = element('div', 'floor-atlas-presentation');
  presentation.setAttribute('role', 'group');
  presentation.setAttribute('aria-label', label('Floor presentation'));
  presentation.append(stack, explode, isolate);
  controls.append(cameraDock, presentation);
  settings.viewControls.append(showWalls, spreadControl);
  stage.append(scene, stageCaption, floorStepper, compass, hint, keyboardHint, controls);

  const floorList = element('ol', 'floor-atlas-list');
  const floorSection = element('section', 'floor-atlas-floor-section');
  floorSection.append(floorList);
  const bossList = element('ul', 'floor-atlas-boss-list');
  const bossSection = element('section', 'floor-atlas-boss-section');
  const encounter = element('div', 'floor-atlas-encounter');
  encounter.hidden = true;
  bossSection.append(encounter, bossList);
  const passagesSection = element('section', 'floor-atlas-passages');
  const passageList = element('ul', 'floor-atlas-passage-list');
  passagesSection.append(element('h3', 'floor-atlas-section-title', label('Passages')), passageList);
  const guideSection = element('details', 'floor-atlas-guide');
  const guideContent = element('div', 'floor-atlas-guide-body');
  guideSection.append(element('summary', '', label('Dungeon guide')), guideContent);
  guideSection.hidden = !renderInstanceFloorGuide(guideContent, { instanceId, edition, expansionId, disclosure: false, label });
  const entrancesSection = element('div', 'floor-atlas-entrances');
  const routeSection = element('details', 'floor-atlas-route');
  const routeForm = element('form', 'floor-atlas-route-form');
  const routeStart = element('select');
  routeStart.dataset.floorAtlasRoute = 'start';
  const routeDestination = element('select');
  routeDestination.dataset.floorAtlasRoute = 'destination';
  const startField = element('label');
  startField.append(element('span', '', label('Start')), routeStart);
  const destinationField = element('label');
  destinationField.append(element('span', '', label('Destination')), routeDestination);
  const routeActions = element('div', 'floor-atlas-route-actions');
  const plotRoute = button('floor-atlas-action', label('Plot route'));
  plotRoute.type = 'submit';
  const alternateRoute = button('floor-atlas-action', label('Alternate route'));
  const clearRoute = button('floor-atlas-action', label('Clear route'));
  alternateRoute.hidden = true;
  clearRoute.hidden = true;
  routeActions.append(plotRoute, alternateRoute, clearRoute);
  const routeStatus = element('p', 'floor-atlas-route-status');
  routeStatus.setAttribute('role', 'status');
  routeForm.append(startField, destinationField, routeActions, routeStatus);
  routeSection.append(element('summary', '', label('Route')), routeForm);
  routeSection.hidden = true;
  const artworkStatus = element('p', 'floor-atlas-art-status');
  artworkStatus.setAttribute('role', 'status');
  const openFloor = button('floor-atlas-action floor-atlas-action--primary', label('Open floor map'));
  openFloor.hidden = !onOpenFloor;
  const streetView = button('floor-atlas-action', label('Street View'), label('Open instance Street View'));
  streetView.hidden = !onStreetView;
  const actions = element('footer', 'floor-atlas-actions');
  actions.append(artworkStatus, openFloor, streetView);
  const sidebar = element('aside', 'floor-atlas-sidebar');
  const tabs = element('div', 'floor-atlas-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', label('3D floor atlas'));
  const panelDeck = element('div', 'floor-atlas-panel-deck');
  const navigator = new Map();
  let visiblePanel = 'floors';
  for (const [id, name, children] of [
    ['floors', 'Floors', [floorSection, guideSection]],
    ['bosses', 'Bosses', [bossSection]],
    ['route', 'Route', [entrancesSection, passagesSection, routeSection]],
  ]) {
    const tab = button('floor-atlas-tab', label(name));
    const panel = element('div', 'floor-atlas-panel');
    tab.id = `${dialog.id}-${id}-tab`;
    panel.id = `${dialog.id}-${id}-panel`;
    tab.dataset.floorAtlasTab = id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    listen(tab, 'click', () => openNavigator(id));
    panel.append(...children);
    tabs.append(tab);
    panelDeck.append(panel);
    navigator.set(id, { tab, panel });
  }
  sidebar.append(tabs, panelDeck, actions);

  const views = floors.map((floor, index) => {
    const layer = element('div', 'floor-atlas-layer');
    const underlay = element('div', 'floor-atlas-underlay');
    const board = button('floor-atlas-board', '', floor.name);
    board.tabIndex = -1;
    const flag = button('floor-atlas-exploded-label', String(index + 1), floor.name);
    flag.tabIndex = -1;
    flag.hidden = true;
    listen(flag, 'click', () => selectFloor(index));
    const map = element('img', 'floor-atlas-map');
    map.alt = '';
    map.draggable = false;
    map.decoding = 'async';
    map.loading = index === selectedIndex ? 'eager' : 'lazy';
    map.fetchPriority = index === selectedIndex ? 'high' : 'low';
    const item = element('li', 'floor-atlas-floor-row');
    const choice = button('floor-atlas-floor-choice', '');
    choice.append(element('span', 'floor-atlas-floor-number', String(index + 1)), element('span', '', floor.name));
    item.append(choice);
    floorList.append(item);
    board.append(map);
    layer.append(underlay, board, flag);

    const contours = cutaway ? getInstanceFloorMask(floor) : null;
    const view = {
      floor, layer, underlay, board, choice, flag, map, contours,
      bounds: contours?.length ? cutawayBounds(contours) : null,
      imageHeight: defaultImageHeight, unavailable: !floor.image,
      passagePins: [], entryPins: [],
      minimapSource: instanceMinimapFloor(instanceId, floor.floor, edition),
    };
    view.pins = (floor.bosses ?? []).flatMap(boss => {
      const pos = coordinatesFor(boss);
      if (!pos) return [];
      const pin = onSelectBoss ? button('floor-atlas-pin', '', boss.name) : element('span', 'floor-atlas-pin');
      pin.tabIndex = -1;
      pin.dataset.bossId = String(boss.id);
      pin.append(renderInstanceBossPortrait(boss));
      if (onSelectBoss) listen(pin, 'click', () => selectBoss(boss, true));
      layer.append(pin);
      return [{ pin, pos, boss, cutawayPosition: positionOnCutaway(contours, pos) }];
    });
    scene.append(layer);

    listen(board, 'click', () => selectFloor(index));
    listen(choice, 'click', () => selectFloor(index));
    listen(map, 'load', () => {
      if (map.naturalWidth) view.imageHeight = imageWidth * map.naturalHeight / map.naturalWidth;
      schedulePaint();
    });
    listen(map, 'error', () => {
      view.unavailable = true;
      board.dataset.unavailable = 'true';
      if (index === selectedIndex) updateFloorActions(view);
      schedulePaint();
    });
    if (floor.image) map.src = floor.image;
    else board.dataset.unavailable = 'true';
    return view;
  });

  const hasCutaway = views.some(view => view.bounds);
  const hasNative = views.some(view => view.minimapSource);
  modes.hidden = !hasCutaway && !hasNative;
  cutawayMode.hidden = !hasCutaway;
  displayArt = !hasCutaway;

  const indexByFloor = new Map(views.map((view, index) => [view.floor.floor, index]));
  const passages = [];
  const floorLinks = instanceFloorLinks(instanceId, floors);
  for (const link of floorLinks) {
    const from = indexByFloor.get(link.from.floor);
    const to = indexByFloor.get(link.to.floor);
    if (from == null || to == null) continue;
    const passage = passages.length;
    const departure = addPassagePin(from, link.from.pos, to, link.to.pos, passage);
    const destination = addPassagePin(to, link.to.pos, from, link.from.pos, passage);
    passages.push([departure, destination]);
  }
  const entrances = instanceFloorEntrances(instanceId, floors);
  for (const entrance of entrances) addEntrancePin(entrance);
  entrancesSection.hidden = !entrances.length;
  const routeFloors = views.filter(view => view.bounds).map(({ contours, floor }) => ({ floor: floor.floor, contours }));
  const routePoints = new Map();
  for (const { id, floor, arrivalPos, pos, name } of entrances) {
    const contours = views[indexByFloor.get(floor)]?.contours;
    const start = arrivalPos || pos;
    if (positionOnCutaway(contours, start)) routePoints.set(`entrance-${id}`, { floor, pos: start, name: label(name) });
  }
  for (const [index, link] of floorLinks.entries()) {
    for (const direction of ['from', 'to']) {
      const endpoint = link[direction];
      const view = views[indexByFloor.get(endpoint.floor)];
      if (!view?.bounds || !endpoint.pos) continue;
      routePoints.set(`passage-${index}-${direction}`, {
        ...endpoint, name: `${label('Passage')} ${index + 1} · ${view.floor.name}`,
      });
    }
  }
  for (const view of views) {
    for (const { boss, pos, cutawayPosition } of view.pins) {
      if (cutawayPosition) routePoints.set(`boss-${boss.id}`, { floor: view.floor.floor, pos, name: boss.name, boss });
    }
  }
  for (const [key, point] of routePoints) {
    routeStart.add(new Option(point.name, key));
    routeDestination.add(new Option(point.name, key));
  }
  if (routePoints.size > 1) {
    const spireRoute = instanceId === 'lower-blackrock-spire' && routePoints.has('boss-390') && routePoints.has('boss-394');
    const [startKey, start] = spireRoute ? ['boss-390', routePoints.get('boss-390')] : routePoints.entries().next().value;
    const nearbyBoss = [...routePoints.entries()].find(([key, point]) => key !== startKey && point.boss && point.floor === start.floor);
    routeStart.value = startKey;
    routeDestination.value = spireRoute ? 'boss-394' : nearbyBoss?.[0] ?? routeDestination.options[1].value;
  }

  const body = element('div', 'floor-atlas-body');
  const encounterChoices = views.flatMap(({ floor }, floorIndex) =>
    (floor.bosses ?? []).map(boss => ({ boss, floorIndex, floorName: floor.name })));
  bossList.append(...encounterChoices.map(({ boss, floorIndex, floorName }, index) => {
    const entry = element('li', 'floor-atlas-boss-row');
    const choice = onSelectBoss ? button('floor-atlas-boss-choice', '') : element('span', 'floor-atlas-boss-choice');
    const name = element('span', 'floor-atlas-boss-name', boss.name);
    if (views.length > 1) name.append(element('span', 'floor-atlas-boss-floor', floorName));
    choice.append(renderInstanceBossPortrait(boss), name);
    if (onSelectBoss) {
      choice.dataset.bossIndex = String(index);
      choice.dataset.bossId = String(boss.id);
      choice.dataset.bossFloor = String(floorIndex);
    }
    entry.append(choice);
    return entry;
  }));
  bossSection.hidden = !encounterChoices.length;

  body.append(stage, sidebar);
  dialog.replaceChildren(header, body);

  function openNavigator(id) {
    visiblePanel = navigator.get(id).tab.hidden ? 'floors' : id;
    for (const [key, { tab, panel }] of navigator) {
      const active = key === visiblePanel;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panel.hidden = !active;
    }
    if (visiblePanel !== 'floors') return;
    const { panel } = navigator.get('floors');
    const bounds = panel.getBoundingClientRect();
    const row = views[selectedIndex].choice.getBoundingClientRect();
    if (row.top < bounds.top) panel.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) panel.scrollTop += row.bottom - bounds.bottom;
  }

  function syncNavigator() {
    navigator.get('bosses').tab.hidden = !bossList.childElementCount;
    navigator.get('route').tab.hidden = entrancesSection.hidden && passagesSection.hidden && routeSection.hidden;
    openNavigator(visiblePanel);
  }

  listen(tabs, 'keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const available = [...navigator].filter(([, { tab }]) => !tab.hidden);
    const index = available.findIndex(([id]) => id === visiblePanel);
    const step = event.key === 'ArrowLeft' ? -1 : 1;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1
      : (index + step + available.length) % available.length;
    const [id, { tab }] = available[target];
    openNavigator(id);
    tab.focus();
  });

  function activateBoss(boss, floor) {
    dialog.close();
    onSelectBoss(boss, floor);
  }

  function addEntrancePin(entrance) {
    const index = indexByFloor.get(entrance.floor);
    const view = views[index];
    const pin = button('floor-atlas-entry', '↳', label(entrance.name));
    pin.tabIndex = -1;
    const cutawayPosition = positionOnCutaway(view.contours, entrance.pos);
    const focus = () => {
      ++nativeRequest;
      displayNative = false;
      nativeStatus.hidden = true;
      if (!cutawayPosition) displayArt = true;
      resetCamera();
      selectFloor(index);
      refreshMode();
    };
    listen(pin, 'click', focus);
    view.layer.append(pin);
    view.entryPins.push({ pin, pos: entrance.pos, entrance, cutawayPosition });
    const shortcut = button('floor-atlas-passage-choice', label(entrance.name));
    shortcut.dataset.floorAtlasEntry = String(entrance.floor);
    listen(shortcut, 'click', focus);
    entrancesSection.append(shortcut);
  }

  function plotInstanceRoute(alternate = false) {
    const from = routePoints.get(routeStart.value);
    const to = routePoints.get(routeDestination.value);
    const options = { floors: routeFloors, links: floorLinks, from, to };
    const plan = alternate && routePlan
      ? planAlternateInstanceFloorRoute(options, routePlan)
      : from !== to && planInstanceFloorRoute(options);
    if (!plan) {
      if (!alternate) clearInstanceRoute();
      routeStatus.textContent = label(alternate ? 'No alternate mapped route' : 'No mapped route between these points');
      return;
    }
    routePlan = plan;
    displayArt = false;
    displayNative = false;
    routeStatus.textContent = `${from.name} → ${to.name}`;
    alternateRoute.hidden = false;
    clearRoute.hidden = false;
    isolated = false;
    isolate.setAttribute('aria-pressed', 'false');
    if (new Set(plan.segments.map(segment => segment.floor)).size > 1) setExploded(true);
    selectFloor(indexByFloor.get(from.floor));
    resetCamera();
    refreshMode();
  }

  function clearInstanceRoute() {
    routePlan = null;
    alternateRoute.hidden = true;
    clearRoute.hidden = true;
    routeStatus.textContent = '';
    schedulePaint();
  }

  function addPassagePin(index, pos, targetIndex, targetPos, passage) {
    const targetName = views[targetIndex].floor.name;
    const name = `${label('Passage to')} ${targetName}`;
    const pin = button('floor-atlas-link', '↗', name);
    pin.tabIndex = -1;
    const marker = { pin, pos, index, targetIndex, targetPos, targetName, name, passage };
    watchPassage(pin, passage);
    listen(pin, 'click', () => traverse(marker));
    views[index].layer.append(pin);
    views[index].passagePins.push(marker);
    return marker;
  }

  function watchPassage(control, passage) {
    const highlight = () => { hoveredPassage = passage; schedulePaint(); };
    const clear = () => {
      if (hoveredPassage === passage) hoveredPassage = null;
      schedulePaint();
    };
    listen(control, 'pointerenter', highlight);
    listen(control, 'pointerleave', clear);
    listen(control, 'focus', highlight);
    listen(control, 'blur', clear);
  }

  function traverse(marker) {
    hoveredPassage = null;
    arrival = { index: marker.targetIndex, pos: marker.targetPos, passage: marker.passage };
    selectFloor(marker.targetIndex, true, { keepArrival: true });
  }

  function renderPassages(view) {
    const totals = new Map();
    const ordinal = new Map();
    for (const { targetIndex } of view.passagePins) totals.set(targetIndex, (totals.get(targetIndex) || 0) + 1);
    passageList.replaceChildren(...view.passagePins.map(marker => {
      const row = element('li');
      const choice = button('floor-atlas-passage-choice', '');
      choice.dataset.floorAtlasPassage = String(views[marker.targetIndex].floor.floor);
      const order = (ordinal.get(marker.targetIndex) || 0) + 1;
      ordinal.set(marker.targetIndex, order);
      const multiple = totals.get(marker.targetIndex) > 1;
      const heading = multiple ? `${marker.targetName} (${order})` : marker.targetName;
      choice.setAttribute('aria-label', multiple ? `${marker.name} (${order})` : marker.name);
      choice.append(element('span', 'floor-atlas-passage-glyph', '↗'), element('span', '', heading));
      watchPassage(choice, marker.passage);
      listen(choice, 'click', () => {
        traverse(marker);
        const followUp = passageList.querySelector('button') || navigator.get(visiblePanel).tab;
        followUp.focus({ preventScroll: true });
      });
      row.append(choice);
      return row;
    }));
    passagesSection.hidden = !passageList.childElementCount;
  }

  function selectBoss(boss, showEncounter = false) {
    selectedBoss = boss || null;
    const request = ++modelRequest;
    for (const choice of bossList.querySelectorAll('[data-boss-index]')) {
      choice.setAttribute('aria-pressed', String(choice.dataset.bossId === String(boss?.id ?? '')));
      choice.toggleAttribute('data-defeated', defeatedBosses.has(choice.dataset.bossId));
    }
    for (const [index, view] of views.entries()) {
      for (const { pin, boss: item } of view.pins) {
        const hit = index === selectedIndex && String(item.id) === String(boss?.id ?? '');
        pin.toggleAttribute('data-active', hit);
        pin.toggleAttribute('data-defeated', defeatedBosses.has(String(item.id)));
        if (onSelectBoss) pin.setAttribute('aria-pressed', String(hit));
      }
    }
    encounter.hidden = !boss;
    encounter.replaceChildren();
    if (!boss) return;
    if (showEncounter) {
      openNavigator('bosses');
      navigator.get('bosses').panel.scrollTop = 0;
    }

    const heading = element('h4', 'floor-atlas-encounter-name');
    heading.append(renderInstanceBossPortrait(boss), element('span', '', boss.name));
    encounter.append(heading);
    if (boss.summary) encounter.append(element('p', '', boss.summary));

    const encounterActions = element('div', 'floor-atlas-encounter-actions');
    if (onSelectBoss) {
      const details = button('floor-atlas-action', label('Boss details'));
      listen(details, 'click', () => activateBoss(boss, views[selectedIndex].floor));
      encounterActions.append(details);
    }
    if (onOpenBossModel) {
      const model = button('floor-atlas-action', label('View 3D model'));
      model.hidden = Boolean(hasBossModel);
      model.setAttribute('aria-haspopup', 'dialog');
      listen(model, 'click', () => onOpenBossModel(boss));
      encounterActions.append(model);
      if (hasBossModel) Promise.resolve(hasBossModel(boss)).then(available => {
        if (request === modelRequest && !events.signal.aborted) model.hidden = !available;
      }).catch(() => {});
    }
    const routeKey = `boss-${boss.id}`;
    if (routePoints.size > 1 && routePoints.has(routeKey)) {
      const routeBoss = button('floor-atlas-action', label('Route to boss'));
      listen(routeBoss, 'click', () => {
        routeDestination.value = routeKey;
        routeSection.open = true;
        plotInstanceRoute();
        openNavigator('route');
      });
      encounterActions.append(routeBoss);
    }
    encounter.append(encounterActions);
    if (runScope) {
      const mark = element('label', 'floor-atlas-defeated');
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.checked = defeatedBosses.has(String(boss.id));
      listen(checkbox, 'change', () => {
        toggleInstanceRunBoss(runScope, boss.id);
        runChanged = true;
        defeatedBosses = instanceRunDefeatedBossIds(runScope);
        for (const node of stage.querySelectorAll('[data-boss-id]')) {
          node.toggleAttribute('data-defeated', defeatedBosses.has(node.dataset.bossId));
        }
        for (const node of bossList.querySelectorAll('[data-boss-id]')) {
          node.toggleAttribute('data-defeated', defeatedBosses.has(node.dataset.bossId));
        }
        schedulePaint();
      });
      mark.append(checkbox, element('span', '', label('Mark defeated')));
      encounter.append(mark);
    }
    const tactics = element('div', 'floor-atlas-encounter-guide');
    if (renderInstanceFloorGuide(tactics, { instanceId, edition, expansionId, boss, label })) encounter.append(tactics);
    if (retailJournalInstanceId) {
      const journal = element('div', 'floor-atlas-journal');
      encounter.append(journal);
      renderInstanceBossJournal(journal, retailJournalInstanceId, boss, { label });
    }
  }

  function refreshMode() {
    const selected = views[selectedIndex];
    const native = displayNative && selected.nativeUrl;
    const nativeMesh = Boolean(native && selected.nativeBounds);
    const nativeFlat = native && !nativeMesh;
    const rendered = !native && !displayArt && Boolean(selected.bounds);
    cutawayMode.disabled = !selected.bounds;
    cutawayMode.setAttribute('aria-pressed', String(rendered));
    illustratedMode.setAttribute('aria-pressed', String(!rendered && !native));
    minimapMode.hidden = !selected.minimapSource;
    minimapMode.setAttribute('aria-pressed', String(Boolean(native)));
    minimapMode.title = connectedForMinimap(selected.minimapSource) ? label('Blizzard minimap') : label('Connect WoW');
    showWalls.hidden = !rendered && !nativeMesh;
    spreadControl.hidden = Boolean(nativeFlat) || views.length < 2 || isolated || exploded;
    orbitControls.hidden = Boolean(nativeFlat);
    zoomControls.hidden = Boolean(nativeFlat);
    presentation.hidden = Boolean(nativeFlat) || views.length < 2;
    cameraDock.hidden = Boolean(nativeFlat);
    stack.setAttribute('aria-pressed', String(!exploded && !isolated));
    controls.hidden = cameraDock.hidden && presentation.hidden;
    nativeMap.hidden = !nativeFlat;
    if (nativeFlat && nativeMap.src !== selected.nativeUrl) nativeMap.src = selected.nativeUrl;
    stage.dataset.floorAtlasMode = nativeFlat ? 'minimap' : nativeMesh || rendered ? 'cutaway' : 'illustrated';
    stage.dataset.exploded = String(exploded && !isolated && !nativeFlat);
    settings.setCompact(!exploded && !isolated && !nativeFlat);
    const blizzardMinimap = native || isNativeInstanceFloorMask(selected.floor);
    sourceLabel.textContent = label(blizzardMinimap ? 'Blizzard minimap' : rendered ? 'Chart-based cutaway' : 'Illustrated map');
    routeSection.hidden = !rendered || routePoints.size < 2;
    syncNavigator();
    schedulePaint();
  }

  function connectedForMinimap(source) {
    const local = getLocalCascStatus();
    return source && local.connected && local.product === source.product;
  }

  function loadNativeFloor(view) {
    if (view.nativeUrl) return Promise.resolve(true);
    if (view.nativeLoading) return view.nativeLoading;
    view.nativeLoading = (async () => {
      const blob = await loadLocalInstanceMinimap(view.minimapSource);
      if (!blob || events.signal.aborted) return false;
      const identity = URL.createObjectURL(blob);
      const image = new Image();
      image.src = identity;
      try {
        await image.decode();
        if (events.signal.aborted) {
          URL.revokeObjectURL(identity);
          return false;
        }
        view.nativeUrl = identity;
        view.nativeImage = image;
        view.nativeContours = cutaway ? instanceMinimapContours(image) : null;
        view.nativeBounds = cutawayBounds(view.nativeContours);
        return true;
      } catch {
        URL.revokeObjectURL(identity);
        return false;
      }
    })().finally(() => { view.nativeLoading = null; });
    return view.nativeLoading;
  }

  async function showNativeMinimap(connect = false) {
    const current = views[selectedIndex];
    const source = current.minimapSource;
    if (!source) return;
    const request = ++nativeRequest;
    const stillCurrent = () => request === nativeRequest && !events.signal.aborted;
    nativeStatus.textContent = label('Loading minimap…');
    nativeStatus.hidden = false;
    try {
      if (!current.nativeUrl && !connectedForMinimap(source)) {
        if (!connect) throw new Error('Minimap source disconnected');
        await pickAndConnectLocalCasc({ product: source.product });
      }
      if (!stillCurrent()) return;
      const loaded = await loadNativeFloor(current);
      if (!stillCurrent()) return;
      if (!loaded) throw new Error('Minimap source unavailable');
      displayNative = true;
      nativeStatus.hidden = true;
      refreshMode();
      for (const view of views) {
        if (!stillCurrent()) return;
        if (view === current || !view.minimapSource) continue;
        if (await loadNativeFloor(view) && stillCurrent()) schedulePaint();
      }
    } catch (error) {
      if (!stillCurrent()) return;
      displayNative = false;
      nativeStatus.textContent = label('Minimap unavailable');
      nativeStatus.hidden = error?.name === 'AbortError';
      refreshMode();
    }
  }

  function updateFloorActions(view) {
    artworkStatus.textContent = view.unavailable ? label('Map artwork unavailable') : '';
    openFloor.setAttribute('aria-disabled', String(view.unavailable));
    actions.hidden = !onOpenFloor && !onStreetView && !view.unavailable;
  }

  function selectFloor(index, notify = true, { keepArrival = false } = {}) {
    if (notify && index === selectedIndex && !keepArrival) return;
    const previousIndex = selectedIndex;
    selectedIndex = index;
    const keepNative = previousIndex !== index && displayNative && Boolean(views[index].minimapSource);
    if (previousIndex !== index) {
      ++nativeRequest;
      nativeStatus.hidden = true;
      displayNative = false;
    }
    if (!keepArrival) {
      arrival = null;
      hoveredPassage = null;
    }
    const selected = views[selectedIndex];
    if (!selected.unavailable) {
      selected.map.loading = 'eager';
      selected.map.fetchPriority = 'high';
    }
    floorName.textContent = selected.floor.name;
    floorNumber.textContent = `${selectedIndex + 1} / ${views.length}`;
    previousFloor.setAttribute('aria-disabled', String(selectedIndex === 0));
    nextFloor.setAttribute('aria-disabled', String(selectedIndex === views.length - 1));
    floorName.hidden = floors.length === 1 && selected.floor.name === title;
    updateFloorActions(selected);

    for (const view of views) {
      const current = view === selected;
      view.layer.dataset.selected = String(current);
      view.choice.setAttribute('aria-pressed', String(current));
      view.board.setAttribute('aria-pressed', String(current));
      for (const { pin } of view.pins) pin.setAttribute('aria-hidden', String(!current || !onSelectBoss));
      for (const marker of view.passagePins) {
        marker.pin.setAttribute('aria-hidden', String(!current));
        marker.pin.toggleAttribute('data-arrival', arrival?.index === selectedIndex && arrival?.pos === marker.pos);
      }
    }
    selectBoss(previousIndex === selectedIndex ? selectedBoss : null);
    renderPassages(selected);
    refreshMode();
    if (keepNative) showNativeMinimap();
    if (notify) onSelectFloor?.(selected.floor);
  }

  function schedulePaint() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(paint);
  }

  function paint(time) {
    pendingFrame = 0;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const prefs = settings.values;
    stage.dataset.grid = String(prefs.showGrid);
    stage.style.setProperty('--floor-boss-pin-size', `${prefs.bossPinSize}px`);
    const native = displayNative && Boolean(views[selectedIndex].nativeUrl);
    if (native && !views[selectedIndex].nativeBounds) {
      for (const view of views) view.layer.hidden = true;
      cutawayCanvas.hidden = true;
      routeOverlay.update(width, height, []);
      return;
    }
    const yaw = camera.yaw * radians;
    const pitch = camera.pitch * radians;
    const useCutaway = native || (!displayArt && Boolean(views[selectedIndex].bounds));
    const boundsFor = view => native ? view.nativeBounds : view.bounds;
    const heightFor = view => native ? view.minimapSource.height : view.imageHeight;
    const eligible = views.filter((view, index) => (!isolated || index === selectedIndex) && (!useCutaway || boundsFor(view)));
    const frame = useCutaway ? combinedBounds(eligible.map(boundsFor)) : { minX: 0, minY: 0, maxX: 1, maxY: 1 };
    const tallest = Math.max(...eligible.map(heightFor));
    const frameWidth = imageWidth * (frame.maxX - frame.minX);
    const frameHeight = tallest * (frame.maxY - frame.minY);
    const slope = Math.sin(pitch);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    if (separationMotion) {
      const progress = clamp((time - separationMotion.start) / 280, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      separation = separationMotion.from + (separationMotion.to - separationMotion.from) * eased;
      if (progress === 1) separationMotion = null;
      else schedulePaint();
    }
    const layoutOptions = {
      floorCount: eligible.length, planeWidth: frameWidth, planeHeight: frameHeight,
      width, height, spacing: Number(spread.value), pitch,
      walls: walls && useCutaway,
    };
    const layout = floorStackLayout(layoutOptions);
    const separationAmount = isolated ? 0 : separation;
    if (separationAmount > 0) {
      const largestWidth = useCutaway ? Math.max(...eligible.map(view => {
        const { minX, maxX } = boundsFor(view);
        return imageWidth * (maxX - minX);
      })) : frameWidth;
      const largestHeight = useCutaway ? Math.max(...eligible.map(view => {
        const { minY, maxY } = boundsFor(view);
        return heightFor(view) * (maxY - minY);
      })) : frameHeight;
      const separated = floorStackLayout({ ...layoutOptions, planeWidth: largestWidth, planeHeight: largestHeight, exploded: true });
      for (const property of ['scale', 'xStep', 'yStep']) layout[property] += (separated[property] - layout[property]) * separationAmount;
    }
    const selected = views[selectedIndex];
    const focus = useCutaway && !isolated ? 1 - separationAmount : 0;
    const activeBounds = useCutaway ? boundsFor(selected) : frame;
    if (focus > 0) {
      const fitted = floorStackLayout({
        ...layoutOptions, floorCount: 1,
        planeWidth: imageWidth * (activeBounds.maxX - activeBounds.minX),
        planeHeight: heightFor(selected) * (activeBounds.maxY - activeBounds.minY),
      });
      const focusScale = clamp(fitted.scale * .88, layout.scale, layout.scale * 2.1);
      layout.scale += (focusScale - layout.scale) * focus;
    }
    const scale = layout.scale * camera.zoom;
    // Project map pixels through a yaw rotation and an orthographic tilt. The same
    // matrix transforms the illustration and its normalized encounter coordinates.
    const a = cos * scale;
    const b = sin * scale * slope;
    const c = -sin * scale;
    const d = cos * scale * slope;
    const frameX = (frame.maxX + frame.minX) * (1 - focus) / 2 + (activeBounds.maxX + activeBounds.minX) * focus / 2;
    const frameY = (frame.maxY + frame.minY) * (1 - focus) / 2 + (activeBounds.maxY + activeBounds.minY) * focus / 2;
    const centerX = width / 2 + camera.panX;
    const middleIndex = (eligible.length - 1) / 2;
    const cameraSlot = middleIndex + (eligible.indexOf(selected) - middleIndex) * focus;
    const centerY = height / 2 + camera.panY;
    const layers = [];
    const projectors = new Map();

    for (const [index, view] of views.entries()) {
      const slot = eligible.indexOf(view);
      const active = index === selectedIndex;
      const above = index > selectedIndex && !exploded;
      const faded = above && prefs.floorsAbove === 'fade';
      const opacity = active ? 1 : prefs.contextOpacity * (faded ? .32 : 1);
      view.layer.hidden = slot < 0 || (above && prefs.floorsAbove === 'hide');
      if (view.layer.hidden) continue;
      view.layer.dataset.context = faded ? 'faded' : active ? 'active' : 'visible';
      view.layer.style.setProperty('--floor-context-opacity', opacity);
      const viewHeight = heightFor(view);
      const offset = (slot - cameraSlot) * camera.zoom;
      const x = centerX + offset * layout.xStep;
      const y = centerY - offset * layout.yStep;
      const bounds = useCutaway ? boundsFor(view) : frame;
      const floorX = frameX + ((bounds.maxX + bounds.minX) / 2 - frameX) * separationAmount;
      const floorY = frameY + ((bounds.maxY + bounds.minY) / 2 - frameY) * separationAmount;
      const x0 = x - a * imageWidth * floorX - c * viewHeight * floorY;
      const y0 = y - b * imageWidth * floorX - d * viewHeight * floorY;
      const project = ([u, v]) => [
        x0 + a * u * imageWidth + c * v * viewHeight,
        y0 + b * u * imageWidth + d * v * viewHeight,
      ];
      projectors.set(view.floor.floor, project);
      view.flag.hidden = !exploded || isolated || eligible.length < 2;
      view.flag.style.transform = `translate(${x}px,${y - Math.min(layout.yStep * .28, 20) * camera.zoom}px) translate(-50%, -50%)`;
      view.board.hidden = useCutaway;
      view.underlay.hidden = useCutaway;
      view.board.style.height = `${view.imageHeight}px`;
      view.underlay.style.height = view.board.style.height;
      view.board.style.transform = `matrix(${a},${b},${c},${d},${x0},${y0})`;
      view.underlay.style.transform = `matrix(${a},${b},${c},${d},${x0},${y0 + scale * 11})`;
      for (const marker of [...view.pins, ...view.passagePins, ...view.entryPins]) {
        const outOfFocus = !exploded && marker.targetIndex != null && !active && marker.targetIndex !== selectedIndex;
        const unregistered = useCutaway && (marker.boss || marker.entrance) && !marker.cutawayPosition;
        const hiddenByPreference = marker.boss
          ? !prefs.showBossPins || (prefs.hideDefeated && defeatedBosses.has(String(marker.boss.id)))
          : !marker.entrance && !prefs.showPassages;
        marker.pin.hidden = native || outOfFocus || unregistered || hiddenByPreference || (!useCutaway && view.unavailable);
        if (marker.targetIndex != null) {
          marker.pin.toggleAttribute('data-highlighted', marker.passage === (hoveredPassage ?? arrival?.passage));
        }
        marker.screen = project(marker.pos);
        marker.pin.style.setProperty('--pin-x', `${marker.screen[0]}px`);
        marker.pin.style.setProperty('--pin-y', `${marker.screen[1]}px`);
      }
      if (useCutaway) layers.push({
        id: index, contours: native ? view.nativeContours : view.contours, image: native ? view.nativeImage : view.map,
        imageWidth, imageHeight: viewHeight, a, b, c, d, x: x0, y: y0,
        selected: active, hovered: !faded && index === hoveredFloor, opacity,
      });
    }
    if (cutaway) {
      const connections = isolated || native || !prefs.showPassages ? [] : passages.flatMap(([from, to]) => (
        from.pin.hidden || to.pin.hidden || views[from.index].layer.hidden || views[to.index].layer.hidden ? [] : [{
          from: from.screen, to: to.screen, highlighted: from.passage === (hoveredPassage ?? arrival?.passage),
        }]
      ));
      cutawayCanvas.hidden = !layers.length && !connections.length;
      if (!cutawayCanvas.hidden) cutaway.paint({ width, height, floors: layers, connections, wallHeightScale: Number(walls) });
    }
    const routeLines = [];
    if (routePlan && useCutaway && !native) {
      const activeFloorNumber = views[selectedIndex].floor.floor;
      for (const { floor, points } of routePlan.segments) {
        const project = projectors.get(floor);
        if (project) routeLines.push({ points: points.map(project), active: floor === activeFloorNumber });
      }
      for (const [leg, index] of routePlan.passageIndexes.entries()) {
        const link = floorLinks[index];
        const [first, second] = routePlan.segments[leg]?.floor === link.to.floor ? [link.to, link.from] : [link.from, link.to];
        const from = projectors.get(first.floor);
        const to = projectors.get(second.floor);
        if (from && to) routeLines.push({ points: [from(first.pos), to(second.pos)], active: true, passage: true });
      }
    }
    routeOverlay.update(width, height, routeLines);
    compassRing.style.transform = `rotate(${camera.yaw}deg)`;
    zoomOut.setAttribute('aria-disabled', String(camera.zoom <= .68));
    zoomIn.setAttribute('aria-disabled', String(camera.zoom >= 2.5));
  }

  function combinedBounds(frames) {
    return frames.reduce((bounds, frame) => ({
      minX: Math.min(bounds.minX, frame.minX), minY: Math.min(bounds.minY, frame.minY),
      maxX: Math.max(bounds.maxX, frame.maxX), maxY: Math.max(bounds.maxY, frame.maxY),
    }));
  }

  function moveCamera(yaw, pitch) {
    camera.yaw = (camera.yaw + yaw) % 360;
    camera.pitch = clamp(camera.pitch + pitch, 17, 77);
    schedulePaint();
  }

  function zoomCamera(factor, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
    const previous = camera.zoom;
    camera.zoom = clamp(previous * factor, .68, 2.5);
    const ratio = camera.zoom / previous;
    const offsetX = x - stage.clientWidth / 2;
    const offsetY = y - stage.clientHeight / 2;
    camera.panX = offsetX - (offsetX - camera.panX) * ratio;
    camera.panY = offsetY - (offsetY - camera.panY) * ratio;
    schedulePaint();
  }

  function resetCamera() {
    Object.assign(camera, startingCamera);
    schedulePaint();
  }

  function setExploded(value) {
    if (value !== exploded) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) separation = Number(value);
      else separationMotion = { from: separation, to: Number(value), start: performance.now() };
    }
    exploded = value;
    if (exploded) isolated = false;
    explode.setAttribute('aria-pressed', String(exploded));
    isolate.setAttribute('aria-pressed', String(isolated));
    refreshMode();
  }

  function touchPair() {
    const [first, second] = [...pointers.values()].filter(point => point.type === 'touch');
    if (!second) return null;
    return {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
      distance: Math.hypot(first.x - second.x, first.y - second.y),
    };
  }

  listen(stage, 'pointerdown', event => {
    if (!nativeMap.hidden || pointers.size >= 2 || (event.button !== 0 && event.button !== 1)
      || event.target.closest('.floor-atlas-controls, .floor-atlas-pin, .floor-atlas-link, .floor-atlas-entry, .floor-atlas-exploded-label')) return;
    if (event.button === 1) event.preventDefault();
    pointers.set(event.pointerId, {
      x: event.clientX, y: event.clientY, type: event.pointerType,
      moved: false, pan: panMap || event.shiftKey || event.button === 1,
    });
    pinch = touchPair();
    if (pinch) {
      for (const [id, point] of pointers) {
        point.moved = true;
        stage.setPointerCapture(id);
      }
      stage.dataset.dragging = 'true';
    }
  });
  listen(stage, 'pointermove', event => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) {
      if (!pointers.size && stage.dataset.floorAtlasMode === 'cutaway' && event.pointerType === 'mouse') {
        const rect = stage.getBoundingClientRect();
        const target = cutaway.hitTest(event.clientX - rect.left, event.clientY - rect.top);
        if (hoveredFloor !== target) {
          hoveredFloor = target;
          schedulePaint();
        }
      }
      return;
    }
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      pointer.moved = true;
      stage.setPointerCapture(event.pointerId);
      stage.dataset.dragging = 'true';
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    const nextPinch = touchPair();
    if (pinch && nextPinch) {
      const rect = stage.getBoundingClientRect();
      camera.panX += nextPinch.x - pinch.x;
      camera.panY += nextPinch.y - pinch.y;
      const factor = nextPinch.distance / Math.max(1, pinch.distance);
      pinch = nextPinch;
      zoomCamera(factor, nextPinch.x - rect.left, nextPinch.y - rect.top);
    } else if (pointer.pan) {
      camera.panX += dx;
      camera.panY += dy;
      schedulePaint();
    } else {
      moveCamera(dx * .33, dy * .22);
    }
  });
  const endOrbit = event => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    if (pointer.moved) lastOrbit = performance.now();
    pointers.delete(event.pointerId);
    pinch = null;
    if (!pointers.size) delete stage.dataset.dragging;
  };
  listen(stage, 'pointerup', endOrbit);
  listen(stage, 'pointercancel', endOrbit);
  listen(stage, 'lostpointercapture', endOrbit);
  listen(stage, 'pointerleave', event => {
    if (!pointers.get(event.pointerId)?.moved) endOrbit(event);
    hoveredFloor = null;
    schedulePaint();
  });
  listen(stage, 'click', event => {
    if (event.target.closest('.floor-atlas-controls, .floor-atlas-pin, .floor-atlas-link, .floor-atlas-entry, .floor-atlas-exploded-label')) return;
    if (event.detail && performance.now() - lastOrbit < 210) {
      event.stopPropagation();
      return;
    }
    if (stage.dataset.floorAtlasMode !== 'cutaway' || event.target.closest('button, input, label')) return;
    const rect = stage.getBoundingClientRect();
    const hit = cutaway.hitTest(event.clientX - rect.left, event.clientY - rect.top);
    if (hit != null) selectFloor(hit);
  }, { capture: true });
  listen(stage, 'wheel', event => {
    if (!nativeMap.hidden || event.ctrlKey || event.target.closest('.floor-atlas-controls')) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    const rect = stage.getBoundingClientRect();
    zoomCamera(Math.exp(clamp(-delta * .0018, -.2, .2)), event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false });

  const shortcuts = {
    ArrowLeft: () => moveCamera(-12, 0), ArrowRight: () => moveCamera(12, 0),
    ArrowUp: () => moveCamera(0, 7), ArrowDown: () => moveCamera(0, -7),
    '+': () => zoomCamera(1.18), '=': () => zoomCamera(1.18), '-': () => zoomCamera(1 / 1.18),
    Home: resetCamera,
  };
  listen(stage, 'keydown', event => {
    if (!nativeMap.hidden) return;
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target !== stage && !event.target.closest('.floor-atlas-board')) return;
    if (!Object.hasOwn(shortcuts, event.key)) return;
    event.preventDefault();
    shortcuts[event.key]();
  });
  listen(rotateLeft, 'click', () => moveCamera(-15, 0));
  listen(rotateRight, 'click', () => moveCamera(15, 0));
  listen(zoomOut, 'click', () => { if (camera.zoom > .68) zoomCamera(1 / 1.18); });
  listen(zoomIn, 'click', () => { if (camera.zoom < 2.5) zoomCamera(1.18); });
  listen(pan, 'click', () => {
    panMap = !panMap;
    stage.toggleAttribute('data-panning', panMap);
    pan.setAttribute('aria-pressed', String(panMap));
    dragHint.textContent = label(panMap ? 'Drag to pan' : 'Drag to orbit');
  });
  listen(previousFloor, 'click', () => { if (selectedIndex > 0) selectFloor(selectedIndex - 1); });
  listen(nextFloor, 'click', () => { if (selectedIndex + 1 < views.length) selectFloor(selectedIndex + 1); });
  listen(stack, 'click', () => {
    isolated = false;
    setExploded(false);
    resetCamera();
  });
  listen(explode, 'click', () => setExploded(!exploded));
  listen(routeForm, 'submit', event => {
    event.preventDefault();
    plotInstanceRoute();
  });
  listen(alternateRoute, 'click', () => plotInstanceRoute(true));
  listen(clearRoute, 'click', clearInstanceRoute);
  listen(routeStart, 'change', clearInstanceRoute);
  listen(routeDestination, 'change', clearInstanceRoute);
  listen(reset, 'click', resetCamera);
  listen(cutawayMode, 'click', () => {
    ++nativeRequest;
    displayNative = false;
    nativeStatus.hidden = true;
    displayArt = false;
    resetCamera();
    refreshMode();
  });
  listen(illustratedMode, 'click', () => {
    ++nativeRequest;
    displayNative = false;
    nativeStatus.hidden = true;
    displayArt = true;
    resetCamera();
    refreshMode();
  });
  listen(minimapMode, 'click', () => showNativeMinimap(true));
  listen(showWalls, 'click', () => {
    walls = !walls;
    showWalls.setAttribute('aria-pressed', String(walls));
    schedulePaint();
  });
  listen(spread, 'input', schedulePaint);
  listen(isolate, 'click', () => {
    const next = !isolated;
    if (exploded) setExploded(false);
    isolated = next;
    isolate.setAttribute('aria-pressed', String(isolated));
    resetCamera();
    refreshMode();
  });
  listen(close, 'click', () => dialog.close());
  listen(bossList, 'click', event => {
    const choice = event.target.closest('[data-boss-index]');
    if (!choice) return;
    const { boss, floorIndex } = encounterChoices[Number(choice.dataset.bossIndex)];
    selectFloor(floorIndex);
    selectBoss(boss, true);
  });
  listen(openFloor, 'click', () => {
    const selected = views[selectedIndex];
    if (selected.unavailable || !onOpenFloor) return;
    dialog.close();
    onOpenFloor(selected.floor);
  });
  listen(streetView, 'click', () => {
    dialog.close();
    onStreetView?.(views[selectedIndex].floor);
  });

  const resize = new ResizeObserver(schedulePaint);
  resize.observe(stage);
  function cleanUp() {
    events.abort();
    settings.close();
    routeOverlay.close();
    resize.disconnect();
    cancelAnimationFrame(pendingFrame);
    for (const view of views) if (view.nativeUrl) URL.revokeObjectURL(view.nativeUrl);
    activeViews.delete(dialog);
    if (runChanged) onRunChange?.();
  }
  activeViews.set(dialog, cleanUp);
  listen(dialog, 'close', () => { if (!dialog.open) cleanUp(); });
  dialog.showModal();
  close.focus({ preventScroll: true });
  selectFloor(selectedIndex, false);
}
