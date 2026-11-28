import { drawGlobeTexture, drawGlobeOverlay } from './cartography.js';
import { worldLandAt } from './sea-lanes.js';
import { illustratedRegionAt, loadGameMap, paintedGlobeTexture, worldGameArt } from './game-maps.js';
import { initialView, normalizeYaw, projectSphere, unprojectSphere } from './sphere.js';
import { createSurface } from './sphere-surface.js';

export function createGlobe(element, state, onSelect, onArtFailure) {
  const canvas = element.querySelector('canvas');
  const overlay = element.querySelector('svg');
  const pointers = new Map();
  const view = { ...initialView };
  let surface;
  let textureKey;
  let paintedTexture;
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

  function render() {
    requested = false;
    if (element.hidden) return;
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    size = [width, height];
    center = [width * .5, height * (width < 580 ? .46 : .49)];
    radius = Math.min(width * (width < 580 ? .46 : .405), height * .408) * view.scale;
    if (!surface) surface = createSurface(canvas);
    surface.draw(width, height, center, radius, view);
    overlay.setAttribute('viewBox', `0 0 ${width} ${height}`);
    overlay.innerHTML = drawGlobeOverlay(state, project, width, height);
  }

  function schedule() {
    if (requested || element.hidden) return;
    requested = true;
    requestAnimationFrame(render);
  }

  function refresh() {
    if (element.hidden) return;
    schedule();
    const key = state.gameArt ? 'painted' : state.factions ? 'factions' : 'atlas';
    if (textureKey === key) return;
    textureKey = key;
    const request = ++updateId;
    if (state.gameArt) {
      paintedTexture ??= loadGameMap(worldGameArt).then(paintedGlobeTexture).catch(error => {
        paintedTexture = null;
        throw error;
      });
      paintedTexture.then(texture => {
        if (request !== updateId) return;
        if (!surface) surface = createSurface(canvas);
        surface.texture(texture);
        element.dataset.texture = 'game';
        schedule();
      }).catch(() => {
        if (request !== updateId) return;
        textureKey = undefined;
        onArtFailure(worldGameArt);
      });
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
      element.dataset.texture = 'atlas';
      schedule();
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      if (request === updateId) textureKey = undefined;
    };
    image.src = url;
  }

  function reset() {
    Object.assign(view, initialView);
    schedule();
  }

  function rotate(dx, dy) {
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
    return state.gameArt ? illustratedRegionAt(...coordinates) : worldLandAt(...coordinates);
  }

  function zoom(factor, x, y, hit) {
    const next = Math.max(.76, Math.min(1.65, view.scale * factor));
    if (factor > 1 && next >= 1.29) {
      const region = hit?.dataset.action === 'region' ? hit.dataset.id : landAt(x, y);
      if (region) {
        onSelect('region', region);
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
      const region = landAt(event.clientX, event.clientY);
      if (region) onSelect('region', region);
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
  return { refresh, reset, zoom };
}
