const imageWidth = 1002;
const defaultImageHeight = 668;
const startingCamera = { yaw: -29, pitch: 37, zoom: 1 };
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
  title, floors, activeFloor, onSelectFloor, onOpenFloor, onSelectBoss, onStreetView,
  label = value => value,
}) {
  if (!dialog || !floors?.length || dialog.open) return;
  activeViews.get(dialog)?.();

  const events = new AbortController();
  const listen = (node, type, handler, options) => node.addEventListener(type, handler, { ...options, signal: events.signal });
  let selectedIndex = Math.max(0, floors.findIndex(floor => floor.floor === activeFloor));
  let isolated = false;
  let pendingFrame = 0;
  let pointer;
  let lastOrbit = -Infinity;
  const camera = { ...startingCamera };

  const heading = element('h2', 'floor-atlas-title', title);
  heading.id = `${dialog.id}-title`;
  const close = button('floor-atlas-icon-button floor-atlas-close', '×', label('Close floor atlas'));
  const header = element('header', 'floor-atlas-header');
  header.append(heading, close);
  dialog.setAttribute('aria-labelledby', heading.id);

  const stage = element('div', 'floor-atlas-stage');
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', label('3D floor atlas'));
  const scene = element('div', 'floor-atlas-scene');
  scene.style.setProperty('--floor-atlas-plate-width', `${imageWidth}px`);
  const floorName = element('p', 'floor-atlas-current');
  floorName.setAttribute('aria-live', 'polite');
  floorName.setAttribute('aria-atomic', 'true');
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
  const orbitControls = element('div', 'floor-atlas-control-group');
  orbitControls.append(rotateLeft, rotateRight);
  const zoomControls = element('div', 'floor-atlas-control-group');
  zoomControls.append(zoomOut, zoomIn);
  const controls = element('div', 'floor-atlas-controls');
  controls.append(orbitControls, zoomControls, reset, isolate);
  stage.append(scene, floorName, compass, hint, keyboardHint, controls);

  const floorList = element('ol', 'floor-atlas-list');
  const floorsHeading = element('h3', 'floor-atlas-section-title', label('Floors'));
  const floorSection = element('section', 'floor-atlas-floor-section');
  floorSection.append(floorsHeading, floorList);
  const bossesHeading = element('h3', 'floor-atlas-section-title', label('Bosses'));
  const bossList = element('ul', 'floor-atlas-boss-list');
  const bossSection = element('section', 'floor-atlas-boss-section');
  bossSection.append(bossesHeading, bossList);
  const artworkStatus = element('p', 'floor-atlas-art-status', label('Map artwork unavailable'));
  artworkStatus.hidden = true;
  const openFloor = button('floor-atlas-action floor-atlas-action--primary', label('Open floor map'));
  openFloor.hidden = !onOpenFloor;
  const streetView = button('floor-atlas-action', label('Street View'), label('Open instance Street View'));
  streetView.hidden = !onStreetView;
  const actions = element('footer', 'floor-atlas-actions');
  actions.append(artworkStatus, openFloor, streetView);
  const sidebar = element('aside', 'floor-atlas-sidebar');
  sidebar.append(floorSection, bossSection, actions);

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

    const view = { floor, layer, underlay, board, choice, map, imageHeight: defaultImageHeight, unavailable: !floor.image };
    view.pins = (floor.bosses ?? []).flatMap(boss => {
      const pos = coordinatesFor(boss);
      if (!pos) return [];
      const pin = onSelectBoss ? button('floor-atlas-pin', '', boss.name) : element('span', 'floor-atlas-pin');
      pin.tabIndex = -1;
      if (onSelectBoss) listen(pin, 'click', () => activateBoss(boss, floor));
      layer.append(pin);
      return [{ pin, pos }];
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
      if (index === selectedIndex) {
        artworkStatus.hidden = false;
        actions.hidden = false;
      }
      schedulePaint();
    });
    if (floor.image) map.src = floor.image;
    else board.dataset.unavailable = 'true';
    return view;
  });

  const body = element('div', 'floor-atlas-body');
  body.append(stage, sidebar);
  dialog.replaceChildren(header, body);

  function activateBoss(boss, floor) {
    dialog.close();
    onSelectBoss(boss, floor);
  }

  function selectFloor(index, notify = true) {
    selectedIndex = index;
    const selected = views[selectedIndex];
    if (!selected.unavailable) {
      selected.map.loading = 'eager';
      selected.map.fetchPriority = 'high';
    }
    floorName.textContent = selected.floor.name;
    floorName.hidden = floors.length === 1 && selected.floor.name === title;
    artworkStatus.hidden = !selected.unavailable;
    actions.hidden = !onOpenFloor && !onStreetView && !selected.unavailable;

    for (const view of views) {
      const current = view === selected;
      view.layer.dataset.selected = String(current);
      view.choice.setAttribute('aria-pressed', String(current));
      view.board.setAttribute('aria-pressed', String(current));
      for (const { pin } of view.pins) pin.setAttribute('aria-hidden', String(!current || !onSelectBoss));
    }
    bossList.replaceChildren(...(selected.floor.bosses ?? []).map((boss, bossIndex) => {
      const entry = element('li', 'floor-atlas-boss-row');
      const name = onSelectBoss ? button('floor-atlas-boss-choice', boss.name) : element('span', 'floor-atlas-boss-choice', boss.name);
      if (onSelectBoss) name.dataset.bossIndex = String(bossIndex);
      entry.append(name);
      return entry;
    }));
    bossSection.hidden = !bossList.childElementCount;
    selected.choice.scrollIntoView?.({ block: 'nearest' });
    schedulePaint();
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
    const yaw = camera.yaw * radians;
    const pitch = camera.pitch * radians;
    const sinPitch = Math.sin(pitch);
    const tallest = Math.max(...views.map(view => view.imageHeight));
    const diagonal = Math.hypot(imageWidth, isolated ? views[selectedIndex].imageHeight : tallest);
    const availableHeight = Math.max(80, height - (width < 520 ? 104 : 132));
    const totalSpan = views.length > 1 && !isolated
      ? Math.min(availableHeight * .52, (views.length - 1) * clamp(availableHeight * .19, 30, 86))
      : 0;
    const gap = totalSpan / Math.max(1, views.length - 1);
    const baseScale = Math.min((width - 32) / diagonal, (availableHeight - totalSpan) / (diagonal * sinPitch));
    const scale = baseScale * camera.zoom;
    // Project map pixels through a yaw rotation and an orthographic tilt. The same
    // matrix transforms the illustration and its normalized encounter coordinates.
    const a = Math.cos(yaw) * scale;
    const b = Math.sin(yaw) * scale * sinPitch;
    const c = -Math.sin(yaw) * scale;
    const d = Math.cos(yaw) * scale * sinPitch;
    const centerX = width / 2;
    const middleIndex = (views.length - 1) / 2;
    const zoomToSelection = clamp((camera.zoom - 1) * 2, 0, 1);
    const centerY = height / 2 + gap * (selectedIndex - middleIndex) * zoomToSelection;

    for (const [index, view] of views.entries()) {
      view.layer.hidden = isolated && index !== selectedIndex;
      if (view.layer.hidden) continue;
      const y = centerY - gap * (index - middleIndex);
      const x0 = centerX - a * imageWidth / 2 - c * view.imageHeight / 2;
      const y0 = y - b * imageWidth / 2 - d * view.imageHeight / 2;
      view.board.style.height = `${view.imageHeight}px`;
      view.underlay.style.height = view.board.style.height;
      view.board.style.transform = `matrix(${a},${b},${c},${d},${x0},${y0})`;
      view.underlay.style.transform = `matrix(${a},${b},${c},${d},${x0},${y0 + clamp(scale * 11, 3, 8)})`;
      for (const { pin, pos: [u, v] } of view.pins) {
        pin.hidden = view.unavailable;
        const x = x0 + a * u * imageWidth + c * v * view.imageHeight;
        const y = y0 + b * u * imageWidth + d * v * view.imageHeight;
        pin.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      }
    }
    compassRing.style.transform = `rotate(${camera.yaw}deg)`;
    zoomOut.disabled = camera.zoom <= .68;
    zoomIn.disabled = camera.zoom >= 2.5;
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
    if (pointer || !event.isPrimary || event.button !== 0 || event.target.closest('.floor-atlas-controls, .floor-atlas-pin')) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  });
  listen(stage, 'pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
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
    moveCamera(dx * .33, dy * .22);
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
  listen(stage, 'pointerleave', event => { if (!pointer?.moved) endOrbit(event); });
  listen(stage, 'click', event => {
    if (event.detail && performance.now() - lastOrbit < 210) event.stopPropagation();
  }, { capture: true });
  listen(stage, 'wheel', event => {
    if (event.ctrlKey || event.target.closest('.floor-atlas-controls')) return;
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
    if (event.target !== stage || !Object.hasOwn(shortcuts, event.key)) return;
    event.preventDefault();
    shortcuts[event.key]();
  });
  listen(rotateLeft, 'click', () => moveCamera(-15, 0));
  listen(rotateRight, 'click', () => moveCamera(15, 0));
  listen(zoomOut, 'click', () => moveCamera(0, 0, -.18));
  listen(zoomIn, 'click', () => moveCamera(0, 0, .18));
  listen(reset, 'click', resetCamera);
  listen(isolate, 'click', () => {
    isolated = !isolated;
    isolate.setAttribute('aria-pressed', String(isolated));
    schedulePaint();
  });
  listen(close, 'click', () => dialog.close());
  listen(bossList, 'click', event => {
    const boss = event.target.closest('[data-boss-index]');
    if (!boss) return;
    const { floor } = views[selectedIndex];
    activateBoss(floor.bosses[Number(boss.dataset.bossIndex)], floor);
  });
  listen(openFloor, 'click', () => {
    dialog.close();
    onOpenFloor?.(views[selectedIndex].floor);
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
    activeViews.delete(dialog);
  }
  activeViews.set(dialog, cleanUp);
  listen(dialog, 'close', () => { if (!dialog.open) cleanUp(); });
  dialog.showModal();
  close.focus({ preventScroll: true });
  selectFloor(selectedIndex, false);
}
