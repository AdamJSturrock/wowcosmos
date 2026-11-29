import { routes, stops } from './travel.js';
import { factions, routeKinds } from './geometry.js';
import { zoneById as foreverZoneById, routeById, escape } from './cartography.js';

import { createGlobe } from './globe.js';
import {
  constrainRetailScale, editableRetailRegions, placementScaleLimit, readRetailLayout, readRetailPlacement,
  retailCoordinateExport, retailPlacementDefaults, saveRetailLayout, saveRetailPlacement, withRetailPlacement,
} from './retail-layout-editor.js';
import { initArtwork } from './artwork.js';
import { displayMapRegion, editions, focusFor } from './editions.js';
import { createCinematicMode } from './cinematic-mode.js';
import { expansions, foreverExpansion, expansionById, expansionAt, availableAtExpansion, worldsForExpansion } from './expansion-timeline.js';
import { cosmicMapIds } from './cosmic-relations.js';
import { createWorldsScene } from './worlds-scene.js';
import { aqRaidMaps, aqScarabWall, zulGurub } from './aq-layout.js';
import { createRegionSoundtrack } from './region-soundtrack.js';
import { greaterVoidPortal, midnightLegacyPaths } from './midnight-offworld.js';
import { cavernsOfTimeHub } from './caverns-of-time.js';
import { telAbim } from './azeroth-islands.js';
import { portalDestination, portalLinksFor } from './world-portals.js';
import { earlierDreamChart, emeraldDreamChart, emeraldDreamEcho } from './emerald-dream.js';

const globeElement = document.querySelector('#globe-view');
const worldsElement = document.querySelector('#worlds-scene');
const workspace = document.querySelector('.workspace');
const index = document.querySelector('#index');
const indexOpen = document.querySelector('.index-open');
const indexClose = document.querySelector('.index-close');
const indexOverlay = matchMedia('(max-width: 780px)');
const timelineScroll = document.querySelector('.era-scroll');
const timeline = timelineScroll.querySelector('.era-track');
const earlierEras = document.querySelector('.era-step--previous');
const laterEras = document.querySelector('.era-step--next');
const mapShell = document.querySelector('.map-shell');
const mapStatus = document.querySelector('#map-status');
const directory = document.querySelector('#directory');
const search = document.querySelector('#search');
const detail = document.querySelector('#detail');
const capitalsPreference = 'atlas-surface-capitals';
const capitalToggle = document.querySelector('#capitals-toggle');
const placementTools = document.querySelector('.placement-tools');
const placementToggle = document.querySelector('#placement-toggle');
const placementCopy = document.querySelector('#placement-copy');
const placementReset = document.querySelector('#placement-reset');
const projectionSelect = document.querySelector('#retail-projection');
const placementPanel = document.querySelector('#placement-adjustments');
const placementRegion = document.querySelector('#placement-region-select');
const placementScale = document.querySelector('#placement-scale-value');
const placementMinus = document.querySelector('#placement-scale-minus');
const placementPlus = document.querySelector('#placement-scale-plus');
let retailLayout = readRetailLayout();
let placementDraft = readRetailPlacement(retailLayout);
let placementDefaults = retailPlacementDefaults(retailLayout);
let retailCatalog = buildRetailCatalog();
for (const id of editableRetailRegions) {
  const region = editions.retail.regionById.get(id);
  placementRegion.append(new Option(region.surface?.name || region.name, id));
}
const state = { edition: 'forever', expansion: foreverExpansion, catalog: editions.forever, worlds: false, region: null, zone: null, city: null, route: null,
  factions: false, hubs: true, capitals: localStorage.getItem(capitalsPreference) === 'on', routes: false, flights: false, tab: 'places' };
let currentDetail;
let worldHandoff;
const updateSoundtrack = createRegionSoundtrack(document.querySelector('#region-soundtrack'));

const globe = createGlobe(globeElement, state, activate, showArtFailure, ascend, moveRetailRegion, selectPlacementRegion);
const artwork = initArtwork({ button: document.querySelector('#artwork-button'), getLocation: artworkLocation });
const worldsScene = createWorldsScene(worldsElement, selectWorld,
  (canvas, edition, yawOffset, light) => globe.renderPreview(canvas, edition === 'retail' ? retailCatalog : editions[edition], yawOffset, light),
  (canvas, destination, yawOffset, light, time) => globe.renderPreview(
    canvas, destination === emeraldDreamChart.id ? retailCatalog : editions.retail, yawOffset, light, destination, time));

function currentPlace() {
  return state.catalog.zoneById.get(state.city || state.zone) || state.catalog.regionById.get(state.region);
}

function artworkLocation() {
  const current = currentPlace() || state.catalog;
  return { id: `${state.edition}/${current.id}`, name: state.region ? current.name : 'Azeroth', url: current.art, image: current.image };
}

function pathFor(kind, id, edition = state.edition, expansion = expansionAt(edition, state.expansion.id)) {
  const catalog = editions[edition];
  const prefix = expansion.regions ? `#retail/era/${expansion.id}/` : edition === 'forever' ? '#' : `#${edition}/`;
  if (kind === 'city' || kind === 'zone') {
    const place = catalog.zoneById.get(id);
    if (!place || !availableAtExpansion(expansion, place.region)) return prefix + 'world';
    if (place.region === place.id) return prefix + place.id;
    return prefix + (place.zone ? `${place.region}/${place.zone}/${id}` : `${place.region}/${id}`);
  }
  if (kind === 'region') return prefix + (availableAtExpansion(expansion, id) ? id : 'world');
  return prefix + (kind === 'worlds' ? 'worlds' : 'world');
}

function readPath(afterDeparture = false) {
  const parts = location.hash.slice(1).split('/');
  const edition = Object.hasOwn(editions, parts[0]) ? parts.shift() : 'forever';
  const expansion = expansionAt(edition, edition === 'retail' && parts[0] === 'era' ? parts.splice(0, 2)[1] : undefined);
  let [region, zone, capital] = parts;
  if (afterDeparture !== true) {
    if (worldHandoff?.hash === location.hash) return;
    if (worldHandoff) clearWorldHandoff();
    if (region === 'worlds' && mapShell.dataset.worlds === 'false' &&
      expansion === state.expansion && departForWorlds()) return;
  }
  if (state.expansion !== expansion) {
    state.tab = 'places';
    search.value = '';
    search.placeholder = 'Find a zone or capital';
    search.setAttribute('aria-label', search.placeholder);
    directory.scrollTop = 0;
  }
  if (edition === 'retail' && region === 'quelthalas' && Object.hasOwn(midnightLegacyPaths, zone)) {
    region = midnightLegacyPaths[zone];
    zone = capital = undefined;
    history.replaceState(null, '', pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'dragon-isles' && zone === 'the-emerald-dream') {
    region = earlierDreamChart.id;
    zone = capital = undefined;
    history.replaceState(null, '', pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'the-maelstrom' && zone === 'deepholm') {
    region = 'deepholm';
    zone = capital = undefined;
    history.replaceState(null, '', pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'khaz-algar' && ['karesh', 'tazavesh-the-veiled-market'].includes(zone)) {
    region = 'karesh';
    if (zone === region) zone = undefined;
    capital = undefined;
    history.replaceState(null, '', zone ? pathFor('zone', zone, edition, expansion) : pathFor('region', region, edition, expansion));
  }
  if (editions[edition].regionById.has(region) && !availableAtExpansion(expansion, region)) {
    region = 'world';
    zone = capital = undefined;
    history.replaceState(null, '', pathFor('world', undefined, edition, expansion));
  }
  state.edition = edition;
  state.expansion = expansion;
  if (state.edition !== 'retail' || expansion.regions || region === 'worlds') state.layoutEditing = false;
  state.catalog = edition === 'retail' ? retailCatalog : editions[edition];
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

function followPath(path) {
  const focusWasInIndex = index.contains(document.activeElement);
  if (location.hash !== path) {
    history.pushState(null, '', path);
    readPath();
  }
  if (indexOverlay.matches) setIndex(false, focusWasInIndex);
}

function go(kind, id, edition = state.edition) {
  followPath(pathFor(kind, id, edition));
}

function selectWorld(id) {
  if (id === 'azeroth') go('world');
  else if (id === 'emerald-dream') go('region', emeraldDreamEcho.id);
  else if (id === 'skywall') go('region', state.edition === 'forever' ? 'zephras-isle' : 'vortex-pinnacle');
  else if (state.catalog.regionById.has(id)) go('region', id);
  else if (state.catalog.zoneById.has(id)) go('zone', id);
}

function setIndex(open, moveFocus = false) {
  workspace.dataset.indexOpen = open;
  index.hidden = !open;
  index.classList.toggle('open', open);
  indexOpen.hidden = open;
  indexOpen.setAttribute('aria-expanded', open);
  if (moveFocus) (open ? indexClose : indexOpen).focus();
}

function timelinePath(expansion) {
  const destination = expansion.regions?.[0];
  const kind = destination ? 'region' : expansion.regions ? 'worlds' : 'world';
  return pathFor(kind, destination, expansion.edition || 'retail', expansion);
}

function timelineNode(expansion) {
  return `<a class="era-node${expansion === foreverExpansion ? ' era-node--forever' : ''}" data-era="${expansion.id}" href="${timelinePath(expansion)}">
    <span class="era-node-art" aria-hidden="true"><img src="/src/era-logo-${expansion.id}.webp" alt="" draggable="false"></span>
    <span class="era-node-name">${expansion.name}</span>
    <small class="era-node-year">${expansion.year}</small>
  </a>`;
}

function updateTimelineControls() {
  const { scrollLeft, scrollWidth, clientWidth } = timelineScroll;
  earlierEras.disabled = scrollLeft <= 1;
  laterEras.disabled = scrollLeft >= scrollWidth - clientWidth - 1;
}

function moveTimeline(direction) {
  timelineScroll.scrollBy({
    left: direction * timelineScroll.clientWidth * .75,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}

function renderTimeline() {
  const previous = timeline.querySelector('[aria-current]');
  const current = timeline.querySelector(`[data-era="${state.expansion.id}"]`);
  if (previous !== current) {
    previous?.removeAttribute('aria-current');
    current.setAttribute('aria-current', 'true');
    const viewport = timelineScroll.getBoundingClientRect();
    const marker = current.getBoundingClientRect();
    if (marker.left < viewport.left) timelineScroll.scrollLeft += marker.left - viewport.left;
    if (marker.right > viewport.right) timelineScroll.scrollLeft += marker.right - viewport.right;
  }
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
  const { regionById } = state.catalog;
  if (!query && state.region === emeraldDreamEcho.id) {
    directory.innerHTML = item('region', { ...emeraldDreamChart, name: 'Ancient Bough' }, 'Amirdrassil in the Dream', '◈');
    return;
  }
  const zones = state.catalog.zones.filter(zone => availableAtExpansion(state.expansion, zone.region));
  const regions = state.catalog.regions.filter(region => availableAtExpansion(state.expansion, region.id));
  const matches = zones.filter(zone => zone.kind !== 'capital' && zone.id !== zone.region &&
    (query ? searchKey(`${zone.name} ${zone.chartLabel || ''}`).includes(query) : zone.region === state.region && !zone.chartParent));
  const capitals = zones.filter(zone => zone.kind === 'capital' &&
    (query ? searchKey(zone.name).includes(query) : !state.worlds && (!state.region || zone.region === state.region)));
  const introduced = state.expansion.regions;
  const matchesRegion = region => searchKey(`${region.name} ${region.subtitle}`).includes(query);
  const seaIslands = regions.filter(region => region.seaIsland && (query ? matchesRegion(region) : !state.worlds && (!state.region || state.catalog.regionById.get(state.region)?.seaIsland)));
  const otherRegions = regions.filter(region => !region.seaIsland);
  const continents = query ? otherRegions.filter(matchesRegion) :
    otherRegions.filter(region => !introduced?.includes(region.id) && !region.mapParent && (!region.world || region.world === 'azeroth' ||
      region.world === state.region || state.worlds && region.world === 'skywall' || region.surfaceParent === state.region));
  const portals = !state.worlds && !query && state.edition === 'retail'
    ? portalLinksFor(state, state.city || state.zone || state.region) : [];
  const visiblePortals = portals.map(link => [link, portalDestination(state, link)]).filter(([, destination]) => destination);
  const featured = !query && introduced?.map(id => regionById.get(id));
  const expeditions = seaIslands.filter(island => island.expedition);
  const otherIslands = seaIslands.filter(island => !island.expedition);
  directory.innerHTML =
    (featured?.length ? `<h2>${state.expansion.name}</h2>${featured.map(region => item('region', region, region.subtitle, '◇')).join('')}` : '') +
    (continents.length ? `<h2>Regions</h2>${continents.map(region => item('region', region, region.subtitle, '◇')).join('')}` : '') +
    (expeditions.length ? `<h2>Island Expeditions</h2>${expeditions.map(region => item('region', region, region.subtitle, '◇')).join('')}` : '') +
    (otherIslands.length ? `<h2>Islands</h2>${otherIslands.map(region => item('region', region, region.subtitle, '◇')).join('')}` : '') +
    (visiblePortals.length ? `<h2>Portals</h2>${visiblePortals.map(([link, destination]) =>
      item(destination.kind, { ...destination, name: link.name }, destination.subtitle || destination.name, '◈')).join('')}` : '') +
    (capitals.length ? `<h2>Capitals</h2>${capitals.map(city => item('city', city, factions[city.faction]?.label || regionById.get(city.region).name, '★')).join('')}` : '') +
    (matches.length ? `<h2>Zones</h2>${matches.map(zone =>
      item('zone', zone, [regionById.get(zone.region)?.name, zone.levels ? `Levels ${zone.levels}` : ''].filter(Boolean).join(' · '), '◆')).join('')}` : '');
  if (!directory.innerHTML) directory.innerHTML = '<p class="empty">No matching places.</p>';
}

function renderContext() {
  const { catalog } = state;
  const zone = catalog.zoneById.get(state.zone);
  const city = catalog.zoneById.get(state.city);
  const region = displayMapRegion(catalog.regionById.get(state.region), city || zone);
  const skywall = region?.world === 'skywall';
  const surfaceParent = catalog.regionById.get(region?.surfaceParent);
  const parent = surfaceParent || catalog.regionById.get(region?.mapParent);
  const parentAnchor = catalog.zoneById.get(region?.mapParentZone);
  const chartParent = catalog.zoneById.get(zone?.chartParent);
  const parentZone = chartParent || catalog.zoneById.get(zone?.parentZone);
  const offworld = region?.world && region.world !== 'azeroth' && !surfaceParent;
  const name = state.worlds ? 'Great Dark Beyond' : city?.name || zone?.name || region?.name || 'Azeroth';
  const trail = [['Worlds', pathFor('worlds')],
    !state.worlds && !offworld && ['Azeroth', pathFor('world')],
    skywall && ['Skywall'],
    parent && [parent.name, pathFor('region', parent.id)],
    parentAnchor && [parentAnchor.name, pathFor('zone', parentAnchor.id)],
    region && [region.name, pathFor('region', region.id)],
    parentZone && [parentZone.name, pathFor('zone', parentZone.id)],
    zone && zone.id !== region?.id && [zone.name, pathFor('zone', zone.id)],
    city && [city.name, pathFor('city', city.id)]].filter(Boolean);
  document.querySelector('#breadcrumbs').innerHTML = trail.map(([label, url], index) =>
    index === trail.length - 1 ? `<span aria-current="page">${escape(label)}</span>` :
      `${url ? `<a href="${url}">${escape(label)}</a>` : `<span>${escape(label)}</span>`}<span aria-hidden="true">›</span>`).join('');
  const timeway = region?.encounterEra || (region?.id === cavernsOfTimeHub.id && region.subtitle);
  document.querySelector('#map-kicker').textContent = state.worlds ? '' :
    skywall ? 'Skywall · Elemental Plane of Air' :
    city ? factions[city.faction]?.label ? `${factions[city.faction].label} capital` : 'Capital' :
      zone ? region?.name : timeway || (region?.element ? region.subtitle :
        region?.world === 'emerald-dream' ? 'Realm of Life' : region?.id === 'mardum' ? 'Twisting Nether' :
        region ? offworld ? 'Great Dark Beyond' : region.mapParent ? 'Beneath Azeroth' : 'Azeroth' : catalog.summary);
  document.querySelector('#map-title').textContent = name;
  let subtitle = 'Drag to rotate. Select a region to explore.';
  if (region) subtitle = state.catalog.targets.get(region.id).length ? 'Select a zone on the map to zoom in.' : 'Drag to rotate. Scroll to zoom.';
  if (region?.id === 'mardum') subtitle = 'The Shattered Abyss';
  if (region?.description) subtitle = region.description;
  if (zone) subtitle = [factions[zone.faction]?.label, zone.levels ? `Levels ${zone.levels}` : ''].filter(Boolean).join(' · ');
  if (city) subtitle = city.summary || 'Select the continent in the breadcrumb to zoom back out.';
  if (skywall) subtitle = 'Skyborne starting zone · Levels 1–12';
  if (state.worlds) subtitle = 'Drag to orbit · Shift-drag to pan · Scroll to zoom';
  document.querySelector('#map-description').textContent = subtitle;
  const coverage = document.querySelector('#era-coverage');
  const historical = state.expansion.regions;
  coverage.hidden = !historical;
  coverage.textContent = historical ? `${state.expansion.name} · Retail map artwork` : '';
  const chartLinks = document.querySelector('.chart-links');
  const relatedCharts = (chartParent || zone)?.chartLinks || [];
  const dreamChart = !zone && (region?.id === emeraldDreamChart.id ? earlierDreamChart :
    region?.id === earlierDreamChart.id ? emeraldDreamChart : null);
  chartLinks.innerHTML = dreamChart ? `<a href="${pathFor('region', dreamChart.id)}">${escape(dreamChart.name)}</a>` : relatedCharts.map(id => {
    const chart = catalog.zoneById.get(id);
    const label = escape(chart.chartLabel || chart.name);
    return id === state.zone ? `<span aria-current="page">${label}</span>` :
      `<a href="${pathFor('zone', id)}" data-action="zone" data-id="${id}">${label}</a>`;
  }).join('');
  const relatedPortals = portalLinksFor(state, city?.id || zone?.id || region?.id);
  for (const link of relatedPortals) {
    const destination = portalDestination(state, link);
    const timewayLink = region?.id === cavernsOfTimeHub.id || destination?.id === cavernsOfTimeHub.id;
    if (!destination || (link.anchor && !timewayLink)) continue;
    const anchor = document.createElement('a');
    anchor.href = pathFor(destination.kind, destination.id);
    anchor.dataset.action = destination.kind;
    anchor.dataset.id = destination.id;
    anchor.textContent = link.name;
    chartLinks.append(anchor);
  }
  chartLinks.hidden = !chartLinks.childElementCount;
  renderTimeline();
  document.querySelector('.brand').href = pathFor('world');
  artwork.refresh();
  const source = document.querySelector('#map-reference');
  const { url, image } = artworkLocation();
  source.hidden = state.worlds || !url;
  source.href = url || pathFor('world');
  document.querySelector('#artwork-button').hidden = state.worlds || Boolean(region?.generatedChart);
  document.querySelector('#map-credit').hidden = state.worlds || !image;
  const crust = ['outland', 'mardum'].includes(region?.id);
  const instructions = crust ? 'Drag to rotate the crust or pan when zoomed in.' :
    region?.projection === 'plane' && zone?.id !== 'isle-of-dorn' ? 'Drag to pan.' : 'Drag to rotate.';
  globeElement.setAttribute('aria-label', `Map of ${name}. ${instructions} Use plus or minus to zoom.`);
  document.title = `${name} · World of Warcraft Explorer`;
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
  if (state.region === emeraldDreamEcho.id) return emeraldDreamChart.id;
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

function refreshWorlds() {
  const availableWorlds = worldsForExpansion(state.catalog, state.expansion);
  const loreDestinations = cosmicMapIds.filter(id => {
    const region = state.catalog.regionById.get(id)?.id || state.catalog.zoneById.get(id)?.region;
    return region && availableAtExpansion(state.expansion, region);
  });
  worldsScene.refresh({ edition: state.edition, availableWorlds, loreDestinations });
}

document.querySelector('#cosmic-forces-toggle').addEventListener('click', () => {
  refreshWorlds();
  worldsScene.openCosmology();
});

function departForWorlds() {
  const id = sphericalWorld();
  if (!id || globeElement.dataset.texture !== 'game' || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  worldsElement.hidden = false;
  refreshWorlds();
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
  updateSoundtrack(!state.cinematic && state.edition === 'forever' && state.region === 'eastern-kingdoms');
  renderDirectory();
  renderDetail();
  renderLegend();
  worldsElement.hidden = !state.worlds && !pose;
  globeElement.hidden = state.worlds;
  if (pose) stageWorldHandoff(id, 'opening', location.hash);
  mapShell.dataset.worlds = state.worlds;
  document.querySelector('.map-tools').hidden = state.worlds;
  renderPlacementTools();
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
    refreshWorlds();
    return;
  }
  globe.refresh();
  if (reset) {
    const region = state.catalog.regionById.get(state.region);
    if (region) {
      const place = currentPlace();
      const { point, scale } = focusFor(region, place);
      globe.focus(point, scale, fromWorlds, Boolean(state.zone && state.zone !== 'isle-of-dorn' && !state.city && !place?.chartInset), pose, clearWorldHandoff);
    } else globe.focus(null, 1, fromWorlds, false, pose, clearWorldHandoff);
  }
}

function buildRetailCatalog() {
  return withRetailPlacement(editions.retail, { ...placementDefaults, ...placementDraft }, retailLayout);
}

function renderPlacementTools() {
  const region = displayMapRegion(state.catalog.regionById.get(state.region), state.catalog.zoneById.get(state.city || state.zone));
  const onAzeroth = !region || (region.world === 'azeroth' && !region.diagram && !region.standaloneChart);
  projectionSelect.hidden = state.edition !== 'retail' || state.worlds || !onAzeroth;
  projectionSelect.value = retailLayout;
  placementTools.hidden = state.edition !== 'retail' || state.worlds || Boolean(state.expansion.regions) || !onAzeroth;
  placementToggle.setAttribute('aria-pressed', Boolean(state.layoutEditing));
  placementPanel.hidden = placementCopy.hidden = placementReset.hidden = !state.layoutEditing;
  const { scale } = retailCatalog.placement[placementRegion.value];
  placementScale.value = `${Math.round(scale * 100)}%`;
  placementMinus.disabled = scale <= placementScaleLimit[0];
  placementPlus.disabled = scale >= placementScaleLimit[1];
}

function selectPlacementRegion(id) {
  placementRegion.value = id;
  renderPlacementTools();
}

function installRetailPlacement(draft) {
  placementDraft = draft;
  saveRetailPlacement(retailLayout, draft);
  retailCatalog = buildRetailCatalog();
  state.catalog = retailCatalog;
  renderPlacementTools();
  globe.refresh();
}

function moveRetailRegion(id, dx, dy) {
  const { offset: [x, y], scale } = retailCatalog.placement[id];
  selectPlacementRegion(id);
  installRetailPlacement({ ...placementDraft, [id]: { offset: [x + dx, y + dy], scale } });
}

function scaleRetailRegion(factor) {
  const id = placementRegion.value;
  const region = retailCatalog.regionById.get(id);
  const { offset: [x, y], scale } = retailCatalog.placement[id];
  const [minimum, maximum] = placementScaleLimit;
  const next = Math.max(minimum, Math.min(maximum, Math.round((scale + factor) * 100) / 100));
  const shift = constrainRetailScale(region, scale, next);
  installRetailPlacement({ ...placementDraft, [id]: { offset: [x, y + shift], scale: next } });
}

projectionSelect.addEventListener('change', () => {
  retailLayout = projectionSelect.value;
  saveRetailLayout(retailLayout);
  placementDefaults = retailPlacementDefaults(retailLayout);
  placementDraft = readRetailPlacement(retailLayout);
  retailCatalog = buildRetailCatalog();
  state.catalog = retailCatalog;
  renderPlacementTools();
  updateMap(Boolean(state.region));
});
placementRegion.addEventListener('change', renderPlacementTools);
placementMinus.addEventListener('click', () => scaleRetailRegion(-.05));
placementPlus.addEventListener('click', () => scaleRetailRegion(.05));

placementToggle.addEventListener('click', () => {
  state.layoutEditing = !state.layoutEditing;
  if (state.layoutEditing && state.region) go('world');
  renderPlacementTools();
  setMapStatus(state.layoutEditing ? 'Drag a coastline or use the arrow keys to move it. Use + and − beside the selected continent to resize it.' : '');
  globe.refresh();
});

placementCopy.addEventListener('click', async () => {
  const text = JSON.stringify(retailCoordinateExport(retailCatalog), null, 2);
  try {
    await navigator.clipboard.writeText(text);
    setMapStatus('Coordinates copied.');
  } catch {
    const selection = document.createElement('textarea');
    selection.className = 'placement-output';
    selection.setAttribute('aria-label', 'Continent coordinates');
    selection.value = text;
    mapShell.append(selection);
    selection.focus();
    selection.select();
    selection.addEventListener('blur', () => selection.remove(), { once: true });
    setMapStatus('Coordinates selected. Use your copy shortcut.');
  }
});

placementReset.addEventListener('click', () => {
  installRetailPlacement({});
  setMapStatus('Globe layout reset.');
});

function setMapStatus(message = '') {
  mapStatus.textContent = message;
  mapStatus.hidden = !message;
}

function showArtFailure(message) {
  setMapStatus(message);
}

function activate(kind, id) {
  if (kind === 'sea-landmark' && id === telAbim.id) {
    currentDetail = telAbim;
    renderDetail();
    return;
  }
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
    if (indexOverlay.matches) setIndex(false, index.contains(document.activeElement));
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
  if (state.zone === 'isle-of-dorn') go('world');
  else if (state.region === 'khaz-algar' && !state.zone && !state.city) go('zone', 'isle-of-dorn');
  else if (toWorlds) go('worlds');
  else if (state.city && state.zone) go('zone', state.zone);
  else if (parentZone) go('zone', parentZone);
  else if (state.city || state.zone) go('region', state.region);
  else if (state.region) {
    const region = state.catalog.regionById.get(state.region);
    const parent = region?.surfaceParent || region?.mapParent;
    if (region?.mapParentZone) go('zone', region.mapParentZone);
    else if (parent) go('region', parent);
    else go(region?.world && region.world !== 'azeroth' ? 'worlds' : 'world');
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
timeline.innerHTML = expansions.map((expansion, index) =>
  `<li class="era-stop${index === 0 ? ' era-stop--classic' : ''}">${timelineNode(expansion)}${index === 0 ?
    `<div class="era-fork" aria-label="Classic branch">${timelineNode(foreverExpansion)}</div>` : ''}</li>`,
).join('');
function cinematicShots(expansion) {
  const edition = expansion.edition || 'retail';
  const catalog = editions[edition];
  const shot = (kind, id, name, duration = 7200) => ({
    path: pathFor(kind, id, edition, expansion), kind, id, name, duration,
  });
  const worlds = shot('worlds', undefined, 'Great Dark Beyond', 4900);
  const moon = (id, name) => ({ ...worlds, path: `${worlds.path}/moon/${id}`, name, duration: 5800 });
  const featuredZones = ['ashenvale', 'elwynn-forest', 'northern-barrens', 'grizzly-hills',
    'highmountain', 'isle-of-dorn', 'the-lost-isles'];
  const mapShots = catalog.regions.filter(region =>
    availableAtExpansion(expansion, region.id)).flatMap(region => {
    const regionShot = shot('region', region.id, region.name);
    const zone = featuredZones.map(id => catalog.zoneById.get(id)).find(place => place?.region === region.id);
    return zone ? [regionShot, shot('zone', zone.id, zone.name)] : [regionShot];
  });
  const surface = shot('world', undefined, 'Azeroth', 8400);
  const journey = [worlds, surface, ...mapShots.slice(0, 2), moon('white-lady', 'White Lady'),
    ...mapShots.slice(2), moon('blue-child', 'Blue Child')];
  return journey.map((frame, index) => ({ ...frame, reverse: index % 2 === 1, pullBack: index % 3 === 2 }));
}

function waitForCinematicMap(shot, signal) {
  const started = performance.now();
  return new Promise(resolve => {
    const check = now => {
      const drawn = globeElement.dataset.artPlace;
      const ready = state.worlds ? !worldsElement.hidden :
        !globeElement.hasAttribute('data-handoff') && globeElement.dataset.texture === 'game' &&
        (shot.kind === 'world' ? drawn === 'world' : drawn === shot.id);
      if (signal.aborted || now - started > 4200 || (ready && now - started >= 820)) resolve();
      else requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
}

const cinematicTitle = document.querySelector('#cinematic-title');
let cinematicOrigin;
const cinematic = createCinematicMode({
  shell: workspace,
  exitButton: document.querySelector('#cinematic-close'),
  idleRegions: [timelineScroll.closest('.era-timeline')],
  onStart() {
    cinematicOrigin = { hash: location.hash, historyState: history.state };
    state.cinematic = true;
    state.layoutEditing = false;
    mapShell.inert = true;
  },
  onStop() {
    state.cinematic = false;
    mapShell.inert = false;
    cinematicTitle.textContent = '';
    const { hash, historyState } = cinematicOrigin;
    history.replaceState(historyState, '', hash || location.pathname + location.search);
    readPath(true);
    cinematicOrigin = undefined;
  },
  async playShot(shot, { reducedMotion, signal }) {
    cinematicTitle.textContent = shot.name;
    const dissolve = !reducedMotion && !state.worlds && shot.kind !== 'worlds';
    history.replaceState(null, '', shot.path);
    readPath();
    if (dissolve) {
      const transition = mapShell.animate([{ opacity: .58 }, { opacity: 1 }], { duration: 460, easing: 'ease-out' });
      signal.addEventListener('abort', () => transition.cancel(), { once: true });
    }
    await waitForCinematicMap(shot, signal);
    if (!reducedMotion) globe.cinematicDrift(shot, signal);
  },
});
document.querySelector('#cinematic-open').addEventListener('click', () => cinematic.start(cinematicShots(state.expansion)));

function followAtlasLink(event) {
  const link = event.target.closest('a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (cinematic.active && link.dataset.era) cinematic.select(cinematicShots(expansionById.get(link.dataset.era)));
  else followPath(link.hash);
}
timeline.addEventListener('click', followAtlasLink);
timelineScroll.addEventListener('scroll', updateTimelineControls, { passive: true });
new ResizeObserver(updateTimelineControls).observe(timelineScroll);
earlierEras.addEventListener('click', () => moveTimeline(-1));
laterEras.addEventListener('click', () => moveTimeline(1));
document.querySelector('.brand').addEventListener('click', followAtlasLink);
document.querySelector('#zoom-in').addEventListener('click', () => globe.zoom(1.22));
document.querySelector('#zoom-out').addEventListener('click', () => globe.zoom(.82));
document.querySelector('#reset').addEventListener('click', () => updateMap(true));
indexOpen.addEventListener('click', () => setIndex(true, true));
indexClose.addEventListener('click', () => setIndex(false, true));
indexOverlay.addEventListener('change', () => setIndex(!indexOverlay.matches, index.contains(document.activeElement)));
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && indexOverlay.matches && !index.hidden) setIndex(false, index.contains(document.activeElement));
});
setIndex(!indexOverlay.matches);
window.addEventListener('hashchange', () => {
  if (cinematic.active) {
    cinematicOrigin = { hash: location.hash, historyState: history.state };
    cinematic.stop();
  } else readPath();
});
readPath();
