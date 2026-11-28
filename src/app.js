import { zones } from './zones.js';
import { cities, routes, stops } from './travel.js';
import { regions, factions, routeKinds, worldBounds, detailBounds, projectWorld } from './geometry.js';
import { zoneById, regionById, cityById, routeById, zonesByRegion, defs, drawMap, escape } from './cartography.js';

import { createGlobe } from './globe.js';
import { initArtwork } from './artwork.js';
import { gameMapImage, illustratedFocus, loadGameMap } from './game-maps.js';

const globeElement = document.querySelector('#globe-view');
const map = document.querySelector('#map');
const mapShell = document.querySelector('.map-shell');
const mapStatus = document.querySelector('#map-status');
const content = document.querySelector('#map-content');
const directory = document.querySelector('#directory');
const search = document.querySelector('#search');
const detail = document.querySelector('#detail');
const mobileIndex = document.querySelector('.mobile-index');
const state = { region: null, zone: null, city: null, route: null, factions: false, hubs: true, routes: true, tab: 'places', gameArt: true };
const camera = { center: [600, 435], scale: 1 };
const pointers = new Map();
let currentDetail;
let downOn;
let pointerMoved = false;
let ignoreClick = false;
let scalePause = 0;
let gameMap;

const globe = createGlobe(globeElement, state, activate, showArtFailure);
const artwork = initArtwork({ button: document.querySelector('#artwork-button'), getLocation: artworkLocation });
const overviewMaps = {
  world: 'https://azerothtools.com/forever/maps/azeroth',
  kalimdor: 'https://guildorder.com/games/wow_classic/maps/forever/kalimdor-1414',
  'eastern-kingdoms': 'https://guildorder.com/games/wow_classic/maps/forever/eastern-kingdoms-1415',
  'zephras-isle': 'https://guildorder.com/games/wow_classic/maps/forever/zephras-isle-2521',
};

function artworkLocation() {
  const region = regionById.get(state.region);
  const zone = zoneById.get(state.zone);
  const city = cityById.get(state.city);
  const current = city || zone || region;
  const cityMap = city && zone?.hubs.find(hub => hub.name === city.name)?.art;
  const id = current?.id || 'world';
  const placeLink = cityMap || zone?.art;
  return { id, name: current?.name || 'Azeroth', url: overviewMaps[id] || placeLink,
    image: gameMapImage(state.region, placeLink) };
}

document.querySelector('#map-defs').innerHTML = defs;

function pathFor(kind, id) {
  if (kind === 'city') {
    const zone = zoneById.get(cityById.get(id).zone);
    return `#${zone.region}/${zone.id}/${id}`;
  }
  if (kind === 'zone') return `#${zoneById.get(id).region}/${id}`;
  if (kind === 'region') return id === 'zephras-isle' ? `#${id}/${id}` : `#${id}`;
  return '#world';
}

function readPath() {
  const [region, zone, city] = location.hash.slice(1).split('/');
  state.region = regionById.has(region) ? region : null;
  state.zone = zoneById.get(zone)?.region === state.region ? zone : null;
  state.city = cityById.get(city)?.zone === state.zone ? city : null;
  state.route = null;
  currentDetail = null;
  setMapStatus();
  renderPage(true);
}

function go(kind, id) {
  const path = pathFor(kind, id);
  if (location.hash !== path) {
    history.pushState(null, '', path);
    readPath();
  } else {
    currentDetail = null;
    state.route = null;
    renderPage(true);
  }
  setIndex(false);
}

function setIndex(open) {
  document.querySelector('#index').classList.toggle('open', open);
  mobileIndex.setAttribute('aria-expanded', open);
}

function currentBounds() {
  if (state.gameArt && state.region && gameMap?.image) {
    const { naturalWidth: width, naturalHeight: height } = gameMap.image;
    return [-width * .045, -height * .10, width * 1.09, height * 1.22];
  }
  if (state.zone) return detailBounds;
  return regionById.get(state.region)?.focus || worldBounds;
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
  const matches = (query ? zones.filter(zone => searchKey(zone.name).includes(query)) : zonesByRegion.get(state.region) || [])
    .filter(zone => zone.id !== zone.region);
  const capitals = cities.filter(city => query ? searchKey(city.name).includes(query) : !state.region || zoneById.get(city.zone).region === state.region);
  const continents = query ? regions.filter(region => searchKey(region.name).includes(query)) : regions;
  directory.innerHTML =
    (continents.length ? `<h2>Regions</h2>${continents.map(region => item('region', region, region.subtitle, '◇')).join('')}` : '') +
    (capitals.length ? `<h2>Capitals</h2>${capitals.map(city => item('city', city, factions[city.faction].label, '★')).join('')}` : '') +
    (matches.length ? `<h2>Zones</h2>${matches.map(zone =>
      item('zone', zone, [regionById.get(zone.region).name, zone.levels ? `Levels ${zone.levels}` : ''].filter(Boolean).join(' · '), '◆')).join('')}` : '');
  if (!directory.innerHTML) directory.innerHTML = '<p class="empty">No matching places.</p>';
}

function renderContext() {
  const region = regionById.get(state.region);
  const zone = zoneById.get(state.zone);
  const city = cityById.get(state.city);
  const trail = [['Azeroth', '#world'], region && [region.name, pathFor('region', region.id)],
    zone && zone.id !== region.id && [zone.name, pathFor('zone', zone.id)], city && [city.name, pathFor('city', city.id)]].filter(Boolean);
  document.querySelector('#breadcrumbs').innerHTML = trail.map(([name, url], index) =>
    index === trail.length - 1 ? `<span aria-current="page">${escape(name)}</span>` : `<a href="${url}">${escape(name)}</a><span aria-hidden="true">›</span>`).join('');
  document.querySelector('#map-kicker').textContent = city ? `${factions[city.faction].label} capital` : zone ? region.name : region ? 'Azeroth' : 'World atlas';
  document.querySelector('#map-title').textContent = city?.name || zone?.name || region?.name || 'Azeroth';
  let subtitle = 'Drag to rotate. Select a continent to explore.';
  if (region) subtitle = state.gameArt ? 'Choose a zone from the directory.' :
    `${zonesByRegion.get(region.id).length} ${region.id === 'zephras-isle' ? 'starting zone' : 'zones'} · Select a zone to explore.`;
  if (zone) subtitle = [factions[zone.faction].label, zone.levels ? `Levels ${zone.levels}` : '', state.gameArt ? '' : 'Schematic map'].filter(Boolean).join(' · ');
  if (city) subtitle = city.summary;
  document.querySelector('#map-description').textContent = subtitle;
  artwork.refresh();
  const source = document.querySelector('#map-reference');
  const { url, image } = artworkLocation();
  source.hidden = !url;
  source.href = url || '#world';
  const credit = document.querySelector('#map-credit');
  credit.hidden = !state.gameArt || !image;
  const name = city?.name || zone?.name || region?.name || 'Azeroth';
  map.setAttribute('aria-label', `Map of ${name}. Use arrow keys to pan and plus or minus to zoom.`);
  document.title = name === 'Azeroth' ? 'Azeroth Atlas · World of Warcraft: Forever' : `${name} · Azeroth Atlas`;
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

function renderPage(reset = false) {
  renderContext();
  renderDirectory();
  renderDetail();
  renderLegend();
  mapShell.dataset.detail = Boolean(state.region);
  map.toggleAttribute('hidden', !state.region);
  mapShell.dataset.gameArt = state.gameArt;
  document.querySelector('.map-tools').hidden = state.gameArt;
  document.querySelector('#game-art-mode').setAttribute('aria-pressed', state.gameArt);
  document.querySelector('#atlas-mode').setAttribute('aria-pressed', !state.gameArt);
  updateMap(reset);
}

function updateMap(reset = false) {
  globe.refresh();
  if (reset) focusGlobe();
  if (!state.region) return;
  if (state.gameArt) {
    renderGameMap(reset);
  } else {
    content.innerHTML = drawMap(state);
    applyCamera(reset);
  }
}

function focusGlobe() {
  const region = regionById.get(state.region);
  if (!region || region.id === 'zephras-isle') {
    globe.focus();
    return;
  }
  const zone = zoneById.get(state.zone);
  const point = state.gameArt ? illustratedFocus(region.id, zone) : projectWorld(region, zone?.x ?? 500, zone?.y ?? 430);
  globe.focus(point, state.city ? 1.29 : zone ? 1.22 : 1.08);
}

function setMapStatus(message = '') {
  mapStatus.textContent = message;
  mapStatus.hidden = !message;
}

function showArtFailure(url) {
  if (!state.gameArt || (gameMap?.url !== url && url !== gameMapImage(null))) return;
  gameMap = null;
  state.gameArt = false;
  renderPage(true);
  setMapStatus('Game art could not load. Select Game art to retry.');
}

function renderGameMap(reset) {
  const { image: url } = artworkLocation();
  if (!url) {
    showArtFailure(url);
    return;
  }
  if (gameMap?.url !== url) {
    const request = { url, image: null };
    gameMap = request;
    content.replaceChildren();
    setMapStatus('Loading game art…');
    loadGameMap(url).then(image => {
      if (gameMap !== request || !state.gameArt || artworkLocation().image !== url) return;
      gameMap.image = image;
      renderGameMap(true);
    }).catch(() => {
      if (gameMap === request) showArtFailure(url);
    });
    return;
  }
  if (!gameMap.image) return;
  const { naturalWidth, naturalHeight } = gameMap.image;
  content.innerHTML = `<image data-game-map href="${escape(url)}" width="${naturalWidth}" height="${naturalHeight}" crossorigin="anonymous" referrerpolicy="no-referrer"/>`;
  setMapStatus();
  applyCamera(reset);
}

function setGameArt(enabled) {
  if (state.gameArt === enabled) return;
  state.gameArt = enabled;
  gameMap = null;
  setMapStatus();
  renderPage(true);
}

function activate(kind, id) {
  if (kind === 'region' || kind === 'zone' || kind === 'city') {
    go(kind === 'region' && id === 'zephras-isle' ? 'zone' : kind, id);
    return;
  }
  if (kind === 'route') {
    const route = routeById.get(id);
    if (!route) return;
    if (state.gameArt) setGameArt(false);
    const from = zoneById.get(stops[route.from].zone);
    const to = zoneById.get(stops[route.to].zone);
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
    const zone = zoneById.get(state.zone);
    const city = cityById.get(state.city);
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
  if (state.city) go('zone', state.zone);
  else if (state.zone && state.region !== 'zephras-isle') go('region', state.region);
  else if (state.region) go('world');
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
document.querySelector('#game-art-mode').addEventListener('click', () => setGameArt(true));
document.querySelector('#atlas-mode').addEventListener('click', () => setGameArt(false));
document.querySelector('#zoom-in').addEventListener('click', () => state.region ? zoom(1.26) : globe.zoom(1.26));
document.querySelector('#zoom-out').addEventListener('click', () => state.region ? zoom(.79) : globe.zoom(.79));
document.querySelector('#reset').addEventListener('click', () => state.region ? applyCamera(true) : globe.reset());
mobileIndex.addEventListener('click', () => setIndex(mobileIndex.getAttribute('aria-expanded') === 'false'));
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') setIndex(false);
});
window.addEventListener('hashchange', readPath);
readPath();
