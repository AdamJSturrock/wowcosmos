import { routes, stops } from './travel.js';
import { factions, routeKinds } from './geometry.js';
import { zoneById as foreverZoneById, routeById, escape } from './cartography.js';

import { createGlobe } from './globe.js';
import { initArtwork } from './artwork.js';
import { editions, focusFor } from './editions.js';
import { createWorldsScene } from './worlds-scene.js';
import { aqRaidMaps, aqScarabWall, zulGurub } from './aq-layout.js';
import { createRegionSoundtrack } from './region-soundtrack.js';
import { greaterVoidPortal, midnightLegacyPaths, midnightPortalLinks } from './midnight-offworld.js';

const globeElement = document.querySelector('#globe-view');
const worldsElement = document.querySelector('#worlds-scene');
const editionPicker = document.querySelector('#edition');
const mapShell = document.querySelector('.map-shell');
const mapStatus = document.querySelector('#map-status');
const directory = document.querySelector('#directory');
const search = document.querySelector('#search');
const detail = document.querySelector('#detail');
const mobileIndex = document.querySelector('.mobile-index');
const capitalsPreference = 'atlas-surface-capitals';
const capitalToggle = document.querySelector('#capitals-toggle');
const state = { edition: 'forever', catalog: editions.forever, worlds: false, region: null, zone: null, city: null, route: null,
  factions: false, hubs: true, capitals: localStorage.getItem(capitalsPreference) === 'on', routes: false, flights: false, tab: 'places' };
let currentDetail;
let worldHandoff;
const updateSoundtrack = createRegionSoundtrack(document.querySelector('#region-soundtrack'));

const globe = createGlobe(globeElement, state, activate, showArtFailure, ascend);
const artwork = initArtwork({ button: document.querySelector('#artwork-button'), getLocation: artworkLocation });
const worldsScene = createWorldsScene(worldsElement, selectWorld,
  (canvas, edition, yawOffset, light) => globe.renderPreview(canvas, editions[edition], yawOffset, light),
  (canvas, destination, yawOffset, light) => globe.renderPreview(canvas, editions.retail, yawOffset, light, destination));

function currentPlace() {
  return state.catalog.zoneById.get(state.city || state.zone) || state.catalog.regionById.get(state.region);
}

function artworkLocation() {
  const current = currentPlace() || state.catalog;
  return { id: `${state.edition}/${current.id}`, name: state.region ? current.name : 'Azeroth', url: current.art, image: current.image };
}

function pathFor(kind, id, edition = state.edition) {
  const catalog = editions[edition];
  const prefix = edition === 'forever' ? '#' : `#${edition}/`;
  if (kind === 'city' || kind === 'zone') {
    const place = catalog.zoneById.get(id);
    if (!place) return prefix + 'world';
    if (place.region === place.id) return prefix + place.id;
    return prefix + (place.zone ? `${place.region}/${place.zone}/${id}` : `${place.region}/${id}`);
  }
  if (kind === 'region') return prefix + id;
  return prefix + (kind === 'worlds' ? 'worlds' : 'world');
}

function readPath(afterDeparture = false) {
  const parts = location.hash.slice(1).split('/');
  const edition = Object.hasOwn(editions, parts[0]) ? parts.shift() : 'forever';
  let [region, zone, capital] = parts;
  if (afterDeparture !== true) {
    if (worldHandoff?.hash === location.hash) return;
    if (worldHandoff) clearWorldHandoff();
    if (region === 'worlds' && mapShell.dataset.worlds === 'false' &&
      edition === state.edition && departForWorlds()) return;
  }
  if (state.edition !== edition) {
    state.tab = 'places';
    search.value = '';
  }
  if (edition === 'retail' && region === 'quelthalas' && Object.hasOwn(midnightLegacyPaths, zone)) {
    region = midnightLegacyPaths[zone];
    zone = capital = undefined;
    history.replaceState(null, '', pathFor('region', region, edition));
  }
  state.edition = edition;
  state.catalog = editions[edition];
  state.worlds = region === 'worlds';
  state.region = state.catalog.regionById.has(region) ? region : null;
  const detail = state.catalog.zoneById.get(zone);
  const city = state.catalog.zoneById.get(capital);
  state.zone = zone !== region && detail?.region === state.region && detail.kind !== 'capital' ? zone : null;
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
    (query ? searchKey(`${zone.name} ${zone.chartLabel || ''}`).includes(query) : zone.region === state.region && !zone.chartParent));
  const capitals = zones.filter(zone => zone.kind === 'capital' &&
    (query ? searchKey(zone.name).includes(query) : !state.worlds && (!state.region || zone.region === state.region)));
  const continents = query ? regions.filter(region => searchKey(`${region.name} ${region.subtitle}`).includes(query)) :
    regions.filter(region => !region.mapParent && (!region.world || region.world === 'azeroth' ||
      region.world === state.region || region.world === 'skywall' || region.surfaceParent === state.region));
  const portals = !state.worlds && !query && state.edition === 'retail'
    ? (midnightPortalLinks[state.city || state.zone || state.region] || []).filter(link => link.destination) : [];
  directory.innerHTML =
    (continents.length ? `<h2>Regions</h2>${continents.map(region => item('region', region, region.subtitle, '◇')).join('')}` : '') +
    (portals.length ? `<h2>Portals</h2>${portals.map(link => {
      const destination = regionById.get(link.destination);
      return item('region', { ...destination, name: link.name }, destination.subtitle, '◈');
    }).join('')}` : '') +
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
  const skywall = region?.world === 'skywall';
  const surfaceParent = catalog.regionById.get(region?.surfaceParent);
  const parent = surfaceParent || catalog.regionById.get(region?.mapParent);
  const chartParent = catalog.zoneById.get(zone?.chartParent);
  const parentZone = chartParent || catalog.zoneById.get(zone?.parentZone);
  const offworld = region?.world && region.world !== 'azeroth' && !surfaceParent;
  const name = state.worlds ? 'Great Dark Beyond' : city?.name || zone?.name || region?.name || 'Azeroth';
  const trail = [['Worlds', pathFor('worlds')],
    !state.worlds && (!offworld || skywall) && ['Azeroth', pathFor('world')],
    parent && [parent.name, pathFor('region', parent.id)],
    region && [region.name, pathFor('region', region.id)],
    parentZone && [parentZone.name, pathFor('zone', parentZone.id)],
    zone && zone.id !== region?.id && [zone.name, pathFor('zone', zone.id)],
    city && [city.name, pathFor('city', city.id)]].filter(Boolean);
  document.querySelector('#breadcrumbs').innerHTML = trail.map(([label, url], index) =>
    index === trail.length - 1 ? `<span aria-current="page">${escape(label)}</span>` : `<a href="${url}">${escape(label)}</a><span aria-hidden="true">›</span>`).join('');
  document.querySelector('#map-kicker').textContent = state.worlds ? '' :
    skywall ? 'Skywall · Elemental Plane of Air' :
    city ? factions[city.faction]?.label ? `${factions[city.faction].label} capital` : 'Capital' :
      zone ? region?.name : region?.id === 'mardum' ? 'Twisting Nether' :
        region ? offworld ? 'Great Dark Beyond' : region.mapParent ? 'Beneath Azeroth' : 'Azeroth' : catalog.summary;
  document.querySelector('#map-title').textContent = name;
  let subtitle = 'Drag to rotate. Select a region to explore.';
  if (region) subtitle = state.catalog.targets.get(region.id).length ? 'Select a zone on the map to zoom in.' : 'Drag to rotate. Scroll to zoom.';
  if (region?.id === 'mardum') subtitle = 'The Shattered Abyss';
  if (region?.description) subtitle = region.description;
  if (zone) subtitle = [factions[zone.faction]?.label, zone.levels ? `Levels ${zone.levels}` : ''].filter(Boolean).join(' · ');
  if (city) subtitle = city.summary || 'Select the continent in the breadcrumb to zoom back out.';
  if (skywall) subtitle = 'Skyborne starting zone · Levels 1–12';
  if (state.worlds) subtitle = 'Choose a world to explore. Positions are illustrative.';
  document.querySelector('#map-description').textContent = subtitle;
  const chartLinks = document.querySelector('.chart-links');
  const relatedCharts = (chartParent || zone)?.chartLinks || [];
  chartLinks.innerHTML = relatedCharts.map(id => {
    const chart = catalog.zoneById.get(id);
    const label = escape(chart.chartLabel || chart.name);
    return id === state.zone ? `<span aria-current="page">${label}</span>` :
      `<a href="${pathFor('zone', id)}" data-action="zone" data-id="${id}">${label}</a>`;
  }).join('');
  chartLinks.hidden = !relatedCharts.length;
  editionPicker.value = state.edition;
  document.querySelector('.brand').href = pathFor('world');
  artwork.refresh();
  const source = document.querySelector('#map-reference');
  const { url, image } = artworkLocation();
  source.hidden = state.worlds || !url;
  source.href = url || pathFor('world');
  document.querySelector('#artwork-button').hidden = state.worlds;
  document.querySelector('#map-credit').hidden = state.worlds || !image;
  const crust = ['outland', 'mardum'].includes(region?.id);
  const instructions = crust ? 'Drag to rotate the crust or pan when zoomed in.' :
    region?.projection === 'plane' ? 'Drag to pan.' : 'Drag to rotate.';
  globeElement.setAttribute('aria-label', `Map of ${name}. ${instructions} Use plus or minus to zoom.`);
  document.title = `${name} · Azeroth Atlas`;
}

function renderLegend() {
  const available = !state.worlds && state.edition !== 'retail';
  document.querySelector('#legend').hidden = !available || !(state.routes || state.factions || state.flights);
  const items = [];
  if (state.factions) Object.values(factions).forEach(faction => items.push(['■', faction.label, faction.color]));
  if (state.routes && !state.city) items.push(['⋯', 'Ship', routeKinds.boat.color],
    ['⋯', 'Zeppelin / airship', routeKinds.zeppelin.color], ['┈', 'Tram', routeKinds.tram.color]);
  if (state.flights) items.push(['⋯', 'Flight paths', routeKinds.zeppelin.color]);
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
    const destinations = info.destinations?.map(id => {
      const region = state.catalog.regionById.get(id);
      return `<a href="${pathFor('region', id)}">${escape(region.name)}</a>`;
    });
    detail.innerHTML = `${close}<h3>${escape(info.name)}</h3>${info.faction ? `<p>${factions[info.faction].label}</p>` : ''}
      ${info.description ? `<p>${escape(info.description)}</p>` : ''}
      ${destinations?.length ? `<div class="endpoints">${destinations.join(' <span aria-hidden="true">·</span> ')}</div>` : ''}
      ${info.references?.map(({ url, name }) => external(url, name)).join('') || external(info.source, 'Place reference')}`;
  }
}

function sphericalWorld() {
  const world = state.catalog.regionById.get(state.region)?.world || 'azeroth';
  return world === 'azeroth' || world === 'draenor' ? world : null;
}

function stageWorldHandoff(id, direction, hash) {
  worldHandoff = { hash };
  worldsScene.handoff(id, direction);
  globeElement.dataset.handoff = direction;
  globeElement.inert = true;
}

function clearWorldHandoff() {
  worldHandoff = undefined;
  worldsScene.handoff();
  worldsElement.hidden = !state.worlds;
  delete globeElement.dataset.handoff;
  globeElement.inert = false;
  globe.finishHandoff();
}

function departForWorlds() {
  const id = sphericalWorld();
  if (!id || globeElement.dataset.texture !== 'game' || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  worldsElement.hidden = false;
  worldsScene.refresh({ edition: state.edition, availableWorlds: state.catalog.worlds });
  const pose = worldsScene.pose(id);
  const hash = location.hash;
  if (!globe.departWorld(pose, () => {
    if (worldHandoff?.hash !== hash) return;
    clearWorldHandoff();
    readPath(true);
  })) {
    worldsElement.hidden = true;
    return false;
  }
  stageWorldHandoff(id, 'closing', hash);
  return true;
}

function renderPage(reset = false) {
  const fromWorlds = mapShell.dataset.worlds === 'true' && !state.worlds;
  const skywall = state.catalog.regionById.get(state.region)?.world === 'skywall';
  const id = fromWorlds && sphericalWorld();
  const pose = id && !matchMedia('(prefers-reduced-motion: reduce)').matches ? worldsScene.pose(id) : null;
  renderContext();
  updateSoundtrack(state.edition === 'forever' && state.region === 'eastern-kingdoms');
  renderDirectory();
  renderDetail();
  renderLegend();
  worldsElement.hidden = !state.worlds && !pose;
  globeElement.hidden = state.worlds;
  if (pose) stageWorldHandoff(id, 'opening', location.hash);
  mapShell.dataset.worlds = state.worlds;
  document.querySelector('.map-tools').hidden = state.worlds;
  capitalToggle.hidden = !state.zone;
  capitalToggle.setAttribute('aria-pressed', state.capitals);
  for (const key of ['faction', 'routes', 'flights']) {
    document.querySelector(`#${key}-toggle`).hidden = state.edition === 'retail' || skywall && key !== 'routes';
  }
  document.querySelector('.map-controls').hidden = state.worlds;
  document.querySelector('[data-tab="travel"]').hidden = state.edition !== 'forever';
  document.querySelector('[data-tab="places"]').setAttribute('aria-pressed', state.tab === 'places');
  document.querySelector('[data-tab="travel"]').setAttribute('aria-pressed', state.tab === 'travel');
  document.querySelector('.globe-inset').hidden = state.edition !== 'forever' || Boolean(state.region);
  updateMap(reset, fromWorlds, pose);
}

function updateMap(reset = false, fromWorlds = false, pose) {
  if (state.worlds) {
    worldsScene.refresh({ edition: state.edition, availableWorlds: state.catalog.worlds });
    return;
  }
  globe.refresh();
  if (reset) {
    const region = state.catalog.regionById.get(state.region);
    if (region) {
      const { point, scale } = focusFor(region, currentPlace());
      globe.focus(point, scale, fromWorlds, Boolean(state.zone && !state.city), pose, clearWorldHandoff);
    } else globe.focus(null, 1, fromWorlds, false, pose, clearWorldHandoff);
  }
}

function setMapStatus(message = '') {
  mapStatus.textContent = message;
  mapStatus.hidden = !message;
}

function showArtFailure(message) {
  setMapStatus(message);
}

function activate(kind, id) {
  if (kind === 'region' || kind === 'zone' || kind === 'city') {
    go(kind, id);
    return;
  }
  if (kind === 'portal' && id === greaterVoidPortal.id && state.region === 'predacea') {
    currentDetail = greaterVoidPortal;
    renderDetail();
    return;
  }
  if (kind === 'gate') {
    const classic = state.edition === 'classic';
    state.route = null;
    currentDetail = id === zulGurub.id ? {
      name: zulGurub.name,
      description: classic ? 'Level 60 · 20-player raid. The entrance is east of Lake Nazferiti.' :
        'The entrance and map art appear in the Forever client. Blizzard has yet to announce an unlock date.',
      references: classic ? [{ url: zulGurub.image, name: 'Classic raid map' }] :
        [{ url: zulGurub.foreverMap, name: 'Forever client map' }],
    } : {
      name: aqScarabWall.name,
      description: classic ? 'The Scarab Wall leads to the 20-player Ruins and 40-player Temple raids.' :
        'The gates are shown on the Silithus chart. Blizzard has not announced an Ahn’Qiraj raid date for Forever.',
      references: classic ? aqRaidMaps.map(raid => ({ url: raid.image, name: raid.name })) :
        [{ url: 'https://worldofwarcraft.blizzard.com/en-us/news/24303009', name: 'Forever raid schedule' }],
    };
    renderDetail();
    return;
  }
  if (kind === 'route') {
    const route = routeById.get(id);
    if (!route) return;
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
    currentDetail = kind === 'hub' ? zone?.hubs?.[Number(id)] :
      kind === 'landmark' ? city?.landmarks?.[Number(id)] :
      kind === 'stop' ? stops[id] : null;
    renderDetail();
    updateMap();
  }
}

function hitFrom(element) {
  return element?.closest?.('[data-action]');
}

function ascend(toWorlds = false) {
  const zone = state.catalog.zoneById.get(state.zone);
  const parentZone = zone?.chartParent || zone?.parentZone;
  if (toWorlds) go('worlds');
  else if (state.city && state.zone) go('zone', state.zone);
  else if (parentZone) go('zone', parentZone);
  else if (state.city || state.zone) go('region', state.region);
  else if (state.region) {
    const region = state.catalog.regionById.get(state.region);
    const parent = region?.surfaceParent || region?.mapParent;
    if (parent) go('region', parent);
    else go(region?.world && !['azeroth', 'skywall'].includes(region.world) ? 'worlds' : 'world');
  }
  else if (!state.worlds) go('worlds');
  else return false;
  return true;
}

function clickAction(event) {
  const hit = hitFrom(event.target);
  if (!hit || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  activate(hit.dataset.action, hit.dataset.id);
}

directory.addEventListener('click', clickAction);
document.querySelector('.chart-links').addEventListener('click', clickAction);
detail.addEventListener('click', clickAction);
for (const key of ['faction', 'hubs', 'capitals', 'routes', 'flights']) {
  const control = document.querySelector(`#${key}-toggle`);
  const property = key === 'faction' ? 'factions' : key;
  control.addEventListener('click', () => {
    state[property] = !state[property];
    control.setAttribute('aria-pressed', state[property]);
    if (key === 'capitals') localStorage.setItem(capitalsPreference, state.capitals ? 'on' : 'off');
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
document.querySelector('#zoom-in').addEventListener('click', () => globe.zoom(1.22));
document.querySelector('#zoom-out').addEventListener('click', () => globe.zoom(.82));
document.querySelector('#reset').addEventListener('click', () => updateMap(true));
mobileIndex.addEventListener('click', () => setIndex(mobileIndex.getAttribute('aria-expanded') === 'false'));
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') setIndex(false);
});
window.addEventListener('hashchange', readPath);
readPath();
