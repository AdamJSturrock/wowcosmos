import './about.js';
import { recordAtlasView } from './analytics.js';
import { atlasRoute, atlasUrl } from './atlas-url.js';
import { createFinder } from './finder.js';
import { worldSkyRecord } from './worlds-sky-catalog.js';
import { atlasPath, socialDestination } from './social-catalog.js';
import { routes, stops } from './travel.js';
import { createAtlasShare } from './share.js';
import { factions, routeKinds } from './geometry.js';
import { zoneById as foreverZoneById, routeById, escape } from './cartography.js';

import { createGlobe } from './globe.js';
import {
  constrainRetailScale, editableRetailPlaces, placementScaleLimit, readRetailLayout, readRetailPlacement,
  retailCoordinateExport, retailPlacementDefaults, retailPlacementPlace, saveRetailLayout, saveRetailPlacement, withRetailPlacement,
} from './retail-layout-editor.js';
import { initArtwork } from './artwork.js';
import { displayMapRegion, editions, focusFor } from './editions.js';
import { createCinematicMode } from './cinematic-mode.js';
import { createAudioTours } from './audio-tours.js';
import { tourStops } from './cinematic-tour.js';
import { placeLore } from './place-lore.js';
import { renderPlaceBookLinks } from './library-links.js';
import { activateVideoFacade, renderPlaceVideos, resetVideoFacades } from './videos-embed.js';
import { createLoreGallery, placeMedia, renderLoreReferences } from './lore-media.js';
import { createLocationLoreDialog, locationPageTitle } from './location-lore.js';
import { expansions, foreverExpansion, expansionById, expansionAt, availableAtExpansion, worldsForExpansion, worldsExploreNext } from './expansion-timeline.js';
import { cosmicMapIds } from './cosmic-relations.js';
import { createWorldsScene } from './worlds-scene.js';
import { createCelestialSightings, huntAvailable } from './celestial-sightings.js';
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
const atlasMore = document.querySelector('#atlas-more');
const atlasOverflow = document.querySelector('#atlas-overflow');
const mobileDirectory = atlasOverflow.querySelector('[data-open-directory]');
const homeLinks = document.querySelectorAll('.atlas-brand');
const indexOverlay = matchMedia('(max-width: 780px)');
const timelineScroll = document.querySelector('.era-scroll');
const timeline = timelineScroll.querySelector('.era-track');
const earlierEras = document.querySelector('.era-step--previous');
const laterEras = document.querySelector('.era-step--next');
const mapShell = document.querySelector('.map-shell');
const mapControls = document.querySelector('.map-controls');
const mapStatus = document.querySelector('#map-status');
const directory = document.querySelector('#directory');
const detail = document.querySelector('#detail');
const loreDock = document.querySelector('.place-lore-dock');
const lorePanel = loreDock.querySelector('#place-lore');
const loreToggle = loreDock.querySelector('#place-lore-toggle');
const mobileLore = atlasOverflow.querySelector('[data-toggle-lore]');
const loreClose = lorePanel.querySelector('.place-lore-close');
const loreFooter = lorePanel.querySelector('.place-lore-footer');
const loreGallery = createLoreGallery(lorePanel.querySelector('.place-lore-media'));
const loreReferences = lorePanel.querySelector('.place-lore-references');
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
for (const id of editableRetailPlaces) {
  const region = retailPlacementPlace(retailCatalog, id);
  placementRegion.append(new Option(region.surface?.name || region.name, id));
}
const state = { edition: 'forever', expansion: foreverExpansion, catalog: editions.forever, worlds: false, region: null, zone: null, city: null, route: null,
  factions: false, hubs: true, capitals: localStorage.getItem(capitalsPreference) === 'on', routes: false, flights: false, tab: 'places' };
let currentDetail;
let worldHandoff;
const updateSoundtrack = createRegionSoundtrack(document.querySelector('#region-soundtrack'));
const mobileAudioTours = atlasOverflow.querySelector('[data-open-audio-tours]');
const audioTours = createAudioTours({
  panel: document.querySelector('#audio-tours-panel'),
  openButtons: [document.querySelector('#audio-tours-open')],
  beacon: document.querySelector('#audio-tour-beacon'),
  mapShell,
  navigateStop(stop) {
    followPath(stop.route, state.worlds);
  },
  onPlayingChange(playing) {
    if (playing) updateSoundtrack(false);
    else updateSoundtrack(!state.cinematic && state.edition === 'forever' && state.region === 'eastern-kingdoms');
  },
});
mobileAudioTours.addEventListener('click', () => {
  closeAtlasOverflow();
  audioTours.open();
});
const shareElement = loreFooter.querySelector('.atlas-share');
const share = createAtlasShare(shareElement, shareHash);
const locationLoreElement = document.querySelector('#location-lore');
const locationLoreDialog = createLocationLoreDialog(locationLoreElement);
const [mapLoreButton, drawerLoreButton] = document.querySelectorAll('[data-open-location-lore]');
const inspectorLoreButton = mapLoreButton.cloneNode(true);
function openLocationLore() {
  locationLoreDialog.update(socialDestination(shareHash()));
  locationLoreDialog.open();
}
for (const button of [mapLoreButton, drawerLoreButton, inspectorLoreButton]) button.addEventListener('click', openLocationLore);

const celestialSightings = createCelestialSightings({
  fleet: document.querySelector('#recovered-fleet'),
  openHunt() {
    followPath(atlasPath('worlds', undefined, 'retail', expansionAt('retail')), true);
    worldsScene.showMap();
    worldsElement.focus({ preventScroll: true });
  },
});
const globe = createGlobe(globeElement, state, activate, showArtFailure, ascend, moveRetailRegion, selectPlacementRegion, celestialSightings);
const artwork = initArtwork({ button: document.querySelector('#artwork-button'), getLocation: artworkLocation });
const worldsScene = createWorldsScene(worldsElement, selectWorld,
  (canvas, edition, yawOffset, light) => globe.renderPreview(canvas, edition === 'retail' ? retailCatalog : editions[edition], yawOffset, light),
  (canvas, destination, yawOffset, light, time) => globe.renderPreview(
    canvas, destination === emeraldDreamChart.id ? retailCatalog : editions.retail, yawOffset, light, destination, time),
  inspectorLore => {
    share.mount(inspectorLore || loreFooter);
    if (inspectorLore) {
      shareElement.querySelector('.lore-reading-actions').append(inspectorLoreButton);
      document.title = locationPageTitle(socialDestination(shareHash()));
    } else {
      inspectorLoreButton.remove();
      queueMicrotask(() => {
        if (state.worlds) document.title = locationPageTitle(socialDestination(atlasRoute()));
      });
    }
    locationLoreDialog.update(socialDestination(shareHash()));
  }, celestialSightings,
  id => finder.openRecord(worldSkyRecord(id)));
const finder = createFinder(document.querySelector('#atlas-finder'), {
  getExpansion: () => state.expansion.id,
  getSceneEntries: worldsScene.finderEntries,
  shortcutEnabled: () => !state.cinematic,
  onSelect(entry, opener) {
    const path = entry.currentWorlds ? pathFor('worlds') :
      entry.distantWorld && state.edition === 'retail' ? pathFor('worlds') + '/world/' + entry.distantWorld : entry.path;
    followPath(path, Boolean(entry.select));
    if (entry.select) entry.select(opener?.getClientRects().length ? opener : worldsElement);
    if (entry.action) {
      activate(entry.action, entry.id);
      if (!detail.hidden) detail.querySelector('button')?.focus({ preventScroll: true });
    }
  },
});

const surfaceLabels = { key: 'atlas-map-labels', defaultValue: 'on', toggle: document.querySelector('#labels-toggle') };
const worldsLabels = { key: 'atlas-worlds-labels', defaultValue: 'off', toggle: worldsScene.labelToggle };
function renderLabels() {
  const { key, defaultValue, toggle } = state.worlds ? worldsLabels : surfaceLabels;
  const show = (localStorage.getItem(key) ?? defaultValue) === 'on';
  mapShell.dataset.labels = show ? 'on' : 'off';
  toggle.setAttribute('aria-pressed', show);
}
for (const { key, toggle } of [surfaceLabels, worldsLabels]) toggle.addEventListener('click', () => {
  const show = mapShell.dataset.labels === 'off';
  localStorage.setItem(key, show ? 'on' : 'off');
  renderLabels();
});

function currentPlace() {
  return state.catalog.zoneById.get(state.city || state.zone) || state.catalog.regionById.get(state.region);
}

function shareHash() {
  const activeRoute = atlasRoute();
  if (state.worlds) {
    const worlds = pathFor('worlds');
    if (activeRoute.startsWith(worlds + '/moon/') || activeRoute.startsWith(worlds + '/world/')) {
      const inspector = socialDestination(activeRoute);
      if (inspector.hash) return inspector.hash;
    }
    return worlds;
  }
  if (state.city) return pathFor('city', state.city);
  if (state.zone) return pathFor('zone', state.zone);
  if (state.region) return pathFor('region', state.region);
  return activeRoute ? pathFor('world') : '';
}

function artworkLocation() {
  const current = currentPlace() || state.catalog;
  return { id: `${state.edition}/${current.id}`, name: state.region ? current.name : 'Azeroth', url: current.art, image: current.image };
}

function pathFor(kind, id, edition = state.edition, expansion = expansionAt(edition, state.expansion.id)) {
  return atlasPath(kind, id, edition, expansion);
}

function replaceAtlasPath(path) {
  history.replaceState({ ...history.state, atlasRoute: path }, '', atlasUrl(path, location.search));
}

function readPath(afterDeparture = false, hash = atlasRoute(), cinematicCut = false) {
  const parts = (hash || '#retail/worlds').slice(1).split('/');
  const edition = Object.hasOwn(editions, parts[0]) ? parts.shift() : 'forever';
  const expansion = expansionAt(edition, edition === 'retail' && parts[0] === 'era' ? parts.splice(0, 2)[1] : undefined);
  let [region, zone, capital] = parts;
  if (afterDeparture !== true) {
    if (worldHandoff?.hash === hash) return;
    if (worldHandoff) clearWorldHandoff();
    if (region === 'worlds' && mapShell.dataset.worlds === 'false' &&
      expansion === state.expansion && departForWorlds()) return;
  }
  if (state.expansion !== expansion) {
    state.tab = 'places';
    directory.scrollTop = 0;
  }
  if (edition === 'retail' && region === 'quelthalas' && Object.hasOwn(midnightLegacyPaths, zone)) {
    region = midnightLegacyPaths[zone];
    zone = capital = undefined;
    replaceAtlasPath(pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'dragon-isles' && zone === 'the-emerald-dream') {
    region = earlierDreamChart.id;
    zone = capital = undefined;
    replaceAtlasPath(pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'the-maelstrom' && zone === 'deepholm') {
    region = 'deepholm';
    zone = capital = undefined;
    replaceAtlasPath(pathFor('region', region, edition, expansion));
  }
  if (edition === 'retail' && region === 'khaz-algar' && ['karesh', 'tazavesh-the-veiled-market'].includes(zone)) {
    region = 'karesh';
    if (zone === region) zone = undefined;
    capital = undefined;
    replaceAtlasPath(zone ? pathFor('zone', zone, edition, expansion) : pathFor('region', region, edition, expansion));
  }
  if (editions[edition].regionById.has(region) && !availableAtExpansion(expansion, region)) {
    region = 'world';
    zone = capital = undefined;
    replaceAtlasPath(pathFor('world', undefined, edition, expansion));
  }
  const browserRoute = atlasRoute();
  const canonicalUrl = atlasUrl(browserRoute, location.search);
  if (canonicalUrl !== location.pathname + location.search + location.hash) {
    replaceAtlasPath(browserRoute);
  }
  state.edition = edition;
  state.expansion = expansion;
  if (state.edition !== 'retail' || expansion.regions || region === 'worlds') state.layoutEditing = false;
  state.catalog = edition === 'retail' ? retailCatalog : editions[edition];
  state.worlds = region === 'worlds';
  if (state.worlds && worldSelectionLore) {
    worldSelectionLore = false;
    setPlaceLore(false, false);
  }
  state.region = state.catalog.regionById.has(region) ? region : null;
  const detail = state.catalog.zoneById.get(zone);
  const city = state.catalog.zoneById.get(capital);
  state.zone = zone !== region && detail?.region === state.region && detail.kind !== 'capital' ? zone : null;
  state.city = city?.kind === 'capital' && city.zone === state.zone ? capital :
    detail?.kind === 'capital' && detail.region === state.region ? zone : null;
  state.route = null;
  currentDetail = null;
  setMapStatus();
  const ready = renderPage(true, cinematicCut);
  if (!hash && !state.cinematic) worldsScene.showMap();
  return ready;
}

function followPath(path, immediate = false) {
  const focusWasInIndex = index.contains(document.activeElement);
  if (atlasRoute() !== path) {
    history.pushState({ atlasRoute: path }, '', atlasUrl(path, location.search));
    directory.scrollTop = 0;
    if (immediate && worldHandoff) clearWorldHandoff();
    readPath(immediate);
  }
  if (indexOverlay.matches) setIndex(false, focusWasInIndex);
}

function go(kind, id, edition = state.edition) {
  followPath(pathFor(kind, id, edition));
}

function selectWorld(id, trigger) {
  const revealLore = state.worlds && lorePanel.hidden;
  if (id === 'azeroth') go('world');
  else if (id === 'emerald-dream') go('region', emeraldDreamEcho.id);
  else if (id === 'skywall') go('region', state.edition === 'forever' ? 'zephras-isle' : 'vortex-pinnacle');
  else if (state.catalog.regionById.has(id)) go('region', id);
  else if (state.catalog.zoneById.has(id)) go('zone', id);
  if (!state.worlds && !state.cinematic && revealLore) {
    worldSelectionLore = true;
    setPlaceLore(true, false);
  }
  if (!state.worlds && trigger?.hasAttribute('data-browse-object')) {
    focusPlaceLore();
  }
}

function closeAtlasOverflow() {
  atlasOverflow.hidePopover();
  atlasMore.focus({ preventScroll: true });
}

function setIndex(open, moveFocus = false) {
  workspace.dataset.indexOpen = open;
  index.hidden = !open;
  index.classList.toggle('open', open);
  indexOpen.setAttribute('aria-expanded', open);
  mobileDirectory.setAttribute('aria-expanded', open);
  if (moveFocus) (open ? indexClose : indexOverlay.matches ? atlasMore : indexOpen).focus();
}

function timelinePath(expansion) {
  return pathFor('worlds', undefined, expansion.edition || 'retail', expansion);
}

function routeLink(route) {
  return `href="${atlasUrl(route)}" data-atlas-route="${route}"`;
}

function timelineNode(expansion) {
  return `<a class="era-node${expansion === foreverExpansion ? ' era-node--forever' : ''}" data-era="${expansion.id}" ${routeLink(timelinePath(expansion))}>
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
  const attributes = kind === 'route' ? 'type="button"' : routeLink(pathFor(kind, entry.id));
  return `<${control} ${attributes} class="index-item" data-action="${kind}" data-id="${entry.id}" ${active ? 'aria-current="true"' : ''}>
    <span class="glyph" aria-hidden="true">${glyph}</span><span class="label"><strong>${escape(entry.name)}</strong>
    <small>${escape(subtitle)}</small></span><span class="chevron" aria-hidden="true">›</span></${control}>`;
}

function renderDirectory() {
  if (state.tab === 'travel') {
    directory.innerHTML = Object.entries(routeKinds).map(([kind, info]) => {
      const matching = routes.filter(route => route.mode === kind);
      return matching.length ? `<h2>${info.label} routes</h2>${matching.map(route =>
        item('route', route, `${stops[route.from].name} ${route.directed ? '→' : '↔'} ${stops[route.to].name}`, info.glyph)).join('')}` : '';
    }).join('');
    return;
  }
  const { regionById } = state.catalog;
  if (state.region === emeraldDreamEcho.id) {
    directory.innerHTML = item('region', { ...emeraldDreamChart, name: 'Ancient Bough' }, 'Amirdrassil in the Dream', '◈');
    return;
  }
  const zones = state.catalog.zones.filter(zone => availableAtExpansion(state.expansion, zone.region));
  const regions = state.catalog.regions.filter(region => availableAtExpansion(state.expansion, region.id));
  const matches = zones.filter(zone => zone.kind !== 'capital' && zone.id !== zone.region &&
    zone.region === state.region && !zone.chartParent);
  const capitals = zones.filter(zone => zone.kind === 'capital' &&
    !state.worlds && (!state.region || zone.region === state.region));
  const introduced = state.expansion.regions;
  const orderHalls = regions.filter(region => region.orderHallClass &&
    (!state.region || !state.zone && !state.city && region.mapParent === state.region))
    .sort((a, b) => a.orderHallClass.localeCompare(b.orderHallClass));
  const seaIslands = regions.filter(region => region.seaIsland && !state.worlds && (!state.region || regionById.get(state.region)?.seaIsland));
  const otherRegions = regions.filter(region => !region.seaIsland);
  const regionalCharts = otherRegions.filter(region => !region.orderHallClass);
  const continents = regionalCharts.filter(region => state.region ? region.mapParent === state.region || region.surfaceParent === state.region :
      !introduced?.includes(region.id) && !region.mapParent && (state.worlds ? region.world !== 'azeroth' : !region.world || region.world === 'azeroth'));
  const linkedRegions = continents.filter(region => region.id !== state.region);
  const results = (heading, items, render) => items.length ? `<h2>${heading}</h2>${items.map(render).join('')}` : '';
  const portals = !state.worlds && state.edition === 'retail'
    ? portalLinksFor(state, state.city || state.zone || state.region) : [];
  const visiblePortals = portals.map(link => [link, portalDestination(state, link)]).filter(([, destination]) => destination);
  const portalIds = new Set(visiblePortals.map(([, destination]) => destination.id));
  const featured = !state.region && (introduced || []).map(id => regionById.get(id)).filter(Boolean);
  const expeditions = seaIslands.filter(island => island.expedition);
  const otherIslands = seaIslands.filter(island => !island.expedition);
  const activePlace = state.catalog.zoneById.get(state.city || state.zone);
  const activeRegion = state.catalog.regionById.get(state.region);
  const parentMap = activeRegion && (activePlace ? activeRegion :
    regionById.get(activeRegion.surfaceParent || activeRegion.mapParent));
  const contextual = parentMap ? results('In this area', [parentMap], region => item('region', region, '', '↑')) : '';
  const regionList = results(state.worlds ? 'Worlds & realms' : 'Regions', linkedRegions,
    region => item('region', region, region.subtitle, '◇'));
  const zoneList = results('Zones', matches, zone => item('zone', zone,
    [regionById.get(zone.region)?.name, zone.levels && `Levels ${zone.levels}`].filter(Boolean).join(' · '), '◆'));
  const portalList = results('Portals', visiblePortals, ([link, destination]) =>
    item(destination.kind, { ...destination, name: link.name }, destination.subtitle || destination.name, '◈'));
  directory.innerHTML = contextual + (featured ? results(state.expansion.name, featured, region => item('region', region, region.subtitle, '◇')) : '') +
    (state.region ? portalList + zoneList + regionList : regionList + zoneList + portalList) +
    results('Legion Order Halls', orderHalls.filter(hall => !portalIds.has(hall.id)), region => item('region', region, region.subtitle, '◈')) +
    results('Island Expeditions', expeditions, region => item('region', region, region.subtitle, '◇')) +
    results('Islands', otherIslands, region => item('region', region, region.subtitle, '◇')) +
    results('Capitals', capitals, city => item('city', city, factions[city.faction]?.label || regionById.get(city.region).name, '★'));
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
      `${url ? `<a ${routeLink(url)}>${escape(label)}</a>` : `<span>${escape(label)}</span>`}<span aria-hidden="true">›</span>`).join('');
  const chartContext = region?.encounterEra || ((region?.id === cavernsOfTimeHub.id ||
    region?.id === 'helheim' || region?.orderHallClass) && region.subtitle);
  document.querySelector('#map-kicker').textContent = state.worlds ? '' :
    skywall ? 'Skywall · Elemental Plane of Air' :
    city ? factions[city.faction]?.label ? `${factions[city.faction].label} capital` : 'Capital' :
      zone ? region?.name : chartContext || (region?.element ? region.subtitle :
        region?.world === 'emerald-dream' ? 'Realm of Life' : (region?.netherWorld || ['mardum', 'niskara'].includes(region?.id)) ? 'Twisting Nether' :
        region ? offworld ? 'Great Dark Beyond' : region.mapParent ? 'Beneath Azeroth' : 'Azeroth' : catalog.summary);
  document.querySelector('#map-title').textContent = name;
  let subtitle = 'Drag to rotate. Select a region to explore.';
  if (region) subtitle = state.catalog.targets.get(region.id).length ? 'Select a zone on the map to zoom in.' : 'Drag to rotate. Scroll to zoom.';
  if (region?.id === 'mardum') subtitle = 'The Shattered Abyss';
  if (region?.description) subtitle = region.description;
  if (zone) subtitle = [factions[zone.faction]?.label, zone.levels ? `Levels ${zone.levels}` : ''].filter(Boolean).join(' · ');
  if (city) subtitle = city.summary || 'Select the continent in the breadcrumb to zoom back out.';
  if (skywall) subtitle = 'Skyborne starting zone · Levels 1–12';
  if (state.worlds) subtitle = matchMedia('(pointer: coarse)').matches
    ? 'Drag to orbit · Pinch to zoom'
    : 'Drag to orbit · Shift-drag to pan · Scroll to zoom';
  const entry = socialDestination(shareHash());
  document.querySelector('#map-description').textContent = entry.loreSummary ? entry.description : subtitle;
  const coverage = document.querySelector('#era-coverage');
  const historical = state.expansion.regions;
  coverage.hidden = !historical;
  coverage.textContent = historical ? `${state.expansion.name} · Retail map artwork` : '';
  const chartLinks = document.querySelector('.chart-links');
  const relatedCharts = (chartParent || zone)?.chartLinks || [];
  const dreamChart = !zone && (region?.id === emeraldDreamChart.id ? earlierDreamChart :
    region?.id === earlierDreamChart.id ? emeraldDreamChart : null);
  chartLinks.innerHTML = dreamChart ? `<a ${routeLink(pathFor('region', dreamChart.id))}>${escape(dreamChart.name)}</a>` : relatedCharts.map(id => {
    const chart = catalog.zoneById.get(id);
    const label = escape(chart.chartLabel || chart.name);
    return id === state.zone ? `<span aria-current="page">${label}</span>` :
      `<a ${routeLink(pathFor('zone', id))} data-action="zone" data-id="${id}">${label}</a>`;
  }).join('');
  const relatedPortals = portalLinksFor(state, city?.id || zone?.id || region?.id);
  for (const link of relatedPortals) {
    const destination = portalDestination(state, link);
    const timewayLink = region?.id === cavernsOfTimeHub.id || destination?.id === cavernsOfTimeHub.id;
    if (!destination || link.directoryOnly || (link.anchor && !timewayLink && !link.showInTitle)) continue;
    const anchor = document.createElement('a');
    anchor.href = atlasUrl(pathFor(destination.kind, destination.id));
    anchor.dataset.action = destination.kind;
    anchor.dataset.id = destination.id;
    anchor.textContent = link.name;
    chartLinks.append(anchor);
  }
  chartLinks.hidden = !chartLinks.childElementCount;
  renderTimeline();
  artwork.refresh();
  const { image } = artworkLocation();
  document.querySelector('#artwork-button').hidden = state.worlds || Boolean(region?.generatedChart);
  document.querySelector('#map-credit').hidden = state.worlds || !image;
  const crust = ['outland', 'mardum', 'niskara'].includes(region?.id);
  const instructions = crust ? 'Drag to rotate the crust or pan when zoomed in.' :
    region?.projection === 'plane' && zone?.id !== 'isle-of-dorn' ? 'Drag to pan.' : 'Drag to rotate.';
  globeElement.setAttribute('aria-label', `Map of ${name}. ${instructions} Use plus or minus to zoom.`);
  document.title = locationPageTitle(location.pathname === '/' ? socialDestination('') : entry);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical && !state.cinematic) canonical.href = new URL(atlasUrl(atlasRoute()), canonical.href).href;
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

let lastLorePlace;
let worldSelectionLore = false;

function focusPlaceLore() {
  const target = indexOverlay.matches ? (lorePanel.hidden ? atlasMore : loreClose) : loreToggle;
  target.focus({ preventScroll: true });
}

function setPlaceLore(open, moveFocus = true) {
  if (moveFocus) worldSelectionLore = false;
  lorePanel.hidden = !open;
  loreToggle.setAttribute('aria-expanded', open);
  mobileLore.setAttribute('aria-expanded', open);
  if (open) renderPlaceLore();
  else {
    share.close();
    loreGallery.close();
    resetVideoFacades(loreFooter.querySelector('.lore-videos'));
  }
  if (moveFocus) focusPlaceLore();
}

function renderPlaceLore() {
  if (lorePanel.hidden || state.cinematic) return;
  const { catalog, expansion } = state;
  const place = currentPlace();
  const id = place?.id || (state.worlds ? 'worlds' : 'azeroth');
  const region = catalog.regionById.get(place?.region);
  const { lead, note, source, references = [], nearby } = placeLore(id, place);
  const available = item => item && item.id !== id && availableAtExpansion(expansion, item.region || item.id);
  function link(next) {
    const kind = next.id === 'azeroth' ? 'world' : !next.region ? 'region' : next.kind === 'capital' ? 'city' : 'zone';
    return `<a ${routeLink(pathFor(kind, next.id))} data-action="${kind}" data-id="${escape(next.id)}">${escape(next.name)}<span aria-hidden="true">›</span></a>`;
  }
  const explore = (heading, places, label = heading) => places.length
    ? `<section><h3>${escape(heading)}</h3><nav aria-label="${escape(label)}">${places.map(link).join('')}</nav></section>` : '';
  let exploration;
  if (state.worlds) {
    const { worlds, featured } = worldsExploreNext(catalog, expansion);
    exploration = explore('Explore next', worlds, 'Worlds and realms') + explore(`Featured in ${expansion.name}`, featured);
  } else {
    const related = nearby.map(id => catalog.regionById.get(id) || catalog.zoneById.get(id)).filter(available);
    const portals = portalLinksFor(state, id).map(portal => portalDestination(state, portal)).filter(available);
    const closeBy = place && catalog.targets.get(place.id)?.slice(0, 5).map(({ zone }) => zone) || [];
    const maps = [...new Map([...related, ...portals, ...closeBy.filter(available), ...(!related.length && available(region) ? [region] : [])]
      .map(next => [next.id, next])).values()].slice(0, 8);
    exploration = explore('Explore next', maps, 'Related places');
  }
  const landmarks = (place?.landmarks || place?.hubs || []).slice(0, 8);
  lorePanel.querySelector('.place-lore-context').textContent = region?.name || place?.subtitle || expansion.name;
  lorePanel.querySelector('#place-lore-title').textContent = place?.name || (state.worlds ? 'Great Dark Beyond' : 'Azeroth');
  lorePanel.querySelector('.place-lore-content').innerHTML = `
    ${lead ? `<p class="place-lore-lead">${escape(lead)}</p>` : ''}
    ${note ? `<p>${escape(note)}</p>` : ''}
    ${landmarks.length ? `<section><h3>On this map</h3><ul>${landmarks.map(item =>
      `<li><strong>${escape(item.name)}</strong>${item.description ? `<p>${escape(item.description)}</p>` : ''}</li>`).join('')}</ul></section>` : ''}
    ${exploration}`;
  const media = placeMedia({ id, place, catalog, expansion, source, loreSources: references });
  loreGallery.render(media);
  loreReferences.hidden = !media.references.length;
  renderLoreReferences(loreReferences.querySelector('.lore-references'), media.references);
  renderPlaceVideos(loreFooter.querySelector('.lore-videos'), id);
  renderPlaceBookLinks(loreFooter.querySelector('.lore-books'), id, media.references);
  const loreLocation = state.worlds ? `worlds/${expansion.id}` : id;
  if (lastLorePlace !== loreLocation) lorePanel.scrollTop = 0;
  lastLorePlace = loreLocation;
}

loreToggle.addEventListener('click', () => setPlaceLore(lorePanel.hidden));
mobileLore.addEventListener('click', () => {
  closeAtlasOverflow();
  setPlaceLore(lorePanel.hidden);
});
loreClose.addEventListener('click', () => setPlaceLore(false));
lorePanel.addEventListener('click', event => {
  const playButton = event.target.closest('.yt-play-button');
  if (playButton) {
    activateVideoFacade(playButton);
    return;
  }
  clickAction(event);
  if (!lorePanel.hidden && event.defaultPrevented) focusPlaceLore();
});
loreDock.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || lorePanel.hidden) return;
  event.stopPropagation();
  setPlaceLore(false);
});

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
    const endpoint = stop => `<a ${routeLink(pathFor('zone', stop.zone))}>${escape(stop.name)}</a>`;
    detail.innerHTML = `${close}<h3>${escape(info.name)}</h3><p>${routeKinds[info.mode].label} · ${factions[info.faction].label} route</p>
      <div class="endpoints">${endpoint(from)} <span>${info.directed ? '→' : '↔'}</span> ${endpoint(to)}</div>
      ${info.note ? `<p>${escape(info.note)}</p>` : ''}
      ${external(info.source, 'Travel guide')}`;
  } else {
    const destinations = info.destinations?.map(id => {
      const region = state.catalog.regionById.get(id);
      return `<a ${routeLink(pathFor('region', id))}>${escape(region.name)}</a>`;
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

function worldMarker() {
  const region = state.catalog.regionById.get(state.region);
  const world = state.region === emeraldDreamEcho.id ? emeraldDreamChart.id : region?.world || 'azeroth';
  const plane = { Air: 'skywall', Fire: 'firelands', Water: 'throne-of-the-tides', Earth: 'deepholm' }[region?.element];
  return worldsScene.marker([currentPlace()?.id, state.region, region?.mapParent, plane, world]);
}

function prepareWorldHandoff(hash) {
  worldHandoff = { hash };
  worldsElement.inert = true;
  globeElement.inert = true;
  mapControls.inert = true;
  return worldHandoff;
}

function stageWorldHandoff(handoff, marker, direction, spherical) {
  worldsScene.handoff(marker.id, direction, spherical);
  if (spherical) {
    globeElement.dataset.handoff = direction;
    return;
  }
  delete globeElement.dataset.handoff;
  const [x, y] = marker.center;
  const frame = [
    { transform: 'scale(.34)', transformOrigin: `${x}px ${y}px`, opacity: 0 },
    { transform: 'scale(1)', transformOrigin: `${x}px ${y}px`, opacity: 1 },
  ];
  handoff.animation = globeElement.animate(frame, {
    duration: 630, easing: 'cubic-bezier(.42,0,.58,1)', fill: 'both',
    direction: direction === 'closing' ? 'reverse' : 'normal',
  });
}

function clearWorldHandoff(keepWorlds = false) {
  worldHandoff?.animation?.cancel();
  worldHandoff = undefined;
  worldsScene.handoff();
  worldsElement.hidden = !state.worlds && !keepWorlds;
  delete globeElement.dataset.handoff;
  globeElement.inert = false;
  mapControls.inert = false;
  globe.finishHandoff();
}

function refreshWorlds() {
  const availableWorlds = worldsForExpansion(state.catalog, state.expansion);
  const loreDestinations = cosmicMapIds.filter(id => {
    const region = state.catalog.regionById.get(id)?.id || state.catalog.zoneById.get(id)?.region;
    return region && availableAtExpansion(state.expansion, region);
  });
  worldsScene.refresh({
    edition: state.edition, availableWorlds, loreDestinations, cinematic: state.cinematic,
    showEverdrifter: huntAvailable(state.edition, state.expansion),
  });
}

document.querySelector('#cosmic-forces-toggle').addEventListener('click', () => {
  refreshWorlds();
  worldsScene.openCosmology();
});

function departForWorlds() {
  if (globeElement.dataset.texture !== 'game' || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  worldsElement.hidden = false;
  refreshWorlds();
  const handoff = prepareWorldHandoff(atlasRoute());
  const complete = () => {
    if (worldHandoff !== handoff) return;
    clearWorldHandoff(true);
    readPath(true);
  };
  Promise.resolve(worldsScene.ready()).then(() => {
    if (worldHandoff !== handoff) return;
    const marker = worldMarker();
    if (!marker) return complete();
    const id = sphericalWorld();
    const pose = id === marker.id ? worldsScene.pose(id) : null;
    const spherical = globe.departWorld(pose, complete);
    stageWorldHandoff(handoff, marker, 'closing', spherical);
    if (!spherical) handoff.animation.finished.then(complete).catch(() => {});
  });
  return true;
}

function renderPage(reset = false, cinematicCut = false) {
  share.refresh();
  const fromWorlds = mapShell.dataset.worlds === 'true' && !state.worlds;
  const skywall = state.catalog.regionById.get(state.region)?.world === 'skywall';
  const marker = fromWorlds && !state.cinematic && !cinematicCut && !matchMedia('(prefers-reduced-motion: reduce)').matches ? worldMarker() : null;
  renderContext();
  locationLoreDialog.update(socialDestination(shareHash()));
  if (!state.cinematic) recordAtlasView(atlasUrl(shareHash()), document.title);
  renderPlaceLore();
  updateSoundtrack(!state.cinematic && !audioTours.isPlaying && state.edition === 'forever' && state.region === 'eastern-kingdoms');
  renderDirectory();
  renderDetail();
  renderLegend();
  worldsElement.hidden = !state.worlds && !marker;
  globeElement.hidden = state.worlds;
  if (marker) {
    prepareWorldHandoff(atlasRoute());
    globeElement.dataset.handoff = 'preparing';
  }
  mapShell.dataset.worlds = state.worlds;
  celestialSightings.showFleet(huntAvailable(state.edition, state.expansion) && !state.worlds && !state.region && !state.cinematic);
  renderLabels();
  document.querySelector('.map-tools').hidden = state.worlds;
  renderPlacementTools();
  capitalToggle.hidden = !state.zone;
  capitalToggle.setAttribute('aria-pressed', state.capitals);
  for (const key of ['faction', 'routes', 'flights']) {
    document.querySelector(`#${key}-toggle`).hidden = state.edition === 'retail' || skywall && key !== 'routes';
  }
  mapControls.hidden = state.worlds;
  document.querySelector('[data-tab="travel"]').hidden = state.edition !== 'forever';
  document.querySelector('[data-tab="places"]').setAttribute('aria-pressed', state.tab === 'places');
  document.querySelector('[data-tab="travel"]').setAttribute('aria-pressed', state.tab === 'travel');
  document.querySelector('.globe-inset').hidden = state.edition !== 'forever' || Boolean(state.region);
  const ready = updateMap(reset, fromWorlds, marker, cinematicCut);
  if (reset && huntAvailable(state.edition, state.expansion) && state.region && !state.zone && !state.city && !state.cinematic) {
    celestialSightings.arrive(state.region, globeElement);
  }
  return ready;
}

function updateMap(reset = false, fromWorlds = false, marker, cinematicCut = false) {
  if (state.worlds) {
    refreshWorlds();
    return worldsScene.ready();
  }
  const ready = globe.refresh();
  if (!reset) return;
  const region = state.catalog.regionById.get(state.region);
  const place = currentPlace();
  const { point, scale } = region ? focusFor(region, place) : { point: null, scale: 1 };
  const keepDetail = Boolean(!state.cinematic && state.zone && state.zone !== 'isle-of-dorn' && !state.city && !place?.chartInset);
  if (!marker) {
    globe.focus(point, scale, fromWorlds, keepDetail, null, undefined, cinematicCut);
    return ready;
  }
  const handoff = worldHandoff;
  const complete = () => { if (worldHandoff === handoff) clearWorldHandoff(); };
  Promise.resolve(ready).then(() => requestAnimationFrame(() => {
    if (worldHandoff !== handoff) return;
    const id = sphericalWorld();
    const pose = id === marker.id ? worldsScene.pose(id) : null;
    stageWorldHandoff(handoff, marker, 'opening', Boolean(pose));
    globe.focus(point, scale, true, keepDetail, pose, complete, !pose);
    if (!pose) handoff.animation.finished.then(complete).catch(() => {});
  }));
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
  const region = retailPlacementPlace(retailCatalog, id);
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
  setMapStatus(state.layoutEditing ? 'Drag a coastline or island to move it. Select a handle and use the arrow keys to fine-tune. Use + and − to resize.' : '');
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
    selection.setAttribute('aria-label', 'Globe placement coordinates');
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

function activate(kind, id, trigger) {
  if (kind === 'sea-landmark' && id === telAbim.id) {
    currentDetail = telAbim;
    renderDetail();
    return;
  }
  if (kind === 'world' || kind === 'region' || kind === 'zone' || kind === 'city') {
    go(kind, id);
    if (id === 'the-vindicaar' && huntAvailable(state.edition, state.expansion) && !state.cinematic && state.zone === id) {
      celestialSightings.collect('vindicaar', trigger);
    }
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
  if (!hit) {
    if (event.target.closest('a[data-atlas-route]')) followAtlasLink(event);
    return;
  }
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  activate(hit.dataset.action, hit.dataset.id, hit);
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
    for (const button of document.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed', button === tab);
    directory.scrollTop = 0;
    renderDirectory();
  });
}

timeline.innerHTML = expansions.map((expansion, index) =>
  `<li class="era-stop${index === 0 ? ' era-stop--classic' : ''}">${timelineNode(expansion)}${index === 0 ?
    `<div class="era-fork" aria-label="Classic branch">${timelineNode(foreverExpansion)}</div>` : ''}</li>`,
).join('');
function cinematicShots(expansion, first) {
  const edition = expansion.edition || 'retail';
  return tourStops(editions[edition], expansion, (kind, id) => pathFor(kind, id, edition, expansion),
    (id, place) => placeLore(id, place).lead || place?.subtitle || '', first);
}

function waitForCinematicMap(loading, signal, timeoutMs = 13000) {
  return new Promise(resolve => {
    let frame;
    let settled = false;
    const timeout = setTimeout(() => finish(false), timeoutMs);
    function finish(ready) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      signal.removeEventListener('abort', abort);
      resolve(ready);
    }
    function abort() { finish(false); }
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(loading).then(() => {
      if (settled) return;
      // The renderers install artwork before the animation frame that paints it.
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => finish(true)); });
    }, () => finish(false));
  });
}

const tourControls = document.querySelector('#cinematic-controls');
const cinematicTitle = document.querySelector('#cinematic-title');
const tourCaption = document.querySelector('#cinematic-caption');
const tourChapter = document.querySelector('#cinematic-chapter');
const tourTransition = document.querySelector('.tour-fade');
const fadeDuration = 500;
const tourEras = document.querySelector('#cinematic-eras');
let cinematicOrigin;
let hasTourFrame;
let tourFade;

function showTourEras(open) {
  workspace.toggleAttribute('data-tour-eras', open);
  tourEras.setAttribute('aria-expanded', open);
}
tourEras.addEventListener('click', () => showTourEras(!workspace.hasAttribute('data-tour-eras')));

async function fadeTourFrame(opacity) {
  const fade = tourFade = tourTransition.animate({ opacity },
    { duration: fadeDuration, easing: 'ease-in-out', fill: 'forwards' });
  await fade.finished.catch(() => {});
  if (tourFade !== fade) return;
  tourTransition.style.opacity = opacity;
  tourFade = undefined;
  fade.cancel();
}

function stopTourDrift() {
  globe.stopCinematicDrift();
  worldsScene.stopCinematicDrift();
}

const cinematic = createCinematicMode({
  shell: workspace,
  controls: tourControls,
  onStart() {
    audioTours.stop();
    cinematicOrigin = { hash: atlasRoute(), view: globe.captureView(), worldsView: worldsScene.captureView(),
      directoryTop: directory.scrollTop, lore: !lorePanel.hidden, tab: state.tab };
    if (worldHandoff) clearWorldHandoff();
    state.cinematic = true;
    share.close();
    state.layoutEditing = false;
    mapShell.inert = true;
    hasTourFrame = false;
    cinematicTitle.textContent = '';
    tourChapter.textContent = '';
    tourCaption.textContent = '';
  },
  onPause(paused) {
    globe.pauseCinematic(paused);
    worldsScene.pauseCinematic(paused);
  },
  onStop(explore) {
    const origin = cinematicOrigin;
    cinematicOrigin = undefined;
    tourFade?.cancel();
    tourFade = undefined;
    tourTransition.style.opacity = '';
    stopTourDrift();
    showTourEras(false);
    state.cinematic = false;
    mapShell.inert = false;
    if (explore) {
      const view = globe.captureView();
      if (atlasRoute() !== explore.path) history.pushState({ atlasRoute: explore.path }, '', atlasUrl(explore.path, location.search));
      readPath(true, atlasRoute(), true);
      globe.restoreView(view);
      focusPlaceLore();
    } else {
      readPath(true, atlasRoute(), true);
      if (atlasRoute() === origin.hash) {
        globe.restoreView(origin.view);
        worldsScene.restoreView(origin.worldsView);
        state.tab = origin.tab;
        renderDirectory();
        directory.scrollTop = origin.directoryTop;
        setPlaceLore(origin.lore, false);
      }
    }
  },
  async playShot(shot, { index, count, reducedMotion, signal, shown, paused }) {
    if (tourFade) await tourFade.finished.catch(() => {});
    if (signal.aborted) return;
    if (!reducedMotion && hasTourFrame && tourTransition.style.opacity !== '1') {
      // Keep the outgoing renderer live until the scene is fully covered.
      await fadeTourFrame(1);
      if (signal.aborted) return;
    }
    stopTourDrift();
    if (shot.kind === 'worlds') worldsScene.frameCinematic(shot.skyAngle);
    const loading = readPath(true, shot.path, true);
    const ready = await waitForCinematicMap(loading, signal);
    if (signal.aborted) return;
    if (ready && shot.kind === 'zone' && tourTransition.style.opacity === '1') {
      const detail = globe.cinematicDetail();
      if (detail) await waitForCinematicMap(detail, signal, 1000);
      if (signal.aborted) return;
    }
    tourChapter.textContent = `${state.expansion.name} · ${index + 1} of ${count}`;
    cinematicTitle.textContent = shot.name;
    tourCaption.textContent = shot.caption;
    if (ready && !reducedMotion) {
      const duration = shot.duration + 2 * fadeDuration + 100;
      if (state.worlds) worldsScene.cinematicDrift(shot, duration, paused());
      else globe.cinematicDrift(shot, duration, paused());
    }
    hasTourFrame = true;
    if (tourTransition.style.opacity === '1') await fadeTourFrame(0);
    if (!signal.aborted) shown();
  },
});
document.querySelector('#cinematic-open').addEventListener('click', () =>
  cinematic.start(cinematicShots(state.expansion, currentPlace()?.id || (state.worlds ? 'worlds' : 'azeroth'))));

function followAtlasLink(event) {
  const link = event.target.closest('a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (cinematic.active && link.dataset.era) {
    showTourEras(false);
    cinematic.select(cinematicShots(expansionById.get(link.dataset.era)));
    tourEras.focus({ preventScroll: true });
  }
  else followPath(link.dataset.atlasRoute || '');
}
timeline.addEventListener('click', followAtlasLink);
document.querySelector('#breadcrumbs').addEventListener('click', followAtlasLink);
locationLoreElement.addEventListener('click', event => {
  if (event.target.closest('a[data-atlas-route]')) followAtlasLink(event);
});
timelineScroll.addEventListener('scroll', updateTimelineControls, { passive: true });
new ResizeObserver(updateTimelineControls).observe(timelineScroll);
earlierEras.addEventListener('click', () => moveTimeline(-1));
laterEras.addEventListener('click', () => moveTimeline(1));
for (const link of homeLinks) link.addEventListener('click', followAtlasLink);
document.querySelector('#zoom-in').addEventListener('click', () => globe.zoom(1.22));
document.querySelector('#zoom-out').addEventListener('click', () => globe.zoom(.82));
document.querySelector('#reset').addEventListener('click', () => updateMap(true));
indexOpen.addEventListener('click', () => setIndex(true, true));
indexClose.addEventListener('click', () => setIndex(false, true));
mobileDirectory.addEventListener('click', () => {
  closeAtlasOverflow();
  setIndex(true, true);
});
atlasOverflow.addEventListener('click', event => {
  if (event.target.closest('[aria-haspopup="dialog"]')) closeAtlasOverflow();
}, { capture: true });
indexOverlay.addEventListener('change', () => {
  if (atlasOverflow.matches(':popover-open')) atlasOverflow.hidePopover();
  setIndex(!indexOverlay.matches, index.contains(document.activeElement));
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && indexOverlay.matches && !index.hidden) setIndex(false, index.contains(document.activeElement));
});
function readBrowserHistory() {
  if (cinematic.active) cinematic.stop();
  else readPath();
}
setIndex(!indexOverlay.matches);
window.addEventListener('popstate', readBrowserHistory);
readPath();
