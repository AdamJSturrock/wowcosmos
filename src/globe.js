import { drawGlobeTexture, drawGlobeOverlay, escape } from './cartography.js';
import { worldLandAt } from './sea-lanes.js';
import { illustratedRegionAt, loadGameMap, loadPaintedGlobe, whirlpoolWorld } from './game-maps.js';
import { centeredView, initialView, normalizeYaw, projectSphere, unprojectSphere } from './sphere.js';
import { createSurface } from './sphere-surface.js';
import { focusFor, regionAnchor } from './editions.js';
import { chartPoint, composeChart, composeRetailWorld, localZoneChart, regionChart, targetPath, zoneAt } from './map-projection.js';

const isAzeroth = region => !region.world || region.world === 'azeroth';
const inside = (x, y, [left, top, width, height]) =>
  x >= left && x <= left + width && y >= top && y <= top + height;

function cropImage(image, bounds) {
  const [left, top, right, bottom] = bounds;
  const { naturalWidth: w, naturalHeight: h } = image;
  const crop = document.createElement('canvas');
  crop.width = Math.max(1, Math.round(w * (right - left)));
  crop.height = Math.max(1, Math.round(h * (bottom - top)));
  crop.getContext('2d').drawImage(image, w * left, h * top, crop.width, crop.height, 0, 0, crop.width, crop.height);
  return crop;
}

function marker(kind, id, label, x, y, path) {
  const text = escape(label);
  const width = Math.max(44, label.length * (kind === 'region' ? 6.2 : 5.5) + 17);
  return `<g class="map-target globe-${kind}" data-action="${kind}" data-id="${escape(id)}" role="button" tabindex="0" aria-label="${text}">
    ${path ? `<path class="zone-hit" d="${path}"/><circle class="zone-dot" r="2.8" cx="${x}" cy="${y}"/>` : ''}
    <g class="globe-label" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
      <rect x="${-width / 2}" y="-11" width="${width}" height="22" rx="11"/>
      <text y="3.6">${text}</text>
    </g>
  </g>`;
}

function artOverlay(state, project, width, height) {
  const { catalog } = state;
  if (!state.region) {
    if (state.edition === 'forever') return drawGlobeOverlay(state, project, width, height);
    return catalog.regions.filter(isAzeroth).map(region => {
      const [x, y, depth] = project(...regionAnchor(state.edition, region));
      if (depth < .21 || x < 35 || x > width - 35 || y < 42 || y > height - 45) return '';
      return marker('region', region.id, region.name, x, y);
    }).join('');
  }
  if (state.zone || state.city) return '';
  const region = catalog.regionById.get(state.region);
  const frame = regionChart(region);
  const plazas = state.hubs ? catalog.zones.filter(zone => zone.region === region.id && zone.kind === 'capital' && zone.anchor) : [];
  const targets = catalog.targets.get(region.id).map(({ zone, points }) => {
    const [x, y, depth] = project(...chartPoint(frame, ...zone.anchor));
    const path = targetPath(points, project);
    return depth > .12 && path ? marker('zone', zone.id, zone.name, x, y, path) : '';
  }).join('');
  return targets + plazas.map(zone => {
    const [x, y, depth] = project(...chartPoint(frame, ...zone.anchor));
    return depth > .13 ? `<g class="map-target capital-pin" data-action="city" data-id="${escape(zone.id)}"
      transform="translate(${x.toFixed(1)},${y.toFixed(1)})" role="button" tabindex="0" aria-label="${escape(zone.name)}">
      <title>${escape(zone.name)}</title><circle r="8"/><text y="3.4">★</text>
      </g>` : '';
  }).join('');
}

export function createGlobe(element, state, onSelect, onArtFailure, onAscend) {
  const canvas = element.querySelector('canvas');
  const overlay = element.querySelector('svg');
  const pointers = new Map();
  const view = { ...initialView };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let cameraMotion;
  let lastFrame = 0;
  let overlayKey;
  let surface;
  let textureKey;
  const images = new Map();
  const bases = new Map();
  let zoomPause = 0;
  let updateId = 0;
  let requested = false;
  let size = [0, 0];
  let center = [0, 0];
  let radius = 1;
  let dragOrigin;
  let dragged = false;
  let lastAction;

  const project = (x, y) => {
    const [sx, sy, depth] = projectSphere(x, y, view);
    return [center[0] + sx * radius, center[1] - sy * radius, depth];
  };

  function render(now) {
    requested = false;
    if (element.hidden) return;
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    if (cameraMotion) {
      const t = Math.min(1, (now - cameraMotion.started) / 540);
      const eased = 1 - (1 - Math.max(0, t)) ** 3;
      const { start, target, distance } = cameraMotion;
      view.yaw = normalizeYaw(start.yaw + distance * eased);
      view.pitch = start.pitch + (target.pitch - start.pitch) * eased;
      view.scale = start.scale + (target.scale - start.scale) * eased;
      if (t >= 1) cameraMotion = null;
    }
    size = [width, height];
    center = [width * .5, height * (width < 580 ? .46 : .49)];
    radius = Math.min(width * .49, height * .463) * view.scale;
    if (!surface) surface = createSurface(canvas);
    const animated = state.edition === 'forever' && !state.region && state.gameArt && element.dataset.texture === 'game' && !reducedMotion.matches &&
      !document.hidden && project(...whirlpoolWorld)[2] > -.22;
    const key = [width, height, view.yaw, view.pitch, view.scale, state.gameArt, state.routes, state.hubs, state.route, state.edition, state.region, state.zone, state.city].join();
    if (key !== overlayKey) {
      overlayKey = key;
      overlay.setAttribute('viewBox', `0 0 ${width} ${height}`);
      overlay.innerHTML = state.gameArt
        ? artOverlay(state, project, width, height)
        : drawGlobeOverlay(state, project, width, height);
      lastFrame = -Infinity;
    }
    if (now - lastFrame >= (surface.frameInterval ?? 0)) {
      const phase = animated ? now % 9200 / 9200 * 2 * Math.PI : -1;
      surface.draw(width, height, center, radius, view, phase);
      lastFrame = now;
    }
    if (cameraMotion || animated) schedule();
  }

  function schedule() {
    if (requested || element.hidden) return;
    requested = true;
    requestAnimationFrame(render);
  }

  function refresh() {
    if (element.hidden) return;
    schedule();
    const key = [state.edition, state.gameArt, state.region, state.zone, state.city, state.factions].join();
    if (textureKey === key) return;
    textureKey = key;
    const request = ++updateId;
    if (state.gameArt) {
      paintGameMap(request);
      return;
    }
    const svg = new Blob([drawGlobeTexture(state)], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svg);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      if (request !== updateId) return;
      if (!surface) surface = createSurface(canvas);
      surface.texture(image);
      lastFrame = -Infinity;
      element.dataset.texture = 'atlas';
      schedule();
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      if (request === updateId) textureKey = undefined;
    };
    image.src = url;
  }

  function imageAt(url) {
    if (!url) return Promise.reject(new Error('Game map unavailable'));
    if (!images.has(url)) {
      images.set(url, loadGameMap(url).catch(error => {
        images.delete(url);
        throw error;
      }));
    }
    return images.get(url);
  }

  function baseAt(catalog, region) {
    const world = region?.world || 'azeroth';
    const key = catalog.id + '/' + world;
    if (!bases.has(key)) {
      const base = world !== 'azeroth' ? Promise.resolve(composeChart(null, [])) :
        catalog.id === 'retail' ? imageAt(catalog.image).then(image => composeRetailWorld(image, catalog.regions)) :
          loadPaintedGlobe(catalog.image);
      bases.set(key, base.catch(error => {
        bases.delete(key);
        throw error;
      }));
    }
    return bases.get(key);
  }

  async function paintGameMap(request) {
    const { catalog } = state;
    const region = catalog.regionById.get(state.region);
    const place = catalog.zoneById.get(state.city || state.zone);
    const install = (base, layers, stage) => {
      if (request !== updateId) return;
      surface ??= createSurface(canvas);
      surface.texture(base, layers);
      element.dataset.texture = 'game';
      element.dataset.artLevel = stage;
      lastFrame = -Infinity;
      schedule();
    };
    const local = place && place.id !== region?.id
      ? imageAt(place.image).then(image => ({ image, rect: localZoneChart(region, place) }),
        () => null)
      : Promise.resolve(null);
    const regional = region ? imageAt(region.image).then(image => ({
      image: region.image === catalog.image ? cropImage(image, region.bounds) : image,
      rect: regionChart(region),
    }), () => null)
      : Promise.resolve(null);
    try {
      const base = await baseAt(catalog, region);
      if (request !== updateId) return;
      install(base, [], 'world');
      const layer = await regional;
      if (layer) install(base, [layer], 'region');
      const detail = await local;
      if (detail && layer) install(base, [layer, detail], 'zone');
      else if (detail) install(base, [detail], 'zone');
      if (request === updateId && (place && place.id !== region?.id ? !detail : region && !layer)) {
        textureKey = undefined;
        onArtFailure('Published map artwork is temporarily unavailable.');
      }
    } catch {
      if (request !== updateId) return;
      textureKey = undefined;
      onArtFailure('The world artwork could not be loaded.');
    }
  }

  function reset() {
    cameraMotion = null;
    Object.assign(view, initialView);
    schedule();
  }

  function focus(point, scale = 1) {
    const target = point ? centeredView(...point, scale) : initialView;
    if (reducedMotion.matches) {
      cameraMotion = null;
      Object.assign(view, target);
    } else {
      cameraMotion = { start: { ...view }, target, started: performance.now(), distance: normalizeYaw(target.yaw - view.yaw) };
    }
    schedule();
  }

  function rotate(dx, dy) {
    cameraMotion = null;
    const sensitivity = 1.42 / Math.max(105, radius);
    view.yaw = normalizeYaw(view.yaw - dx * sensitivity);
    view.pitch = Math.max(-1.3, Math.min(1.3, view.pitch + dy * sensitivity));
    schedule();
  }

  function landAt(clientX, clientY) {
    if (!size[0] || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
    const rect = element.getBoundingClientRect();
    const x = (clientX - rect.left - center[0]) / radius;
    const y = (center[1] - clientY + rect.top) / radius;
    const coordinates = unprojectSphere(x, y, view);
    if (!coordinates) return null;
    if (state.region) {
      if (state.zone || state.city) return null;
      const zone = zoneAt(state.catalog.targets.get(state.region), ...coordinates);
      return zone ? ['zone', zone.id] : null;
    }
    const id = !state.gameArt ? worldLandAt(...coordinates) :
      state.edition === 'forever' ? illustratedRegionAt(...coordinates) :
        state.catalog.regions.find(region => isAzeroth(region) && inside(...coordinates, regionChart(region)))?.id;
    return id ? ['region', id] : null;
  }

  function zoom(factor, x, y, hit) {
    if (performance.now() < zoomPause) return;
    cameraMotion = null;
    const next = Math.max(.72, Math.min(18, view.scale * factor));
    const region = state.catalog.regionById.get(state.region);
    const place = state.catalog.zoneById.get(state.city || state.zone);
    const scale = region ? focusFor(region, place).scale : 1;
    if (factor < 1 && next <= scale * (region ? .8 : .84) && onAscend()) {
      zoomPause = performance.now() + 385;
      return;
    }
    if (factor > 1 && !place && next >= scale * (region ? 1.22 : 1.21)) {
      const action = hit ? [hit.dataset.action, hit.dataset.id] : landAt(x, y);
      if (action && ['region', 'zone', 'city'].includes(action[0])) {
        onSelect(...action);
        zoomPause = performance.now() + 385;
        return;
      }
    }
    view.scale = next;
    schedule();
  }

  function finish(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (!pointers.size) element.classList.remove('dragging');
  }

  element.addEventListener('pointerdown', event => {
    if (event.target.closest('button') || (event.button !== 0 && event.pointerType !== 'touch')) return;
    if (!pointers.size) {
      dragOrigin = [event.clientX, event.clientY];
      lastAction = event.target.closest('[data-action]');
      dragged = false;
    }
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
  });

  element.addEventListener('pointermove', event => {
    const before = pointers.get(event.pointerId);
    const x = event.clientX;
    const y = event.clientY;
    if (!before) {
      if (event.pointerType !== 'touch') {
        element.classList.toggle('over-land', Boolean(event.target.closest('[data-action]') || landAt(x, y)));
      }
      return;
    }
    pointers.set(event.pointerId, [x, y]);
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      const oldDistance = Math.max(1, Math.hypot(before[0] - other[0], before[1] - other[1]));
      dragged = true;
      zoom(Math.hypot(x - other[0], y - other[1]) / oldDistance, (x + other[0]) / 2, (y + other[1]) / 2);
      return;
    }
    if (!dragged && Math.hypot(x - dragOrigin[0], y - dragOrigin[1]) < 5) return;
    dragged = true;
    if (!element.hasPointerCapture(event.pointerId)) element.setPointerCapture(event.pointerId);
    element.classList.add('dragging');
    rotate(x - before[0], y - before[1]);
  });

  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);

  element.addEventListener('click', event => {
    const hit = event.target.closest('[data-action]') || (event.detail ? lastAction : null);
    lastAction = null;
    if (dragged && event.detail && !event.target.closest('button')) return;
    if (hit) onSelect(hit.dataset.action, hit.dataset.id);
    else if (event.detail) {
      const action = landAt(event.clientX, event.clientY);
      if (action) onSelect(...action);
    }
  });

  element.addEventListener('wheel', event => {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1);
    zoom(Math.exp(Math.max(-260, Math.min(260, -delta)) * .0028), event.clientX, event.clientY, event.target.closest('[data-action]'));
  }, { passive: false });

  element.addEventListener('keydown', event => {
    const hit = event.target.closest('g[data-action]');
    if (hit && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      onSelect(hit.dataset.action, hit.dataset.id);
      return;
    }
    const offset = { ArrowLeft: [34, 0], ArrowRight: [-34, 0], ArrowUp: [0, 34], ArrowDown: [0, -34] }[event.key];
    if (offset) {
      event.preventDefault();
      element.focus();
      rotate(...offset);
    } else if (['+', '=', '-'].includes(event.key)) {
      event.preventDefault();
      zoom(event.key === '-' ? .82 : 1.23);
    }
  });

  new ResizeObserver(schedule).observe(element);
  const redraw = () => {
    lastFrame = -Infinity;
    schedule();
  };
  document.addEventListener('visibilitychange', redraw);
  reducedMotion.addEventListener('change', redraw);
  return { refresh, reset, zoom, focus };
}
