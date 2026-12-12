import { createInstanceCutawayScene, cutawayBounds, positionOnCutaway } from './instance-cutaway-scene.js';
import { getInstanceFloorMask, isNativeInstanceFloorMask } from './instance-floor-mask.js';
import { instanceFloorLinks } from './instance-floor-links.js';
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
  title, instanceId, edition, retailJournalInstanceId, runScope, floors, activeFloor,
  onSelectFloor, onOpenFloor, onSelectBoss, onStreetView, onRunChange,
  hasBossModel, onOpenBossModel,
  label = value => value,
}) {
  if (!dialog || !floors?.length || dialog.open) return;
  activeViews.get(dialog)?.();

  const events = new AbortController();
  const listen = (node, type, handler, options) => node.addEventListener(type, handler, { ...options, signal: events.signal });
  let selectedIndex = Math.max(0, floors.findIndex(floor => floor.floor === activeFloor));
  let isolated = false;
  let walls = true;
  let hoveredFloor = null;
  let hoveredPassage = null;
  let selectedBoss = null;
  let arrival = null;
  let modelRequest = 0;
  let displayArt = false;
  let displayNative = false;
  let nativeRequest = 0;
  let runChanged = false;
  let defeatedBosses = instanceRunDefeatedBossIds(runScope);
  let pendingFrame = 0;
  let pointer;
  let lastOrbit = -Infinity;
  const camera = { ...startingCamera };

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
  headerActions.append(modes, close);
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
  const compass = element('div', 'floor-atlas-compass');
  compass.setAttribute('aria-hidden', 'true');
  const compassRing = element('span', 'floor-atlas-compass-ring');
  compassRing.append(element('span', 'floor-atlas-needle'));
  compass.append(compassRing);
  const hint = element('p', 'floor-atlas-hint');
  hint.id = `${dialog.id}-hint`;
  hint.append(element('span', '', label('Drag to orbit')), element('span', 'floor-atlas-wheel-hint', label('Scroll to zoom')));
  const keyboardHint = element('span', 'floor-atlas-keyboard-hint', label('Use arrow keys to orbit, plus and minus to zoom, and Home to reset.'));
  keyboardHint.id = `${dialog.id}-keyboard-hint`;
  stage.setAttribute('aria-describedby', `${hint.id} ${keyboardHint.id}`);

  const rotateLeft = button('floor-atlas-icon-button', '↶', label('Rotate left'));
  const rotateRight = button('floor-atlas-icon-button', '↷', label('Rotate right'));
  const zoomOut = button('floor-atlas-icon-button', '−', label('Zoom out'));
  const zoomIn = button('floor-atlas-icon-button', '+', label('Zoom in'));
  const reset = button('floor-atlas-control', label('Reset view'));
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
  controls.append(orbitControls, zoomControls, reset, showWalls, isolate, spreadControl);
  stage.append(scene, stageCaption, compass, hint, keyboardHint, controls);

  const floorList = element('ol', 'floor-atlas-list');
  const floorsHeading = element('h3', 'floor-atlas-section-title', label('Floors'));
  const floorSection = element('section', 'floor-atlas-floor-section');
  floorSection.append(floorsHeading, floorList);
  const bossesHeading = element('h3', 'floor-atlas-section-title', label('Bosses'));
  const bossList = element('ul', 'floor-atlas-boss-list');
  const bossSection = element('section', 'floor-atlas-boss-section');
  const encounter = element('div', 'floor-atlas-encounter');
  encounter.hidden = true;
  bossSection.append(bossesHeading, bossList, encounter);
  const passagesSection = element('section', 'floor-atlas-passages');
  const passageList = element('ul', 'floor-atlas-passage-list');
  passagesSection.append(element('h3', 'floor-atlas-section-title', label('Passages')), passageList);
  const artworkStatus = element('p', 'floor-atlas-art-status');
  artworkStatus.setAttribute('role', 'status');
  const openFloor = button('floor-atlas-action floor-atlas-action--primary', label('Open floor map'));
  openFloor.hidden = !onOpenFloor;
  const streetView = button('floor-atlas-action', label('Street View'), label('Open instance Street View'));
  streetView.hidden = !onStreetView;
  const actions = element('footer', 'floor-atlas-actions');
  actions.append(artworkStatus, openFloor, streetView);
  const sidebar = element('aside', 'floor-atlas-sidebar');
  sidebar.append(floorSection, passagesSection, bossSection, actions);

  const views = floors.map((floor, index) => {
    const layer = element('div', 'floor-atlas-layer');
    const underlay = element('div', 'floor-atlas-underlay');
    const board = button('floor-atlas-board', '', floor.name);
    board.tabIndex = -1;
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
    layer.append(underlay, board);

    const contours = cutaway ? getInstanceFloorMask(floor) : null;
    const view = {
      floor, layer, underlay, board, choice, map, contours,
      bounds: contours?.length ? cutawayBounds(contours) : null,
      imageHeight: defaultImageHeight, unavailable: !floor.image,
      passagePins: [],
      minimapSource: instanceMinimapFloor(instanceId, floor.floor, edition),
    };
    view.pins = (floor.bosses ?? []).flatMap(boss => {
      const pos = coordinatesFor(boss);
      if (!pos) return [];
      const pin = onSelectBoss ? button('floor-atlas-pin', '', boss.name) : element('span', 'floor-atlas-pin');
      pin.tabIndex = -1;
      pin.dataset.bossId = String(boss.id);
      pin.append(renderInstanceBossPortrait(boss));
      if (onSelectBoss) listen(pin, 'click', () => selectBoss(boss));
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
  for (const link of instanceFloorLinks(instanceId, floors)) {
    const from = indexByFloor.get(link.from.floor);
    const to = indexByFloor.get(link.to.floor);
    if (from == null || to == null) continue;
    const passage = passages.length;
    const departure = addPassagePin(from, link.from.pos, to, link.to.pos, passage);
    const destination = addPassagePin(to, link.to.pos, from, link.from.pos, passage);
    passages.push([departure, destination]);
  }

  const body = element('div', 'floor-atlas-body');
  body.append(stage, sidebar);
  dialog.replaceChildren(header, body);

  function activateBoss(boss, floor) {
    dialog.close();
    onSelectBoss(boss, floor);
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
        views[marker.targetIndex].choice.focus({ preventScroll: true });
      });
      row.append(choice);
      return row;
    }));
    passagesSection.hidden = !passageList.childElementCount;
  }

  function selectBoss(boss) {
    selectedBoss = boss || null;
    const request = ++modelRequest;
    for (const choice of bossList.querySelectorAll('[data-boss-index]')) {
      choice.setAttribute('aria-pressed', String(choice.dataset.bossId === String(boss?.id ?? '')));
      choice.toggleAttribute('data-defeated', defeatedBosses.has(choice.dataset.bossId));
    }
    for (const { pin, boss: item } of views[selectedIndex].pins) {
      const hit = boss && String(boss.id) === String(item.id);
      pin.toggleAttribute('data-active', Boolean(hit));
      pin.toggleAttribute('data-defeated', defeatedBosses.has(String(item.id)));
      if (onSelectBoss) pin.setAttribute('aria-pressed', String(Boolean(hit)));
    }
    encounter.hidden = !boss;
    encounter.replaceChildren();
    if (!boss) return;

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
      });
      mark.append(checkbox, element('span', '', label('Mark defeated')));
      encounter.append(mark);
    }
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
    spreadControl.hidden = Boolean(nativeFlat) || views.length < 2 || isolated;
    orbitControls.hidden = Boolean(nativeFlat);
    zoomControls.hidden = Boolean(nativeFlat);
    isolate.hidden = Boolean(nativeFlat) || views.length < 2;
    reset.hidden = Boolean(nativeFlat);
    nativeMap.hidden = !nativeFlat;
    if (nativeFlat && nativeMap.src !== selected.nativeUrl) nativeMap.src = selected.nativeUrl;
    stage.dataset.floorAtlasMode = nativeFlat ? 'minimap' : nativeMesh || rendered ? 'cutaway' : 'illustrated';
    const blizzardMinimap = native || isNativeInstanceFloorMask(selected.floor);
    sourceLabel.textContent = label(blizzardMinimap ? 'Blizzard minimap' : rendered ? 'Chart-based cutaway' : 'Illustrated map');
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
    bossList.replaceChildren(...(selected.floor.bosses ?? []).map((boss, bossIndex) => {
      const entry = element('li', 'floor-atlas-boss-row');
      const name = onSelectBoss ? button('floor-atlas-boss-choice', '') : element('span', 'floor-atlas-boss-choice');
      name.append(renderInstanceBossPortrait(boss), element('span', '', boss.name));
      if (onSelectBoss) {
        name.dataset.bossIndex = String(bossIndex);
        name.dataset.bossId = String(boss.id);
      }
      entry.append(name);
      return entry;
    }));
    bossSection.hidden = !bossList.childElementCount;
    selectBoss(previousIndex === selectedIndex ? selectedBoss : null);
    renderPassages(selected);
    const listRect = floorList.getBoundingClientRect();
    const choiceRect = selected.choice.getBoundingClientRect();
    if (choiceRect.top < listRect.top) floorList.scrollTop += choiceRect.top - listRect.top;
    else if (choiceRect.bottom > listRect.bottom) floorList.scrollTop += choiceRect.bottom - listRect.bottom;
    refreshMode();
    if (keepNative) showNativeMinimap();
    if (notify) onSelectFloor?.(selected.floor);
  }

  function schedulePaint() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(paint);
  }

  function paint() {
    pendingFrame = 0;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const native = displayNative && Boolean(views[selectedIndex].nativeUrl);
    if (native && !views[selectedIndex].nativeBounds) {
      for (const view of views) view.layer.hidden = true;
      cutawayCanvas.hidden = true;
      return;
    }
    const yaw = camera.yaw * radians;
    const pitch = camera.pitch * radians;
    const useCutaway = native || (!displayArt && Boolean(views[selectedIndex].bounds));
    const boundsFor = view => native ? view.nativeBounds : view.bounds;
    const heightFor = view => native ? view.minimapSource.height : view.imageHeight;
    const visible = views.filter((view, index) => (!isolated || index === selectedIndex) && (!useCutaway || boundsFor(view)));
    const frame = useCutaway ? combinedBounds(visible.map(boundsFor)) : { minX: 0, minY: 0, maxX: 1, maxY: 1 };
    const tallest = Math.max(...visible.map(heightFor));
    const frameWidth = imageWidth * (frame.maxX - frame.minX);
    const frameHeight = tallest * (frame.maxY - frame.minY);
    const slope = Math.sin(pitch);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const projectedWidth = Math.abs(cos) * frameWidth + Math.abs(sin) * frameHeight;
    const projectedHeight = (Math.abs(sin) * frameWidth + Math.abs(cos) * frameHeight) * slope;
    const availableHeight = Math.max(80, height - (width < 520 ? 114 : useCutaway ? 104 : 144));
    const availableWidth = Math.max(80, width - (width < 520 ? 44 : 114));
    const count = visible.length - 1;
    const totalSpan = count > 0
      ? Math.min(availableHeight * .51, count * clamp(availableHeight * .19, 30, 91)) * Number(spread.value)
      : 0;
    const gap = totalSpan / Math.max(1, count);
    const scale = Math.min(availableWidth / projectedWidth, (availableHeight - totalSpan) / projectedHeight) * camera.zoom;
    // Project map pixels through a yaw rotation and an orthographic tilt. The same
    // matrix transforms the illustration and its normalized encounter coordinates.
    const a = cos * scale;
    const b = sin * scale * slope;
    const c = -sin * scale;
    const d = cos * scale * slope;
    const frameX = (frame.maxX + frame.minX) / 2;
    const frameY = (frame.maxY + frame.minY) / 2;
    const centerX = width / 2 + camera.panX;
    const middleIndex = count / 2;
    const zoomToSelection = clamp((camera.zoom - 1) * 2, 0, 1);
    const selectedSlot = visible.indexOf(views[selectedIndex]);
    const centerY = height / 2 - 4 + camera.panY + gap * (selectedSlot - middleIndex) * zoomToSelection;
    const layers = [];

    for (const [index, view] of views.entries()) {
      const slot = visible.indexOf(view);
      view.layer.hidden = slot < 0;
      if (view.layer.hidden) continue;
      const viewHeight = heightFor(view);
      const y = centerY - gap * (slot - middleIndex);
      const x0 = centerX - a * imageWidth * frameX - c * viewHeight * frameY;
      const y0 = y - b * imageWidth * frameX - d * viewHeight * frameY;
      view.board.hidden = useCutaway;
      view.underlay.hidden = useCutaway;
      view.board.style.height = `${view.imageHeight}px`;
      view.underlay.style.height = view.board.style.height;
      view.board.style.transform = `matrix(${a},${b},${c},${d},${x0},${y0})`;
      view.underlay.style.transform = `matrix(${a},${b},${c},${d},${x0},${y0 + clamp(scale * 11, 3, 8)})`;
      for (const marker of [...view.pins, ...view.passagePins]) {
        const [u, v] = marker.pos;
        const outOfFocus = marker.targetIndex != null && index !== selectedIndex && marker.targetIndex !== selectedIndex;
        const unregistered = useCutaway && marker.boss && !marker.cutawayPosition;
        marker.pin.hidden = native || outOfFocus || unregistered || (!useCutaway && view.unavailable);
        if (marker.targetIndex != null) {
          marker.pin.toggleAttribute('data-highlighted', marker.passage === (hoveredPassage ?? arrival?.passage));
        }
        const x = x0 + a * u * imageWidth + c * v * viewHeight;
        const projectionY = y0 + b * u * imageWidth + d * v * viewHeight;
        marker.screen = [x, projectionY];
        marker.pin.style.setProperty('--pin-x', `${x}px`);
        marker.pin.style.setProperty('--pin-y', `${projectionY}px`);
      }
      if (useCutaway) layers.push({
        id: index, contours: native ? view.nativeContours : view.contours, image: native ? view.nativeImage : view.map,
        imageWidth, imageHeight: viewHeight, a, b, c, d, x: x0, y: y0,
        selected: index === selectedIndex, hovered: index === hoveredFloor,
      });
    }
    if (cutaway) {
      const connections = isolated || native ? [] : passages.flatMap(([from, to]) => (
        from.pin.hidden || to.pin.hidden || views[from.index].layer.hidden || views[to.index].layer.hidden ? [] : [{
          from: from.screen, to: to.screen, highlighted: from.passage === (hoveredPassage ?? arrival?.passage),
        }]
      ));
      cutawayCanvas.hidden = !layers.length && !connections.length;
      if (!cutawayCanvas.hidden) cutaway.paint({ width, height, floors: layers, connections, wallHeightScale: Number(walls) });
    }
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

  function moveCamera(yaw, pitch, zoom = 0) {
    camera.yaw = (camera.yaw + yaw) % 360;
    camera.pitch = clamp(camera.pitch + pitch, 17, 77);
    camera.zoom = clamp(camera.zoom + zoom, .68, 2.5);
    schedulePaint();
  }

  function resetCamera() {
    Object.assign(camera, startingCamera);
    schedulePaint();
  }

  listen(stage, 'pointerdown', event => {
    if (pointer || !nativeMap.hidden || !event.isPrimary || event.button !== 0 || event.target.closest('.floor-atlas-controls, .floor-atlas-pin, .floor-atlas-link')) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, pan: event.shiftKey };
  });
  listen(stage, 'pointermove', event => {
    if (!pointer) {
      if (stage.dataset.floorAtlasMode === 'cutaway' && event.pointerType === 'mouse') {
        const rect = stage.getBoundingClientRect();
        const target = cutaway.hitTest(event.clientX - rect.left, event.clientY - rect.top);
        if (hoveredFloor !== target) {
          hoveredFloor = target;
          schedulePaint();
        }
      }
      return;
    }
    if (pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      pointer.moved = true;
      stage.setPointerCapture(pointer.id);
      stage.dataset.dragging = 'true';
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (pointer.pan) {
      camera.panX += dx;
      camera.panY += dy;
      schedulePaint();
    } else {
      moveCamera(dx * .33, dy * .22);
    }
  });
  const endOrbit = event => {
    if (pointer?.id !== event.pointerId) return;
    if (pointer.moved) lastOrbit = performance.now();
    pointer = null;
    delete stage.dataset.dragging;
  };
  listen(stage, 'pointerup', endOrbit);
  listen(stage, 'pointercancel', endOrbit);
  listen(stage, 'lostpointercapture', endOrbit);
  listen(stage, 'pointerleave', event => {
    if (!pointer?.moved) endOrbit(event);
    hoveredFloor = null;
    schedulePaint();
  });
  listen(stage, 'click', event => {
    if (event.target.closest('.floor-atlas-controls, .floor-atlas-pin, .floor-atlas-link')) return;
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
    moveCamera(0, 0, clamp(-delta * .002, -.16, .16));
  }, { passive: false });

  const shortcuts = {
    ArrowLeft: () => moveCamera(-12, 0), ArrowRight: () => moveCamera(12, 0),
    ArrowUp: () => moveCamera(0, 7), ArrowDown: () => moveCamera(0, -7),
    '+': () => moveCamera(0, 0, .18), '=': () => moveCamera(0, 0, .18), '-': () => moveCamera(0, 0, -.18),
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
  listen(zoomOut, 'click', () => { if (camera.zoom > .68) moveCamera(0, 0, -.18); });
  listen(zoomIn, 'click', () => { if (camera.zoom < 2.5) moveCamera(0, 0, .18); });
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
    isolated = !isolated;
    isolate.setAttribute('aria-pressed', String(isolated));
    refreshMode();
  });
  listen(close, 'click', () => dialog.close());
  listen(bossList, 'click', event => {
    const boss = event.target.closest('[data-boss-index]');
    if (!boss) return;
    const { floor } = views[selectedIndex];
    selectBoss(floor.bosses[Number(boss.dataset.bossIndex)]);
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
