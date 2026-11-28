import { routes, stops } from './travel.js';
import { factions, routeKinds, worldBounds, detailBounds } from './geometry.js';
import { zoneById as foreverZoneById, regionById as foreverRegionById, routeById, zonesByRegion, defs, drawMap, escape } from './cartography.js';

import { createGlobe } from './globe.js';
import { initArtwork } from './artwork.js';
import { editions, focusFor } from './editions.js';
import { createWorldsScene } from './worlds-scene.js';

const globeElement = document.querySelector('#globe-view');
const map = document.querySelector('#map');
const worldsElement = document.querySelector('#worlds-scene');
const editionPicker = document.querySelector('#edition');
const mapShell = document.querySelector('.map-shell');
const mapStatus = document.querySelector('#map-status');
const content = document.querySelector('#map-content');
const directory = document.querySelector('#directory');
const search = document.querySelector('#search');
const detail = document.querySelector('#detail');
const mobileIndex = document.querySelector('.mobile-index');
const state = { edition: 'forever', catalog: editions.forever, worlds: false, region: null, zone: null, city: null, route: null, factions: false, hubs: true, routes: true, tab: 'places', gameArt: true };
const camera = { center: [600, 435], scale: 1 };
const pointers = new Map();
let currentDetail;
let downOn;
let pointerMoved = false;
let ignoreClick = false;
let scalePause = 0;

const globe = createGlobe(globeElement, state, activate, showArtFailure, ascend);
const artwork = initArtwork({ button: document.querySelector('#artwork-button'), getLocation: artworkLocation });
const worldsScene = createWorldsScene(worldsElement, selectWorld,
  (canvas, edition, yawOffset, light) => globe.renderPreview(canvas, editions[edition], yawOffset, light));

function currentPlace() {
  return state.catalog.zoneById.get(state.city || state.zone) || state.catalog.regionById.get(state.region);
}

function artworkLocation() {
  const current = currentPlace() || state.catalog;
  return { id: `${state.edition}/${current.id}`, name: state.region ? current.name : 'Azeroth', url: current.art, image: current.image };
}

document.querySelector('#map-defs').innerHTML = defs;

function pathFor(kind, id, edition = state.edition) {
  const catalog = editions[edition];
  const prefix = edition === 'forever' ? '#' : `#${edition}/`;
  if (kind === 'city' || kind === 'zone') {
    const place = catalog.zoneById.get(id);
    if (!place) return prefix + 'world';
    return prefix + (place.zone ? `${place.region}/${place.zone}/${id}` : `${place.region}/${id}`);
  }
  if (kind === 'region') return prefix + id;
  return prefix + (kind === 'worlds' ? 'worlds' : 'world');
}

function readPath() {
  const parts = location.hash.slice(1).split('/');
  const edition = Object.hasOwn(editions, parts[0]) ? parts.shift() : 'forever';
  if (state.edition !== edition) {
    state.gameArt = true;
    state.tab = 'places';
    search.value = '';
  }
  state.edition = edition;
  state.catalog = editions[edition];
  const [region, zone, capital] = parts;
  state.worlds = region === 'worlds';
  state.region = state.catalog.regionById.has(region) ? region : null;
  const detail = state.catalog.zoneById.get(zone);
  const city = state.catalog.zoneById.get(capital);
  state.zone = detail?.region === state.region && detail.kind !== 'capital' ? zone : null;
  state.city = city?.kind === 'capital' && city.zone === state.zone ? capital :
    detail?.kind === 'capital' && detail.region === state.region ? zone : null;
  state.route = null;
  currentDetail = null;
  setMapStatus();
  renderPage(true);
}

function go(kind, id, edition = state.edition) {
  const path = pathFor(kind, id, edition);
  if (location.hash !== path) {
    history.pushState(null, '', path);
    readPath();
  }
  setIndex(false);
}

function selectWorld(id) {
  if (id === 'azeroth') go('world');
  else if (editions.retail.regionById.has(id)) go('region', id, 'retail');
}

function setIndex(open) {
  document.querySelector('#index').classList.toggle('open', open);
  mobileIndex.setAttribute('aria-expanded', open);
}

function currentBounds() {
  if (state.zone || state.city) return detailBounds;
  return foreverRegionById.get(state.region)?.focus || worldBounds;
}

function applyCamera(reset = false) {
  const [x, y, width, height] = currentBounds();
  if (reset) {
    camera.center = [x + width / 2, y + height / 2];
    camera.scale = 1;
  }
  camera.center[0] = Math.max(x - width * .15, Math.min(x + width * 1.15, camera.center[0]));
  camera.center[1] = Math.max(y - height * .15, Math.min(y + height * 1.15, camera.center[1]));
  const viewWidth = width / camera.scale;
  const viewHeight = height / camera.scale;
  const [cx, cy] = camera.center;
  map.setAttribute('viewBox', [cx - viewWidth / 2, cy - viewHeight / 2, viewWidth, viewHeight].join(' '));
}

function item(kind, entry, subtitle, glyph) {
  const active = state[kind] === entry.id;
  const control = kind === 'route' ? 'button' : 'a';
  const attributes = kind === 'route' ? 'type="button"' : `href="${pathFor(kind, entry.id)}"`;
  return `<${control} ${attributes} class="index-item" data-action="${kind}" data-id="${entry.id}" ${active ? 'aria-current="true"' : ''}>
    <span class="glyph" aria-hidden="true">${glyph}</span><span class="label"><strong>${escape(entry.name)}</strong>
    <small>${escape(subtitle)}</small></span><span class="chevron" aria-hidden="true">›</span></${control}>`;
}

function searchKey(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[’'ʻ]/g, '');
}

function renderDirectory() {
  const query = searchKey(search.value.trim());
  if (state.tab === 'travel') {
    const visible = routes.filter(route => searchKey(`${route.name} ${routeKinds[route.mode].label} ${stops[route.from].name} ${stops[route.to].name}`).includes(query));
    directory.innerHTML = Object.entries(routeKinds).map(([kind, info]) => {
      const matching = visible.filter(route => route.mode === kind);
      return matching.length ? `<h2>${info.label} routes</h2>${matching.map(route =>
        item('route', route, `${stops[route.from].name} ${route.directed ? '→' : '↔'} ${stops[route.to].name}`, info.glyph)).join('')}` : '';
    }).join('') || '<p class="empty">No matching routes.</p>';
    return;
  }
  const { zones, regions, regionById } = state.catalog;
  const matches = zones.filter(zone => zone.kind !== 'capital' && zone.id !== zone.region &&
    (query ? searchKey(zone.name).includes(query) : zone.region === state.region));
  const capitals = zones.filter(zone => zone.kind === 'capital' &&
    (query ? searchKey(zone.name).includes(query) : !state.worlds && (!state.region || zone.region === state.region)));
  const continents = query ? regions.filter(region => searchKey(region.name).includes(query)) :
    regions.filter(region => !region.world || region.world === 'azeroth' || region.world === state.region);
  directory.innerHTML =
    (continents.length ? `<h2>Regions</h2>${continents.map(region => item('region', region, region.subtitle, '◇')).join('')}` : '') +
    (capitals.length ? `<h2>Capitals</h2>${capitals.map(city => item('city', city, factions[city.faction]?.label || regionById.get(city.region).name, '★')).join('')}` : '') +
    (matches.length ? `<h2>Zones</h2>${matches.map(zone =>
      item('zone', zone, [regionById.get(zone.region)?.name, zone.levels ? `Levels ${zone.levels}` : ''].filter(Boolean).join(' · '), '◆')).join('')}` : '');
  if (!directory.innerHTML) directory.innerHTML = '<p class="empty">No matching places.</p>';
}

function renderContext() {
  const { catalog } = state;
  const region = catalog.regionById.get(state.region);
  const zone = catalog.zoneById.get(state.zone);
  const city = catalog.zoneById.get(state.city);
  const offworld = region?.world && region.world !== 'azeroth';
  const name = state.worlds ? 'Great Dark Beyond' : city?.name || zone?.name || region?.name || 'Azeroth';
  const trail = [['Worlds', pathFor('worlds')],
    !state.worlds && !offworld && ['Azeroth', pathFor('world')],
    region && [region.name, pathFor('region', region.id)],
    zone && zone.id !== region?.id && [zone.name, pathFor('zone', zone.id)],
    city && [city.name, pathFor('city', city.id)]].filter(Boolean);
  document.querySelector('#breadcrumbs').innerHTML = trail.map(([label, url], index) =>
    index === trail.length - 1 ? `<span aria-current="page">${escape(label)}</span>` : `<a href="${url}">${escape(label)}</a><span aria-hidden="true">›</span>`).join('');
  document.querySelector('#map-kicker').textContent = state.worlds ? '' :
    city ? factions[city.faction]?.label ? `${factions[city.faction].label} capital` : 'Capital' :
      zone ? region?.name : region ? offworld ? 'Great Dark Beyond' : 'Azeroth' : catalog.summary;
  document.querySelector('#map-title').textContent = name;
  let subtitle = 'Drag to rotate. Select a region to explore.';
  if (region) subtitle = state.catalog.targets.get(region.id).length ? 'Select a zone on the map to zoom in.' : 'Drag to rotate. Scroll to zoom.';
  if (zone) subtitle = [factions[zone.faction]?.label, zone.levels ? `Levels ${zone.levels}` : ''].filter(Boolean).join(' · ');
  if (city) subtitle = city.summary || 'Select the continent in the breadcrumb to zoom back out.';
  if (state.worlds) subtitle = 'Choose a world to explore. Positions are illustrative.';
  document.querySelector('#map-description').textContent = subtitle;
  editionPicker.value = state.edition;
  document.querySelector('.brand').href = pathFor('world');
  artwork.refresh();
  const source = document.querySelector('#map-reference');
  const { url, image } = artworkLocation();
  source.hidden = state.worlds || !url;
  source.href = url || pathFor('world');
  document.querySelector('#artwork-button').hidden = state.worlds;
  document.querySelector('#map-credit').hidden = state.worlds || !state.gameArt || !image;
  globeElement.setAttribute('aria-label', `3D globe of ${name}. Drag to rotate. Use plus or minus to zoom.`);
  map.setAttribute('aria-label', `Map of ${name}. Use arrow keys to pan and plus or minus to zoom.`);
  document.title = `${name} · Azeroth Atlas`;
}

function renderLegend() {
  document.querySelector('#legend').hidden = state.gameArt;
  const items = [];
  if (state.factions) Object.values(factions).forEach(faction => items.push(['■', faction.label, faction.color]));
  if (state.hubs && !state.city) {
    items.push(['★', 'Capital']);
    if (state.zone) items.push(['◆', 'Quest hub']);
  }
  if (state.hubs && state.zone) items.push(['•', 'Landmark']);
  if (state.routes && !state.city) items.push(['─', 'Ship', routeKinds.boat.color],
    ['┄', 'Zeppelin / airship', routeKinds.zeppelin.color], ['┈', 'Tram', routeKinds.tram.color]);
  document.querySelector('#legend').innerHTML = items.map(([symbol, label, color]) =>
    `<span><i ${color ? `style="--legend-color:${color}"` : ''}>${symbol}</i>${label}</span>`).join('');
}

function external(url, label) {
  return url ? `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(label)} ↗</a>` : '';
}

function renderDetail() {
  const info = state.route ? routeById.get(state.route) : currentDetail;
  detail.hidden = !info;
  if (detail.hidden) {
    detail.innerHTML = '';
    return;
  }
  const close = `<button type="button" aria-label="Close details" data-action="close">×</button>`;
  if (state.route) {
    const from = stops[info.from];
    const to = stops[info.to];
    const endpoint = stop => `<a href="${pathFor('zone', stop.zone)}">${escape(stop.name)}</a>`;
    detail.innerHTML = `${close}<h3>${escape(info.name)}</h3><p>${routeKinds[info.mode].label} · ${factions[info.faction].label} route</p>
      <div class="endpoints">${endpoint(from)} <span>${info.directed ? '→' : '↔'}</span> ${endpoint(to)}</div>
      ${info.note ? `<p>${escape(info.note)}</p>` : ''}
      ${external(info.source, 'Travel guide')}`;
  } else {
    detail.innerHTML = `${close}<h3>${escape(info.name)}</h3>${info.faction ? `<p>${factions[info.faction].label}</p>` : ''}
      ${external(info.source, 'Place reference')}`;
  }
}

function flatOverlay() {
  return state.edition === 'forever' && !state.gameArt && Boolean(state.region);
}

function renderPage(reset = false) {
  const fromWorlds = mapShell.dataset.worlds === 'true' && !state.worlds;
  renderContext();
  renderDirectory();
  renderDetail();
  renderLegend();
  worldsElement.hidden = !state.worlds;
  globeElement.hidden = state.worlds || flatOverlay();
  map.toggleAttribute('hidden', !flatOverlay());
  mapShell.dataset.gameArt = state.gameArt;
  mapShell.dataset.worlds = state.worlds;
  document.querySelector('.map-style').hidden = state.worlds || state.edition !== 'forever';
  document.querySelector('.map-tools').hidden = state.worlds || state.gameArt || state.edition !== 'forever';
  document.querySelector('.map-controls').hidden = state.worlds;
  document.querySelector('[data-tab="travel"]').hidden = state.edition !== 'forever';
  document.querySelector('[data-tab="places"]').setAttribute('aria-pressed', state.tab === 'places');
  document.querySelector('[data-tab="travel"]').setAttribute('aria-pressed', state.tab === 'travel');
  document.querySelector('#game-art-mode').setAttribute('aria-pressed', state.gameArt);
  document.querySelector('#atlas-mode').setAttribute('aria-pressed', !state.gameArt);
  document.querySelector('.globe-inset').hidden = state.edition !== 'forever' || Boolean(state.region);
  updateMap(reset, fromWorlds);
}

function updateMap(reset = false, fromWorlds = false) {
  if (state.worlds) {
    worldsScene.refresh({ edition: state.edition, availableWorlds: state.catalog.worlds });
    return;
  }
  if (flatOverlay()) {
    content.innerHTML = drawMap({ ...state, zone: state.zone || state.city &&
      state.catalog.zoneById.get(state.city)?.zone });
    applyCamera(reset);
    return;
  }
  globe.refresh();
  if (reset) {
    const region = state.catalog.regionById.get(state.region);
    if (region) {
      const { point, scale } = focusFor(region, currentPlace());
      globe.focus(point, scale, fromWorlds);
    } else globe.focus(null, 1, fromWorlds);
  }
}

function setMapStatus(message = '') {
  mapStatus.textContent = message;
  mapStatus.hidden = !message;
}

function showArtFailure(message) {
  setMapStatus(message);
}

function setGameArt(enabled) {
  if (state.gameArt === enabled) return;
  state.gameArt = enabled;
  setMapStatus();
  renderPage(true);
}

function activate(kind, id) {
  if (kind === 'region' || kind === 'zone' || kind === 'city') {
    go(kind, id);
    return;
  }
  if (kind === 'route') {
    const route = routeById.get(id);
    if (!route) return;
    if (state.gameArt) setGameArt(false);
    const from = foreverZoneById.get(stops[route.from].zone);
    const to = foreverZoneById.get(stops[route.to].zone);
    const visibleHere = !state.city && (state.zone ? route.mode !== 'boat' && [from.id, to.id].includes(state.zone) :
      state.region ? [from.region, to.region].includes(state.region) : ![from.region, to.region].includes('zephras-isle'));
    if (!visibleHere) {
      if (from.region === 'zephras-isle') go('zone', from.id);
      else if (to.region === 'zephras-isle') go('zone', to.id);
      else if (from.region === to.region || (route.mode === 'boat' && state.zone)) go('region',
        [from.region, to.region].includes(state.region) ? state.region : from.region);
      else go('world');
    }
    state.routes = true;
    document.querySelector('#routes-toggle').setAttribute('aria-pressed', 'true');
    state.route = id;
    currentDetail = null;
    setIndex(false);
    renderPage();
  } else {
    state.route = null;
    const zone = state.catalog.zoneById.get(state.zone);
    const city = state.catalog.zoneById.get(state.city);
    currentDetail = kind === 'hub' ? zone?.hubs[Number(id)] :
      kind === 'landmark' ? city?.landmarks[Number(id)] :
      kind === 'stop' ? stops[id] : null;
    renderDetail();
    updateMap();
  }
}

function hitFrom(element) {
  return element?.closest?.('[data-action]');
}

function mapPoint(x, y) {
  const matrix = map.getScreenCTM();
  return matrix ? new DOMPoint(x, y).matrixTransform(matrix.inverse()) : { x: camera.center[0], y: camera.center[1] };
}

function nearby(points, mouse, maxDistance) {
  let selected = null;
  let closest = maxDistance;
  for (const [entry, x, y] of points) {
    const distance = Math.hypot(mouse.x - x, mouse.y - y);
    if (distance < closest) {
      selected = entry;
      closest = distance;
    }
  }
  return selected;
}

function dive(mouse, hit) {
  if (hit?.dataset.action === 'region' || hit?.dataset.action === 'zone' || hit?.dataset.action === 'city') {
    activate(hit.dataset.action, hit.dataset.id);
    return true;
  }
  if (state.gameArt) return false;
  if (state.region && !state.zone) {
    const zone = nearby(zonesByRegion.get(state.region).map(zone => [zone, zone.x, zone.y]), mouse, 135);
    if (zone) {
      go('zone', zone.id);
      return true;
    }
  }
  return false;
}

function ascend() {
  if (state.city && state.zone) go('zone', state.zone);
  else if (state.city || state.zone) go('region', state.region);
  else if (state.region) {
    const world = state.catalog.regionById.get(state.region)?.world;
    go(world && world !== 'azeroth' ? 'worlds' : 'world');
  }
  else if (!state.worlds) go('worlds');
  else return false;
  return true;
}

function zoom(factor, x, y, hit) {
  if (performance.now() < scalePause) return;
  const point = Number.isFinite(x) ? mapPoint(x, y) : { x: camera.center[0], y: camera.center[1] };
  const next = Math.max(.76, Math.min(5, camera.scale * factor));
  if ((factor > 1 && next >= 1.48 && !state.zone && dive(point, hit)) ||
      (factor < 1 && next <= .86 && ascend())) {
    scalePause = performance.now() + 360;
    return;
  }
  const ratio = camera.scale / next;
  camera.center = [
    point.x - (point.x - camera.center[0]) * ratio,
    point.y - (point.y - camera.center[1]) * ratio,
  ];
  camera.scale = next;
  applyCamera();
}

function clickAction(event) {
  const hit = hitFrom(event.target);
  if (!hit || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (ignoreClick && map.contains(hit)) return;
  activate(hit.dataset.action, hit.dataset.id);
}

directory.addEventListener('click', clickAction);
detail.addEventListener('click', clickAction);
map.addEventListener('click', clickAction);
map.addEventListener('dblclick', event => {
  if (!hitFrom(event.target)) zoom(1.55, event.clientX, event.clientY);
});
map.addEventListener('wheel', event => {
  event.preventDefault();
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1);
  zoom(Math.exp(Math.max(-260, Math.min(260, -delta)) * .0028), event.clientX, event.clientY, hitFrom(event.target));
}, { passive: false });

map.addEventListener('pointerdown', event => {
  if (event.button !== 0 && event.pointerType !== 'touch') return;
  if (!pointers.size) {
    downOn = [event.clientX, event.clientY];
    pointerMoved = false;
    ignoreClick = false;
  }
  pointers.set(event.pointerId, [event.clientX, event.clientY]);
});
map.addEventListener('pointermove', event => {
  const before = pointers.get(event.pointerId);
  if (!before) return;
  const after = [event.clientX, event.clientY];
  pointers.set(event.pointerId, after);
  if (pointers.size === 2) {
    const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
    const oldDistance = Math.max(1, Math.hypot(before[0] - other[0], before[1] - other[1]));
    const distance = Math.hypot(after[0] - other[0], after[1] - other[1]);
    pointerMoved = true;
    zoom(distance / oldDistance, (after[0] + other[0]) / 2, (after[1] + other[1]) / 2);
    return;
  }
  if (!pointerMoved && Math.hypot(after[0] - downOn[0], after[1] - downOn[1]) < 6) return;
  pointerMoved = true;
  if (!map.hasPointerCapture(event.pointerId)) map.setPointerCapture(event.pointerId);
  map.classList.add('dragging');
  const a = mapPoint(...before);
  const b = mapPoint(...after);
  camera.center[0] -= b.x - a.x;
  camera.center[1] -= b.y - a.y;
  applyCamera();
});

function finishPointer(event) {
  if (!pointers.delete(event.pointerId)) return;
  if (pointerMoved) {
    ignoreClick = true;
    requestAnimationFrame(() => { ignoreClick = false; });
  }
  if (!pointers.size) map.classList.remove('dragging');
}
window.addEventListener('pointerup', finishPointer);
window.addEventListener('pointercancel', finishPointer);

map.addEventListener('keydown', event => {
  const hit = hitFrom(event.target);
  if (hit && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    activate(hit.dataset.action, hit.dataset.id);
    map.focus();
    return;
  }
  const offsets = { ArrowUp: [0, -40], ArrowDown: [0, 40], ArrowLeft: [-40, 0], ArrowRight: [40, 0] };
  if (offsets[event.key]) {
    event.preventDefault();
    for (const [index, amount] of offsets[event.key].entries()) camera.center[index] += amount / camera.scale;
    applyCamera();
  } else if (['+', '=', '-'].includes(event.key)) {
    event.preventDefault();
    zoom(event.key === '-' ? .79 : 1.26, undefined, undefined, hit);
  }
});

for (const key of ['faction', 'hubs', 'routes']) {
  const control = document.querySelector(`#${key}-toggle`);
  const property = key === 'faction' ? 'factions' : key;
  control.addEventListener('click', () => {
    state[property] = !state[property];
    control.setAttribute('aria-pressed', state[property]);
    if (key === 'routes' && !state.routes) state.route = null;
    renderPage();
  });
}

for (const tab of document.querySelectorAll('[data-tab]')) {
  tab.addEventListener('click', () => {
    state.tab = tab.dataset.tab;
    search.value = '';
    search.setAttribute('placeholder', state.tab === 'travel' ? 'Find a travel route' : 'Find a zone or capital');
    search.setAttribute('aria-label', state.tab === 'travel' ? 'Find a travel route' : 'Find a zone or capital');
    for (const button of document.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed', button === tab);
    directory.scrollTop = 0;
    renderDirectory();
  });
}

search.addEventListener('input', renderDirectory);
editionPicker.addEventListener('change', () => go(state.worlds ? 'worlds' : 'world', null, editionPicker.value));
document.querySelector('#game-art-mode').addEventListener('click', () => setGameArt(true));
document.querySelector('#atlas-mode').addEventListener('click', () => setGameArt(false));
document.querySelector('#zoom-in').addEventListener('click', () => flatOverlay() ? zoom(1.26) : globe.zoom(1.26));
document.querySelector('#zoom-out').addEventListener('click', () => flatOverlay() ? zoom(.79) : globe.zoom(.79));
document.querySelector('#reset').addEventListener('click', () => flatOverlay() ? applyCamera(true) : updateMap(true));
mobileIndex.addEventListener('click', () => setIndex(mobileIndex.getAttribute('aria-expanded') === 'false'));
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') setIndex(false);
});
window.addEventListener('hashchange', readPath);
readPath();
