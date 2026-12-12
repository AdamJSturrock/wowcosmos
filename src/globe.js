import { getLocale, tr } from './i18n.js';
import { isMurlocMode, murlocize, subscribeMurlocMode } from './murloc-mode.js';
import { projectSwordAnchor, silithusSwordSite } from './silithus-sword.js';
import { active3DLandmarksForState, landmarkChartPoint } from './world-landmarks.js';
import { active3DBossesForState, WORLD_BOSS_ROAMER_BY_ID, worldBossOverlay } from './world-bosses-map.js';
import { launchEvent3DMonuments } from './launch-events.js';
import { activeLaunchEventVfx } from './launch-event-vfx.js';
import { monumentFrameOnPose, monumentFrameOnSphere, projectMonumentHit } from './world-landmark-gl.js';
import { historicalTeldrassilId, teldrassilFireSite } from './retail-teldrassil.js';
import { clipRealmArtwork, realmOutline } from './realm-artwork.js';
import { createElementalChartEffect } from './elemental-preview-effects.js';
import { shadowlandsOverview } from './shadowlands-atlas.js';
import { firelandsOverview } from './firelands-atlas.js';
import { availableAtExpansion } from './expansion-timeline.js';
import { constrainRetailMove, editableRetailPlaces, retailPlacementPlace } from './retail-layout-editor.js';
import { escape } from './cartography.js';
import { cinematicScaleBand } from './cinematic-tour.js';
import { drawPaintedOverlays } from './globe-overlays.js';
import { createGatheringCanvasRenderer, getCachedPoiShard, getCachedQuestShard, getIconAtlasVersion, isGatheringActive, onGatheringAssetChange, shardForState } from './gathering.js';
import { getCachedTerrainGrid } from './terrain-router.js';
import { characterJourneyStandaloneOverlay, sliceJourneyCurve } from './character-journey.js';
import { illustratedRegionAt, loadGameMap, loadPaintedGlobe, whirlpoolWorld } from './game-maps.js';
import { centeredView, initialView, normalizeYaw, projectSphere, textureBounds, worldXNear, unprojectSphere, chartAxisRatio, visiblePath } from './sphere.js';
import { CASC_REGION_ART_SUBRECTS, DEFAULT_3D_TILT_RAD, MAX_TILT_RAD, calibrateCascRegionRect, computeElevationScale, effectiveTiltForScale, loadRegionMinimapImage, projectTiltedPoint, rankCameraRegions, unprojectTiltedPoint } from './terrain-3d.js';
import { CASC_WORLD_REGIONS, resolveGlobeUvToCascWorld } from './streetview-world-coords.js';
import { azerothOrbitalCloudMix, createSpherePreviewRenderer, createSurface, retailFogBand, retailFogVisible } from './sphere-surface.js';
import { surfaceCapital } from './capital-layout.js';
import { capitalMaskBounds, capitalMaskRings } from './capital-masks.js';
import { argusFocus, createArgusSurface, createCrustPreviewRenderer, createPlanarCrust, crustWorlds, outlandPose } from './argus-surface.js';
import { createArgusFormation } from './argus-formation.js';
import { huntAvailable, sightingRegionAnchor } from './celestial-sightings.js';
import { createSightingMarkers } from './celestial-sightings-markers.js';
import { createLegionInvasionPicker } from './legion-invasions.js';
import { maskRegion } from './region-mask.js';
import { clipRetailContinent, retailSurfaceRegions } from './retail-continent-coasts.js';
import { overviewTitleRepair, retailDetailReveal, retailOverviewPaint, retailRegionOverview } from './retail-overview.js';
import { clipDraenorArtwork, draenorOceanTint } from './draenor-layout.js';
import { clipNazjatarArtwork } from './nazjatar-layout.js';
import { isleOfDornOverview, clipIsleOfDorn, clipIsleOfDornDetail, clipKhazDepth, clipSirenIsleDetail, dornCutawayReveal, isDornSurface, isSirenIsleSurface, khazDepthZones, khazDetailReveal, sirenIsleSurfaceBounds } from './retail-dorn-surface.js';
import { containsMaelstromRift, goblinSurfaceLayers, isMaelstromSurface, maelstromDetailLayers, maelstromHallLayer, maelstromZoom } from './retail-maelstrom.js';
import { clipVashjirArtwork } from './vashjir-layout.js';
import { applyContinentTitleRepair, continentTitleRepair } from './map-lettering.js';
import { shorelineOutline } from './shoreline-outline.js';
import { paintedOcean } from './ocean-texture.js';
import { composeZoneMosaics, nearbyZones, paintCityOverlay, zoneMosaic, zoneMosaicAsync } from './zone-mosaic.js';
import { zoneLevelRange } from './zone-levels.js';
import { coversNativeViewport, loadNativeDetail, nativeCoverage, nativeDetailDensity, nativeDetailReveal, nativePatchDensity, nativeViewport } from './retail-native-detail.js';
import { nativeCoastRings } from './retail-native-coasts.js';
import { softenOffworldChart } from './offworld-chart.js';
import { constrainFlatFocus, createFlatMap, flatMapDensity, flatMapExtent, projectFlat, unprojectFlat } from './flat-map.js';
import { clipMapFragments } from './worlds-fragments.js';
import { prepareMidnightChart } from './midnight-offworld.js';
import { ancientBough, portalDestination, portalLinksFor } from './world-portals.js';
import { activeInstanceChart, bossesForFloor, hubVisibleMembers, instanceFloorFor } from './instances.js';
import { emeraldDreamEcho, paintEmeraldDreamEcho } from './emerald-dream.js';
import { drawSeaIllustrations, indexSeaLand, placeSeaDecorations } from './sea-illustrations.js';
import { telAbim, wanderingIsle, wanderingIslePose, wanderingIsleRoute } from './azeroth-islands.js';
import { createUnknownNetherBodies } from './nether-worlds.js';
import { drawWorldsSky } from './worlds-sky.js';
import { clipDragonIslesSurface, clipZaralekCavern, isZaralekSurface, zaralekCavern, zaralekCutawayReveal, zaralekEntrance } from './dragon-isles-layout.js';
import { displayMapRegion, focusFor, regionAnchor } from './editions.js';
import { chartPoint, chartRect, worldChart, composeChart, composeRetailWorld, localZoneChart, regionChart, retailVortex, retailVortexTexture, targetPath, zoneAt } from './map-projection.js';

const isAzeroth = region => (!region.world || region.world === 'azeroth') && !region.mapParent;
const hasRetailFog = region => !region || isAzeroth(region) && !region.diagram && !region.standaloneChart;
const inside = (x, y, [left, top, width, height]) =>
  x >= left && x <= left + width && y >= top && y <= top + height;
const chartLight = [-.48, .62, .76];
const cameraCenter = (width, height) => [width * .5, height * (width < 580 ? .46 : .49)];
const cameraRadius = (width, height) => Math.min(width * .49, height * .463);
const mixVector = (start, end, time) => start.map((value, i) => value + (end[i] - value) * time);

const artworkAlphaGrids = new WeakMap();

function artworkAlphaGrid(image) {
  let grid = artworkAlphaGrids.get(image);
  if (grid) return grid;
  const srcW = image.width || image.naturalWidth;
  const srcH = image.height || image.naturalHeight;
  if (!srcW || !srcH) return null;
  const scale = Math.min(1, 256 / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const sample = document.createElement('canvas');
  sample.width = w;
  sample.height = h;
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
  grid = { w, h, alpha };
  artworkAlphaGrids.set(image, grid);
  return grid;
}

function artworkContains(layer, point) {
  if (!layer) return false;
  const [left, top, width, height] = layer.rect;
  const worldX = worldXNear(point[0], left + width / 2);
  if (!inside(worldX, point[1], layer.rect)) return false;
  const grid = artworkAlphaGrid(layer.image);
  if (!grid) return false;
  const x = Math.max(0, Math.min(grid.w - 1, Math.floor((worldX - left) / width * grid.w)));
  const y = Math.max(0, Math.min(grid.h - 1, Math.floor((point[1] - top) / height * grid.h)));
  return grid.alpha[y * grid.w + x] > 160;
}

function registerLayer(layer, rect) {
  const [left, top, width, height] = rect;
  const [x, y, w, h] = layer.rect;
  if (left === x && top === y && width === w && height === h) return layer;
  return { ...layer, rect, shoreline: layer.shoreline?.map(ring => ring.map(([u, v]) =>
    [left + (u - x) * width / w, top + (v - y) * height / h])) };
}

function seaLayout(regions, historical, islands) {
  const shorePoints = id => (regions.get(id)?.shoreline || []).flat();
  const kalimdor = shorePoints('kalimdor');
  if (!kalimdor.length) return {};
  const [vortexX, vortexY] = historical ? whirlpoolWorld : retailVortex;
  const greatSeaArc = [-60, -105, 135, 165].flatMap(offset => {
    const y = vortexY + offset;
    const line = kalimdor.filter(([, coastY]) => coastY >= y - 47 && coastY <= y + 32);
    const east = Math.max(...(line.length ? line : kalimdor).map(([x]) => x));
    const start = worldXNear(east, vortexX) + 20;
    const end = vortexX - 75;
    if (end - start < 65) return [];
    if (islands.some(({ rect: [x, top, w, h] }) =>
      x < end + 15 && x + w > start - 15 && top < y + 32 && top + h > y - 47)) return [];
    return [[start, y, end]];
  })[0] || null;
  const eastern = [...shorePoints('eastern-kingdoms'), ...shorePoints('quelthalas')];
  if (!eastern.length) return { greatSeaArc };
  const west = Math.min(...kalimdor.map(([x]) => x));
  const east = Math.max(...eastern.map(([x]) => x));
  const gap = west + textureBounds[2] - east;
  return {
    greatSeaArc,
    fogBand: retailFogBand(east, west, gap),
    veiledBand: retailFogBand(east + gap * .51, west, gap * .49),
    forbiddingBand: retailFogBand(east, east + gap * .49, gap * .49),
  };
}

const globeUi = {
  fr: {
    'Estimated location': 'Emplacement estimé',
    'Enter Deepholm': 'Entrer au Tréfonds',
    'The Veiled Sea': 'La Mer Voilée',
    'The Great Sea': 'La Grande Mer',
    'The Forbidding Sea': 'La Mer Interdite',
    'The published zone artwork could not be loaded.': 'Impossible de charger la carte officielle de la zone.',
    'The published region artwork could not be loaded.': 'Impossible de charger la carte officielle de la région.',
    'The world artwork could not be loaded.': 'Impossible de charger la carte du monde.',
    move: name => `Déplacer ${name}`,
  },
  es: {
    'Estimated location': 'Ubicación estimada',
    'Enter Deepholm': 'Entrar en Infralar',
    'The Veiled Sea': 'El Mar Velado',
    'The Great Sea': 'El Mare Magnum',
    'The Forbidding Sea': 'El Mar Adusto',
    'The published zone artwork could not be loaded.': 'No se pudo cargar el mapa publicado de la zona.',
    'The published region artwork could not be loaded.': 'No se pudo cargar el mapa publicado de la región.',
    'The world artwork could not be loaded.': 'No se pudo cargar el arte del mundo.',
    move: name => `Mover ${name}`,
  },
  de: {
    'Estimated location': 'Geschätzte Position',
    'Enter Deepholm': 'Tiefenheim betreten',
    'The Veiled Sea': 'Das Verhüllte Meer',
    'The Great Sea': 'Das Große Meer',
    'The Forbidding Sea': 'Das Verbotene Meer',
    'The published zone artwork could not be loaded.': 'Die veröffentlichte Gebietskarte konnte nicht geladen werden.',
    'The published region artwork could not be loaded.': 'Die veröffentlichte Regionskarte konnte nicht geladen werden.',
    'The world artwork could not be loaded.': 'Die Weltkarte konnte nicht geladen werden.',
    move: name => `${name} verschieben`,
  },
  it: {
    'Estimated location': 'Posizione stimata',
    'Enter Deepholm': 'Entra a Rocciafonda',
    'The Veiled Sea': 'Il Mare Velato',
    'The Great Sea': 'Il Grande Mare',
    'The Forbidding Sea': 'Il Mare Proibito',
    'The published zone artwork could not be loaded.': 'Impossibile caricare la mappa pubblicata della zona.',
    'The published region artwork could not be loaded.': 'Impossibile caricare la mappa pubblicata della regione.',
    'The world artwork could not be loaded.': 'Impossibile caricare la mappa del mondo.',
    move: name => `Sposta ${name}`,
  },
};

function label(text, locale = getLocale()) {
  if (!text) return text;
  let resolved = text;
  if (locale && locale !== 'en') {
    const translated = tr(text, locale);
    resolved = translated !== text ? translated : (globeUi[locale]?.[text] || text);
  }
  return isMurlocMode() ? murlocize(resolved) : resolved;
}

function moveLabel(name, locale = getLocale()) {
  return locale && locale !== 'en' && globeUi[locale]?.move ? globeUi[locale].move(name) : `Move ${name}`;
}

function splitInscription(text, labelX) {
  const words = text.split(' ');
  if (words.length < 2) return escape(text);
  const mid = Math.ceil(words.length / 2);
  const first = escape(words.slice(0, mid).join(' '));
  const second = escape(words.slice(mid).join(' '));
  return `<tspan x="${labelX}" dy="-.55em">${first}</tspan><tspan x="${labelX}" dy="1.12em">${second}</tspan>`;
}

const continentLabelAnchors = {
  kalimdor: [.50, .51],
  'eastern-kingdoms': [.50, .52],
};
const majorMapLabels = new Set(['kalimdor', 'eastern-kingdoms', 'northrend', 'pandaria',
  'broken-isles', 'kul-tiras', 'zandalar', 'dragon-isles']);
const maelstromIslands = new Set(['kezan', 'the-lost-isles']);
const maelstromLabelOffset = 27;

function resolveZoneLevel(state, zoneId, zone = null) {
  if (!state?.zoneLevels || state.labels === false) return null;
  if (zone?.kind === 'capital') return null;
  return zoneLevelRange(zoneId, state.edition, state.expansion);
}

function marker(kind, id, rawLabel, x, y, path, active = false, coast, showLabel = false, inscription = false, labelOffset = 0, levelText = null) {
  const locale = getLocale();
  const translated = label(rawLabel, locale);
  const text = escape(translated);
  const width = Math.max(44, translated.length * (kind === 'region' ? 6.2 : 5.5) + 17);
  const labelX = x.toFixed(1);
  const labelText = id === 'eastern-kingdoms' && inscription
    ? splitInscription(translated, labelX)
    : text;
  const mapText = inscription ? `<text class="atlas-map-label ${inscription === 'major' ? 'atlas-continent-label' : 'atlas-place-label'}" x="${labelX}" y="${(y + 5 + labelOffset).toFixed(1)}">${labelText}</text>` :
    `<g class="globe-label" transform="translate(${x.toFixed(1)},${(y + (showLabel ? 17 : 0)).toFixed(1)})">
      <rect x="${-width / 2}" y="-11" width="${width}" height="22" rx="6"/>
      <text y="3.6">${text}</text>
    </g>`;
  const levelMarkup = levelText
    ? `<text class="zone-level-label${inscription ? ' zone-level-label--inscription' : ''}" x="${labelX}" y="${(y + (inscription ? 18 + labelOffset : (showLabel ? 36 : 16))).toFixed(1)}">Lvl ${escape(levelText)}</text>`
    : '';
  return `<g class="map-target globe-${kind}${active ? ' active-zone' : ''}${showLabel ? ' labeled-zone' : ''}" data-action="${kind}" data-id="${escape(id)}" role="button" tabindex="0" aria-label="${text}">
    ${path ? `<path class="zone-hit" d="${path}" ${coast ? `clip-path="url(#${coast})"` : ''}/>` : ''}
    ${kind === 'zone' || showLabel ? `${inscription ? '' : `<circle class="zone-dot" r="3.7" cx="${x}" cy="${y}"/>`}<circle class="zone-target-dot" r="11" cx="${x}" cy="${y}"/>` : ''}
    ${kind === 'region' && !showLabel ? `<circle class="region-label-pin${inscription ? ' atlas-continent-pin' : ''}" cx="${x}" cy="${y}" r="5"/><circle class="region-pin-hit" cx="${x}" cy="${y}" r="17"/>` : ''}
    ${mapText}
    ${levelMarkup}
  </g>`;
}

function placedWanderingAnchor(catalog, anchor) {
  const [x, y] = catalog.placement?.[wanderingIsle.id]?.offset || [0, 0];
  return [anchor[0] + x / worldChart[2], anchor[1] + y / worldChart[3]];
}

function islandProjection(island, anchor, project, width, height, layout, heading) {
  const [wx, wy] = chartPoint(worldChart, ...anchor);
  const [x, y, depth] = project(wx, wy);
  const visible = depth >= .21 && x >= 20 && x <= width - 20 && y >= 22 && y <= height - 30;
  const turtle = island.id === wanderingIsle.id;
  const scale = (layout === 'cartographic' ? 1 : island.loreSurfaceScale || 1) * (island.placementScale || 1);
  const span = (turtle ? 44 : 34) * scale;
  const aspect = island.chartSize ? island.chartSize[0] / island.chartSize[1] : 1.5;
  const angle = heading ? Math.atan2(-heading[1] * worldChart[3], -heading[0] * worldChart[2] * chartAxisRatio) : 0;
  const east = Math.cos(angle), south = Math.sin(angle);
  const [rx, ry] = project(wx + span * east / chartAxisRatio, wy + span * south);
  const [bx, by] = project(wx - span * south / (aspect * chartAxisRatio), wy + span * east / aspect);
  const a = rx - x, b = ry - y, c = bx - x, d = by - y;
  const matrix = [a, b, c, d, x - (a + c) / 2, y - (b + d) / 2].map(value => value.toFixed(2)).join(' ');
  return { visible, art: `matrix(${matrix})`, pin: `translate(${x.toFixed(1)} ${y.toFixed(1)})` };
}

function seaIslandMarker(island, project, width, height, scale, layout, edit, keepHidden = false, satelliteMode = false, levelText = null) {
  if (satelliteMode && !edit && island.id === wanderingIsle.id) return '';
  const anchor = edit?.anchor || (layout === 'cartographic' ? island.cartographicAnchor || island.anchor : island.anchor);
  if (!anchor) return '';
  const position = islandProjection(island, anchor, project, width, height, layout, edit?.heading);
  if (!position.visible && !keepHidden && (edit || island.id !== wanderingIsle.id)) return '';
  const translated = label(island.name);
  const name = escape(translated);
  const isNote = island.id === telAbim.id;
  let art = '';
  if (!satelliteMode && (island.shore || island.coast) && (edit || scale > 1.16)) {
    const [artWidth, artHeight] = island.chartSize;
    const outline = island.coast
      ? `<path d="${island.coast}" clip-rule="evenodd" transform="scale(${1 / artWidth} ${1 / artHeight})"/>`
      : [island.shore, ...(island.islets || [])].map(ring => `<polygon points="${ring.map(point => point.join(',')).join(' ')}"/>`).join('');
    if (island.id === 'nazjatar') {
      art = `<g aria-hidden="true" data-island-art transform="${position.art}">
        <defs>
          <filter id="blur-${island.id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.022"/></filter>
          <mask id="shore-${island.id}" maskContentUnits="objectBoundingBox">
            <g fill="#fff" stroke="#fff" stroke-width="0.032" stroke-linejoin="round" opacity="0.82" filter="url(#blur-${island.id})">${outline}</g>
            <g fill="#fff">${outline}</g>
          </mask>
        </defs>
        <image href="${island.image}" x="0" y="0" width="1" height="1" mask="url(#shore-${island.id})" preserveAspectRatio="none"/>
      </g>`;
    } else {
      art = `<g aria-hidden="true" data-island-art transform="${position.art}">
        <defs><clipPath id="shore-${island.id}">${outline}</clipPath></defs>
        <image href="${island.image}" x="0" y="0" width="1" height="1" clip-path="url(#shore-${island.id})" preserveAspectRatio="none"/>
      </g>`;
    }
  }
  const handle = edit
    ? `class="layout-handle sea-island-marker" data-layout-region="${island.id}"${edit.dragging ? ' data-dragging' : ''}`
    : `class="map-target sea-island-marker" data-action="${isNote ? 'sea-landmark' : 'region'}" data-id="${island.id}"`;
  const aria = edit ? escape(moveLabel(translated)) : name;
  return `<g ${handle}
    role="button" tabindex="0" aria-label="${aria}"${position.visible ? '' : ' display="none"'}><title>${name}${island.approximate ? ` · ${escape(label('Estimated location'))}` : ''}</title>${art}
    <g data-island-pin transform="${position.pin}">
      <circle class="sea-island-hit" r="12"/><path class="sea-island-point" d="M0 -4 4 0 0 4 -4 0Z"/>
      <text class="sea-island-name" y="19">${name}</text>
      ${!edit && levelText ? `<text class="zone-level-label zone-level-label--sea" y="31">Lvl ${escape(levelText)}</text>` : ''}
    </g></g>`;
}

function artOverlay(state, project, width, height, scale, coastClips, detailed, nativeTiles, satelliteMode = false) {
  const { catalog } = state;
  const selected = catalog.regionById.get(state.region);
  const khaz = catalog.regionById.get('khaz-algar');
  const route = !satelliteMode && selected?.id === wanderingIsle.id
    ? visiblePath(wanderingIsleRoute(catalog.layout).map(anchor => chartPoint(worldChart, ...placedWanderingAnchor(catalog, anchor))), project) : '';
  const routeInk = route ? `<path class="wandering-isle-route" d="${route}"/>` : '';
  if (selected?.id === emeraldDreamEcho.id) {
    const isles = catalog.regionById.get('dragon-isles');
    const [x, y, depth] = project(...chartPoint(regionChart(isles), ...ancientBough.realmAnchor));
    if (depth < .13 || x < 35 || x > width - 35 || y < 42 || y > height - 45) return '';
    return marker('region', ancientBough.destination, 'Ancient Bough', x, y, '', false, undefined, false, 'place');
  }
  if (selected?.standaloneChart && (!selected.seaIsland || !selected.anchor)) {
    if (selected.id === 'deepholm') {
      const [x, y] = project(...chartPoint(regionChart(selected), .495, .55));
      return marker('zone', 'the-maelstrom-rift', 'Return to the Maelstrom', x, y, '', false, undefined, false, 'place') +
        portalOverlay(state, selected, project, width, height);
    }
    return state.zone ? '' : regionOverlay(state, selected, project, width, height) +
      portalOverlay(state, selected, project, width, height) +
      bossOverlay(state, selected, project, width, height);
  }
  const regionMarker = region => {
    if (region.seaIsland) return seaIslandMarker(region, project, width, height, scale, catalog.layout, undefined, false, satelliteMode, scale > 1.16 ? resolveZoneLevel(state, region.id) : null);
    if (region.reveal && region.id !== 'vashjir') return '';
    const annotation = continentLabelAnchors[region.id];
    const anchor = annotation ? chartPoint(regionChart(region), ...annotation) : regionAnchor(state.edition, region);
    const [x, y, depth] = project(...anchor);
    if (depth < .21 || x < 35 || x > width - 35 || y < 42 || y > height - 45) return '';
    const parent = region.surfaceParent && catalog.regionById.get(region.surfaceParent);
    const path = parent && region.surfaceOutline ? targetPath(region.surfaceOutline.map(ring =>
      ring.map(point => chartPoint(regionChart(parent), ...point))), project) : '';
    return marker(region.surface ? 'zone' : 'region', region.surface ? 'isle-of-dorn' : region.id,
      region.name, x, y + (region.surface ? 13 : 0), path, false, undefined, false,
      majorMapLabels.has(region.id) ? 'major' : 'place', region.id === 'the-maelstrom' ? maelstromLabelOffset : 0);
  };
  const onWorldMap = (!selected || isAzeroth(selected) && !selected.diagram);
  const maelstrom = catalog.regionById.get('the-maelstrom');
  const goblinLabels = state.edition === 'retail' && onWorldMap && selected !== maelstrom &&
    scale < maelstromZoom && availableAtExpansion(state.expansion, 'the-maelstrom') ? [...maelstromIslands].map(id => {
      const place = catalog.zoneById.get(id);
      const [x, y, depth] = project(...chartPoint(localZoneChart(maelstrom, place), .5, .5));
      return depth > .21 && x > 45 && x < width - 45 && y > 42 && y < height - 45
        ? marker('zone', id, place.name, x, y + 15, '', false, undefined, false, 'place', 0, resolveZoneLevel(state, id, place)) : '';
    }).join('') : '';
  const southSeasLandmark = state.edition === 'retail' && onWorldMap
    ? seaIslandMarker(catalog.telAbim || telAbim, project, width, height, scale, catalog.layout, undefined, false, satelliteMode) : '';
  if (onWorldMap && scale < 1.23) {
    return catalog.regions.filter(region => isAzeroth(region) && availableAtExpansion(state.expansion, region.id)).map(regionMarker).join('') + goblinLabels + southSeasLandmark;
  }
  const visibleRegions = selected && (!isAzeroth(selected) || selected.diagram) ? [selected] :
    catalog.regions.filter(region => isAzeroth(region) && availableAtExpansion(state.expansion, region.id));
  const dorn = khaz && (!selected || selected.id === khaz.id)
    ? project(...chartPoint(worldChart, ...khaz.surface.anchor)) : [];
  const island = dorn[2] > .21 && dorn[0] > 35 && dorn[0] < width - 35 && dorn[1] > 42 && dorn[1] < height - 45
    ? marker('zone', 'isle-of-dorn', selected === khaz ? khaz.surface.name : khaz.name, dorn[0], dorn[1] + 13, '',
      state.zone === 'isle-of-dorn', undefined, false, 'place', 0,
      selected === khaz && state.zone !== 'isle-of-dorn' ? resolveZoneLevel(state, 'isle-of-dorn') : null) : '';
  const sirenZone = khaz && catalog.zoneById.get('siren-isle');
  const sirenPos = sirenZone && (!selected || selected.id === khaz.id) && availableAtExpansion(state.expansion, khaz.id)
    ? project(...chartPoint(localZoneChart(khaz, sirenZone), .5, .5)) : [];
  const sirenMarker = sirenPos[2] > .21 && sirenPos[0] > 35 && sirenPos[0] < width - 35 && sirenPos[1] > 42 && sirenPos[1] < height - 45
    ? marker('zone', 'siren-isle', sirenZone.name, sirenPos[0], sirenPos[1] + 13, '',
      state.zone === 'siren-isle', undefined, false, 'place', 0,
      state.zone !== 'siren-isle' ? resolveZoneLevel(state, 'siren-isle', sirenZone) : null) : '';
  return routeInk + island + sirenMarker + visibleRegions.map(region => {
    if (region.id === 'vashjir' && region !== selected && scale < 2.2) return regionMarker(region);
    if (region !== selected && region.reveal && scale < 2.2) return '';
    if (region.id === 'the-maelstrom' && region !== selected && scale < maelstromZoom) return regionMarker(region);
    if (region.seaIsland || region !== selected && (region.diagram || region.standaloneChart)) return regionMarker(region);
    return regionOverlay(state, region, project, width, height, coastClips, detailed, nativeTiles, scale);
  }).join('') + goblinLabels + southSeasLandmark + portalOverlay(state, selected, project, width, height) +
    riftPortalOverlay(state, selected, project, width, height);
}

function riftPortalOverlay(state, region, project, width, height) {
  if (state.zone !== 'the-maelstrom-rift' || !availableAtExpansion(state.expansion, 'deepholm')) return '';
  const rift = state.catalog.zoneById.get(state.zone);
  const [x, y, depth] = project(...chartPoint(regionChart(region), ...rift.anchor));
  if (depth < .12 || x < 0 || x > width || y < 0 || y > height) return '';
  return marker('region', 'deepholm', 'Enter Deepholm', x, y, '', false, undefined, false, 'place');
}

const swirlPaths = `
  <path class="instance-swirl-outer" d="M0 -6.6A6.6 6.6 0 1 1 -5.8 3.1A4.8 4.8 0 1 0 3.6 -3.9A3.1 3.1 0 1 1 -2.2 2.1"/>
  <path class="instance-swirl-inner" d="M0 6.6A6.6 6.6 0 1 1 5.8 -3.1A4.8 4.8 0 1 0 -3.6 3.9A3.1 3.1 0 1 1 2.2 -2.1"/>
  <circle class="instance-swirl-core" r="2.1"/>
`;

function instanceFilterAllows(filter, kind) {
  if (!filter || filter === 'all') return true;
  if (filter === 'off') return false;
  if (filter === 'raids') return kind === 'raid';
  if (filter === 'dungeons') return kind === 'dungeon';
  return true;
}

function portalOverlay(state, region, project, width, height) {
  if (!region) return '';
  const area = state.city || state.zone || region.id;
  const links = portalLinksFor(state, area);
  const filter = state.cinematic || state.audioTour?.tour ? 'off' : (state.instancesFilter || 'all');
  return links.filter(link => link.anchor || link.detailAnchor).map(link => {
    const { id, name, zone, anchor, detailAnchor, instanceKind, instanceHub, hubId } = link;
    if (instanceHub) {
      if (filter === 'off') return '';
      const members = hubVisibleMembers(state, hubId, filter, availableAtExpansion);
      if (!members.length) return '';
      const place = zone && state.catalog.zoneById.get(zone);
      const frame = place ? localZoneChart(region, place) : regionChart(region);
      const [x, y, depth] = detailAnchor ? project(...detailAnchor, true) : project(...chartPoint(frame, ...anchor));
      if (depth < .12 || x < 0 || x > width || y < 0 || y > height) return '';
      const text = escape(label(name));
      return `<g class="map-target instance-pin instance-pin--hub" data-action="instance-hub"
        data-id="${escape(hubId)}" role="button" tabindex="0" aria-label="${text} (${members.length})" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
        <title>${text} (${members.length})</title>
        <circle class="instance-pin-halo" r="16"/>
        <circle class="instance-pin-rim" r="12.5"/>
        <circle class="instance-pin-core" r="9.5"/>
        <path class="instance-hub-emblem" d="M0 -6.4 5.4 0 0 6.4 -5.4 0Z"/>
        <text class="instance-hub-count" y="3.3">${members.length}</text>
      </g>`;
    }
    const destination = portalDestination(state, link);
    if (link.destination && !destination) return '';
    const resolvedKind = instanceKind || destination?.instanceKind;
    if (resolvedKind && !instanceFilterAllows(filter, resolvedKind)) return '';
    const place = zone && state.catalog.zoneById.get(zone);
    const frame = place ? localZoneChart(region, place) : regionChart(region);
    const [x, y, depth] = detailAnchor ? project(...detailAnchor, true) : project(...chartPoint(frame, ...anchor));
    if (depth < .12 || x < 0 || x > width || y < 0 || y > height) return '';
    const text = escape(label(name));
    if (resolvedKind === 'dungeon' || resolvedKind === 'raid') {
      const isRaid = resolvedKind === 'raid';
      const r = isRaid ? 11.5 : 10;
      return `<g class="map-target instance-pin instance-pin--${resolvedKind}" data-action="${destination?.kind || 'region'}"
        data-id="${escape(destination?.id || id)}" role="button" tabindex="0" aria-label="${text}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
        <title>${text}</title>
        <circle class="instance-pin-halo" r="${r + 4}"/>
        <circle class="instance-pin-rim" r="${r}"/>
        <g class="instance-swirl" transform="scale(${isRaid ? '1.12' : '0.96'})">${swirlPaths}</g>
      </g>`;
    }
    return `<g class="map-target cave-entrance midnight-portal" data-action="${destination?.kind || 'portal'}"
      data-id="${destination?.id || id}" role="button" tabindex="0" aria-label="${text}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
      <title>${text}</title><circle r="10"/><path d="M0 -6 5 0 0 6 -5 0ZM0 -3 -2.5 0 0 3 2.5 0Z" fill-rule="evenodd"/>
      ${region.id === 'predacea' && destination ? `<text class="void-portal-label" y="29">${text}</text>` : ''}
    </g>`;
  }).join('');
}

function bossOverlay(state, chart, project, width, height, customBox) {
  if (!chart?.instanceBosses?.length) return '';
  const bosses = bossesForFloor(chart, state.instanceFloor);
  if (!bosses.length) return '';
  const parentRegion = chart.region && state.catalog.regionById.get(chart.region);
  const frame = customBox ? null : parentRegion && (parentRegion.id === 'firelands' || parentRegion.id === 'shadowlands')
    ? localZoneChart(parentRegion, chart) : regionChart(chart);
  return bosses.map(boss => {
    if (!Array.isArray(boss.pos) || boss.pos.length < 2) return '';
    let x;
    let y;
    let depth = 1;
    if (customBox) {
      x = customBox[0] + boss.pos[0] * customBox[2];
      y = customBox[1] + boss.pos[1] * customBox[3];
    } else {
      [x, y, depth] = project(...chartPoint(frame, boss.pos[0], boss.pos[1]));
    }
    if (depth < .12 || x < -10 || x > width + 10 || y < -10 || y > height + 10) return '';
    const bossName = escape(boss.names?.[getLocale()] || boss.name);
    const normFocus = s => (s || "").toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    const hasTourFocus = Boolean(state.audioTour?.tour && Array.isArray(state.tourBossFocus) && state.tourBossFocus.length);
    const focused = Array.isArray(state.tourBossFocus) && state.tourBossFocus.some(f => {
      const nf = normFocus(f);
      const nb = normFocus(boss.name);
      return nf && nb && (nb === nf || nb.includes(nf) || nf.includes(nb));
    });
    const muted = hasTourFocus && !focused;
    const located = state.locatedBossId != null && String(state.locatedBossId) === String(boss.id);
    const selected = state.selectedInstanceBossId != null && String(state.selectedInstanceBossId) === String(boss.id);
    const kindClass = (chart.instanceKind || chart.instanceBossKind) === 'raid' ? ' boss-pin--raid' : ' boss-pin--dungeon';
    return `<g class="map-target boss-pin${kindClass}${focused ? ' boss-pin--tour-focus' : ''}${muted ? ' boss-pin--tour-muted' : ''}${located ? ' boss-pin--located' : ''}${selected ? ' boss-pin--selected' : ''}" data-action="instance-boss" data-id="${escape(String(boss.id))}"
      data-boss-name="${bossName}" role="button" tabindex="0" aria-label="${bossName}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
      <title>${bossName}</title>
      ${located ? '<circle class="boss-pin-beacon" r="14"/>' : ''}
      <circle class="boss-pin-halo" r="16"/>
      <circle class="boss-pin-disc" r="10.5"/>
      <path class="boss-pin-skull" d="M0 -6.2c-3.2 0-5.4 2.1-5.4 4.8 0 1.7.9 3 2.1 3.7v1.8c0 .5.4.9.9.9h4.8c.5 0 .9-.4.9-.9V2.3c1.2-.7 2.1-2 2.1-3.7 0-2.7-2.2-4.8-5.4-4.8Zm-2.1 5.1a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Zm4.2 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5ZM-1.2 2.4h2.4v1.4h-2.4V2.4Z"/>
      <text class="boss-pin-label" y="22">${bossName}</text>
    </g>`;
  }).join('');
}

function regionOnScreen(frame, project, width, height) {
  const [left, top, w, h] = frame;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let front = 0;
  for (let iy = 0; iy <= 2; iy++) {
    const py = top + h * iy * .5;
    for (let ix = 0; ix <= 2; ix++) {
      const [sx, sy, depth] = project(left + w * ix * .5, py);
      if (depth >= .05) front++;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
  }
  if (!front) return false;
  const pad = 220;
  return maxX >= -pad && minX <= width + pad && maxY >= -pad && minY <= height + pad;
}

function regionOverlay(state, region, project, width, height, coastClips, detailed, nativeTiles, scale) {
  const { catalog } = state;
  const current = state.city || state.zone;
  const activeZone = catalog.zoneById.get(current);
  const activeParent = !activeZone?.chartInset && activeZone?.chartParent;
  const frame = regionChart(region);
  if (!regionOnScreen(frame, project, width, height)) return '';
  const plazas = state.hubs ? catalog.zones.filter(zone => zone.region === region.id && zone.kind === 'capital' && zone.anchor) : [];
  const depthOverview = region.surface && scale < khazDetailReveal[1];
  const hasDetail = target => !depthOverview && Boolean(detailed?.has(target.zone.id) && target.detailPaths);
  const orderedTargets = catalog.targets.get(region.id).slice()
    .sort((a, b) => Number(hasDetail(a)) - Number(hasDetail(b)));
  const targets = orderedTargets.map(({ zone, paths, detailPaths, anchor, registered }) => {
    const rift = zone.id === 'the-maelstrom-rift';
    if (rift && current === zone.id) return '';
    if (region.surface && (zone.id === 'isle-of-dorn' || scale < dornCutawayReveal[0])) return '';
    if (zone.id === zaralekEntrance.id) {
      let markup = '';
      const [ex, ey, eDepth] = project(...chartPoint(frame, ...anchor));
      if (eDepth >= .12 && ex >= 0 && ex <= width && ey >= 0 && ey <= height) {
        const zaralekName = escape(label(zaralekEntrance.name));
        markup += `<g class="map-target cave-entrance" data-action="zone" data-id="${zone.id}"
          role="button" tabindex="0" aria-label="${zaralekName}" transform="translate(${ex},${ey})">
          <title>${zaralekName}</title><circle r="11"/><path d="${zaralekEntrance.iconPath}"/></g>`;
      }
      if (scale >= zaralekCutawayReveal[0]) {
        const zFrame = localZoneChart(region, zone);
        const [zx, zy, zDepth] = project(...chartPoint(zFrame, .5, .5));
        if (zDepth >= .12 && zx >= 0 && zx <= width && zy >= 0 && zy <= height) {
          const zRings = nativeCoastRings(zone.id, zFrame);
          const zPath = zRings ? targetPath(zRings, project) : '';
          markup += marker('zone', zone.id, zone.name, zx, zy, zPath, zone.id === current, undefined, false, 'place', 0,
            zone.id === current ? null : resolveZoneLevel(state, zone.id, zone));
        }
      }
      return markup;
    }
    const [x, y, depth] = project(...chartPoint(frame, ...anchor));
    if (depth < .12 || x < 0 || x > width || y < 0 || y > height) return '';
    const native = !depthOverview && region.maskProfile !== 'tbc' && nativeTiles?.has(zone.id) && nativeCoastRings(zone.id, localZoneChart(region, zone));
    const exact = native || !depthOverview && detailed?.has(zone.id) && detailPaths;
    const path = exact || registered ? targetPath(exact || paths, project) : '';
    const id = zone.id === activeParent ? current : zone.id;
    const inscription = rift || region.id === 'draenor' || maelstromIslands.has(id) ||
      ['shadowlands', 'firelands', 'karesh', 'argus'].includes(region.id);
    const name = rift ? region.name : region.id === 'draenor' ? label(zone.name).replace(/\s*\(Draenor\)$/i, '') : zone.name;
    const coast = !exact && path ? coastClips?.get(region.id)?.id : undefined;
    const levelText = !rift && id !== current ? resolveZoneLevel(state, id, zone) : null;
    return marker('zone', id, name, x, y, path, id === current, coast,
      ['the-maelstrom', 'shadowlands', 'firelands', 'karesh', 'argus'].includes(region.id), inscription ? 'place' : false,
      rift ? maelstromLabelOffset : 0, levelText);
  }).join('');
  const chartInsets = current ? catalog.zones.filter(zone => zone.chartInset && zone.chartParent === current)
    .map(zone => {
      const [x, y, depth] = project(...chartPoint(frame, ...zone.anchor));
      return depth > .13 && x > 0 && x < width && y > 0 && y < height
        ? marker('zone', zone.id, zone.name, x, y, '', false, undefined, false, 'place', 0, resolveZoneLevel(state, zone.id, zone)) : '';
    }).join('') : '';
  return targets + chartInsets + plazas.map(zone => {
    const layout = zone.layout;
    const parent = layout && state.zone === layout.zone && catalog.zoneById.get(layout.zone);
    const targetFrame = parent ? localZoneChart(region, parent) : frame;
    const anchor = parent ? layout.zoneAnchor : zone.anchor;
    const cityFrame = !layout && zone.bounds && !zone.detachedCityChart ? localZoneChart(region, zone) : null;
    const maskedRings = cityFrame && zone.zone === state.zone
      ? capitalMaskRings(zone, region, cityFrame, catalog.id) : null;
    const cityBox = !layout && !maskedRings && zone.zone === state.zone && surfaceCapital(zone) ? zone.artBounds || zone.bounds : null;
    const outline = parent ? layout.zoneOutline : layout?.continentOutline || (cityBox && [[
      [cityBox[0], cityBox[1]], [cityBox[2], cityBox[1]], [cityBox[2], cityBox[3]], [cityBox[0], cityBox[3]],
    ]]);
    const maskBounds = cityFrame ? capitalMaskBounds(zone, region, catalog.id) : null;
    const point = region.surface && zone.id === 'dornogal'
      ? chartPoint(localZoneChart(region, zone), ...(maskBounds ? [(maskBounds[0] + maskBounds[2]) / 2, (maskBounds[1] + maskBounds[3]) / 2] : [.5, .5]))
      : cityFrame && maskBounds
        ? chartPoint(cityFrame, (maskBounds[0] + maskBounds[2]) / 2, (maskBounds[1] + maskBounds[3]) / 2)
        : chartPoint(targetFrame, ...anchor);
    const [x, y, depth] = project(...point);
    const path = maskedRings
      ? targetPath(maskedRings, project)
      : outline ? targetPath(outline.map(ring => ring.map(point => chartPoint(targetFrame, ...point))), project) : '';
    if (zone.id === current || depth < .13 || x < 0 || x > width || y < 0 || y > height) return '';
    const name = escape(label(zone.name));
    return `<g class="map-target capital-pin" data-action="city" data-id="${escape(zone.id)}" role="button" tabindex="0" aria-label="${name}">
      <title>${name}</title>${path ? `<path class="capital-hit" d="${path}"/>` : ''}
      <g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
        <circle class="capital-hit" r="15"/><circle r="9"/><text y="3.4">★</text>
      </g>
    </g>`;
  }).join('');
}


function createPlanarSurface(canvas, region, options) {
  if (crustWorlds.has(region.id)) return createPlanarCrust(canvas, region.id, options);
  const map = createFlatMap(canvas);
  return {
    texture(layers) {
      map.texture(layers, createElementalChartEffect(region.id, layers[0]?.image));
    },
    get animated() { return map.animated; },
    project: projectFlat,
    chartAt(x, y, focus, center, density, _pose, requireArtwork = false) {
      const point = unprojectFlat(x, y, focus, center, density);
      return !requireArtwork || map.contains(...point) ? point : null;
    },
    draw(width, height, center, focus, density, { scale }, time, _monuments, _monumentOptions, minimapOverlay = null) {
      map.draw(width, height, center, focus, density, scale, time, minimapOverlay);
    },
  };
}

export function createGlobe(element, state, onSelect, onArtFailure, onAscend, onPlacement, onPlacementSelect, sightings, gatheringHooks) {
  let canvas = element.querySelector('.globe-surface') || element.querySelector('canvas');
  const gatheringCanvas = element.querySelector('.globe-gathering');
  const gatheringRenderer = gatheringCanvas ? createGatheringCanvasRenderer(gatheringCanvas) : null;
  let hoveredGatheringKey = null;
  let gatheringDrawKey = '';
  if (gatheringRenderer) {
    onGatheringAssetChange(() => {
      gatheringDrawKey = '';
      schedule();
    });
  }
  const overlay = element.querySelector('svg');
  const hoverLabel = document.createElement('span');
  hoverLabel.className = 'globe-hover-label';
  hoverLabel.setAttribute('aria-hidden', 'true');
  element.append(hoverLabel);
  const flatCanvases = new Map();
  const flatSurfaces = new Map();
  const lastPlanarLayers = new Map();
  const crustDisposeTimers = new Map();
  let lastMainTextureArgs;
  let lastArgusZoneArgs;
  let spherePreviewRenderer;
  let crustPreviewRenderer;
  let supportsDisplayTransition;

  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) return false;
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function showPlanarCanvas(model) {
    model.removeAttribute('data-closing');
    if (model.hidden) model.hidden = false;
  }

  async function hidePlanarCanvas(model, instant = false) {
    if (model.hidden && !model.hasAttribute('data-closing')) return;
    if (instant || reducedMotion.matches) {
      model.removeAttribute('data-closing');
      model.hidden = true;
      return;
    }
    if (canTransitionDisplay()) {
      model.hidden = true;
      return;
    }
    if (model.hasAttribute('data-closing')) return;
    model.setAttribute('data-closing', '');
    const animations = model.getAnimations?.() || [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map(a => a.finished)),
        new Promise(resolve => setTimeout(resolve, 1000)),
      ]);
    }
    if (model.hasAttribute('data-closing')) {
      model.removeAttribute('data-closing');
      model.hidden = true;
    }
  }

  function scheduleContextRecoveryCheck() {
    setTimeout(() => {
      if (!element.hidden) {
        lastFrame = -Infinity;
        schedule();
      }
    }, 240);
  }

  function surfaceLifecycleOptions() {
    return {
      onContextLost: scheduleContextRecoveryCheck,
      onTerrainUnavailable: () => {
        onArtFailure(label('3D terrain is unavailable. You can still explore the painted map.'));
        lastFrame = -Infinity;
        schedule();
      },
      onContextRestored: () => {
        lastFrame = -Infinity;
        schedule();
      },
    };
  }

  function cancelCrustDispose(id) {
    const timer = crustDisposeTimers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      crustDisposeTimers.delete(id);
    }
  }

  function scheduleCrustDispose(id) {
    if (!crustWorlds.has(id) || crustDisposeTimers.has(id)) return;
    const timer = setTimeout(() => {
      crustDisposeTimers.delete(id);
      const model = flatCanvases.get(id);
      const renderer = flatSurfaces.get(id);
      if (!model || !renderer || !model.hidden || currentRegion()?.id === id) return;
      renderer.dispose?.();
      model.remove();
      flatCanvases.delete(id);
      flatSurfaces.delete(id);
    }, 600);
    crustDisposeTimers.set(id, timer);
  }

  function planarSurface(region) {
    cancelCrustDispose(region.id);
    const existing = flatSurfaces.get(region.id);
    if (existing) {
      if (!existing.isLost?.()) return existing;
      const lostFor = existing.lostSince?.() ? performance.now() - existing.lostSince() : Infinity;
      if (lostFor < 180) return existing;
      existing.dispose?.();
      const oldModel = flatCanvases.get(region.id);
      const freshModel = document.createElement('canvas');
      freshModel.className = 'globe-surface globe-surface--planar';
      freshModel.setAttribute('aria-hidden', 'true');
      freshModel.hidden = oldModel ? oldModel.hidden : true;
      if (oldModel?.isConnected) oldModel.replaceWith(freshModel);
      else element.insertBefore(freshModel, overlay);
      const freshRenderer = createPlanarSurface(freshModel, region, surfaceLifecycleOptions());
      flatCanvases.set(region.id, freshModel);
      flatSurfaces.set(region.id, freshRenderer);
      const savedLayers = lastPlanarLayers.get(region.id);
      if (savedLayers) freshRenderer.texture(savedLayers);
      return freshRenderer;
    }
    const model = document.createElement('canvas');
    model.className = 'globe-surface globe-surface--planar';
    model.setAttribute('aria-hidden', 'true');
    model.hidden = true;
    element.insertBefore(model, overlay);
    const renderer = createPlanarSurface(model, region, surfaceLifecycleOptions());
    flatCanvases.set(region.id, model);
    flatSurfaces.set(region.id, renderer);
    return renderer;
  }

  function ensureMainSurface() {
    if (surface && !surface.isLost?.()) return surface;
    if (surface) {
      const lostFor = surface.lostSince?.() ? performance.now() - surface.lostSince() : Infinity;
      if (lostFor < 180) return surface;
      surface.dispose?.();
      const fresh = document.createElement('canvas');
      fresh.className = 'globe-surface';
      fresh.setAttribute('aria-hidden', 'true');
      fresh.hidden = canvas.hidden;
      if (canvas.isConnected) canvas.replaceWith(fresh);
      else element.insertBefore(fresh, overlay);
      canvas = fresh;
      surface = undefined;
    }
    surface = createSurface(canvas, surfaceLifecycleOptions());
    canvas = surface.canvas;
    if (lastMainTextureArgs) surface.texture(...lastMainTextureArgs);
    if (cityFade?.layer) surface.city?.(cityFade.layer);
    return surface;
  }

  function ensureArgusSurface() {
    if (argus && !argus.isLost?.()) return argus;
    if (argus) {
      const lostFor = argus.lostSince?.() ? performance.now() - argus.lostSince() : Infinity;
      if (lostFor < 180) return argus;
      argus.dispose?.();
      const fresh = document.createElement('canvas');
      fresh.className = 'globe-surface argus-crust';
      fresh.setAttribute('aria-hidden', 'true');
      fresh.hidden = argusCanvas.hidden;
      if (argusCanvas.isConnected) argusCanvas.replaceWith(fresh);
      else element.insertBefore(fresh, overlay);
      argusCanvas = fresh;
      argus = undefined;
    }
    argus = createArgusSurface(argusCanvas, surfaceLifecycleOptions());
    if (lastArgusZoneArgs) argus.zone(...lastArgusZoneArgs);
    return argus;
  }
  let cityFade = null;
  let cityCutInstant = false;

  function cityFadeStep(now) {
    if (!cityFade) return 0;
    if (cityFade.alpha === cityFade.targetAlpha) {
      if (cityFade.targetAlpha === 0) {
        cityFade = null;
        surface?.city?.(null);
        return 0;
      }
      return cityFade.alpha;
    }
    const t = cityFade.duration > 0 ? Math.min(1, Math.max(0, (now - cityFade.started) / cityFade.duration)) : 1;
    const ease = t * t * (3 - 2 * t);
    cityFade.alpha = cityFade.startAlpha + (cityFade.targetAlpha - cityFade.startAlpha) * ease;
    if (t >= 1) {
      cityFade.alpha = cityFade.targetAlpha;
      if (cityFade.alpha === 0) {
        cityFade = null;
        surface?.city?.(null);
        return 0;
      }
    }
    return cityFade.alpha;
  }

  function fadeInCity(layer, instant = false) {
    const duration = instant || reducedMotion.matches ? 0 : (state.cinematic ? 750 : 460);
    if (cityFade && cityFade.id === layer.id) {
      cityFade.layer = layer;
      if (cityFade.targetAlpha !== 1) {
        if (duration === 0) {
          cityFade.alpha = 1;
          cityFade.startAlpha = 1;
          cityFade.targetAlpha = 1;
        } else {
          cityFade.startAlpha = cityFade.alpha;
          cityFade.targetAlpha = 1;
          cityFade.started = performance.now();
          cityFade.duration = duration;
        }
      }
    } else {
      const initial = duration === 0 ? 1 : 0;
      cityFade = {
        id: layer.id,
        layer,
        alpha: initial,
        startAlpha: initial,
        targetAlpha: 1,
        started: performance.now(),
        duration,
      };
    }
    surface?.city?.(layer);
    schedule();
  }

  function fadeOutCity(instant = false) {
    if (!cityFade) return;
    if (instant || reducedMotion.matches) {
      cityFade = null;
      surface?.city?.(null);
      schedule();
      return;
    }
    if (cityFade.targetAlpha === 0) return;
    cityFade.startAlpha = cityFade.alpha;
    cityFade.targetAlpha = 0;
    cityFade.started = performance.now();
    cityFade.duration = state.cinematic ? 650 : 420;
    schedule();
  }
  let flatSurface;
  let hoveredLandmarkId = null;
  const onMonumentReady = () => {
    lastFrame = -Infinity;
    schedule();
  };
  const setHoveredLandmark = id => {
    const next = id || null;
    if (hoveredLandmarkId === next) return;
    hoveredLandmarkId = next;
    lastFrame = -Infinity;
    schedule();
  };
  let argusCanvas = document.createElement('canvas');
  argusCanvas.className = 'globe-surface argus-crust';
  argusCanvas.setAttribute('aria-hidden', 'true');
  argusCanvas.hidden = true;
  element.insertBefore(argusCanvas, overlay);
  const argusChart = document.createElement('img');
  argusChart.className = 'argus-standalone-chart';
  argusChart.alt = '';
  argusChart.draggable = false;
  argusChart.hidden = true;
  argusChart.addEventListener('load', () => {
    if (!argusChart.hidden) {
      overlayKey = undefined;
      schedule();
    }
  });
  element.insertBefore(argusChart, overlay);
  const argusFormation = createArgusFormation(element, schedule);
  const sightingMarkers = createSightingMarkers(element, {
    onCollect: (id, trigger) => sightings.collect(id, trigger),
    onInspect: (sighting, trigger) => sightings.openBook(trigger, sighting.id),
  });
  sightings.subscribe(schedule);
  const invasionPicker = createLegionInvasionPicker(element);
  const netherWorlds = createUnknownNetherBodies(element);
  element.insertBefore(netherWorlds.element, overlay);
  const realmSky = document.createElement('div');
  realmSky.className = 'realm-sky';
  realmSky.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 34; i++) {
    const particle = document.createElement('i');
    particle.style.setProperty('--x', (i * 67 % 101) + '%');
    particle.style.setProperty('--y', (i * 37 % 103) + '%');
    particle.style.setProperty('--size', 1 + i % 3 + 'px');
    particle.style.setProperty('--pace', 9 + i % 17 + 's');
    particle.style.setProperty('--delay', -i * 1.37 + 's');
    realmSky.append(particle);
  }
  element.insertBefore(realmSky, canvas);
  const skies = ['space', 'nether', 'twisting-nether', 'mardum', 'skywall', 'skywall-clouds', 'voidstorm', 'voidstorm-clouds'].map(variant => {
    const sky = document.createElement('canvas');
    sky.className = `globe-sky globe-sky-${variant}`;
    sky.setAttribute('aria-hidden', 'true');
    element.insertBefore(sky, canvas);
    return { sky, variant, theme: variant.endsWith('-clouds') ? variant.slice(0, -7) : variant };
  });
  const pointers = new Map();
  const view = { ...initialView, tilt: 0, bearing: 0 };
  let basemap = 'artwork';
  const frameListeners = new Set();
  let orbitDrag = null;
  let suppressNextContextMenu = false;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastMaelstromTime = 12.4;
  let wanderingStarted = performance.now();
  let wanderingPaused;
  let editWanderingTime;
  const turtlePose = () => {
    const time = state.layoutEditing ? editWanderingTime ??= performance.now() : performance.now();
    const pose = wanderingIslePose(state.catalog.layout,
      reducedMotion.matches ? 0 : (wanderingPaused ?? time) - wanderingStarted);
    return { ...pose, anchor: placedWanderingAnchor(state.catalog, pose.anchor) };
  };
  let wanderingMarker;
  let wanderingTimer;
  const updateWanderingIsle = () => {
    wanderingTimer = undefined;
    if (!wanderingMarker || element.hidden || document.hidden) return;
    if (basemap === 'minimap' && !state.layoutEditing) {
      wanderingMarker.setAttribute('display', 'none');
      return;
    }
    const layout = state.catalog.layout;
    const { anchor, heading } = turtlePose();
    const artwork = state.catalog.regionById.get(wanderingIsle.id) || wanderingIsle;
    const position = islandProjection(artwork, anchor, project, ...size, layout, heading);
    if (position.visible) {
      wanderingMarker.removeAttribute('display');
      wanderingMarker.querySelector('[data-island-pin]').setAttribute('transform', position.pin);
      wanderingMarker.querySelector('[data-island-art]')?.setAttribute('transform', position.art);
    } else wanderingMarker.setAttribute('display', 'none');
    if (!reducedMotion.matches && wanderingPaused === undefined) wanderingTimer = setTimeout(updateWanderingIsle, 50);
  };
  let layoutDrag;
  let placementClick = false;
  let lastNetherPose;
  let placementCatalog;
  const reusableMosaics = new Map();
  let cameraMotion;
  let handoffFrame;
  let lastFrame = 0;
  let overlayKey;
  let bossOverlayKey;
  let surface;
  let argus;
  let textureKey;
  let textureReady;
  const images = new Map();
  const surfaceAtlases = new WeakMap();
  let activeAtlas;
  let exactTileIds;
  let nativeTileIds;
  const bases = new WeakMap();
  const dreamEchoes = new WeakMap();
  const regionalLayers = new Map();
  const combinedRegionalLayers = new WeakMap();
  let visibleBase;
  let visibleSeaLayers = [];
  const seaLayerIndexes = new WeakMap();
  let viewportTimer;
  const worldPreviews = new WeakMap();
  const argusPreviews = new WeakMap();
  const outlandPreviews = new WeakMap();
  let drawnPlace;
  let drawnWide;
  let zoomPause = 0;
  let updateId = 0;
  let frameRequest;
  let size = [0, 0];
  let center = [0, 0];
  let radius = 1;
  let flatFocus = [600, 416];
  let flatTransform;
  const flatPose = { ...outlandPose };
  let dragOrigin;
  let dragged = false;
  let lastAction;
  let interactingUntil = 0;
  let settleTimer;
  let monumentFocus = null;
  let activeCameraRegionId = null;
  let activeFlightCamera = null;

  const toAtlasRect = r => {
    const c = regionChart(r);
    return [
      (c[0] - textureBounds[0]) / textureBounds[2],
      (c[1] - textureBounds[1]) / textureBounds[3],
      c[2] / textureBounds[2],
      c[3] / textureBounds[3],
    ];
  };
  const sharedAzerothRegionEntries = () => {
    if (!state.catalog?.regions) return [];
    const hasEasternKingdoms = Boolean(state.catalog.regionById?.get('eastern-kingdoms'));
    return state.catalog.regions
      .filter(r => isAzeroth(r) && r.projection !== 'plane' && !r.standaloneChart && !r.diagram
        && availableAtExpansion(state.expansion, r.id)
        && !(hasEasternKingdoms && r.id === 'quelthalas'))
      .map(r => ({ regionId: r.id, rect: toAtlasRect(r) }));
  };
  const fallbackTerrainRegion = (region = currentRegion()) => {
    if (region?.id === 'quelthalas') {
      return state.catalog?.regionById?.get('eastern-kingdoms') || region;
    }
    return region;
  };
  const elevationRegionId = (region = currentRegion()) => {
    const target = fallbackTerrainRegion(region);
    if (!target || (isAzeroth(target) && !target.standaloneChart && !target.diagram && !standaloneZone())) {
      return activeCameraRegionId || target?.id || null;
    }
    return target.id || null;
  };

  const userInteracting = () => pointers.size > 0 || performance.now() < interactingUntil;
  function markInteracting(ms = 140) {
    interactingUntil = Math.max(interactingUntil, performance.now() + ms);
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      settleTimer = undefined;
      schedule();
      if (activeAtlas && !state.layoutEditing && view.scale >= 1.24) {
        primeSurfaceAtlas(activeAtlas, state.region);
      }
    }, ms + 16);
  }

  const currentRegion = () => {
    const region = state.catalog.regionById.get(state.region);
    const place = state.catalog.zoneById.get(state.city || state.zone);
    return displayMapRegion(region, place);
  };

  function activeChart(zone) {
    if (state.city === 'darnassus' && zone.id === 'teldrassil') {
      return state.catalog.zoneById.get(historicalTeldrassilId) || zone;
    }
    const selected = state.catalog.zoneById.get(state.zone);
    return selected?.chartParent === zone.id && !selected.chartInset ? selected : zone;
  }

  const flatPixels = region => flatMapDensity(...size, region) * view.scale;
  const isArgus = () => state.region === 'argus';
  const standaloneZone = () => state.catalog.zoneById.get(state.zone)?.standaloneChart;

  const activeTilt = () => effectiveTiltForScale(view.tilt || 0, view.scale);
  const canOrbit = () => !flatTransform && !isArgus() && surface?.supportsTerrain !== false;
  const has3DPose = () => canOrbit() && (Math.abs(activeTilt()) > 0.001 || Math.abs(view.bearing || 0) > 0.001);
  const project = (x, y, detail = false) => {
    if (flatTransform) return flatSurface?.project(x, y, ...flatTransform) || [0, 0, -1];
    if (has3DPose()) {
      const tiltVal = activeTilt();
      const regionId = elevationRegionId();
      const u = (x - textureBounds[0]) / textureBounds[2];
      const v = (y - textureBounds[1]) / textureBounds[3];
      const elev = surface?.sampleElevation?.(regionId, u, v) || 0;
      return projectTiltedPoint(x, y, elev, {
        width: size[0],
        height: size[1],
        center,
        radius,
        view,
        tilt: tiltVal,
        bearing: view.bearing || 0,
        elevationScale: computeElevationScale(view.scale, tiltVal),
      });
    }
    const [sx, sy, depth] = isArgus()
      ? (detail === true ? argus?.projectDetail(x, y, view) : argus?.project(x, y, view)) || [0, 0, -1]
      : projectSphere(x, y, view);
    return [center[0] + sx * radius, center[1] - sy * radius, depth];
  };
  const unproject = (x, y) => {
    if (has3DPose()) {
      return unprojectTiltedPoint(center[0] + x * radius, center[1] - y * radius, {
        width: size[0],
        height: size[1],
        center,
        radius,
        view,
        tilt: activeTilt(),
        bearing: view.bearing || 0,
      });
    }
    return isArgus() ? argus?.pick(x, y, view) : unprojectSphere(x, y, view);
  };

  function render(now) {
    frameRequest = undefined;
    if (element.hidden) return;
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    const cameraMoving = cameraMotion && cameraMotion.pausedAt === undefined;
    if (cameraMoving) {
      cameraMotion.started ??= now;
      if (cameraMotion.tourOrbit) {
        const elapsed = Math.max(0, (now - cameraMotion.started) / 1000);
        const angle = (elapsed / 34) * Math.PI * 2;
        const { anchor, frame, anchorFlat, anchorPose } = cameraMotion;
        const proximity = Math.max(1, anchor.scale);
        const zoomWave = 1 + 0.075 * Math.sin(angle * 0.85);
        if (anchorFlat && frame) {
          const dx = 14 / proximity;
          const dy = 6 / proximity;
          flatFocus = constrainFlatFocus(frame, [
            anchorFlat[0] + Math.sin(angle) * dx,
            anchorFlat[1] + Math.sin(angle * 2) * dy,
          ]);
          if (anchorPose) {
            flatPose.yaw = anchorPose[0] + Math.sin(angle) * (0.075 / proximity);
            flatPose.pitch = anchorPose[1] + (Math.cos(angle) - 1) * (0.04 / proximity);
          }
        } else {
          const yawSpan = 0.16 / proximity;
          const pitchSpan = 0.052 / proximity;
          view.yaw = normalizeYaw(anchor.yaw + Math.sin(angle) * yawSpan);
          view.pitch = Math.max(-1.35, Math.min(1.35, anchor.pitch + Math.sin(angle * 2) * pitchSpan));
        }
        const orbitMin = anchor.scale >= nativeDetailReveal[1] ? nativeDetailReveal[1] + 0.08 : 0.75;
        view.scale = Math.max(orbitMin, Math.min(18, anchor.scale * zoomWave));
      } else {
        const t = Math.min(1, (now - cameraMotion.started) / (cameraMotion.duration || 540));
        const time = Math.max(0, t);
        const { start, target, distance, handoff } = cameraMotion;
        if (cameraMotion.journey) {
          const ease = time < 0.5 ? 2 * time * time : 1 - (-2 * time + 2) ** 2 / 2;
          const { tip } = sliceJourneyCurve(cameraMotion.points, ease);
          if (tip) {
            const pose = centeredView(tip[0], tip[1], 1);
            view.yaw = pose.yaw;
            view.pitch = pose.pitch;
          }
          const baseScale = start.scale * (cameraMotion.targetScale / start.scale) ** ease;
          const dip = Math.sin(Math.PI * ease);
          view.scale = baseScale * (cameraMotion.arcFactor ** dip);
          if (state.audioTour) state.audioTour.journeyProgress = ease;
        } else if (cameraMotion.cinematic === 'glide') {
          const { flyRatio, arcZoom, drift, trackWandering } = cameraMotion;
          const liveTarget = trackWandering
            ? centeredView(...chartPoint(worldChart, ...turtlePose().anchor), target.scale)
            : target;
          if (time < flyRatio) {
            const u = time / flyRatio;
            cameraMotion.flyProgress = u;
            const ease = u * u * (3 - 2 * u);
            if (cameraMotion.flatPoint) {
              flatFocus = mixVector(cameraMotion.startPoint, cameraMotion.flatPoint, ease);
              if (cameraMotion.flatTargetPose) {
                const [yaw, pitch] = mixVector(cameraMotion.flatStartPose, cameraMotion.flatTargetPose, ease);
                Object.assign(flatPose, { yaw, pitch });
              }
            } else {
              const flyDist = trackWandering ? normalizeYaw(liveTarget.yaw - start.yaw) : distance;
              view.yaw = normalizeYaw(start.yaw + flyDist * ease);
              view.pitch = start.pitch + (liveTarget.pitch - start.pitch) * ease;
            }
            const baseScale = start.scale * (target.scale / start.scale) ** ease;
            view.scale = arcZoom ? baseScale * arcZoom ** Math.sin(Math.PI * u) : baseScale;
          } else {
            cameraMotion.flyProgress = 1;
            const v = (time - flyRatio) / Math.max(.001, 1 - flyRatio);
            if (cameraMotion.flatPoint) {
              flatFocus = mixVector(cameraMotion.flatPoint, drift.flatPoint, v);
              if (cameraMotion.flatTargetPose) {
                const [yaw, pitch] = mixVector(cameraMotion.flatTargetPose, drift.flatTargetPose, v);
                Object.assign(flatPose, { yaw, pitch });
              }
            } else if (trackWandering) {
              view.yaw = liveTarget.yaw;
              view.pitch = liveTarget.pitch;
            } else {
              view.yaw = normalizeYaw(target.yaw + drift.distance * v);
              view.pitch = target.pitch + (drift.pitch - target.pitch) * v;
            }
            view.scale = target.scale * (drift.scale / target.scale) ** v;
          }
        } else {
          const eased = cameraMotion.cinematic ? time : handoff ? time * time * (3 - 2 * time) : 1 - (1 - time) ** 3;
          if (handoff) handoffFrame = {
            center: mixVector(handoff.startCenter, handoff.targetCenter, eased),
            light: mixVector(handoff.startLight, handoff.targetLight, eased),
            chartProgress: handoff.opening ? eased : 1 - eased,
          };
          if (cameraMotion.flatPoint) {
            flatFocus = mixVector(cameraMotion.startPoint, cameraMotion.flatPoint, eased);
            if (cameraMotion.flatTargetPose) {
              const [yaw, pitch] = mixVector(cameraMotion.flatStartPose, cameraMotion.flatTargetPose, eased);
              Object.assign(flatPose, { yaw, pitch });
            }
          } else if (cameraMotion.trackWandering) {
            const liveTarget = centeredView(...chartPoint(worldChart, ...turtlePose().anchor), target.scale);
            view.yaw = liveTarget.yaw;
            view.pitch = liveTarget.pitch;
          } else {
            view.yaw = normalizeYaw(start.yaw + distance * eased);
            view.pitch = start.pitch + (target.pitch - start.pitch) * eased;
          }
          const expZoom = cameraMotion.cinematic || cameraMotion.expScale;
          view.scale = expZoom
            ? start.scale * (target.scale / start.scale) ** eased
            : start.scale + (target.scale - start.scale) * eased;
          if (target.tilt !== undefined) {
            const startTilt = start.tilt ?? 0;
            view.tilt = startTilt + (target.tilt - startTilt) * eased;
          }
          if (target.bearing !== undefined) {
            const startBearing = start.bearing ?? 0;
            const bearingDelta = cameraMotion.bearingDistance ?? normalizeYaw(target.bearing - startBearing);
            view.bearing = normalizeYaw(startBearing + bearingDelta * eased);
          }
        }
        if (t >= 1) {
          const complete = cameraMotion.complete;
          if (cameraMotion.journey && state.audioTour) state.audioTour.journeyProgress = 1;
          cameraMotion = null;
          if (complete) queueMicrotask(complete);
        }
      }
    }
    const region = currentRegion();
    const world = region?.world;
    element.dataset.region = region?.id || '';
    const plane = region?.projection === 'plane';
    element.toggleAttribute('data-subterranean', Boolean(standaloneZone() || (plane && region.world === 'azeroth' && region.mapParent && !region.realmSky)));
    const brokenWorld = isArgus();
    invasionPicker(!state.cinematic && !state.audioTour?.tour && (region?.invasionPoint || brokenWorld && !state.zone), region?.id);
    element.dataset.projection = plane ? 'plane' : brokenWorld ? 'fragments' : 'globe';
    element.dataset.planeWorld = plane ? region.id : '';
    if (plane) {
      cancelCrustDispose(region.id);
      if (flatSurfaces.has(region.id)) {
        flatSurface = planarSurface(region);
      } else if (lastPlanarLayers.has(region.id)) {
        flatSurface = planarSurface(region);
        flatSurface.texture(lastPlanarLayers.get(region.id));
      } else {
        flatSurface = undefined;
      }
    } else {
      flatSurface = undefined;
    }
    for (const [id, model] of flatCanvases) {
      if (plane && id === region.id) {
        cancelCrustDispose(id);
        showPlanarCanvas(model);
      } else {
        hidePlanarCanvas(model, Boolean(state.cinematic));
        scheduleCrustDispose(id);
      }
    }
    canvas.hidden = plane || brokenWorld;
    argusCanvas.hidden = !brokenWorld;
    const nether = ['draenor', 'niskara', 'argus'].includes(world);
    const realm = region?.id === 'caverns-of-time' || region?.mapParent === 'caverns-of-time' ? 'timeways'
      : region?.realmSky || region?.element?.toLowerCase() || (['deepholm', 'telogrus-rift', 'karesh'].includes(region?.id) ? region.id : '');
    element.dataset.realm = realm;
    const skyType = world === 'mardum' ? 'mardum' : world === 'emerald-dream' ? 'emerald-dream' : world === 'shadowlands' ? 'shadowlands' : (region?.netherWorld || world === 'niskara' || world === 'outland') ? 'twisting-nether' :
      ['predacea', 'telogrus-rift'].includes(world) ? 'voidstorm' : world === 'skywall' ? 'skywall' : nether ? 'nether' : 'space';
    element.dataset.sky = skyType;
    element.toggleAttribute('data-layout-editing', Boolean(state.layoutEditing));
    for (const { sky, variant, theme } of skies) {
      if (theme !== 'space' && theme !== skyType) continue;
      const pose = variant === 'twisting-nether' ? `${width}/${height}/${flatPose.yaw}/${flatPose.pitch}` : null;
      if (sky.width === width && sky.height === height && (!pose || pose === lastNetherPose)) continue;
      sky.width = width;
      sky.height = height;
      if (pose) lastNetherPose = pose;
      drawWorldsSky(sky.getContext('2d'), width, height, variant, flatPose);
    }
    size = [width, height];
    let monumentBlendAnimating = false;
    if (monumentFocus && (state.cinematic || state.audioTour?.tour || state.layoutEditing || brokenWorld || Boolean(plane) !== Boolean(monumentFocus.plane))) {
      monumentFocus = null;
      delete element.dataset.monumentFocus;
    }
    if (monumentFocus && monumentFocus.started != null) {
      const mt = Math.min(1, Math.max(0, (now - monumentFocus.started) / (monumentFocus.duration || 760)));
      const me = 1 - (1 - mt) ** 3;
      monumentFocus.blend = monumentFocus.startBlend + (monumentFocus.targetBlend - monumentFocus.startBlend) * me;
      if (mt >= 1) {
        monumentFocus.started = null;
        if (monumentFocus.clearing) {
          monumentFocus = null;
          delete element.dataset.monumentFocus;
        }
      } else {
        monumentBlendAnimating = true;
      }
    }
    const baseCenter = handoffFrame?.center || cameraCenter(width, height);
    radius = cameraRadius(width, height) * view.scale;
    if (monumentFocus && !handoffFrame && !brokenWorld) {
      const heroPos = width >= 820 ? [width * 0.35, height * 0.63] : [width * 0.50, height * 0.42];
      center = mixVector(baseCenter, heroPos, monumentFocus.blend);
    } else {
      center = baseCenter;
    }
    if (cameraMotion?.cinematic === 'glide' && !plane) {
      const flyProgress = cameraMotion.flyProgress ?? 0;
      if (flyProgress >= .5 || view.scale < nativeDetailReveal[0]) {
        activeAtlas?.applyStagedNative?.();
      }
      if (!state.layoutEditing) {
        if (flyProgress >= 1 && view.scale >= nativeDetailReveal[0]) {
          activeAtlas?.requestNative?.();
        } else if (flyProgress < 1 && cameraMotion.target?.scale >= nativeDetailReveal[0]) {
          activeAtlas?.stageNative?.(cameraMotion.target);
        }
      }
    } else if (view.scale >= nativeDetailReveal[0] && !state.layoutEditing && (!cameraMotion || cameraMotion.cinematic || cameraMotion.tourOrbit)) {
      if (cameraMotion?.cinematic || cameraMotion?.tourOrbit || !userInteracting()) {
        activeAtlas?.requestNative?.();
      }
    }
    const nativeActive = nativeTileIds && view.scale >= nativeDetailReveal[1];
    flatTransform = plane ? [flatFocus, center, flatPixels(region), flatPose] : undefined;
    if (!plane && !brokenWorld) {
      ensureMainSurface();
      // The software renderer uses the unrotated painted map. Keep hit testing,
      // labels and controls on that same projection after a GPU fallback.
      if (!surface.supportsTerrain) {
        view.tilt = view.bearing = 0;
        basemap = 'artwork';
      }
    } else if (brokenWorld && argus) {
      ensureArgusSurface();
    }
    const onAzeroth = (!region || isAzeroth(region) && !region.diagram) && !standaloneZone();
    const textureView = handoffFrame ? { ...view, scale: Math.max(1, view.scale) } : view;
    const sharedAzerothGlobe = !plane && !brokenWorld && onAzeroth && !region?.standaloneChart && !standaloneZone();
    const globeRegionEntries = sharedAzerothGlobe ? sharedAzerothRegionEntries() : [];
    const monumentRegionEntry = sharedAzerothGlobe && monumentFocus && !monumentFocus.clearing && monumentFocus.regionId
      ? globeRegionEntries.find(item => item.regionId === monumentFocus.regionId) || null
      : null;
    const cameraEntry = monumentRegionEntry || (sharedAzerothGlobe ? (rankCameraRegions(textureView, globeRegionEntries)[0] || null) : null);
    const terrainFallback = fallbackTerrainRegion(region);
    activeCameraRegionId = sharedAzerothGlobe ? (cameraEntry?.regionId || terrainFallback?.id || null) : (terrainFallback?.id || null);
    const orbitalCloudWeight = !plane && !brokenWorld && onAzeroth && !state.layoutEditing
      ? azerothOrbitalCloudMix(handoffFrame ? Math.max(1, view.scale) : view.scale) : 0;
    const clouds = !plane && (state.edition !== 'retail' || state.region === 'draenor' || region?.id === emeraldDreamEcho.id ||
      orbitalCloudWeight > 0 || hasRetailFog(region) && retailFogVisible(view.yaw, visibleBase?.fogBand)) &&
      !reducedMotion.matches && !document.hidden;
    const vortex = state.edition === 'retail' ? retailVortex : whirlpoolWorld;
    const [vortexX, vortexY, vortexDepth] = project(...vortex);
    const vortexPad = Math.max(180, radius * .42);
    const vortexVisible = vortexDepth > -.35 && vortexX > -vortexPad && vortexX < width + vortexPad &&
      vortexY > -vortexPad && vortexY < height + vortexPad;
    const fire = !plane && !brokenWorld && onAzeroth && !state.layoutEditing && element.dataset.texture === 'game'
      ? teldrassilFireSite(state.catalog, state.expansion, state.zone, state.city) : undefined;
    const fireVisible = Boolean(fire && (() => {
      const [fx, fy, fDepth] = project(textureBounds[0] + fire.u * textureBounds[2], textureBounds[1] + fire.v * textureBounds[3]);
      return fDepth > -.25 && fx > -radius * .6 && fx < width + radius * .6 && fy > -radius * .4 && fy < height + radius * .4;
    })());
    const fireAnimated = fireVisible && !reducedMotion.matches && !document.hidden;
    const animated = !plane && (state.edition !== 'retail' || onAzeroth) && element.dataset.texture === 'game' &&
      !reducedMotion.matches && !document.hidden && vortexVisible;
    const camera = plane ? [...flatFocus, flatPose.yaw, flatPose.pitch] : [view.yaw, view.pitch, view.tilt || 0, view.bearing || 0];
    const tourFocusKey = Array.isArray(state.tourBossFocus) ? state.tourBossFocus.join('|') : '';
    const monumentFocusKey = monumentFocus ? `${monumentFocus.id}:${Math.round(monumentFocus.blend * 100)}` : '';
    const monumentAnimTime = !reducedMotion.matches && !document.hidden ? now : 0;
    const monumentWorld = plane && region?.world === 'outland'
      ? 'outland'
      : !plane && !brokenWorld && (onAzeroth || world === 'draenor')
        ? (onAzeroth ? 'azeroth' : 'draenor')
        : null;
    const activeBossesNow = monumentWorld && !state.layoutEditing
      ? active3DBossesForState(state, {
        world: monumentWorld,
        scale: view.scale,
        focusedId: monumentFocus?.id || null,
        focusProgress: monumentFocus?.blend || 0,
        animTimeMs: monumentAnimTime,
      })
      : [];
    const hasMovingBosses = Boolean(activeBossesNow.some(b => b.placement?.isMoving) && monumentAnimTime > 0);
    const bossTick = hasMovingBosses ? Math.floor(now / 120) : 0;
    const hoveredBossKey = hoveredLandmarkId && WORLD_BOSS_ROAMER_BY_ID.has(hoveredLandmarkId) ? hoveredLandmarkId : '';
    const launchEvKey = state.launchEvent?.event
      ? `${state.launchEvent.event.id}:${Math.round((state.launchEvent.progress ?? 0) * 400)}`
      : '';
    const key = [width, height, ...center, ...camera, view.scale, basemap, state.factions, state.flights, state.routes, state.hubs, state.zoneLevels, state.labels, state.route, state.instancesFilter, state.instanceFloor, tourFocusKey, state.locatedBossId, state.selectedInstanceBossId, monumentFocusKey, state.worldBosses, launchEvKey, state.edition, state.expansion.id, state.region, state.zone, state.city, state.layoutEditing, layoutDrag?.id, ...(layoutDrag?.delta || []), state.audioTour?.tour?.id, state.audioTour?.stopIndex, Math.round((state.audioTour?.journeyProgress ?? 1) * 120)].join();
    const nextBossKey = `${key}|${bossTick}|${hoveredBossKey}`;
    if (state.flightSim) {
      if (overlayKey !== 'flight-sim') {
        overlayKey = 'flight-sim';
        overlay.setAttribute('viewBox', `0 0 ${width} ${height}`);
        overlay.innerHTML = '';
        wanderingMarker = null;
        clearTimeout(wanderingTimer);
      }
    } else if (state.cinematic) {
      const cinematicIslands = onAzeroth && state.edition === 'retail' && !plane && !brokenWorld && basemap !== 'minimap'
        ? state.catalog.regions.filter(item => item.seaIsland && item.anchor && availableAtExpansion(state.expansion, item.id))
        : [];
      const cinematicKey = `cinematic:${basemap}:${state.edition}:${state.expansion.id}:${state.catalog.layout}:${cinematicIslands.map(i => i.id).join(',')}`;
      overlay.setAttribute('viewBox', `0 0 ${width} ${height}`);
      if (overlayKey !== cinematicKey) {
        overlayKey = cinematicKey;
        overlay.innerHTML = cinematicIslands
          .map(item => seaIslandMarker(item, project, width, height, Math.max(view.scale, 1.5), state.catalog.layout, undefined, true))
          .join('');
        wanderingMarker = overlay.querySelector('[data-id="the-wandering-isle"]');
        clearTimeout(wanderingTimer);
      }
      for (const item of cinematicIslands) {
        const node = overlay.querySelector(`[data-id="${item.id}"]`);
        if (!node) continue;
        const isTurtle = item.id === wanderingIsle.id;
        const pose = isTurtle ? turtlePose() : null;
        const anchor = isTurtle ? pose.anchor : state.catalog.layout === 'cartographic' ? item.cartographicAnchor || item.anchor : item.anchor;
        const pos = islandProjection(item, anchor, project, width, height, state.catalog.layout, pose?.heading);
        if (pos.visible && view.scale > 1.16) {
          node.removeAttribute('display');
          node.querySelector('[data-island-art]')?.setAttribute('transform', pos.art);
        } else {
          node.setAttribute('display', 'none');
        }
      }
    } else if (key !== overlayKey) {
      overlayKey = key;
      bossOverlayKey = nextBossKey;
      const netherMap = world === 'outland' && flatTransform;
      netherWorlds.update(netherMap ? width : 0, netherMap ? height : 0, flatPose, point =>
        !flatSurface?.chartAt(point.x, point.y, flatFocus, center, flatTransform[2], flatPose, true));
      overlay.setAttribute('viewBox', `0 0 ${width} ${height}`);
      const azeroth = (!region || isAzeroth(region)) && !region?.diagram;
      const base = visibleBase?.catalog === state.catalog ? visibleBase : null;
      const computedClips = new Map();
      const coastClips = {
        get(id) {
          if (computedClips.has(id)) return computedClips.get(id);
          const layer = base?.regions?.get(id);
          const [main, ...islands] = layer?.shoreline || [];
          const shape = main ? targetPath([main], project) : '';
          const clip = shape ? { id: `coast-${id}`, path: shape + targetPath(islands, project) } : undefined;
          computedClips.set(id, clip);
          return clip;
        },
        definitions() {
          let defs = '';
          for (const clip of computedClips.values()) {
            if (clip) defs += `<clipPath id="${clip.id}"><path d="${clip.path}" clip-rule="evenodd"/></clipPath>`;
          }
          return defs ? `<defs>${defs}</defs>` : '';
        },
      };
      const focusedHandle = document.activeElement?.dataset.layoutRegion;
      const chartAt = (x, y) => unprojectSphere((x - center[0]) / radius, (center[1] - y) / radius, view);
      const intersectsLand = base?.seaLand && ((...box) => base.seaLand(...box) ||
        visibleSeaLayers.some(layer => {
          if (layer.reveal && view.scale <= layer.reveal[0] || layer.fadeOut && view.scale >= layer.fadeOut[1]) return false;
          const [left, top, w, h] = layer.rect;
          const [x, y, width, height] = box;
          const chartX = worldXNear(x + width / 2, left + w / 2) - width / 2;
          if (chartX >= left + w || chartX + width <= left || y >= top + h || y + height <= top) return false;
          if (!seaLayerIndexes.has(layer)) seaLayerIndexes.set(layer, indexSeaLand(layer.image, layer.rect));
          return seaLayerIndexes.get(layer)(...box);
        }));
      const seaLabels = azeroth && !state.layoutEditing && drawSeaIllustrations(project, width, height, view.scale, state.edition, base,
        [...center, radius], chartAt, intersectsLand, Math.max(11, Math.min(16, window.innerWidth * .0105)), { showDecorations: basemap !== 'minimap' });
      if (!state.layoutEditing) editWanderingTime = undefined;
      const standaloneJourney = characterJourneyStandaloneOverlay(state, width, height);
      const activeInst = activeInstanceChart(state);
      const argusBox = (() => {
        if (!brokenWorld || argusChart.hidden) return null;
        const nw = argusChart.naturalWidth || 1002;
        const nh = argusChart.naturalHeight || 668;
        const hostRect = element.getBoundingClientRect?.();
        const imgRect = argusChart.getBoundingClientRect?.();
        if (imgRect?.width > 0 && imgRect?.height > 0 && hostRect?.width > 0 && hostRect?.height > 0) {
          const scaleFit = Math.min(imgRect.width / nw, imgRect.height / nh);
          const bw = nw * scaleFit;
          const bh = nh * scaleFit;
          return [
            (imgRect.left - hostRect.left) + (imgRect.width - bw) / 2,
            (imgRect.top - hostRect.top) + (imgRect.height - bh) / 2,
            bw,
            bh,
          ];
        }
        const maxW = Math.min(width * .75, 1000);
        const maxH = height * .76;
        const scaleFit = Math.min(maxW / nw, maxH / nh);
        const bw = nw * scaleFit;
        const bh = nh * scaleFit;
        return [(width - bw) / 2, (height - bh) / 2, bw, bh];
      })();
      const zoneBossPins = activeInst && (state.zone || state.city)
        ? bossOverlay(state, activeInst, project, width, height, argusBox || (region?.projection === 'plane' ? null : undefined))
        : '';
      if (state.layoutEditing) {
        overlay.innerHTML = editOverlay(base, width, height);
      } else if ((region?.id === 'shadowlands' || region?.id === 'firelands') && state.zone) {
        overlay.innerHTML = standaloneJourney + portalOverlay(state, region, project, width, height) + zoneBossPins;
      } else if (region?.standaloneChart) {
        overlay.innerHTML = state.city ? standaloneJourney : state.zone ? standaloneJourney + zoneBossPins : artOverlay(state, project, width, height, view.scale, undefined, undefined, undefined, basemap === 'minimap');
      } else if (standaloneZone() || (brokenWorld && !argusChart.hidden)) {
        overlay.innerHTML = standaloneJourney + zoneBossPins;
      } else {
        const swordSite = onAzeroth && !plane && !brokenWorld && !state.layoutEditing
          ? silithusSwordSite(state.catalog, state.expansion, state.zone) : undefined;
        const swordHit = swordSite ? projectSwordAnchor(swordSite, view, center, radius, width, height) : null;
        const mfId = monumentFocus?.id || null;
        const mfProg = monumentFocus?.blend || 0;
        let landmarkHits = null;
        const mergeMonumentsForWorld = targetWorld => {
          const baseMonuments = active3DLandmarksForState(state, { world: targetWorld, scale: view.scale, focusedId: mfId, focusProgress: mfProg });
          const launchMonuments = targetWorld === 'azeroth'
            ? launchEvent3DMonuments(state, state.catalog, view.scale, monumentAnimTime)
            : [];
          const launchIds = launchMonuments.length ? new Set(launchMonuments.map(m => m.id)) : null;
          const filteredBase = launchIds ? baseMonuments.filter(m => !launchIds.has(m.id)) : baseMonuments;
          const bossList = targetWorld === monumentWorld ? activeBossesNow : [];
          return [...filteredBase, ...bossList, ...launchMonuments];
        };
        if ((onAzeroth || world === 'draenor') && !plane && !brokenWorld && !state.layoutEditing) {
          const activeMonuments = mergeMonumentsForWorld(onAzeroth ? 'azeroth' : 'draenor');
          if (activeMonuments.length) {
            landmarkHits = new Map();
            const posed3d = has3DPose();
            const poseTilt = posed3d ? activeTilt() : 0;
            const poseElevScale = posed3d ? computeElevationScale(view.scale, poseTilt) : 0;
            for (const item of activeMonuments) {
              const frame = posed3d
                ? monumentFrameOnPose(item.site, view, {
                    tilt: poseTilt,
                    bearing: view.bearing || 0,
                    radius,
                    height,
                    elevation: surface?.sampleElevation?.(
                      elevationRegionId(region),
                      (item.site[0] - textureBounds[0]) / textureBounds[2],
                      (item.site[1] - textureBounds[1]) / textureBounds[3],
                    ) || 0,
                    elevationScale: poseElevScale,
                  }, item.placement, monumentAnimTime)
                : monumentFrameOnSphere(item.site, view, item.placement, monumentAnimTime);
              if (!frame) continue;
              const hit = projectMonumentHit(frame, center, radius, width, height, item.placement?.aspectX ?? 0.72);
              if (hit) landmarkHits.set(item.id, hit);
            }
          }
        } else if (plane && region?.world === 'outland' && flatSurface?.monumentHits && !state.layoutEditing) {
          const outlandMonuments = mergeMonumentsForWorld('outland');
          if (outlandMonuments.length) {
            landmarkHits = flatSurface.monumentHits(
              outlandMonuments, width, height, center, flatFocus, flatTransform[2], { ...flatPose, scale: view.scale },
              monumentAnimTime,
            );
          }
        }
        const painted = drawPaintedOverlays(state, project, width, height, view.scale, base,
          artOverlay(state, project, width, height, view.scale, coastClips, view.scale >= 2.6 ? exactTileIds : undefined,
            nativeActive ? nativeTileIds : undefined, basemap === 'minimap') + zoneBossPins,
          coastClips, { swordHit, landmarkHits, hoveredLandmarkId, animTimeMs: monumentAnimTime, basemap });
        overlay.innerHTML = coastClips.definitions() + (seaLabels || '') + painted;
      }
      if (getLocale() !== 'en' || isMurlocMode()) {
        const seaTitles = { 'THE GREAT SEA': 'The Great Sea', 'THE FORBIDDING SEA': 'The Forbidding Sea', 'THE VEILED SEA': 'The Veiled Sea' };
        for (const node of overlay.querySelectorAll('.sea-atlas-label textPath, .sea-regional-name, .sea-atlas-label')) {
          if (node.classList.contains('sea-atlas-label') && node.querySelector('textPath')) continue;
          const raw = node.textContent;
          const upper = Boolean(seaTitles[raw]);
          const translated = label(seaTitles[raw] || raw);
          node.textContent = upper ? translated.toUpperCase() : translated;
        }
        for (const node of overlay.querySelectorAll('[aria-label]')) {
          node.setAttribute('aria-label', label(node.getAttribute('aria-label')));
        }
        for (const node of overlay.querySelectorAll('title')) {
          node.textContent = label(node.textContent);
        }
      }
      wanderingMarker = overlay.querySelector('[data-id="the-wandering-isle"]');
      clearTimeout(wanderingTimer);
      updateWanderingIsle();
      if (focusedHandle) [...overlay.querySelectorAll('[data-layout-region]')]
        .find(node => node.dataset.layoutRegion === focusedHandle)?.focus({ preventScroll: true });
      lastFrame = -Infinity;
    } else if (!state.cinematic && nextBossKey !== bossOverlayKey) {
      // Update moving world-boss hit targets / patrol trails in place without rebuilding the SVG
      // overlay DOM, so hovered zone polygons never lose :hover or flicker at the patrol tick rate.
      bossOverlayKey = nextBossKey;
      if (!state.layoutEditing && !region?.diagram && !region?.standaloneChart && !standaloneZone() && !brokenWorld) {
        let bossHits = null;
        if (activeBossesNow.length) {
          if ((onAzeroth || world === 'draenor') && !plane) {
            bossHits = new Map();
            const posed3d = has3DPose();
            const poseTilt = posed3d ? activeTilt() : 0;
            const poseElevScale = posed3d ? computeElevationScale(view.scale, poseTilt) : 0;
            for (const item of activeBossesNow) {
              const frame = posed3d
                ? monumentFrameOnPose(item.site, view, {
                    tilt: poseTilt,
                    bearing: view.bearing || 0,
                    radius,
                    height,
                    elevation: surface?.sampleElevation?.(
                      elevationRegionId(region),
                      (item.site[0] - textureBounds[0]) / textureBounds[2],
                      (item.site[1] - textureBounds[1]) / textureBounds[3],
                    ) || 0,
                    elevationScale: poseElevScale,
                  }, item.placement, monumentAnimTime)
                : monumentFrameOnSphere(item.site, view, item.placement, monumentAnimTime);
              if (!frame) continue;
              const hit = projectMonumentHit(frame, center, radius, width, height, item.placement?.aspectX ?? 0.72);
              if (hit) bossHits.set(item.id, hit);
            }
          } else if (plane && region?.world === 'outland' && flatSurface?.monumentHits) {
            bossHits = flatSurface.monumentHits(
              activeBossesNow, width, height, center, flatFocus, flatTransform[2], { ...flatPose, scale: view.scale },
              monumentAnimTime,
            );
          }
        }
        const bossMarkup = worldBossOverlay(state, project, width, height, view.scale, bossHits, {
          hoveredId: hoveredLandmarkId,
          animTimeMs: monumentAnimTime,
        });
        const existingLayer = overlay.querySelector('.world-bosses-layer');
        if (bossMarkup) {
          const tpl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          tpl.innerHTML = bossMarkup;
          const nextLayer = tpl.firstElementChild;
          if (nextLayer) {
            if (getLocale() !== 'en' || isMurlocMode()) {
              for (const node of nextLayer.querySelectorAll('[aria-label]')) {
                node.setAttribute('aria-label', label(node.getAttribute('aria-label')));
              }
              for (const node of nextLayer.querySelectorAll('title')) {
                node.textContent = label(node.textContent);
              }
            }
            if (existingLayer) existingLayer.replaceWith(nextLayer);
            else overlay.appendChild(nextLayer);
          }
        } else if (existingLayer) {
          existingLayer.remove();
        }
      }
    }
    if (!state.cinematic && !wanderingTimer && wanderingMarker && !reducedMotion.matches) updateWanderingIsle();
    const formationMotion = argusFormation.update(now, isArgus() && Boolean(argus) && !state.zone,
      !reducedMotion.matches && !document.hidden, center, radius, view);
    const canShowShip = Boolean(region && huntAvailable(state.edition, state.expansion) && !state.cinematic && !state.audioTour?.tour && !sightings?.suppressed && !state.city &&
      !element.inert && !element.hasAttribute('data-handoff'));
    const markers = [];
    if (canShowShip) {
      const anchor = sightingRegionAnchor(state.region);
      const fixedShips = sightings.fixedAt?.(state.region) || [];
      for (const { sighting, collected } of fixedShips) {
        const formation = sighting.formation;
        if (!formation) continue;
        if (state.zone && !formation.zones?.includes(state.zone)) continue;
        let position;
        if (plane && flatSurface) {
          const [fx, fy, depth] = project(...chartPoint(regionChart(region), ...formation.uv));
          if (depth > 0) position = [fx, fy];
        }
        if (!position) continue;
        const vesselSize = Math.min(width, height) * .092 * (formation.scale || 1) * Math.pow(Math.max(.6, view.scale), .45);
        markers.push({
          sighting,
          anchor,
          position,
          size: vesselSize,
          collected,
          persistent: true,
          clampToViewport: false,
          delay: formation.delay || 0,
        });
      }
      const ship = !state.zone ? sightings.shipAt(state.region) : undefined;
      if (ship) {
        const limb = [center[0] + radius * .59, center[1] - radius * .79];
        const randomUv = state.region === 'outland' ? [.15, .17] : [.72, -.04];
        const [x, y, depth] = plane && flatSurface ? project(...chartPoint(flatMapExtent(region), ...randomUv)) : [];
        markers.push({
          sighting: ship,
          anchor,
          position: depth > 0 ? [x, y] : limb,
          size: Math.min(width, height) * .13,
          collected: false,
          persistent: false,
          clampToViewport: true,
          delay: 0,
        });
      }
    }
    sightingMarkers.update({ markers, width, height, visible: canShowShip });
    const cityMix = !plane && !brokenWorld ? cityFadeStep(now) : 0;
    const cityFading = Boolean(!plane && !brokenWorld && cityFade && cityFade.alpha !== cityFade.targetAlpha);
    const chartMotion = flatSurface?.animated && !reducedMotion.matches && !document.hidden;
    const monumentOptions = {
      nowMs: now,
      animTimeMs: monumentAnimTime,
      hoveredId: hoveredLandmarkId,
      onReady: onMonumentReady,
    };
    const activeWorldMonuments = monumentWorld && !state.layoutEditing && element.dataset.texture === 'game'
      ? (() => {
        const baseMonuments = active3DLandmarksForState(state, { world: monumentWorld, scale: view.scale, focusedId: monumentFocus?.id || null, focusProgress: monumentFocus?.blend || 0 });
        const launchMonuments = monumentWorld === 'azeroth'
          ? launchEvent3DMonuments(state, state.catalog, view.scale, monumentAnimTime)
          : [];
        const launchIds = launchMonuments.length ? new Set(launchMonuments.map(m => m.id)) : null;
        const filteredBase = launchIds ? baseMonuments.filter(m => !launchIds.has(m.id)) : baseMonuments;
        const combined = [...filteredBase, ...activeBossesNow, ...launchMonuments];
        return combined.length ? combined : null;
      })()
      : null;
    const hasFloatingMonuments = Boolean(
      activeWorldMonuments?.some(m => m.floating || m.placement?.spinSpeed || m.placement?.isMoving) && !reducedMotion.matches && !document.hidden,
    );
    const launchVfx = !plane && !brokenWorld && onAzeroth && !state.layoutEditing && element.dataset.texture === 'game'
      ? activeLaunchEventVfx(state, monumentAnimTime)
      : null;
    const launchVfxAnimated = Boolean(launchVfx && launchVfx.count > 0 && !reducedMotion.matches && !document.hidden);
    let monumentFading = false;
    const idleFloatOnly = hasFloatingMonuments && !cameraMotion && !animated && !fireAnimated && !launchVfxAnimated && !clouds && !cityFading && !monumentFading;
    const interval = state.flightSim
      ? 0
      : plane
        ? ((chartMotion || hasFloatingMonuments) && !cameraMotion ? 32 : 0)
        : idleFloatOnly ? 33 : surface?.frameInterval ?? 0;
    const redraw = brokenWorld ? lastFrame === -Infinity || cameraMoving : now - lastFrame >= interval;
    if (redraw) {
      if (plane) {
        const effectTime = flatSurface?.animated ? chartMotion ? now : 0 : undefined;
        let minimapOverlay = null;
        if (basemap === 'minimap' && region?.id) {
          const activeZoneObj = state.zone ? state.catalog?.zoneById?.get(state.zone) : null;
          if (CASC_REGION_ART_SUBRECTS[region.id]) {
            const miniImg = loadRegionMinimapImage(region.id, () => { lastFrame = -Infinity; schedule(); });
            if (miniImg) {
              const outline = realmOutline(region.id);
              minimapOverlay = {
                image: miniImg,
                rect: calibrateCascRegionRect(region.id, regionChart(region)),
                ...(outline ? { outline } : {}),
                ...(region.id === 'deepholm' ? { rimBackdrop: true } : {}),
              };
            }
          } else if (region.id === 'shadowlands') {
            const slHubIds = new Set(['bastion', 'maldraxxus', 'ardenweald', 'revendreth', 'the-maw']);
            const slZones = [];
            for (const z of state.catalog?.zones || []) {
              if (z.region !== 'shadowlands' || !z.bounds || !slHubIds.has(z.id) || !CASC_REGION_ART_SUBRECTS[z.id]) continue;
              const miniImg = loadRegionMinimapImage(z.id, () => { lastFrame = -Infinity; schedule(); });
              if (miniImg) {
                const zChart = localZoneChart(region, z);
                slZones.push({
                  image: miniImg,
                  rect: calibrateCascRegionRect(z.id, zChart),
                  clipRect: zChart,
                  ellipseClip: activeZoneObj?.id !== z.id,
                });
              }
            }
            if (activeZoneObj?.id && !slHubIds.has(activeZoneObj.id) && CASC_REGION_ART_SUBRECTS[activeZoneObj.id] && activeZoneObj.bounds) {
              const miniImg = loadRegionMinimapImage(activeZoneObj.id, () => { lastFrame = -Infinity; schedule(); });
              if (miniImg) {
                const zChart = localZoneChart(region, activeZoneObj);
                slZones.push({
                  image: miniImg,
                  rect: calibrateCascRegionRect(activeZoneObj.id, zChart),
                  clipRect: zChart,
                  ellipseClip: false,
                });
              }
            }
            if (slZones.length) minimapOverlay = { zones: slZones };
          } else if (activeZoneObj?.id && CASC_REGION_ART_SUBRECTS[activeZoneObj.id] && activeZoneObj.bounds) {
            const miniImg = loadRegionMinimapImage(activeZoneObj.id, () => { lastFrame = -Infinity; schedule(); });
            if (miniImg) {
              const zChart = localZoneChart(region, activeZoneObj);
              minimapOverlay = {
                image: miniImg,
                rect: calibrateCascRegionRect(activeZoneObj.id, zChart),
                clipRect: zChart,
                keepBase: true,
              };
            }
          }
        }
        const res = flatSurface?.draw(width, height, center, flatFocus, flatTransform[2], { ...flatPose, scale: view.scale }, effectTime, activeWorldMonuments, monumentOptions, minimapOverlay);
        if (res?.animatingFade) monumentFading = true;
      } else if (brokenWorld) {
        let argusMinimap = null;
        if (basemap === 'minimap') {
          const argusZoneIds = ['krokuun', 'eredath-macaree', 'antoran-wastes'];
          if (state.zone && argusZoneIds.includes(state.zone)) {
            const zImg = loadRegionMinimapImage(state.zone, () => { lastFrame = -Infinity; schedule(); });
            if (zImg) argusMinimap = { activeZone: { id: state.zone, image: zImg } };
          } else {
            const allZones = [];
            for (const zid of argusZoneIds) {
              const place = state.catalog?.zoneById?.get(zid);
              const zImg = loadRegionMinimapImage(zid, () => { lastFrame = -Infinity; schedule(); });
              if (place && zImg) allZones.push({ id: zid, place, image: zImg });
            }
            if (allZones.length) argusMinimap = { allZones };
          }
        }
        argus?.draw(width, height, center, radius, view, undefined, argusMinimap);
      } else {
        const chartProgress = handoffFrame?.chartProgress ?? 1;
        const phase = animated && chartProgress > .5 ? now % 9200 / 9200 * 2 * Math.PI : -1;
        const sword = onAzeroth && !state.layoutEditing && element.dataset.texture === 'game'
          ? silithusSwordSite(state.catalog, state.expansion, state.zone) : undefined;
        const fireTime = fireAnimated ? (now % 3600000) / 1000 : 0;
        const orbitalClouds = orbitalCloudWeight > 0 ? [orbitalCloudWeight, clouds ? (now % 3600000) / 1000 : 0] : null;
        const worldMinimapRegions = (basemap === 'minimap' && sharedAzerothGlobe)
          ? globeRegionEntries
          : null;
        const resolvedRegionId = sharedAzerothGlobe
          ? (cameraEntry?.regionId || terrainFallback?.id || null)
          : (terrainFallback?.id || null);
        const resolvedRegionRect = sharedAzerothGlobe
          ? (cameraEntry?.rect || (terrainFallback ? toAtlasRect(terrainFallback) : null))
          : (terrainFallback ? toAtlasRect(terrainFallback) : null);
        const tiltNow = activeTilt();
        const flightCamNow = state.flightSim ? activeFlightCamera : null;
        if (!state.flightSim && activeFlightCamera) activeFlightCamera = null;
        const maelstromActive = onAzeroth && !region?.standaloneChart && !standaloneZone() && element.dataset.texture === 'game';
        const maelstromRiftActive = state.edition === 'retail' && availableAtExpansion(state.expansion, 'the-maelstrom');
        if (animated) lastMaelstromTime = (now % 3600000) / 1000;
        const maelstromTime = reducedMotion.matches ? 12.4 : lastMaelstromTime;
        const earth3d = (Math.abs(tiltNow) > 0.001 || Math.abs(view.bearing || 0) > 0.001 || basemap === 'minimap' || Boolean(flightCamNow))
          ? {
              tilt: tiltNow,
              bearing: view.bearing || 0,
              regionId: resolvedRegionId,
              regionRect: resolvedRegionRect,
              worldMinimapRegions,
              basemap,
              flightCamera: flightCamNow,
              maelstrom: maelstromActive ? {
                active: true,
                time: maelstromTime,
                rift: maelstromRiftActive ? 1 : 0,
                zoom: Math.max(0, Math.min(1, (view.scale - 1) / 2.6)),
              } : null,
              onDemReady: () => { lastFrame = -Infinity; schedule(); },
            }
          : null;
        const res = surface.draw(width, height, center, radius, textureView, phase,
          clouds ? now % 42000 / 42000 * chartProgress : 0, handoffFrame?.light, sword, Boolean(state.zone && !state.city), cityMix, fire, fireTime,
          activeWorldMonuments, monumentOptions, orbitalClouds, earth3d, launchVfx);
        if (res?.animatingFade) monumentFading = true;
      }
      lastFrame = now;
    }
    if (gatheringRenderer) {
      const gs = state.gathering;
      const gActive = isGatheringActive(gs) && !state.worlds && !state.cinematic && !state.flightSim && !state.audioTour?.tour && !state.layoutEditing;
      const selectedGatheringKey = gatheringHooks?.getSelectedKey?.() || null;
      const activePoiCats = gActive
        ? Object.entries(gs.poiCategories || {}).filter(([, v]) => v).map(([k]) => k).sort().join(',')
        : '';
      const activeClassTrainers = gActive && gs.poiCategories?.['class-trainer']
        ? Object.entries(gs.classTrainers || {}).filter(([, v]) => v).map(([k]) => k).sort().join(',')
        : '';
      const activeProfTrainers = gActive && gs.poiCategories?.['prof-trainer']
        ? Object.entries(gs.profTrainers || {}).filter(([, v]) => v).map(([k]) => k).sort().join(',')
        : '';
      const pinnedKey = gActive && gs.pinnedSearch
        ? (gs.pinnedSearch.key || `${gs.pinnedSearch.zoneId || ''}:${gs.pinnedSearch.label || ''}:${gs.pinnedSearch.x ?? ''}:${gs.pinnedSearch.y ?? ''}`)
        : '';
      const shardId = gActive ? shardForState(state.edition, state.expansion).id : '';
      const poiShardLoaded = gActive ? (getCachedPoiShard(shardId) ? 1 : 0) : 0;
      const questShardLoaded = gActive ? (getCachedQuestShard(shardId) ? 1 : 0) : 0;
      const terrainLoaded = gActive && gs.showRoute && region?.id ? (getCachedTerrainGrid(region.id) ? 1 : 0) : 0;
      const nextGathKey = gActive
        ? `${key}|${basemap}|${hoveredGatheringKey || ''}|${selectedGatheringKey || ''}|${gs.nodeId ?? ''}|${gs.hoveredNodeId ?? ''}|${gs.rareOnly ? 1 : 0}|${gs.showRoute ? 1 : 0}|${gs.routeTarget || 'auto'}|${gs.routeDensity || 'balanced'}|${gs.travelMode || 'auto'}|${gs.maxSkill ?? ''}|${gs.query || ''}|${gs.enabled ? 1 : 0}|${Object.values(gs.categories || {}).map(v => (v ? 1 : 0)).join('')}|${gs.poiFaction || 'all'}|${gs.activeItemId ?? ''}|${gs.activeQuestId ?? ''}|${pinnedKey}|${activePoiCats}|${activeClassTrainers}|${activeProfTrainers}|${poiShardLoaded}|${questShardLoaded}|${terrainLoaded}|${getIconAtlasVersion()}|${gatheringHooks?.getDataStamp?.() || ''}`
        : 'off';
      if (nextGathKey !== gatheringDrawKey) {
        gatheringDrawKey = nextGathKey;
        if (gActive) {
          gatheringRenderer.render({
            state,
            project,
            width,
            height,
            scale: view.scale,
            world,
            plane,
            region,
            basemap,
            selectedNodeKey: selectedGatheringKey,
            hoveredHitKey: hoveredGatheringKey,
          });
        } else {
          gatheringRenderer.clear();
          hoveredGatheringKey = null;
        }
      }
    }
    if (frameListeners.size) {
      const can3D = canOrbit() && !state.layoutEditing && !state.cinematic && !state.audioTour?.tour;
      const hasPlaneBasemap = Boolean(
        (region?.id && (CASC_REGION_ART_SUBRECTS[region.id] || region.id === 'shadowlands'))
        || (state.zone && CASC_REGION_ART_SUBRECTS[state.zone])
      );
      const canBasemap = (plane ? hasPlaneBasemap : brokenWorld || canOrbit()) && !state.layoutEditing && !state.cinematic && !state.audioTour?.tour;
      const pose = {
        tilt: view.tilt || 0,
        bearing: view.bearing || 0,
        scale: view.scale,
        can3D,
        canBasemap,
        width,
        height,
        center,
        radius,
        regionId: region?.id || null,
        basemap,
      };
      for (const cb of frameListeners) cb(pose);
    }
    if (cameraMotion && !cameraMotion.pausedAt || monumentBlendAnimating || animated || fireAnimated || launchVfxAnimated || clouds || formationMotion || chartMotion || cityFading || hasFloatingMonuments || monumentFading) schedule();
  }

  function schedule() {
    if (frameRequest !== undefined || element.hidden) return;
    frameRequest = requestAnimationFrame(render);
  }

  function refresh(instantCity = false) {
    if (state.region === wanderingIsle.id && !state.cinematic) wanderingPaused ??= performance.now();
    else if (wanderingPaused !== undefined) {
      wanderingStarted += performance.now() - wanderingPaused;
      wanderingPaused = undefined;
    }
    if (element.hidden) return;
    schedule();
    if (placementCatalog !== state.catalog) {
      placementCatalog = state.catalog;
      textureKey = overlayKey = undefined;
    }
    const key = [state.edition, state.expansion.id, state.region, state.zone, state.city, state.capitals, state.instanceFloor].join();
    if (textureKey === key) return textureReady;
    textureKey = key;
    cityCutInstant = Boolean(instantCity);
    if (!isArgus()) argusChart.hidden = true;
    clearTimeout(viewportTimer);
    return textureReady = paintGameMap(++updateId);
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

  function regionLayer(catalog, region) {
    if (region.originalRegion) {
      const original = region.originalRegion;
      return regionLayer(catalog, original).then(layer => registerLayer(layer, regionChart(region)));
    }
    const key = [catalog.id, region.id, region.image || '', region.maskProfile || '', region.midnightNorth ? 'mn' : ''].join('|');
    if (!regionalLayers.has(key)) {
      const repair = continentTitleRepair(catalog.id, region.id, region.titleRepairProfile);
      const repairImage = repair ? imageAt(repair).catch(() => null) : Promise.resolve(null);
      const layer = Promise.all([imageAt(region.image), repairImage]).then(([image, titleRepair]) => {
        let artwork = image;
        if (region.id === 'dragon-isles') artwork = clipDragonIslesSurface(image);
        else if (region.id === 'draenor') artwork = clipDraenorArtwork(image);
        else if (region.id === 'vashjir') artwork = clipVashjirArtwork(image);
        else if (region.id === 'nazjatar') artwork = clipNazjatarArtwork(image);
        else if (catalog.id === 'retail' && retailSurfaceRegions.includes(region.id)) artwork = clipRetailContinent(image, region.id);
        else if (region.chartSize) artwork = prepareMidnightChart(image, region.id);
        else if (region.id === 'telogrus-rift') artwork = clipRealmArtwork(image, region.id);
        else if (region.projection === 'plane') artwork = clipMapFragments(image, region.id);
        else if (region.diagram || !isAzeroth(region)) artwork = softenOffworldChart(image, region.id);
        else {
          const activeFrame = regionChart(catalog.regionById.get(region.id));
          const landRings = catalog.targets.get(region.id).filter(target => target.registered)
            .flatMap(target => target.paths.map(ring => ring.map(([x, y]) =>
              [(x - activeFrame[0]) / activeFrame[2], (y - activeFrame[1]) / activeFrame[3]])));
          let plate = image;
          if (titleRepair && catalog.id === 'retail') {
            // TBC/Wrath pigment masks need the land and water beneath the title.
            plate = document.createElement('canvas');
            plate.width = image.naturalWidth;
            plate.height = image.naturalHeight;
            plate.getContext('2d').drawImage(image, 0, 0);
            applyContinentTitleRepair(plate, titleRepair);
          }
          artwork = maskRegion(plate, region, catalog.id, landRings);
          if (titleRepair && catalog.id !== 'retail') applyContinentTitleRepair(artwork, titleRepair);
        }
        const verifiedCoast = catalog.id !== 'retail' ||
          ['kalimdor', 'eastern-kingdoms', 'dragon-isles', 'vashjir', ...retailSurfaceRegions].includes(region.id);
        const isCutout = verifiedCoast || !isAzeroth(region) || Boolean(region.diagram);
        const rect = regionChart(region);
        const shoreline = verifiedCoast ? shorelineOutline(artwork, rect) : [];
        return { image: artwork, rect, shoreline, masked: isCutout,
          reveal: isAzeroth(region) || region.projection === 'plane' ? undefined : [.48, .75] };
      });
      regionalLayers.set(key, layer.catch(error => {
        regionalLayers.delete(key);
        throw error;
      }));
    }
    return regionalLayers.get(key);
  }

  function baseAt(catalog, region) {
    const world = region?.diagram || region?.mapParent ? region.id : region?.world || 'azeroth';
    if (!bases.has(catalog)) bases.set(catalog, new Map());
    const worldBases = bases.get(catalog);
    if (!worldBases.has(world)) {
      const tint = world === 'draenor' ? draenorOceanTint : world === 'argus' ? [65, 65, 81] :
        region?.surfaceParent ? [37, 71, 77] : [64, 68, 80];
      const base = world !== 'azeroth'
        ? Promise.resolve({ image: region?.projection === 'plane' ? null : paintedOcean({ tint }), regions: new Map(), catalog })
        : canonicalSurface(catalog);
      worldBases.set(world, base.catch(error => {
        worldBases.delete(world);
        throw error;
      }));
    }
    return worldBases.get(world);
  }

  function dreamEchoAt(catalog, expansion) {
    if (dreamEchoes.get(catalog)?.expansion === expansion) return dreamEchoes.get(catalog).image;
    const image = baseAt(catalog).then(base => {
      const visible = id => availableAtExpansion(expansion, id);
      const land = [...base.regions].flatMap(([id, layer]) => id !== 'vashjir' && visible(id) ? [layer] : []);
      const islands = base.islands.filter(island => visible(island.id === 'khaz-algar' || island.id === 'siren-isle' ? 'khaz-algar' : 'the-maelstrom'));
      return paintEmeraldDreamEcho([...land, ...islands]);
    }).catch(error => {
      if (dreamEchoes.get(catalog)?.image === image) dreamEchoes.delete(catalog);
      throw error;
    });
    dreamEchoes.set(catalog, { expansion, image });
    return image;
  }

  async function canonicalSurface(catalog) {
    const historical = catalog.id !== 'retail';
    const expansion = catalog.expansion;
    const regionAvailable = id => !expansion || availableAtExpansion(expansion, id);
    const verified = new Set(['kalimdor', 'eastern-kingdoms', 'dragon-isles', 'vashjir', ...retailSurfaceRegions]);
    const candidates = catalog.regions.filter(region => verified.has(region.id) && regionAvailable(region.id));
    const loaded = await Promise.all(candidates.map(region => regionLayer(catalog, region)
      .then(layer => [region.id, layer]).catch(() => null)));
    const regions = new Map(loaded.filter(Boolean));
    const ids = new Set(regions.keys());
    let base;
    let worldDetail;
    let maelstromHall;
    let cutaway = null;
    let islands = [];
    const surfaceInlays = [];
    let layers = [...regions.values()];
    if (historical) base = await loadPaintedGlobe(catalog.image, ids);
    else {
      const hasKhazAlgar = regionAvailable('khaz-algar');
      const hasDragonIsles = regionAvailable('dragon-isles');
      const hasMaelstrom = regionAvailable('the-maelstrom');
      const dornZone = hasKhazAlgar && catalog.zoneById.get('isle-of-dorn');
      const sirenZone = hasKhazAlgar && catalog.zoneById.get('siren-isle');
      const khazAlgar = hasKhazAlgar && catalog.regionById.get('khaz-algar');
      const dragonIsles = hasDragonIsles && catalog.regionById.get('dragon-isles');
      const zaralekZone = hasDragonIsles && catalog.zoneById.get(zaralekCavern.id);
      const [world, repairs, maelstrom, dornSource, sirenSource, rift, lostIsles, kezan, depths, hall, zaralekSource] = await Promise.all([
        imageAt(catalog.image), imageAt(overviewTitleRepair).catch(() => null),
        hasMaelstrom ? imageAt(catalog.regionById.get('the-maelstrom').image).catch(() => null) : Promise.resolve(null),
        dornZone ? imageAt(dornZone.image).catch(() => null) : Promise.resolve(null),
        sirenZone ? imageAt(sirenZone.image).catch(() => null) : Promise.resolve(null),
        hasMaelstrom ? imageAt(catalog.zoneById.get('the-maelstrom-rift').image).catch(() => null) : Promise.resolve(null),
        hasMaelstrom ? imageAt(catalog.zoneById.get('the-lost-isles').image).catch(() => null) : Promise.resolve(null),
        hasMaelstrom ? imageAt(catalog.zoneById.get('kezan').image).catch(() => null) : Promise.resolve(null),
        khazAlgar ? imageAt(khazAlgar.image).catch(() => null) : Promise.resolve(null),
        regionAvailable('heart-of-azeroth') ? imageAt(catalog.regionById.get('heart-of-azeroth')?.image).catch(() => null) : Promise.resolve(null),
        zaralekZone ? imageAt(zaralekZone.image).catch(() => null) : Promise.resolve(null),
      ]);
      const paper = retailOverviewPaint(world, repairs);
      let dorn;
      let siren;
      if (khazAlgar) {
        const dornDetail = dornSource && clipIsleOfDornDetail(dornSource);
        dorn = {
          id: khazAlgar.id,
          image: isleOfDornOverview(clipIsleOfDorn(paper), dornDetail),
          rect: chartRect(worldChart, khazAlgar.surface.bounds),
          masked: true,
        };
        dorn.shoreline = shorelineOutline(dorn.image, dorn.rect);
        if (dornDetail) surfaceInlays.push({ ...dorn, image: dornDetail });
        const sirenDetail = sirenSource && clipSirenIsleDetail(sirenSource);
        siren = sirenDetail && {
          id: 'siren-isle',
          image: sirenDetail,
          rect: chartRect(worldChart, sirenIsleSurfaceBounds(khazAlgar.surface)),
          masked: true,
        };
        if (siren) {
          siren.shoreline = shorelineOutline(siren.image, siren.rect);
          surfaceInlays.push(siren);
        }
        ids.add(khazAlgar.id);
      }
      base = composeRetailWorld(world, catalog.regions.filter(region => regionAvailable(region.id)), ids);
      const details = [];
      layers = [...regions].flatMap(([id, layer]) => {
        if (catalog.regionById.get(id).reveal) {
          details.push(layer);
          return [];
        }
        const image = repairs ? retailRegionOverview(id, layer.image, paper) : layer.image;
        if (image !== layer.image) details.push(layer);
        return [{ ...layer, image }];
      });
      if (details.length) worldDetail = {
        image: composeChart(null, details, true),
        rect: textureBounds, masked: true, reveal: retailDetailReveal,
      };
      const position = (u, v) => chartPoint(worldChart, u, v);
      if (hall) maelstromHall = maelstromHallLayer(hall, position);
      const goblinIslands = maelstrom ? goblinSurfaceLayers(maelstrom, position, lostIsles).map(layer => {
        const rect = retailPlacementPlace(catalog, layer.id).editorRect;
        const registered = registerLayer(layer, rect);
        return { ...registered, shoreline: shorelineOutline(registered.image, rect) };
      }) : [];
      islands = [...(dorn ? [dorn] : []), ...(siren ? [siren] : []), ...goblinIslands];
      if (hasMaelstrom) surfaceInlays.push(...maelstromDetailLayers(goblinIslands, rift, kezan, position));
      layers.push(...islands);
      const cutaways = [];
      if (depths && khazAlgar) {
        const rect = regionChart(khazAlgar);
        const image = clipKhazDepth(depths);
        const khazCutaway = { image, rect, masked: true, cutaway: true, reveal: dornCutawayReveal };
        regions.set(khazAlgar.id, khazCutaway);
        surfaceInlays.unshift(khazCutaway);
        cutaways.push(khazCutaway);
      }
      if (zaralekSource && dragonIsles && zaralekZone) {
        const image = clipZaralekCavern(zaralekSource);
        const rect = localZoneChart(dragonIsles, zaralekZone);
        const zaralekLayer = {
          id: zaralekZone.id,
          image,
          rect,
          masked: true,
          cutaway: true,
          nativeSurface: true,
          reveal: zaralekCutawayReveal,
        };
        surfaceInlays.push(zaralekLayer);
        cutaways.push(zaralekLayer);
      }
      if (cutaways.length === 1) cutaway = cutaways[0];
      else if (cutaways.length > 1) {
        const [worldLeft, , worldWidth] = textureBounds;
        const west = Math.min(...cutaways.map(layer => layer.rect[0]));
        const top = Math.min(...cutaways.map(layer => layer.rect[1]));
        const east = Math.max(...cutaways.map(layer => layer.rect[0] + layer.rect[2]));
        const bottom = Math.max(...cutaways.map(layer => layer.rect[1] + layer.rect[3]));
        const wraps = west < worldLeft || east > worldLeft + worldWidth;
        const rect = [wraps ? worldLeft : west, top, wraps ? worldWidth : east - west, bottom - top];
        cutaway = { ...composeZoneMosaics(cutaways, rect, true), cutaway: true, reveal: dornCutawayReveal };
      }
    }
    const image = layers.length ? composeChart(base, layers) : base;
    const chartedIslands = [...catalog.regions, ...(catalog.telAbim ? [catalog.telAbim] : [])]
      .filter(region => (region.seaIsland || region.id === telAbim.id) && region.anchor).map(region =>
      chartPoint(worldChart, ...(catalog.layout === 'cartographic' ? region.cartographicAnchor || region.anchor : region.anchor)));
    const land = indexSeaLand(image, textureBounds, paintedOcean());
    const seaLand = (x, y, w, h) => land(x, y, w, h) || chartedIslands.some(([islandX, islandY]) => {
      const longitude = worldXNear(islandX, x + w / 2);
      return longitude > x - 22 && longitude < x + w + 22 && islandY > y - 17 && islandY < y + h + 17;
    });
    const decorationPlacements = placeSeaDecorations(catalog.id, seaLand);
    return { image, regions, catalog, worldDetail, cutaway, islands, surfaceInlays, maelstromHall, seaLand, decorationPlacements, ...seaLayout(regions, historical, islands) };
  }

  function globeDetails(base, layers) {
    if (!base.worldDetail) return layers;
    const [first, ...rest] = layers;
    if (!first || first.reveal) return [base.worldDetail, ...layers];
    if (!combinedRegionalLayers.has(first)) {
      combinedRegionalLayers.set(first, {
        image: composeChart(null, [base.worldDetail, first], true),
        rect: textureBounds, masked: true, reveal: base.worldDetail.reveal,
      });
    }
    return [combinedRegionalLayers.get(first), ...rest];
  }
  async function paintArgus(request, region, place) {
    ensureArgusSurface();
    const install = (selected, detail) => {
      ensureArgusSurface();
      lastArgusZoneArgs = [selected, detail];
      argus.zone(selected, detail);
      argusChart.hidden = !selected || Boolean(detail?.detailAnchor);
      if (!argusChart.hidden) argusChart.src = selected.src;
      overlayKey = undefined;
      element.dataset.texture = 'game';
      element.dataset.artLevel = selected ? 'zone' : 'region';
      element.dataset.artPlace = selected ? detail.id : region.id;
      element.dataset.zoneTiles = selected ? 1 : 0;
      lastFrame = -Infinity;
      schedule();
    };
    if (!place || element.dataset.artPlace === region.id || !element.dataset.artPlace) install();
    if (!place) return;
    const activeFloor = place.instanceFloors?.length ? instanceFloorFor(place, state.instanceFloor) : null;
    const selected = await imageAt(activeFloor?.image || place.image);
    if (request === updateId) install(selected, place);
  }

  function loadTile(zone) {
    const activeFloor = zone.id === (state.city || state.zone) && zone.instanceFloors?.length
      ? instanceFloorFor(zone, state.instanceFloor)
      : null;
    return imageAt(activeFloor?.image || zone.image).then(image => ({ image, place: zone }), () => null);
  }

  function surfaceAtlas(base) {
    if (surfaceAtlases.has(base)) return surfaceAtlases.get(base);
    const regions = base.catalog.regions.filter(region => base.regions.has(region.id) &&
      isAzeroth(region) && !region.diagram && !region.standaloneChart);
    if (!regions.length) return null;
    const frames = [...regions.map(regionChart), ...base.surfaceInlays.map(layer => layer.rect)];
    const [worldLeft, , worldWidth] = textureBounds;
    const west = Math.min(...frames.map(([x]) => x));
    const top = Math.min(...frames.map(([, y]) => y));
    const east = Math.max(...frames.map(([x, , w]) => x + w));
    const wraps = west < worldLeft || east > worldLeft + worldWidth;
    const left = wraps ? worldLeft : west;
    const right = wraps ? worldLeft + worldWidth : east;
    const bottom = Math.max(...frames.map(([, y, , h]) => y + h));
    const atlas = {
      base, regions, rect: [left, top, right - left, bottom - top],
      pending: new Set(regions), mosaics: new Map(), loading: 0, batch: [],
    };
    const detailInlays = base.surfaceInlays.filter(layer => !layer.cutaway || layer.nativeSurface);
    if (detailInlays.length) atlas.detail = composeZoneMosaics(detailInlays, atlas.rect, true);
    surfaceAtlases.set(base, atlas);
    return atlas;
  }

  function primeSurfaceAtlas(atlas, preferred) {
    if (atlas !== activeAtlas || !atlas.pending.size || atlas.loading >= 2 || userInteracting()) return;
    const { base } = atlas;
    const distance = region => 1 - projectSphere(...regionAnchor(base.catalog.id, region), view)[2];
    const regions = [...atlas.pending].sort((a, b) =>
      Number(b.id === preferred) - Number(a.id === preferred) || distance(a) - distance(b));
    for (const region of regions.slice(0, 2 - atlas.loading)) {
      atlas.pending.delete(region);
      atlas.loading++;
      const targets = base.catalog.targets.get(region.id);
      const zones = targets.map(target => target.zone).filter(zone => zone.image && zone.kind !== 'portal' && !isDornSurface(region, zone) && !isSirenIsleSurface(region, zone) && !isZaralekSurface(region, zone));
      // A finished region can release its decoded sources. The stitched canvas
      // remains resident, and the browser still caches the individual images.
      const cacheKey = `${base.catalog.id}/${region.id}/${region.image || ''}/${zones.map(z => z.image).join('|')}`;
      const prior = reusableMosaics.get(cacheKey);
      const cached = prior?.tiles.length === zones.length ? prior : undefined;
      const tileLoad = cached ? Promise.resolve([]) : Promise.all(zones.map(loadTile));
      tileLoad.then(async results => {
        const tiles = results.filter(Boolean);
        if (cached) {
          atlas.mosaics.set(region.id, { layer: registerLayer(cached.layer, regionChart(region)), tiles: cached.tiles });
        } else if (tiles.length) {
          const layer = await zoneMosaicAsync(region, targets, tiles, base.regions.get(region.id).image, true, base.catalog.id, true,
            () => atlas !== activeAtlas);
          if (!layer) {
            atlas.pending.add(region);
            return;
          }
          const mosaic = { layer, tiles: tiles.map(({ place }) => ({ place })) };
          atlas.mosaics.set(region.id, mosaic);
          for (const { place } of tiles) images.delete(place.image);
          if (tiles.length === zones.length) reusableMosaics.set(cacheKey, mosaic);
        } else return;
        atlas.batch.push(region.id);
      }).catch(() => {}).finally(() => {
        atlas.loading--;
        if (!atlas.loading && atlas.batch.length) {
          atlas.batch.length = 0;
          // Catalog order is invariant as the camera moves or requests finish.
          const mosaics = atlas.regions.map(area => atlas.mosaics.get(area.id)).filter(Boolean);
          atlas.detail = composeZoneMosaics([...mosaics.map(mosaic => mosaic.layer), ...base.surfaceInlays.filter(layer => !layer.cutaway || layer.nativeSurface)], atlas.rect, true);
          atlas.tiles = mosaics.flatMap(mosaic => mosaic.tiles);
          atlas.render?.();
        }
        if (!atlas.loading && !userInteracting()) primeSurfaceAtlas(atlas, preferred);
      });
    }
  }

  async function paintSurfaceAtlas(request, base, region, place, install) {
    const atlas = activeAtlas = surfaceAtlas(base);
    if (!atlas) return false;
    const baseChanged = Boolean(visibleBase && visibleBase !== base);
    const focusedCity = place?.kind === 'capital' && place.image ? place : null;
    if (!focusedCity) fadeOutCity(cityCutInstant || baseChanged);
    else if (baseChanged) fadeOutCity(true);
    const chosen = state.capitals && place?.kind !== 'capital' ?
      base.catalog.zones.filter(city => surfaceCapital(city) && city.zone === place?.id) : [];
    const darnassusPast = place?.id === 'darnassus' ? base.catalog.zoneById.get(historicalTeldrassilId) : null;
    const alternatives = [...chosen, ...(darnassusPast?.image ? [darnassusPast] : []),
      ...(place?.chartParent && place.kind !== 'capital' && place.image ? [place] : [])];
    let inlay;
    let focusedCityLayer;
    const selection = [darnassusPast?.id || (place?.chartInset || place?.chartParent ? place.id : null), state.capitals, state.expansion.id].join('/');
    let native = atlas.native?.selection === selection ? atlas.native : undefined;
    let pending;
    let failed;
    const hall = region?.id === 'the-maelstrom' && availableAtExpansion(state.expansion, 'heart-of-azeroth') ? base.maelstromHall : null;
    const renderAtlas = () => {
      const detail = inlay || hall ? composeZoneMosaics([atlas.detail, inlay, hall].filter(Boolean), atlas.rect, true) : atlas.detail;
      const cutaway = base.cutaway || base.surfaceInlays.find(layer => layer.cutaway);
      const tiles = atlas.tiles || [];
      const depthTiles = atlas.mosaics.get('khaz-algar')?.tiles || [];
      const hasDepthCharts = [...khazDepthZones].every(id => depthTiles.some(tile => tile.place.id === id));
      const layers = cutaway && hasDepthCharts
        ? [detail, { ...cutaway, fadeOut: khazDetailReveal }] : [cutaway, detail];
      const hasPlace = place && (inlay || focusedCityLayer || native?.ids.includes(place.id) || tiles.some(tile => tile.place.id === place.id) ||
        isDornSurface(region, place) || isSirenIsleSurface(region, place) || isZaralekSurface(region, place) ||
        isMaelstromSurface(region, place) && base.surfaceInlays.some(layer => layer.id === place.id));
      install(base, layers.filter(Boolean), hasPlace ? 'zone' : region ? 'region' : 'world', tiles.length, tiles, native);
      if (request === updateId) element.dataset.stitchedRegions = [...atlas.mosaics.keys()].sort().join(' ');
    };
    atlas.render = renderAtlas;
    const cities = place?.chartInset ? [...chosen, place] : chosen;
    const nativeSpecFor = targetView => {
      const width = size[0] || element.clientWidth;
      const height = size[1] || element.clientHeight;
      if (!width || !height || !targetView || targetView.scale < nativeDetailReveal[0]) return null;
      const targetCenter = targetView === view && size[0] ? center : cameraCenter(width, height);
      const targetRadius = cameraRadius(width, height) * targetView.scale;
      const viewport = nativeViewport(width, height, targetCenter, targetRadius, targetView);
      if (!viewport) return null;
      const coverage = nativeCoverage(viewport);
      const requested = nativeDetailDensity(viewport, width, height, window.devicePixelRatio || 1);
      const density = nativePatchDensity(coverage, requested);
      return { viewport, coverage, density };
    };
    let staged;
    let staging;
    let stagedFailed;
    atlas.applyStagedNative = () => {
      if (request !== updateId || !staged) return false;
      native = atlas.native = staged;
      staged = undefined;
      renderAtlas();
      return true;
    };
    atlas.stageNative = targetView => {
      if (request !== updateId) return;
      if (staging) return staging;
      const spec = nativeSpecFor(targetView);
      if (!spec) return;
      const { viewport, coverage, density } = spec;
      if (native?.density >= density * .99 && coversNativeViewport(native.rect, viewport) ||
          staged?.density >= density * .99 && coversNativeViewport(staged.rect, viewport) ||
          stagedFailed?.density >= density * .99 && coversNativeViewport(stagedFailed.rect, viewport)) return;
      const load = loadNativeDetail(atlas, coverage, { activeChart, loadTile, cities,
        includeZones: true, available: id => availableAtExpansion(state.expansion, id), density })
        .then(detail => {
          if (request !== updateId) return null;
          if (!detail) {
            stagedFailed = { rect: coverage, density };
            return null;
          }
          const next = { ...detail, selection };
          // Install right away if no native layer is active yet, if we're zoomed below
          // native reveal (e.g. gliding from a continent overview), or if the glide already
          // passed its midpoint before this load completed.
          const pastMidpoint = cameraMotion?.cinematic === 'glide' && (cameraMotion.flyProgress ?? 0) >= .5;
          if (!native || view.scale < nativeDetailReveal[0] || pastMidpoint) {
            native = atlas.native = next;
            staged = undefined;
            renderAtlas();
          } else {
            staged = next;
          }
          return next;
        })
        .catch(() => {
          stagedFailed = { rect: coverage, density };
          return null;
        })
        .finally(() => {
          if (staging === load) staging = undefined;
          if (request === updateId) schedule();
        });
      staging = load;
      return load;
    };
    atlas.requestNative = (targetView = view) => {
      if (request !== updateId) return;
      if (pending) return pending;
      if (staging && targetView === view) return;
      const spec = nativeSpecFor(targetView);
      if (!spec) return;
      const { viewport, coverage, density } = spec;
      if (native?.density >= density * .99 && coversNativeViewport(native.rect, viewport) ||
          failed?.density >= density * .99 && coversNativeViewport(failed.rect, viewport)) return;
      if (staged?.density >= density * .99 && coversNativeViewport(staged.rect, viewport)) {
        native = atlas.native = staged;
        staged = undefined;
        renderAtlas();
        return;
      }
      const isStale = () => {
        if (request !== updateId) return true;
        if (targetView !== view) return false;
        const current = nativeSpecFor(view)?.viewport;
        return Boolean(current && !coversNativeViewport(coverage, current));
      };
      pending = loadNativeDetail(atlas, coverage, { activeChart, loadTile, cities,
        includeZones: true, available: id => availableAtExpansion(state.expansion, id), density, isStale })
        .then(detail => {
          if (request !== updateId || isStale()) return;
          if (!detail) {
            failed = { rect: coverage, density };
            return;
          }
          native = atlas.native = { ...detail, selection };
          renderAtlas();
        })
        .catch(() => { if (!isStale()) failed = { rect: coverage, density }; })
        .finally(() => {
          pending = undefined;
          if (request === updateId) schedule();
        });
      return pending;
    };
    renderAtlas();
    const inlayTiles = Promise.all(alternatives.map(loadTile));
    const cityTile = focusedCity ? loadTile(focusedCity) : null;
    if (!state.layoutEditing && (region || view.scale >= 1.24)) primeSurfaceAtlas(atlas, region?.id);
    if (alternatives.length) {
      const onScreen = (await inlayTiles).filter(Boolean);
      if (request !== updateId) return true;
      const tiles = onScreen.map(tile => tile.place.kind === 'capital' && tile.place.layout ? {
        ...tile, cityOverlay: true, parentFrame: localZoneChart(region, base.catalog.zoneById.get(tile.place.zone)),
      } : tile);
      if (tiles.length) {
        inlay = zoneMosaic(region, base.catalog.targets.get(region.id), tiles, base.regions.get(region.id).image, false, base.catalog.id);
        renderAtlas();
      } else onArtFailure(label('The published zone artwork could not be loaded.'));
    }
    if (cityTile) {
      const loaded = await cityTile;
      if (request !== updateId) return true;
      if (loaded) {
        focusedCityLayer = paintCityOverlay(region, focusedCity, loaded.image, base.catalog.id);
        fadeInCity(focusedCityLayer, cityCutInstant);
        renderAtlas();
      } else onArtFailure(label('The published zone artwork could not be loaded.'));
    }
    return true;
  }

  async function paintGameMap(request, focus) {
    const { catalog } = state;
    const region = catalog.regionById.get(focus?.region || state.region);
    const place = focus || catalog.zoneById.get(state.city || state.zone);
    const dorn = isDornSurface(region, place);
    const display = displayMapRegion(region, place);
    drawnPlace = place?.id;
    const targetScale = !focus && place && region
      ? (state.cinematic ? Math.max(focusFor(region, place).scale, 4.35) : focusFor(region, place).scale)
      : view.scale;
    const wide = region && (region.id === 'outland' || ((isAzeroth(region) || region.id === 'draenor') && !place?.kind && targetScale < 3.55));
    drawnWide = wide;
    const install = (base, layers, stage, count = 0, tiles = [], native) => {
      if (request !== updateId) return;
      if (display?.projection === 'plane') {
        lastPlanarLayers.set(display.id, layers);
        planarSurface(display).texture(layers);
      }
      else {
        const atmosphere = catalog.id !== 'retail' ? 'unexplored' : hasRetailFog(region) ? 'retail-unexplored' : region?.world;
        const details = globeDetails(base, layers);
        visibleSeaLayers = base.seaLand ? details.filter(Boolean) : [];
        lastMainTextureArgs = [base.image, details, atmosphere,
          catalog.id === 'retail' ? retailVortexTexture : undefined, base.fogBand, native];
        ensureMainSurface().texture(...lastMainTextureArgs);
      }
      nativeTileIds = native && new Set(native.ids);
      if (native) {
        element.dataset.nativeDetail = native.ids.join(' ');
        element.dataset.nativeDensity = native.density;
      } else {
        delete element.dataset.nativeDetail;
        delete element.dataset.nativeDensity;
      }
      visibleBase = base;
      if (!activeAtlas || activeAtlas.base !== base) delete element.dataset.stitchedRegions;
      exactTileIds = tiles.length ? new Set(tiles.filter(tile => tile.place.detailOutline).map(tile => tile.place.id)) : undefined;
      overlayKey = undefined;
      element.dataset.texture = 'game';
      element.dataset.artLevel = stage;
      element.dataset.artPlace = stage === 'zone' ? place?.id || '' : region?.id || 'world';
      element.dataset.zoneTiles = count;
      lastFrame = -Infinity;
      schedule();
    };
    try {
      activeAtlas = undefined;
      if (dorn) {
        const base = await baseAt(catalog);
        if (request !== updateId || await paintSurfaceAtlas(request, base, display, place, install)) return;
        install(base, base.surfaceInlays.map(layer => ({ ...layer, reveal: [2.1, 2.7] })), 'zone');
        return;
      }
      if (region?.seaIsland && region.anchor) {
        const base = await baseAt(catalog);
        if (request === updateId) await paintSurfaceAtlas(request, base, display, place, install);
        return;
      }
      if (region?.id === emeraldDreamEcho.id) {
        fadeOutCity(true);
        const image = await dreamEchoAt(catalog, state.expansion);
        install({ image, regions: new Map(), catalog }, [], 'region');
        return;
      }
      if (region?.id === 'shadowlands' || region?.id === 'firelands') {
        fadeOutCity(true);
        const image = await imageAt(place?.image || (region.id === 'firelands' ? firelandsOverview : shadowlandsOverview));
        const rect = place ? localZoneChart(region, place) : regionChart(region);
        install({ regions: new Map(), catalog }, [{ image, rect }], place ? 'zone' : 'region', place ? 1 : 0);
        return;
      }
      if (display?.standaloneChart) {
        fadeOutCity(true);
        const chartTarget = place || region;
        const activeFloor = chartTarget?.instanceFloors?.length ? instanceFloorFor(chartTarget, state.instanceFloor) : null;
        const source = await imageAt(activeFloor?.image || place?.image || region.image);
        const image = place || crustWorlds.has(display.id) ? source : clipRealmArtwork(source, region.id);
        install({ regions: new Map(), catalog }, [{ image, rect: regionChart(display) }], place ? 'zone' : 'region', place ? 1 : 0);
        return;
      }
      if (region?.id === 'argus') {
        fadeOutCity(true);
        await paintArgus(request, region, place);
        return;
      }
      const base = place?.standaloneChart ? { image: paintedOcean({ tint: [28, 50, 46] }),
        regions: new Map(), catalog } : await baseAt(catalog, region);
      if (request !== updateId) return;
      if ((!region || region.id === 'the-maelstrom' || base.regions.has(region.id)) && !place?.standaloneChart &&
        (place?.kind !== 'portal' || isMaelstromSurface(region, place) || isZaralekSurface(region, place)) &&
        await paintSurfaceAtlas(request, base, region, place, install)) return;
      if (!region) {
        fadeOutCity(true);
        install(base, [], 'world');
        return;
      }
      const globeCity = display?.projection !== 'plane' && place?.kind === 'capital' && !place.standaloneChart;
      if (!globeCity) fadeOutCity(cityCutInstant || display?.projection === 'plane' || (visibleBase && visibleBase !== base));
      else if (visibleBase && visibleBase !== base) fadeOutCity(true);
      const canonical = base.regions.get(region.id);
      const regional = place?.standaloneChart ? null : canonical || await regionLayer(catalog, region).catch(() => null);
      if (request !== updateId) return;
      const layers = canonical || !regional ? [] : [regional];
      if (!place || visibleBase !== base || element.dataset.artLevel !== 'zone') install(base, layers, regional ? 'region' : 'world');
      if (!place || place.id === region.id) {
        if (!regional) onArtFailure(label('The published region artwork could not be loaded.'));
        return;
      }
      const targets = catalog.targets.get(region.id);
      const selectedTile = loadTile(place);
      const tilePlaces = nearbyZones(region, place, targets, catalog, wide).map(activeChart);
      const focusZone = place.kind === 'capital' ? place.zone : place.id;
      if (state.capitals) {
        tilePlaces.push(...catalog.zones.filter(city => surfaceCapital(city) && city.zone === focusZone));
      }
      const neighborTiles = region.diagram || place.kind === 'portal' ? Promise.resolve([]) :
        Promise.all(tilePlaces
          .filter(zone => zone.id !== place.id).map(loadTile));
      const [selected, neighbors] = await Promise.all([selectedTile, neighborTiles]);
      if (request !== updateId) return;
      if (!selected) {
        onArtFailure(label('The published zone artwork could not be loaded.'));
        return;
      }
      if (region.diagram || place.kind === 'portal') {
        const artwork = softenOffworldChart(selected.image, 'argus');
        const [x, y, w, h] = localZoneChart(region, place);
        const span = Math.max(w, h);
        const width = span * (place.standaloneChart ? 2.2 : 1.35);
        const height = width * artwork.height / artwork.width * (place.standaloneChart ? 1 : 1.24);
        const landmark = place.detailAnchor && place.anchor
          ? chartPoint(regionChart(region), ...place.anchor) : [x + w / 2, y + h / 2];
        const [u, v] = place.detailAnchor || [.5, .5];
        const rect = [landmark[0] - width * u, landmark[1] - height * v, width, height];
        install(base, [{ image: artwork, rect, masked: true, reveal: [2.1, 3.25] }], 'zone', 1);
        return;
      }
      const validNeighbors = neighbors.filter(Boolean).map(tile => tile.place.layout && tile.place.kind === 'capital'
        ? { ...tile, cityOverlay: true, parentFrame: localZoneChart(region, catalog.zoneById.get(tile.place.zone)) }
        : tile);
      const tiles = globeCity ? validNeighbors : [...validNeighbors, selected];
      const zoneTargets = targets.map(target => {
        const city = catalog.zones.find(zone => zone.layout?.zone === target.zone.id);
        if (!city) return target;
        const frame = localZoneChart(region, target.zone);
        const outline = city.layout.zoneOutline.map(ring => ring.map(point => chartPoint(frame, ...point)));
        return { ...target, paths: [...target.paths, ...outline] };
      });
      const shore = isAzeroth(region) || region.id === 'draenor' || region.projection === 'plane' ? regional?.image : null;
      const detail = tiles.length ? zoneMosaic(region, zoneTargets, tiles, shore, wide, catalog.id) : null;
      if (globeCity) fadeInCity(paintCityOverlay(region, place, selected.image, catalog.id), cityCutInstant);
      install(base, [...layers, ...(detail ? [detail] : [])], 'zone', tiles.length + (globeCity ? 1 : 0), tiles);
    } catch {
      if (request !== updateId) return;
      textureKey = undefined;
      onArtFailure(label('The world artwork could not be loaded.'));
    }
  }

  function viewportDetail() {
    clearTimeout(viewportTimer);
    if (activeAtlas) {
      if (!state.layoutEditing && view.scale >= 1.24) primeSurfaceAtlas(activeAtlas, state.region);
      return;
    }
    if (state.region === 'shadowlands' || state.region === 'firelands') return;
    if (view.scale < 2.1 || state.city || state.worlds || currentRegion()?.standaloneChart || standaloneZone()) return;
    const region = state.catalog.regionById.get(state.region);
    if (region && !isAzeroth(region) && region.id !== 'draenor' && region.projection !== 'plane') return;
    viewportTimer = setTimeout(() => {
      if (pointers.size || cameraMotion) return;
      const coordinates = region?.projection === 'plane' ? flatFocus : unprojectSphere(0, 0, view);
      const place = visibleZoneAt(coordinates, true);
      if (place && place.kind !== 'portal' && (place.id !== drawnPlace || drawnWide !== (view.scale < 3.55))) paintGameMap(++updateId, place);
    }, 180);
  }

  function visibleZoneAt(coordinates, nearest = false) {
    const region = state.catalog.regionById.get(state.region);
    const standalone = region && (region.standaloneChart || region.diagram || !isAzeroth(region));
    const regions = standalone ? [region] : state.catalog.regions.filter(area =>
      isAzeroth(area) && !area.standaloneChart && !area.diagram &&
      (!area.reveal || area === region || view.scale >= 2.2) && availableAtExpansion(state.expansion, area.id)).reverse();
    let closest = null;
    let distance = 75;
    for (const area of regions) {
      if (area.surface) {
        const siren = state.catalog.zoneById.get('siren-isle');
        if (siren) {
          const [sx, sy, sw, sh] = localZoneChart(area, siren);
          const cx = standalone ? coordinates[0] : worldXNear(coordinates[0], sx + sw / 2);
          if (cx >= sx && cx <= sx + sw && coordinates[1] >= sy && coordinates[1] <= sy + sh) return siren;
        }
        if (view.scale < dornCutawayReveal[0]) continue;
      }
      if (area.id === 'dragon-isles' && view.scale >= zaralekCutawayReveal[0]) {
        const zaralek = state.catalog.zoneById.get(zaralekCavern.id);
        if (zaralek) {
          const zFrame = localZoneChart(area, zaralek);
          const zRings = nativeCoastRings(zaralek.id, zFrame);
          const cx = standalone ? coordinates[0] : worldXNear(coordinates[0], zFrame[0] + zFrame[2] / 2);
          if (zRings && zoneAt([{ zone: zaralek, paths: zRings }], cx, coordinates[1])) return zaralek;
        }
      }
      const frame = regionChart(area);
      const [x, y] = coordinates;
      const chartX = standalone ? x : worldXNear(x, frame[0] + frame[2] / 2);
      const targets = state.catalog.targets.get(area.id).filter(({ zone }) => !isDornSurface(area, zone) && !isSirenIsleSurface(area, zone) && !isZaralekSurface(area, zone));
      const detailVisible = view.scale >= (area.surface ? khazDetailReveal[1] : 2.6);
      const hits = detailVisible && area.maskProfile !== 'tbc' && state.edition === 'retail' && nativeTileIds && view.scale >= nativeDetailReveal[1] ? targets.map(target => {
        if (!nativeTileIds.has(target.zone.id)) return target;
        const rings = nativeCoastRings(target.zone.id, localZoneChart(area, target.zone));
        return rings ? { ...target, paths: rings, detailPaths: rings } : target;
      }) : targets;
      const place = zoneAt(hits, chartX, y, detailVisible ? exactTileIds : undefined);
      if (place) return activeChart(place);
      if (!nearest) continue;
      for (const { zone, anchor } of targets) {
        const point = chartPoint(frame, ...anchor);
        const span = Math.hypot(point[0] - chartX, point[1] - y);
        if (span < distance && zone.kind !== 'portal') {
          distance = span;
          closest = zone;
        }
      }
    }
    return closest && activeChart(closest);
  }

  function renderPreview(canvas, catalog, yawOffset = 0, light, destination = 'azeroth', time = 0, pitchOffset = 0) {
    if (crustWorlds.has(destination)) {
      let preview = outlandPreviews.get(canvas);
      if (!preview) {
        preview = {};
        outlandPreviews.set(canvas, preview);
        preview.ready = imageAt(catalog.regionById.get(destination).image).then(image => {
          preview.image = image;
          preview.paint();
          return true;
        }).catch(() => outlandPreviews.delete(canvas));
      }
      preview.paint = () => {
        if (!preview.image) return;
        const pitch = Math.max(-1.05, Math.min(1.05, outlandPose.pitch - .12 + pitchOffset * .55));
        const view = { yaw: outlandPose.yaw + yawOffset * .6, pitch, scale: 1 };
        crustPreviewRenderer ??= createCrustPreviewRenderer();
        crustPreviewRenderer.drawCrust(canvas, destination, preview.image, 248, 248, view, light);
      };
      preview.paint();
      return preview;
    }
    if (destination === 'argus') {
      let preview = argusPreviews.get(canvas);
      if (!preview) {
        preview = {};
        argusPreviews.set(canvas, preview);
      }
      preview.paint = () => {
        crustPreviewRenderer ??= createCrustPreviewRenderer();
        const pitch = Math.max(-1.05, Math.min(1.05, .12 + pitchOffset * .7));
        crustPreviewRenderer.drawArgus(canvas, 248, 248, [121, 120], 113,
          { yaw: -.22 + yawOffset * .8, pitch, scale: 1 }, light, () => preview.paint());
      };
      preview.paint();
      return preview;
    }
    let preview = worldPreviews.get(canvas);
    if (!preview) {
      preview = { card: canvas.parentElement };
      worldPreviews.set(canvas, preview);
    }
    const { card } = preview;
    const dream = destination === 'emerald-dream';
    const expansion = dream ? state.expansion : null;
    const yaws = { azeroth: initialView.yaw, draenor: 0, 'emerald-dream': initialView.yaw };
    const pitch = Math.max(-1.05, Math.min(1.05, initialView.pitch + pitchOffset * .65));
    preview.view = { ...initialView, yaw: yaws[destination] + yawOffset, pitch };
    preview.light = light;
    preview.cloudTime = (dream || destination === 'azeroth' || destination === 'draenor') ? time % 42000 / 42000 : 0;
    const show = () => {
      if (!preview.textureArgs) return;
      const size = 248;
      const sword = destination === 'azeroth' ? silithusSwordSite(catalog, state.expansion) : undefined;
      const fire = destination === 'azeroth' ? teldrassilFireSite(catalog, state.expansion) : undefined;
      const orbitalClouds = destination === 'azeroth' ? [1, (time % 3600000) / 1000] : null;
      spherePreviewRenderer ??= createSpherePreviewRenderer();
      spherePreviewRenderer.drawTo(canvas, preview.textureArgs, [
        size, size, [size / 2, size / 2], size * .4, preview.view, -1, preview.cloudTime, preview.light, sword, false, 0, fire, fire ? (time % 3600000) / 1000 : 0, null, {
          nowMs: performance.now(),
          onReady: () => { if (preview.textured) show(); },
        }, orbitalClouds,
      ]);
    };
    if (preview.catalog === catalog && preview.expansion === expansion) {
      if (preview.textured) show();
      return preview;
    }
    preview.catalog = catalog;
    preview.expansion = expansion;
    preview.textured = false;
    delete card.dataset.previewReady;
    const region = catalog.regionById.get(destination);
    const layers = !dream && region ? regionLayer(catalog, region).then(layer => [layer]) : Promise.resolve([]);
    const map = dream ? dreamEchoAt(catalog, expansion).then(image => ({ image })) : baseAt(catalog, region);
    preview.ready = Promise.all([map, layers]).then(([base, details]) => {
      if (preview.catalog !== catalog || preview.expansion !== expansion) return;
      const atmosphere = catalog.id !== 'retail' ? 'unexplored' : hasRetailFog(region) ? 'retail-unexplored' : region?.world;
      preview.textureArgs = [base.image, details, atmosphere, undefined, base.fogBand];
      preview.textured = true;
      show();
      card.dataset.previewReady = '';
      return true;
    }).catch(() => {
      return false;
    });
    return preview;
  }

  function handoffWorld(pose, target, opening, complete) {
    const width = element.clientWidth;
    const height = element.clientHeight;
    const atlasCenter = cameraCenter(width, height);
    const card = { ...pose.view, scale: pose.radius / cameraRadius(width, height) };
    const start = opening ? card : { ...view };
    const end = opening ? target : card;
    if (opening) Object.assign(view, start);
    cameraMotion = {
      start, target: end, duration: 630, distance: normalizeYaw(end.yaw - start.yaw), complete,
      handoff: {
        opening,
        startCenter: opening ? pose.center : center,
        targetCenter: opening ? atlasCenter : pose.center,
        startLight: opening ? pose.light || chartLight : handoffFrame?.light || chartLight,
        targetLight: opening ? chartLight : pose.light || chartLight,
      },
    };
    schedule();
  }

  function finishHandoff() {
    if (cameraMotion?.handoff) cameraMotion = null;
    handoffFrame = undefined;
    schedule();
  }

  function departWorld(pose, complete) {
    if (reducedMotion.matches || !pose || !size[0]) return false;
    handoffWorld(pose, null, false, complete);
    return true;
  }

  function reset() {
    cameraMotion = null;
    if (monumentFocus) {
      monumentFocus = null;
      delete element.dataset.monumentFocus;
    }
    Object.assign(flatPose, outlandPose);
    const region = currentRegion();
    if (region?.id === emeraldDreamEcho.id) {
      const { point, scale } = focusFor(region);
      Object.assign(view, centeredView(...point, scale));
      schedule();
      return;
    }
    if (region?.world === 'skywall') {
      const { point, scale } = focusFor(region);
      flatFocus = point;
      view.scale = scale;
      schedule();
      return;
    }
    if (region?.projection === 'plane') flatFocus = focusFor(region).point;
    Object.assign(view, isArgus() ? argusFocus(null, initialView.scale) : initialView, { tilt: 0, bearing: 0 });
    schedule();
  }

  function focus(point, scale = 1, fromWorlds = false, keepDetailScale = false, pose, onArrival, cinematicCut = false) {
    if (monumentFocus) {
      monumentFocus = null;
      delete element.dataset.monumentFocus;
    }
    const region = currentRegion();
    if (region?.seaIsland && region.anchor) {
      if (region.id === wanderingIsle.id && !state.cinematic) wanderingPaused ??= performance.now();
      const anchor = region.id === wanderingIsle.id ? turtlePose().anchor : state.catalog.layout === 'cartographic'
        ? region.cartographicAnchor || region.anchor : region.anchor;
      point = chartPoint(worldChart, ...anchor);
    }
    const selected = state.catalog.zoneById.get(state.zone);
    const fixedMaelstromView = region?.id === 'the-maelstrom' && (region.projection === 'plane' || isMaelstromSurface(region, selected));
    const detailScale = keepDetailScale && view.scale >= 2.5 && !fixedMaelstromView ? Math.max(view.scale, scale) : scale;
    if (point && currentRegion()?.projection === 'plane') {
      if (currentRegion().id === 'outland' && state.zone && Math.cos(flatPose.yaw) * Math.cos(flatPose.pitch) <= .025) {
        Object.assign(flatPose, outlandPose);
      }
      if (element.dataset.planeWorld !== region.id || state.cinematic && cinematicCut) {
        flatFocus = point;
        Object.assign(flatPose, outlandPose);
        view.scale = fromWorlds ? .49 : detailScale;
      }
      if (reducedMotion.matches || cinematicCut) {
        cameraMotion = null;
        flatFocus = point;
        view.scale = detailScale;
        if (onArrival) queueMicrotask(onArrival);
      } else {
        cameraMotion = { start: { ...view }, target: { ...view, scale: detailScale }, started: performance.now(),
          startPoint: flatFocus, flatPoint: point, complete: onArrival };
      }
      schedule();
      return;
    }
    const place = state.catalog.zoneById.get(state.zone);
    const target = isArgus() ? (place?.id === 'the-vindicaar'
      ? argusFocus(null, 1.255) : argusFocus(point, detailScale, place)) : point ? centeredView(...point, detailScale) : initialView;
    if (pose && !reducedMotion.matches) {
      handoffWorld(pose, target, true, onArrival);
      return;
    }
    if (fromWorlds) Object.assign(view, { ...target, scale: .49 });
    if (reducedMotion.matches || cinematicCut) {
      cameraMotion = null;
      Object.assign(view, target);
      if (onArrival) queueMicrotask(onArrival);
    } else {
      const distance = normalizeYaw(target.yaw - view.yaw);
      cameraMotion = { start: { ...view }, target, started: performance.now(), distance, complete: onArrival };
    }
    schedule();
  }

  function travelJourney(points, scale = 1, duration = 2400, onComplete) {
    if (!Array.isArray(points) || points.length < 2 || reducedMotion.matches) {
      if (state.audioTour) state.audioTour.journeyProgress = 1;
      focus(points?.at(-1) || null, scale);
      onComplete?.();
      return;
    }
    const region = currentRegion();
    if (region?.projection === 'plane' || isArgus()) {
      if (state.audioTour) state.audioTour.journeyProgress = 1;
      focus(points.at(-1), scale);
      onComplete?.();
      return;
    }
    const first = points[0];
    const last = points.at(-1);
    const dist = Math.hypot(last[0] - first[0], last[1] - first[1]);
    const minEndpointScale = Math.min(view.scale, scale);
    const desiredMidScale = dist > 280 ? 1.18 : dist > 150 ? 1.55 : 2.15;
    const arcFactor = Math.min(1, desiredMidScale / Math.max(0.01, minEndpointScale));
    if (state.audioTour) state.audioTour.journeyProgress = 0;
    cameraMotion = {
      journey: true,
      points,
      start: { ...view },
      targetScale: scale,
      arcFactor,
      duration,
      started: performance.now(),
      complete: onComplete,
    };
    schedule();
  }

  function cinematicDetail(point, scale, shot, { stage = false } = {}) {
    const frame = currentRegion();
    if (frame?.projection === 'plane' || isArgus()) return;
    if (point && shot) {
      const band = cinematicScaleBand(shot, scale, frame);
      if (band.target < nativeDetailReveal[0]) return;
      const targetView = centeredView(...point, band.target);
      return stage ? activeAtlas?.stageNative?.(targetView) : activeAtlas?.requestNative?.(targetView);
    }
    if (view.scale >= nativeDetailReveal[0]) return activeAtlas?.requestNative?.(view);
  }

  function cinematicDrift(shot, duration, paused) {
    if (!state.cinematic || reducedMotion.matches || element.hidden || cameraMotion?.handoff) return;
    const frame = currentRegion();
    const band = cinematicScaleBand(shot, view.scale, frame);
    if (view.scale < band.min || view.scale > band.max) view.scale = band.target;
    const activity = {
      start: { ...view }, started: performance.now(), duration, cinematic: 'drift',
      trackWandering: frame?.id === wanderingIsle.id,
    };
    const direction = shot.reverse ? -1 : 1;
    const proximity = Math.max(1, view.scale);
    const desiredZoom = shot.reverse ? .935 : 1.085;
    const targetScale = Math.max(band.min, Math.min(band.max, view.scale * desiredZoom));
    activity.target = { ...view, scale: targetScale };
    if (frame?.projection === 'plane') {
      activity.startPoint = flatFocus;
      activity.flatPoint = constrainFlatFocus(frame, [flatFocus[0] + 14 * direction / proximity, flatFocus[1] - 5 / proximity]);
      activity.flatStartPose = [flatPose.yaw, flatPose.pitch];
      activity.flatTargetPose = [flatPose.yaw + .12 * direction / proximity, flatPose.pitch - .07 / proximity];
    } else {
      activity.distance = .18 * direction / proximity;
      activity.target.pitch = Math.max(-1.35, Math.min(1.35, view.pitch + .06 * direction / proximity));
    }
    cameraMotion = activity;
    pauseCinematic(paused);
    schedule();
  }

  function cinematicGlide(point, scale, shot, duration, paused) {
    if (!state.cinematic || reducedMotion.matches || element.hidden || cameraMotion?.handoff) return;
    const frame = currentRegion();
    const trackingWandering = frame?.id === wanderingIsle.id;
    if (frame?.seaIsland && frame.anchor) {
      const anchor = trackingWandering ? turtlePose().anchor : state.catalog.layout === 'cartographic'
        ? frame.cartographicAnchor || frame.anchor : frame.anchor;
      point = chartPoint(worldChart, ...anchor);
    }
    const band = cinematicScaleBand(shot, scale, frame);
    const targetScale = band.target;
    const driftScale = Math.max(band.min, Math.min(band.max, targetScale * (shot.reverse ? .94 : 1.075)));
    const proximity = Math.max(1, targetScale);
    const activity = {
      start: { ...view }, started: performance.now(), duration, cinematic: 'glide',
      trackWandering: trackingWandering,
    };
    if (frame?.projection === 'plane' && point) {
      const targetPoint = constrainFlatFocus(frame, point);
      const dx = targetPoint[0] - flatFocus[0];
      const dy = targetPoint[1] - flatFocus[1];
      const dist = Math.hypot(dx, dy);
      activity.flyRatio = Math.max(.24, Math.min(.42, .22 + dist / 420));
      const travelSign = Math.abs(dx) > 4 ? Math.sign(dx) : (shot.reverse ? -1 : 1);
      const minScale = Math.min(view.scale, targetScale);
      const desiredArc = dist > 60 ? .92 : 1;
      activity.arcZoom = minScale * desiredArc >= band.min ? desiredArc : 1;
      activity.startPoint = [...flatFocus];
      activity.flatPoint = targetPoint;
      activity.flatStartPose = [flatPose.yaw, flatPose.pitch];
      activity.flatTargetPose = [outlandPose.yaw, outlandPose.pitch];
      activity.target = { ...view, scale: targetScale };
      activity.drift = {
        flatPoint: constrainFlatFocus(frame, [targetPoint[0] + 12 * travelSign / proximity, targetPoint[1] - 4 / proximity]),
        flatTargetPose: [outlandPose.yaw + .09 * travelSign / proximity, outlandPose.pitch - .05 / proximity],
        scale: driftScale,
      };
    } else {
      const place = state.catalog.zoneById.get(state.zone);
      const target = isArgus() ? (place?.id === 'the-vindicaar'
        ? argusFocus(null, targetScale) : argusFocus(point, targetScale, place))
        : point ? centeredView(...point, targetScale) : { ...initialView, scale: targetScale };
      const distance = normalizeYaw(target.yaw - view.yaw);
      const angular = Math.hypot(distance, target.pitch - view.pitch);
      activity.flyRatio = Math.max(.24, Math.min(.44, .22 + angular * .35));
      const minScale = Math.min(view.scale, targetScale);
      const desiredArc = angular > .16 ? Math.max(.84, 1 - angular * .18) : 1;
      activity.arcZoom = minScale * desiredArc >= band.min ? desiredArc : Math.min(1, band.min / Math.max(.01, minScale));
      if (activity.arcZoom > .99) activity.arcZoom = 1;
      const travelSign = Math.abs(distance) > .03 ? Math.sign(distance) : (shot.reverse ? -1 : 1);
      activity.distance = distance;
      activity.target = target;
      activity.drift = {
        distance: .15 * travelSign / proximity,
        pitch: Math.max(-1.35, Math.min(1.35, target.pitch + .045 * travelSign / proximity)),
        scale: driftScale,
      };
    }
    cameraMotion = activity;
    pauseCinematic(paused);
    schedule();
  }

  function stopCinematicDrift() {
    if (cameraMotion?.cinematic) cameraMotion = null;
  }

  function pauseCinematic(paused) {
    if (!cameraMotion?.cinematic) return;
    const now = performance.now();
    if (paused) cameraMotion.pausedAt ??= now;
    else if (cameraMotion.pausedAt) {
      cameraMotion.started += now - cameraMotion.pausedAt;
      cameraMotion.pausedAt = undefined;
      schedule();
    }
  }

  function startTourOrbit(paused = false) {
    if (state.cinematic || reducedMotion.matches || element.hidden || (cameraMotion && !cameraMotion.tourOrbit)) return;
    const frame = currentRegion();
    const now = performance.now();
    cameraMotion = {
      tourOrbit: true,
      started: now,
      pausedAt: paused ? now : undefined,
      anchor: { ...view },
      frame,
      anchorFlat: frame?.projection === 'plane' ? [...flatFocus] : null,
      anchorPose: frame?.projection === 'plane' ? [flatPose.yaw, flatPose.pitch] : null,
    };
    if (view.scale >= nativeDetailReveal[0]) activeAtlas?.requestNative?.();
    if (!paused) schedule();
  }

  function pauseTourOrbit(paused) {
    if (!cameraMotion?.tourOrbit) return false;
    const now = performance.now();
    if (paused) {
      cameraMotion.pausedAt ??= now;
    } else if (cameraMotion.pausedAt !== undefined) {
      cameraMotion.started += now - cameraMotion.pausedAt;
      cameraMotion.pausedAt = undefined;
      schedule();
    }
    return true;
  }

  function stopTourOrbit() {
    if (cameraMotion?.tourOrbit) cameraMotion = null;
  }

  function captureView() {
    return { view: { ...view }, flatFocus: [...flatFocus], flatPose: { ...flatPose } };
  }

  function restoreView(saved) {
    cameraMotion = null;
    activeFlightCamera = null;
    if (monumentFocus) {
      monumentFocus = null;
      delete element.dataset.monumentFocus;
    }
    Object.assign(view, saved.view);
    Object.assign(flatPose, saved.flatPose);
    flatFocus = saved.flatFocus;
    schedule();
  }

  function focusMonument(entry) {
    if (!entry) return false;
    const region = currentRegion();
    const plane = region?.projection === 'plane';
    const isOutlandSlab = plane && region?.world === 'outland';
    if (plane && !isOutlandSlab) return false;
    if (isArgus()) return false;

    const cam = entry.inspectCamera || {};
    const targetScale = isOutlandSlab ? (cam.slabScale ?? 3.5) : (cam.scale ?? 7.2);
    const site = (Array.isArray(entry.liveSite) && entry.liveSite.length === 2 ? entry.liveSite : null)
      || landmarkChartPoint(state.catalog, entry, {
        scale: targetScale,
        activeRegion: entry.region,
        activeZone: entry.zone,
      });
    if (!site) return false;
    if (entry.tremorOnClick && !reducedMotion.matches) {
      element.classList.remove('is-fel-tremor');
      void element.offsetWidth;
      element.classList.add('is-fel-tremor');
      setTimeout(() => element.classList.remove('is-fel-tremor'), 400);
    }

    const saved = monumentFocus?.saved || captureView();
    const now = performance.now();
    const instant = reducedMotion.matches;
    const duration = instant ? 0 : 780;

    if (isOutlandSlab) {
      const targetPose = cam.slabPose || { yaw: -0.26, pitch: -0.96 };
      monumentFocus = {
        id: entry.id,
        site,
        plane: true,
        saved,
        blend: instant ? 1 : (monumentFocus?.blend ?? 0),
        startBlend: monumentFocus?.blend ?? 0,
        targetBlend: 1,
        started: instant ? null : now,
        duration,
        clearing: false,
      };
      element.dataset.monumentFocus = entry.id;
      if (instant) {
        cameraMotion = null;
        flatFocus = [...site];
        Object.assign(flatPose, targetPose);
        view.scale = targetScale;
      } else {
        cameraMotion = {
          start: { ...view },
          target: { ...view, scale: targetScale },
          started: now,
          duration,
          startPoint: [...flatFocus],
          flatPoint: [...site],
          flatStartPose: [flatPose.yaw, flatPose.pitch],
          flatTargetPose: [targetPose.yaw, targetPose.pitch],
        };
      }
      schedule();
      return true;
    }

    const base = centeredView(site[0], site[1], targetScale);
    const supports3DPose = canOrbit();
    const targetTilt = supports3DPose
      ? Math.max(0.18, Math.min(MAX_TILT_RAD, cam.tiltRad ?? DEFAULT_3D_TILT_RAD))
      : 0;
    const targetYaw = base.yaw;
    const targetPitch = base.pitch;
    const targetBearing = supports3DPose ? normalizeYaw(cam.yawOffset ?? 0) : 0;

    monumentFocus = {
      id: entry.id,
      regionId: entry.region || null,
      site,
      plane: false,
      baseYaw: base.yaw,
      basePitch: base.pitch,
      saved,
      blend: instant ? 1 : (monumentFocus?.blend ?? 0),
      startBlend: monumentFocus?.blend ?? 0,
      targetBlend: 1,
      started: instant ? null : now,
      duration,
      clearing: false,
    };
    element.dataset.monumentFocus = entry.id;
    if (instant) {
      cameraMotion = null;
      view.yaw = targetYaw;
      view.pitch = targetPitch;
      view.scale = targetScale;
      view.tilt = targetTilt;
      view.bearing = targetBearing;
      viewportDetail();
    } else {
      cameraMotion = {
        start: { ...view },
        target: { yaw: targetYaw, pitch: targetPitch, scale: targetScale, tilt: targetTilt, bearing: targetBearing },
        started: now,
        duration,
        distance: normalizeYaw(targetYaw - view.yaw),
        bearingDistance: normalizeYaw(targetBearing - (view.bearing || 0)),
        expScale: true,
        complete: () => viewportDetail(),
      };
      if (targetScale >= nativeDetailReveal[0]) {
        activeAtlas?.stageNative?.({ yaw: targetYaw, pitch: targetPitch, scale: targetScale });
      }
    }
    schedule();
    return true;
  }

  function clearMonumentFocus({ restore = true, instant = false } = {}) {
    if (!monumentFocus) return;
    const active = monumentFocus;
    delete element.dataset.monumentFocus;
    if (!restore || instant || reducedMotion.matches) {
      monumentFocus = null;
      if (restore && active.saved) {
        cameraMotion = null;
        Object.assign(view, active.saved.view);
        Object.assign(flatPose, active.saved.flatPose);
        flatFocus = [...active.saved.flatFocus];
      } else if (!restore && active.saved && !active.plane) {
        // Navigating away from a monument restores the user's pre-inspection 2D/3D tilt & bearing.
        view.tilt = active.saved.view.tilt ?? 0;
        view.bearing = active.saved.view.bearing ?? 0;
      }
      viewportDetail();
      schedule();
      return;
    }
    const now = performance.now();
    const duration = 580;
    const saved = active.saved;
    monumentFocus = {
      ...active,
      startBlend: active.blend,
      targetBlend: 0,
      started: now,
      duration,
      clearing: true,
    };
    if (active.plane) {
      cameraMotion = {
        start: { ...view },
        target: { ...view, scale: saved.view.scale },
        started: now,
        duration,
        startPoint: [...flatFocus],
        flatPoint: [...saved.flatFocus],
        flatStartPose: [flatPose.yaw, flatPose.pitch],
        flatTargetPose: [saved.flatPose.yaw, saved.flatPose.pitch],
        expScale: true,
        complete: () => viewportDetail(),
      };
    } else {
      cameraMotion = {
        start: { ...view },
        target: { ...saved.view },
        started: now,
        duration,
        distance: normalizeYaw(saved.view.yaw - view.yaw),
        bearingDistance: normalizeYaw((saved.view.bearing || 0) - (view.bearing || 0)),
        expScale: true,
        complete: () => viewportDetail(),
      };
    }
    schedule();
  }

  function rotate(dx, dy) {
    cameraMotion = null;
    if (monumentFocus && !monumentFocus.clearing) {
      if (monumentFocus.plane) {
        flatPose.yaw = normalizeYaw(flatPose.yaw - dx * 0.0045);
        flatPose.pitch = Math.max(-1.24, Math.min(-0.18, flatPose.pitch + dy * 0.0045));
      } else if (canOrbit()) {
        view.bearing = normalizeYaw((view.bearing || 0) - dx * 0.0065);
        view.tilt = Math.max(0.16, Math.min(MAX_TILT_RAD, (view.tilt || DEFAULT_3D_TILT_RAD) - dy * 0.0055));
      }
      viewportDetail();
      schedule();
      return;
    }
    const region = currentRegion();
    if (region?.projection === 'plane') {
      const density = flatPixels(region);
      if (crustWorlds.has(region.id) && view.scale <= 1.7) {
        const movement = 1.30 / Math.max(120, radius);
        if (region.id === 'outland') {
          flatPose.yaw = normalizeYaw(flatPose.yaw - dx * movement);
          flatPose.pitch = normalizeYaw(flatPose.pitch + dy * movement);
        } else {
          flatPose.yaw = Math.max(-.61, Math.min(.61, flatPose.yaw - dx * movement));
          flatPose.pitch = Math.max(-.81, Math.min(.65, flatPose.pitch + dy * movement));
        }
      } else {
        const point = flatSurface?.chartAt(center[0] - dx, center[1] - dy, flatFocus, center, density, flatPose);
        flatFocus = constrainFlatFocus(region, point || [flatFocus[0] - dx / density, flatFocus[1] - dy / density]);
      }
      viewportDetail();
      schedule();
      return;
    }
    const sensitivity = 1.42 / Math.max(105, radius);
    const bearing = view.bearing || 0;
    const cb = Math.cos(bearing);
    const sb = Math.sin(bearing);
    const rdx = dx * cb + dy * sb;
    const rdy = -dx * sb + dy * cb;
    view.yaw = normalizeYaw(view.yaw - rdx * sensitivity);
    view.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, view.pitch + rdy * sensitivity));
    viewportDetail();
    schedule();
  }

  function landAt(clientX, clientY) {
    if (state.zone === 'isle-of-dorn' || state.region === emeraldDreamEcho.id || standaloneZone() || (state.region === 'shadowlands' || state.region === 'firelands') && state.zone) return null;
    if (!size[0] || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
    const rect = element.getBoundingClientRect();
    const region = currentRegion();
    if (region?.projection === 'plane') {
      const point = flatSurface?.chartAt(clientX - rect.left, clientY - rect.top, flatFocus, center, flatPixels(region), flatPose, true);
      if (!point || (region.standaloneChart && state.zone)) return null;
      const zone = visibleZoneAt(point);
      return zone && zone.id !== (state.city || state.zone) ? ['zone', zone.id] : null;
    }
    const x = (clientX - rect.left - center[0]) / radius;
    const y = (center[1] - clientY + rect.top) / radius;
    if (isArgus() && !argusChart.hidden) return null;
    const coordinates = unproject(x, y);
    if (!coordinates) return null;
    const base = visibleBase?.catalog === state.catalog ? visibleBase : null;
    if (region?.id === 'the-maelstrom' && availableAtExpansion(state.expansion, 'heart-of-azeroth') &&
      artworkContains(base?.maelstromHall, coordinates)) return ['region', 'heart-of-azeroth'];
    const island = (!region || isAzeroth(region)) && base?.islands?.find(layer =>
      availableAtExpansion(state.expansion, layer.id === 'khaz-algar' ? layer.id : 'the-maelstrom') &&
      artworkContains(layer, coordinates));
    const maelstromReady = state.region === 'the-maelstrom' || view.scale >= maelstromZoom;
    if (island) return island.id === 'khaz-algar' ? ['zone', 'isle-of-dorn'] :
      maelstromReady ? ['zone', island.id] : ['region', 'the-maelstrom'];
    if (availableAtExpansion(state.expansion, 'vashjir') && state.region !== 'vashjir' && view.scale >= 1.24 && view.scale < 2.2 &&
      artworkContains(base?.regions.get('vashjir'), coordinates)) return ['region', 'vashjir'];
    if (state.edition === 'retail' && availableAtExpansion(state.expansion, 'the-maelstrom') &&
      (!region || isAzeroth(region) && !region.diagram) && containsMaelstromRift(...coordinates, retailVortex)) {
      if (state.zone === 'the-maelstrom-rift' && availableAtExpansion(state.expansion, 'deepholm')) return ['region', 'deepholm'];
      return maelstromReady ? ['zone', 'the-maelstrom-rift'] : ['region', 'the-maelstrom'];
    }
    if (state.region || view.scale >= 1.27) {
      const zone = visibleZoneAt(coordinates);
      return zone && zone.id !== (state.city || state.zone) ? ['zone', zone.id] : null;
    }
    const atlas = state.catalog.regions.filter(region => isAzeroth(region) && !region.diagram &&
      !region.standaloneChart && !region.reveal && availableAtExpansion(state.expansion, region.id));
    const canonical = base?.regions;
    const matched = canonical && [...atlas].reverse().find(region => artworkContains(canonical.get(region.id), coordinates));
    const id = matched?.id ||
      (state.edition === 'retail' ? [...atlas].reverse().find(region => {
        if (canonical?.has(region.id)) return false;
        const frame = regionChart(region);
        return inside(worldXNear(coordinates[0], frame[0] + frame[2] / 2), coordinates[1], frame);
      })?.id : !canonical?.size && illustratedRegionAt(...coordinates));
    return id ? ['region', id] : null;
  }

  function zoom(factor, x, y) {
    if (element.inert || performance.now() < zoomPause) return;
    cameraMotion = null;
    if (monumentFocus && !monumentFocus.clearing) {
      const minS = monumentFocus.plane ? 1.6 : 2.0;
      const maxS = monumentFocus.plane ? 7.5 : 16;
      view.scale = Math.max(minS, Math.min(maxS, view.scale * factor));
      markInteracting(140);
      viewportDetail();
      schedule();
      return;
    }
    let next = Math.max(state.layoutEditing ? .82 : .48, Math.min(48, view.scale * factor));
    const region = currentRegion();
    const place = state.catalog.zoneById.get(state.city || state.zone);
    if (factor > 1 && next >= 2.85 && view.scale < 2.85 && !state.layoutEditing &&
      Number.isFinite(x) && Number.isFinite(y) && landAt(x, y)?.[1] === 'isle-of-dorn') {
      onSelect('zone', 'isle-of-dorn');
      return;
    }
    if (region?.id === 'shadowlands' || region?.id === 'firelands') {
      if (place && factor < 1 && next < 1.8) {
        onAscend();
        return;
      }
      if (!place && factor > 1 && next >= 2 && Number.isFinite(x) && Number.isFinite(y)) {
        const destination = landAt(x, y);
        if (destination) {
          onSelect(...destination);
          return;
        }
      }
    }
    if (factor < 1 && view.scale > .94 && next < .76) next = .78;
    if (factor < 1 && next <= .70) {
      const toWorlds = region?.world !== 'skywall' && !region?.surfaceParent && !region?.mapParent && !region?.standaloneChart;
      const atWorldRoot = !place && region?.world && region.world !== 'azeroth' && !region.surfaceParent && !region.mapParent;
      if (toWorlds || atWorldRoot) {
        onAscend(toWorlds);
        return;
      }
      if (!reducedMotion.matches) {
        const now = performance.now();
        zoomPause = now + 390;
        cameraMotion = { start: { ...view }, target: { ...view, scale: .48 },
          started: now, duration: 350, distance: 0, complete: () => onAscend(toWorlds) };
        schedule();
        return;
      }
      onAscend(toWorlds);
      return;
    }
    if (factor < 1 && place && region && !isAzeroth(region) && next < 1.18) {
      onAscend();
      return;
    }
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const rect = element.getBoundingClientRect();
      if (region?.projection === 'plane') {
        const offset = [x - rect.left, y - rect.top];
        const density = flatPixels(region);
        const before = flatSurface?.chartAt(...offset, flatFocus, center, density, flatPose);
        const after = flatSurface?.chartAt(...offset, flatFocus, center, density * next / view.scale, flatPose);
        if (before && after) flatFocus = constrainFlatFocus(region, flatFocus.map((value, i) => value + before[i] - after[i]));
      } else {
        const sx = (x - rect.left - center[0]) / radius;
        const sy = (center[1] - (y - rect.top)) / radius;
        const before = unproject(sx, sy);
        const after = unproject(sx * view.scale / next, sy * view.scale / next);
        if (before && after && Math.hypot(sx, sy) < .75) {
          const a = isArgus() ? argusFocus(before, next, {}) : centeredView(...before, next);
          const b = isArgus() ? argusFocus(after, next, {}) : centeredView(...after, next);
          view.yaw = normalizeYaw(view.yaw + normalizeYaw(a.yaw - b.yaw));
          view.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, view.pitch + a.pitch - b.pitch));
        }
      }
    }
    markInteracting(140);
    view.scale = next;
    viewportDetail();
    schedule();
  }

  function placementPoint(clientX, clientY) {
    const rect = element.getBoundingClientRect();
    return unprojectSphere((clientX - rect.left - center[0]) / radius,
      (center[1] - clientY + rect.top) / radius, view);
  }

  function editableLayer(base, id) {
    return base?.islands?.find(layer => layer.id === id) || base?.regions.get(id);
  }

  function editOverlay(base, width, height) {
    return editableRetailPlaces.map(id => {
      const region = retailPlacementPlace(state.catalog, id);
      if (!region || !availableAtExpansion(state.expansion, region.region || id)) return '';
      const layer = editableLayer(base, id);
      const dragging = layoutDrag?.id === id;
      const [dx, dy] = dragging ? layoutDrag.delta : [0, 0];
      if (region.seaIsland || id === telAbim.id) {
        const pose = id === wanderingIsle.id ? turtlePose() : { anchor: region.layoutAnchor };
        const anchor = [pose.anchor[0] + dx / worldChart[2], pose.anchor[1] + dy / worldChart[3]];
        return seaIslandMarker(region, project, width, height, view.scale, state.catalog.layout,
          { anchor, heading: pose.heading, dragging });
      }
      const [u, v] = regionAnchor(state.edition, region);
      const [x, y, depth] = project(u + dx, v + dy);
      const path = targetPath(layer?.shoreline || [], (wx, wy) => project(wx + dx, wy + dy));
      const translated = label(region.surface?.name || region.name);
      const text = escape(translated);
      if (!path && (depth < .16 || x < 0 || x > width || y < 0 || y > height)) return '';
      return `<g class="layout-handle" data-layout-region="${id}" ${layoutDrag?.id === id ? 'data-dragging' : ''}
          role="button" tabindex="0" aria-label="${escape(moveLabel(translated))}">
        ${path ? `<path class="layout-outline" fill-rule="evenodd" d="${path}"/>` : ''}
        ${depth >= .16 ? `<circle class="layout-dot" r="4.5" cx="${x}" cy="${y}"/>
        <text class="layout-name" x="${x}" y="${y - 10}">${text}</text>` : ''}
      </g>`;
    }).join('');
  }

  function finish(event) {
    if (orbitDrag?.pointer === event.pointerId) {
      if (orbitDrag.moved && orbitDrag.rightButton) suppressNextContextMenu = true;
      dragged = orbitDrag.moved;
      orbitDrag = null;
      element.classList.remove('dragging');
      schedule();
      return;
    }
    if (layoutDrag?.pointer === event.pointerId) {
      const { id, delta } = layoutDrag;
      layoutDrag = undefined;
      placementClick = true;
      element.classList.remove('layout-grabbing');
      if (event.type === 'pointerup' && delta.some(Boolean)) onPlacement(id, ...delta);
      schedule();
      return;
    }
    if (!pointers.delete(event.pointerId)) return;
    if (!pointers.size) {
      element.classList.remove('dragging');
      if (dragged) {
        markInteracting(80);
        viewportDetail();
      }
    }
  }

  element.addEventListener('contextmenu', event => {
    if (suppressNextContextMenu || (orbitDrag?.moved && orbitDrag.rightButton)) {
      suppressNextContextMenu = false;
      event.preventDefault();
    }
  });

  element.addEventListener('pointerdown', event => {
    if (state.audioTour?.tour || state.flightSim || orbitDrag || layoutDrag) return;
    if (event.target.closest('button')) return;
    suppressNextContextMenu = false;
    const rightOrModOrbit = !state.layoutEditing && event.pointerType !== 'touch' &&
      (event.button === 2 || (event.button === 0 && (event.shiftKey || event.ctrlKey)));
    if (!pointers.size && rightOrModOrbit && canOrbit()) {
      cameraMotion = null;
      dragged = false;
      lastAction = null;
      orbitDrag = {
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        moved: false,
        rightButton: event.button === 2,
      };
      try { element.setPointerCapture?.(event.pointerId); } catch { /* ignore */ }
      element.classList.add('dragging');
      return;
    }
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    placementClick = false;
    if (state.layoutEditing) {
      const origin = placementPoint(event.clientX, event.clientY);
      const base = visibleBase?.catalog === state.catalog ? visibleBase : null;
      const id = event.target.closest('[data-layout-region]')?.dataset.layoutRegion ||
        (origin && editableRetailPlaces.find(candidate => artworkContains(editableLayer(base, candidate), origin)));
      if (id && origin) {
        event.preventDefault();
        event.target.closest('[data-layout-region]')?.focus({ preventScroll: true });
        onPlacementSelect(id);
        cameraMotion = null;
        layoutDrag = { id, origin, pointer: event.pointerId, delta: [0, 0] };
        try { element.setPointerCapture?.(event.pointerId); } catch { /* ignore */ }
        element.classList.add('layout-grabbing');
        schedule();
        return;
      }
    }
    if (!pointers.size) {
      dragOrigin = [event.clientX, event.clientY];
      lastAction = event.target.closest('[data-action]');
      dragged = false;
    } else {
      // A second contact makes this a gesture even if neither finger moves.
      dragged = true;
      lastAction = null;
    }
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
  });

  function showHoverLabel(name, clientX, clientY) {
    if (!name || state.layoutEditing || !element.closest('[data-labels="off"]')) {
      hoverLabel.removeAttribute('data-visible');
      return;
    }
    const text = label(name);
    const { left, top, width } = element.getBoundingClientRect();
    if (hoverLabel.textContent !== text) hoverLabel.textContent = text;
    const edge = Math.min(width / 2, hoverLabel.offsetWidth / 2 + 6);
    hoverLabel.style.left = `${Math.max(edge, Math.min(width - edge, clientX - left))}px`;
    hoverLabel.style.top = `${Math.max(26, clientY - top - 12)}px`;
    hoverLabel.setAttribute('data-visible', '');
  }

  const clearHoverLabel = () => {
    showHoverLabel();
    setHoveredLandmark(null);
  };
  element.addEventListener('pointerleave', clearHoverLabel);
  element.addEventListener('pointerdown', clearHoverLabel);
  element.addEventListener('focusout', clearHoverLabel);
  element.addEventListener('focusin', event => {
    const target = event.target.closest('[data-action], .argus-formation-body, .nether-body-hotspot');
    if (target?.dataset?.action === 'world-landmark') setHoveredLandmark(target.dataset.id);
    if (!target?.matches(':focus-visible')) return;
    const { left, top, width } = target.getBoundingClientRect();
    showHoverLabel(target.getAttribute('aria-label'), left + width / 2, top);
  });

  element.addEventListener('pointermove', event => {
    const pegmanDragging = typeof document !== 'undefined' && (
      document.body?.classList?.contains('sv-coverage-active') ||
      document.body?.classList?.contains('sv-pegman-carrying')
    );
    if (state.cinematic || state.audioTour?.tour || state.flightSim || pegmanDragging) {
      element.classList.remove('over-land');
      clearHoverLabel();
      return;
    }
    if (orbitDrag?.pointer === event.pointerId) {
      const dx = event.clientX - orbitDrag.x;
      const dy = event.clientY - orbitDrag.y;
      orbitDrag.x = event.clientX;
      orbitDrag.y = event.clientY;
      if (Math.hypot(dx, dy) > 1) orbitDrag.moved = true;
      orbitBy(-dx * 0.0065, -dy * 0.0055);
      return;
    }
    if (layoutDrag?.pointer === event.pointerId) {
      const point = placementPoint(event.clientX, event.clientY);
      if (!point) return;
      const { id, origin } = layoutDrag;
      layoutDrag.delta = constrainRetailMove(retailPlacementPlace(state.catalog, id), worldXNear(point[0], origin[0]) - origin[0], point[1] - origin[1]);
      schedule();
      return;
    }
    const before = pointers.get(event.pointerId);
    const x = event.clientX;
    const y = event.clientY;
    if (!before) {
      if (event.pointerType !== 'touch') {
        if (gatheringRenderer && isGatheringActive(state.gathering)) {
          const rect = element.getBoundingClientRect();
          const gHit = gatheringRenderer.hitTest(x - rect.left, y - rect.top);
          const nextHoverKey = gHit?.key || null;
          if (nextHoverKey !== hoveredGatheringKey) {
            hoveredGatheringKey = nextHoverKey;
            schedule();
          }
          if (gHit) {
            element.classList.add('over-land');
            let tip = '';
            if (gHit.kind === 'cluster') {
              const noun = gHit.poiCount && !gHit.gatherCount && !gHit.itemDropCount
                ? 'POIs'
                : gHit.poiCount || gHit.itemDropCount
                  ? 'pins'
                  : 'resources';
              tip = `${gHit.zoneName} · ${gHit.count.toLocaleString()} ${noun}`;
            } else if (gHit.kind === 'poi') {
              const p = gHit.poi || {};
              const sub = p.sub ? ` · ${p.sub}` : (p.catLabel ? ` · ${p.catLabel}` : '');
              const star = p.cat === 'rare' ? ' ★' : '';
              tip = `${p.name || 'POI'}${star}${sub} (${(gHit.ux * 100).toFixed(1)}, ${(gHit.uy * 100).toFixed(1)})`;
            } else if (gHit.kind === 'item-drop') {
              const rateStr = gHit.rate != null ? ` (${gHit.rate}%)` : '';
              tip = `${gHit.item?.name || 'Item'} ← ${gHit.mobName || 'Creature'}${rateStr} (${(gHit.ux * 100).toFixed(1)}, ${(gHit.uy * 100).toFixed(1)})`;
            } else if (gHit.kind === 'pinned') {
              const sub = gHit.sub ? ` · ${gHit.sub}` : '';
              tip = `${gHit.label || 'Pinned'}${sub} (${(gHit.ux * 100).toFixed(1)}, ${(gHit.uy * 100).toFixed(1)})`;
            } else {
              tip = `${gHit.meta.name}${gHit.meta.rare ? ' ★' : ''} (${(gHit.ux * 100).toFixed(1)}, ${(gHit.uy * 100).toFixed(1)})`;
            }
            showHoverLabel(tip, x, y);
            return;
          }
        } else if (hoveredGatheringKey) {
          hoveredGatheringKey = null;
          schedule();
        }
        const target = event.target.closest('[data-action], .argus-formation-body, .nether-body-hotspot');
        setHoveredLandmark(target?.dataset?.action === 'world-landmark' ? target.dataset.id : null);
        const action = target ? null : landAt(x, y);
        element.classList.toggle('over-land', Boolean(target || action));
        const place = action && (action[0] === 'region' ? state.catalog.regionById : state.catalog.zoneById).get(action[1]);
        showHoverLabel(target?.getAttribute('aria-label') || place?.name, x, y);
      }
      return;
    }
    pointers.set(event.pointerId, [x, y]);
    if (pointers.size > 2) return;
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      const oldDistance = Math.max(1, Math.hypot(before[0] - other[0], before[1] - other[1]));
      const newDistance = Math.max(1, Math.hypot(x - other[0], y - other[1]));
      const oldAngle = Math.atan2(before[1] - other[1], before[0] - other[0]);
      const newAngle = Math.atan2(y - other[1], x - other[0]);
      const dAngle = normalizeYaw(newAngle - oldAngle);
      dragged = true;
      markInteracting(140);
      if (canOrbit() && Math.abs(dAngle) > 0.004 && Math.abs(dAngle) < 0.35) {
        view.bearing = normalizeYaw((view.bearing || 0) - dAngle);
      }
      zoom(newDistance / oldDistance, (x + other[0]) / 2, (y + other[1]) / 2);
      return;
    }
    if (!dragged && Math.hypot(x - dragOrigin[0], y - dragOrigin[1]) < 5) return;
    dragged = true;
    try {
      if (!element.hasPointerCapture?.(event.pointerId)) element.setPointerCapture?.(event.pointerId);
    } catch { /* ignore */ }
    element.classList.add('dragging');
    rotate(x - before[0], y - before[1]);
  });

  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  element.addEventListener('lostpointercapture', event => {
    // A touch can transfer implicit capture from a child to the globe.
    if (event.target === element) finish(event);
  });
  window.addEventListener('blur', () => {
    if (pointers.size || orbitDrag || layoutDrag) {
      pointers.clear();
      orbitDrag = null;
      layoutDrag = undefined;
      lastAction = null;
      dragged = false;
      element.classList.remove('dragging', 'layout-grabbing');
      schedule();
    }
    suppressNextContextMenu = false;
  });

  element.addEventListener('click', event => {
    if (state.audioTour?.tour || state.flightSim || state.layoutEditing || (placementClick && event.detail)) return;
    if (dragged && event.detail && !event.target.closest('button')) return;
    if (event.detail && gatheringRenderer && isGatheringActive(state.gathering) && !(monumentFocus && !monumentFocus.clearing)) {
      const rect = element.getBoundingClientRect();
      const gHit = gatheringRenderer.hitTest(event.clientX - rect.left, event.clientY - rect.top);
      if (gHit) {
        gatheringHooks?.onSelect?.(gHit, event.clientX, event.clientY);
        return;
      }
      gatheringHooks?.onSelect?.(null);
    }
    const hit = event.target.closest('[data-action]') || (event.detail ? lastAction : null);
    lastAction = null;
    if (hit) {
      if (monumentFocus && !monumentFocus.clearing && hit.dataset.action !== 'world-landmark') return;
      onSelect(hit.dataset.action, hit.dataset.id, hit);
    } else if (event.detail && !(monumentFocus && !monumentFocus.clearing)) {
      const action = landAt(event.clientX, event.clientY);
      if (action) onSelect(...action);
    }
  });

  element.addEventListener('wheel', event => {
    event.preventDefault();
    if (state.audioTour?.tour || state.flightSim) return;
    clearHoverLabel();
    markInteracting(140);
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1;
      rotate(-(event.deltaX || event.deltaY) * factor, 0);
      return;
    }
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1);
    zoom(Math.exp(Math.max(-145, Math.min(145, -delta)) * .00175), event.clientX, event.clientY);
  }, { passive: false });

  const preventGesture = event => event.preventDefault();
  element.addEventListener('gesturestart', preventGesture, { passive: false });
  element.addEventListener('gesturechange', preventGesture, { passive: false });

  element.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey ||
        state.audioTour?.tour || state.flightSim) return;
    const handle = event.target.closest('[data-layout-region]');
    const nudge = handle && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (nudge) {
      event.preventDefault();
      const region = retailPlacementPlace(state.catalog, handle.dataset.layoutRegion);
      const step = event.shiftKey ? 12 : 3;
      onPlacement(region.id, ...constrainRetailMove(region, nudge[0] * step, nudge[1] * step));
      return;
    }
    const hit = event.target.closest('g[data-action]');
    if (hit && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      onSelect(hit.dataset.action, hit.dataset.id, hit);
      return;
    }
    const offset = { ArrowLeft: [34, 0], ArrowRight: [-34, 0], ArrowUp: [0, 34], ArrowDown: [0, -34] }[event.key];
    // The atlas-level shortcut handles Shift+Arrow orbit after this listener.
    if (offset && !event.shiftKey) {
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
  subscribeMurlocMode(() => {
    overlayKey = null;
    redraw();
  });
  function setTilt(targetTilt, animate = true) {
    const clamped = Math.max(0, Math.min(MAX_TILT_RAD, Number(targetTilt) || 0));
    if (!canOrbit()) return false;
    if (!animate || reducedMotion.matches) {
      cameraMotion = null;
      view.tilt = clamped;
      schedule();
      return true;
    }
    cameraMotion = {
      start: { ...view },
      target: { ...view, tilt: clamped },
      started: performance.now(),
      duration: 480,
      distance: 0,
      bearingDistance: 0,
    };
    schedule();
    return true;
  }

  // Google-Earth-style basemap switch: painted artwork vs in-game minimap squares.
  function setBasemap(mode) {
    basemap = mode === 'minimap' && (flatTransform || isArgus() || canOrbit()) ? 'minimap' : 'artwork';
    overlayKey = null;
    lastFrame = -Infinity;
    schedule();
    return basemap;
  }
  function getBasemap() { return basemap; }

  function toggle3D() {
    const active = (view.tilt || 0) > 0.08;
    if (active) {
      setTilt(0, true);
      return false;
    }
    if (!canOrbit()) return false;
    const targetScale = view.scale < 1.85 ? 1.95 : view.scale;
    if (reducedMotion.matches) {
      cameraMotion = null;
      view.tilt = DEFAULT_3D_TILT_RAD;
      view.scale = targetScale;
      schedule();
      return true;
    }
    cameraMotion = {
      start: { ...view },
      target: { ...view, tilt: DEFAULT_3D_TILT_RAD, scale: targetScale },
      started: performance.now(),
      duration: 520,
      distance: 0,
      bearingDistance: 0,
    };
    schedule();
    return true;
  }

  function setBearing(targetBearing, animate = true) {
    const next = normalizeYaw(Number(targetBearing) || 0);
    if (!canOrbit()) return false;
    if (!animate || reducedMotion.matches) {
      cameraMotion = null;
      view.bearing = next;
      schedule();
      return true;
    }
    cameraMotion = {
      start: { ...view },
      target: { ...view, bearing: next },
      started: performance.now(),
      duration: 420,
      distance: 0,
      bearingDistance: normalizeYaw(next - (view.bearing || 0)),
    };
    schedule();
    return true;
  }

  function orbitBy(dBearing = 0, dTilt = 0) {
    if (!canOrbit()) return;
    cameraMotion = null;
    if (Number.isFinite(dBearing) && dBearing !== 0) {
      view.bearing = normalizeYaw((view.bearing || 0) + dBearing);
    }
    if (Number.isFinite(dTilt) && dTilt !== 0) {
      view.tilt = Math.max(0, Math.min(MAX_TILT_RAD, (view.tilt || 0) + dTilt));
    }
    markInteracting(120);
    schedule();
  }

  function resetNorth(resetTilt = false) {
    if (flatTransform || isArgus()) return false;
    const nextTilt = resetTilt ? 0 : (view.tilt || 0);
    if (reducedMotion.matches) {
      cameraMotion = null;
      view.bearing = 0;
      view.tilt = nextTilt;
      schedule();
      return true;
    }
    cameraMotion = {
      start: { ...view },
      target: { ...view, bearing: 0, tilt: nextTilt },
      started: performance.now(),
      duration: 440,
      distance: 0,
      bearingDistance: normalizeYaw(-(view.bearing || 0)),
    };
    schedule();
    return true;
  }

  function getEarthPose() {
    const region = currentRegion();
    const plane = region?.projection === 'plane';
    const brokenWorld = isArgus();
    const hasPlaneBasemap = Boolean(
      (region?.id && (CASC_REGION_ART_SUBRECTS[region.id] || region.id === 'shadowlands'))
      || (state.zone && CASC_REGION_ART_SUBRECTS[state.zone])
    );
    let poseYaw = view.yaw;
    let posePitch = view.pitch;
    if (plane && region) {
      const [left, top, spanW, spanH] = flatMapExtent(region);
      poseYaw = spanW > 0 ? ((flatFocus[0] - left) / spanW - 0.5) * 2 : 0;
      posePitch = spanH > 0 ? (0.5 - (flatFocus[1] - top) / spanH) * 2 : 0;
    }
    return {
      yaw: poseYaw,
      pitch: posePitch,
      tilt: view.tilt || 0,
      bearing: view.bearing || 0,
      scale: view.scale,
      projection: plane ? 'plane' : brokenWorld ? 'argus' : 'sphere',
      worldId: region?.world || 'azeroth',
      can3D: canOrbit() && !state.layoutEditing && !state.cinematic && !state.audioTour?.tour,
      canBasemap: (plane ? hasPlaneBasemap : brokenWorld || canOrbit()) && !state.layoutEditing && !state.cinematic && !state.audioTour?.tour,
      width: size[0] || element.clientWidth || 0,
      height: size[1] || element.clientHeight || 0,
      center: [...center],
      radius,
      regionId: region?.id || null,
      basemap,
    };
  }

  function setFlightPose({ yaw, pitch, lon, lat, bearing, tilt, scale, flightCamera = null, syncRender = false } = {}) {
    cameraMotion = null;
    if (pointers.size || orbitDrag) {
      pointers.clear();
      orbitDrag = null;
      dragged = false;
      element.classList.remove('dragging');
    }
    const region = currentRegion();
    const plane = region?.projection === 'plane';
    const nextYaw = Number.isFinite(yaw) ? yaw : lon;
    const nextPitch = Number.isFinite(pitch) ? pitch : lat;

    // Planar & floating-crust realms (Outland, Mardum, etc.): pan flatFocus + deep 3D horizon slab tilt.
    if (plane && region) {
      activeFlightCamera = null;
      const [left, top, spanW, spanH] = flatMapExtent(region);
      const u = Number.isFinite(nextYaw) ? Math.max(-1, Math.min(1, nextYaw)) * 0.5 + 0.5 : (flatFocus[0] - left) / (spanW || 1);
      const v = Number.isFinite(nextPitch) ? 0.5 - Math.max(-1, Math.min(1, nextPitch)) * 0.5 : (flatFocus[1] - top) / (spanH || 1);
      flatFocus = constrainFlatFocus(region, [left + u * spanW, top + v * spanH]);
      if (crustWorlds.has(region.id)) {
        const targetPitch = -Math.max(0.42, Math.min(1.12, (Number.isFinite(tilt) ? tilt : 0.92) * 1.12));
        flatPose.pitch = targetPitch;
        if (Number.isFinite(bearing)) {
          flatPose.yaw = Math.max(-0.56, Math.min(0.56, Math.sin(bearing) * 0.36));
        }
      }
      if (Number.isFinite(scale)) {
        view.scale = Math.max(1.3, Math.min(15.5, scale * 0.42));
      }
      if (syncRender && !element.hidden) {
        if (frameRequest !== undefined) {
          cancelAnimationFrame(frameRequest);
          frameRequest = undefined;
        }
        lastFrame = -Infinity;
        render(performance.now());
      } else {
        schedule();
      }
      return true;
    }

    // Broken-world Argus sphere: smoothly orbit yaw/pitch/scale across Krokuun, Antoran Wastes & Eredath.
    if (isArgus()) {
      activeFlightCamera = null;
      if (Number.isFinite(nextYaw)) view.yaw = Math.max(-0.82, Math.min(0.82, normalizeYaw(nextYaw)));
      if (Number.isFinite(nextPitch)) view.pitch = Math.max(-0.72, Math.min(0.72, nextPitch));
      if (Number.isFinite(scale)) view.scale = Math.max(1.1, Math.min(16, scale * 0.46));
      if (syncRender && !element.hidden) {
        if (frameRequest !== undefined) {
          cancelAnimationFrame(frameRequest);
          frameRequest = undefined;
        }
        lastFrame = -Infinity;
        render(performance.now());
      } else {
        schedule();
      }
      return true;
    }

    // Spherical worlds (Azeroth, Draenor): unified true-3D flight camera or tilted horizon pose.
    activeFlightCamera = flightCamera && flightCamera.viewProj ? flightCamera : null;
    if (Number.isFinite(nextYaw)) view.yaw = normalizeYaw(nextYaw);
    if (Number.isFinite(nextPitch)) view.pitch = Math.max(-1.42, Math.min(1.42, nextPitch));
    if (Number.isFinite(bearing)) view.bearing = normalizeYaw(bearing);
    if (Number.isFinite(tilt)) view.tilt = Math.max(0, Math.min(MAX_TILT_RAD, tilt));
    if (Number.isFinite(scale)) view.scale = Math.max(0.75, Math.min(46, scale));
    if (syncRender && !element.hidden) {
      if (frameRequest !== undefined) {
        cancelAnimationFrame(frameRequest);
        frameRequest = undefined;
      }
      lastFrame = -Infinity;
      render(performance.now());
    } else {
      schedule();
    }
    return true;
  }

  function sampleFlightElevation(yaw = view.yaw, pitch = view.pitch) {
    if (flatTransform || isArgus() || !surface?.sampleElevation) return 0;
    const regionId = elevationRegionId();
    if (!regionId) return 0;
    const u = (((yaw / (Math.PI * 2) + 0.5) % 1) + 1) % 1;
    const north = Math.max(-0.9999999, Math.min(0.9999999, Math.sin(pitch)));
    const v = 0.5 - Math.atanh(north) / Math.PI;
    return surface.sampleElevation(regionId, u, v) || 0;
  }

  function getFlightLocation() {
    const region = currentRegion();
    const plane = region?.projection === 'plane';
    const worldNames = { azeroth: 'Azeroth', outland: 'Outland', draenor: 'Draenor', mardum: 'Mardum', argus: 'Argus' };
    const worldName = worldNames[region?.world] || (isArgus() ? 'Argus' : region?.name || 'Azeroth');
    if (plane && region) {
      const place = visibleZoneAt(flatFocus, true);
      return {
        zone: place?.name || '',
        region: region.name || worldName,
        world: worldName,
      };
    }
    if (isArgus()) {
      const coords = argus?.pick?.(0, 0, view);
      const place = coords ? visibleZoneAt(coords, true) : null;
      return {
        zone: place?.name || '',
        region: 'Argus',
        world: 'Argus',
      };
    }
    const coords = unprojectSphere(0, 0, view);
    if (!coords) return { region: region?.name || 'The Great Sea', zone: '', world: worldName };
    const place = visibleZoneAt(coords, false);
    if (place) {
      const reg = state.catalog?.regionById?.get(place.region);
      return {
        zone: place.name || '',
        region: reg?.name || region?.name || worldName,
        world: worldName,
      };
    }
    if (region && !isAzeroth(region)) {
      const nearest = visibleZoneAt(coords, true);
      return { zone: nearest?.name || '', region: region.name || worldName, world: worldName };
    }
    const base = visibleBase?.catalog === state.catalog ? visibleBase : null;
    const regions = state.catalog?.regions?.filter(r => isAzeroth(r) && !r.diagram && !r.standaloneChart && availableAtExpansion(state.expansion, r.id)) || [];
    const matched = base?.regions && [...regions].reverse().find(r => artworkContains(base.regions.get(r.id), coords));
    if (matched) return { region: matched.name || '', zone: '', world: 'Azeroth' };
    return { region: 'The Great Sea', zone: '', world: 'Azeroth' };
  }

  function projectWorldPoint(wx, wy) {
    return project(wx, wy);
  }

  function resolveStreetViewChartPoint(u, v, node = null) {
    if (node) {
      const targetRegion = (node.regionId && state.catalog?.regionById?.get(node.regionId)) || currentRegion();
      if (targetRegion) {
        if (node.zoneId && Array.isArray(node.zoneUv) && node.zoneUv.length >= 2) {
          const targetZone = state.catalog?.zoneById?.get(node.zoneId);
          if (targetZone && targetZone.region === targetRegion.id && targetZone.bounds) {
            return chartPoint(localZoneChart(targetRegion, targetZone), node.zoneUv[0], node.zoneUv[1]);
          }
        }
        if (Array.isArray(node.continentUv) && node.continentUv.length >= 2) {
          return chartPoint(regionChart(targetRegion), node.continentUv[0], node.continentUv[1]);
        }
      }
    }
    return chartPoint(worldChart, u, v);
  }

  function projectWorldUv(u, v, node = null) {
    const [wx, wy] = resolveStreetViewChartPoint(u, v, node);
    return project(wx, wy);
  }

  function pointInRing2D(x, y, ring) {
    if (!Array.isArray(ring) || ring.length < 3) return false;
    let insideRing = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0];
      const yi = ring[i][1];
      const xj = ring[j][0];
      const yj = ring[j][1];
      if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi)) {
        insideRing = !insideRing;
      }
    }
    return insideRing;
  }

  function pointInAnyRing(x, y, rings) {
    if (!Array.isArray(rings) || !rings.length) return false;
    for (const ring of rings) {
      if (pointInRing2D(x, y, ring)) return true;
    }
    return false;
  }

  /**
   * Collect exact chart-space landmass shoreline polygons for all CASC-explorable
   * regions visible on the active world so Pegman drag highlights land in blue
   * with zero rectangular boxes or interior holes.
   */
  function getStreetViewLandShapes() {
    if (state.worlds) return { regions: [], project };
    const region = currentRegion();
    const base = visibleBase?.catalog === state.catalog ? visibleBase : null;
    const regions = [];
    const seenIds = new Set();

    const addRegionRings = (regionId, rawRings) => {
      if (!regionId || !Array.isArray(rawRings) || !rawRings.length) return;
      const valid = rawRings.filter(r => Array.isArray(r) && r.length >= 3);
      if (!valid.length) return;
      regions.push({ regionId, rings: valid });
      seenIds.add(regionId);
    };

    const addZoneFallbackRings = regObj => {
      if (!regObj || !CASC_WORLD_REGIONS[regObj.id]) return;
      const frame = regionChart(regObj);
      const zoneRings = [];
      for (const z of state.catalog?.zones || []) {
        if (z.region !== regObj.id || z.diagram || z.detachedCityChart) continue;
        const srcRings = z.detailOutline || z.outline || [];
        for (const r of srcRings) {
          if (Array.isArray(r) && r.length >= 3) {
            zoneRings.push(r.map(pt => chartPoint(frame, pt[0], pt[1])));
          }
        }
      }
      if (zoneRings.length) addRegionRings(regObj.id, zoneRings);
    };

    if (!region || isAzeroth(region)) {
      if (base?.regions) {
        for (const [id, layer] of base.regions.entries()) {
          if (!CASC_WORLD_REGIONS[id]) continue;
          if (state.expansion && !availableAtExpansion(state.expansion, id)) continue;
          if (layer?.shoreline?.length) addRegionRings(id, layer.shoreline);
        }
      }
      if (Array.isArray(base?.islands)) {
        for (const isl of base.islands) {
          const rid = isl?.id === 'siren-isle' ? 'khaz-algar' : isl?.id;
          if (!rid || !CASC_WORLD_REGIONS[rid]) continue;
          if (state.expansion && !availableAtExpansion(state.expansion, rid)) continue;
          if (isl?.shoreline?.length) {
            regions.push({ regionId: rid, rings: isl.shoreline.filter(r => r?.length >= 3) });
            seenIds.add(rid);
          }
        }
      }
      // Fallback for any CASC-explorable Azeroth region whose shoreline is not yet in base
      for (const regObj of state.catalog?.regions || []) {
        if (seenIds.has(regObj.id) || !CASC_WORLD_REGIONS[regObj.id] || !isAzeroth(regObj)) continue;
        if (regObj.diagram || regObj.standaloneChart) continue;
        if (state.expansion && !availableAtExpansion(state.expansion, regObj.id)) continue;
        addZoneFallbackRings(regObj);
      }
    } else if (isArgus()) {
      for (const z of state.catalog?.zones || []) {
        if (z.region !== region.id || !CASC_WORLD_REGIONS[z.id]) continue;
        const ext = localZoneChart(region, z);
        const rings = z.outline?.map(r => r.map(pt => chartPoint(ext, ...pt))) || [];
        if (rings.length) addRegionRings(z.id, rings);
      }
    } else {
      const layer = base?.regions?.get(region.id);
      if (CASC_WORLD_REGIONS[region.id] && layer?.shoreline?.length) {
        addRegionRings(region.id, layer.shoreline);
      } else {
        addZoneFallbackRings(region);
      }
    }

    const globeDisc = !flatTransform && !isArgus() && !has3DPose()
      ? { cx: center[0], cy: center[1], r: radius }
      : null;
    return { regions, project, globeDisc };
  }

  /**
   * Unproject any screen coordinate on the globe/map into an arbitrary Live 3D Blizzard CASC
   * Street View drop node so Wayfarer Pegman can land literally anywhere on Azeroth or Outland/Draenor.
   */
  function resolveCascDropAtScreen(clientX, clientY) {
    if (state.worlds || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
    const rect = element.getBoundingClientRect?.();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    if (lx < 0 || ly < 0 || lx > rect.width || ly > rect.height) return null;

    const region = currentRegion();
    const activeWorld = region?.world || (state.region === 'argus' ? 'argus' : 'azeroth');

    let coords = null;
    let candidates = [];
    let u = 0;
    let v = 0;

    if (flatTransform && region?.projection === 'plane') {
      coords = unprojectFlat(lx, ly, flatFocus, center, flatTransform[2]);
      if (!coords) return null;
      const ext = regionChart(region);
      u = (coords[0] - ext[0]) / ext[2];
      v = (coords[1] - ext[1]) / ext[3];
      candidates = [{ regionId: region.id, rect: [0, 0, 1, 1] }];
    } else if (isArgus()) {
      coords = argus?.pick?.((lx - center[0]) / radius, (center[1] - ly) / radius, view);
      if (!coords) return null;
      const zHit = visibleZoneAt(coords, true);
      if (!zHit) return null;
      const ext = localZoneChart(region, zHit);
      u = (coords[0] - ext[0]) / ext[2];
      v = (coords[1] - ext[1]) / ext[3];
      candidates = [{ regionId: zHit.id, rect: [0, 0, 1, 1] }];
    } else {
      const sx = (lx - center[0]) / radius;
      const sy = (center[1] - ly) / radius;
      coords = unproject(sx, sy);
      if (!coords) return null;
      u = (coords[0] - textureBounds[0]) / textureBounds[2];
      v = (coords[1] - textureBounds[1]) / textureBounds[3];
      if (region && !isAzeroth(region)) {
        candidates = [{ regionId: region.id, rect: toAtlasRect(region) }];
      } else {
        candidates = sharedAzerothRegionEntries();
      }
    }

    const resolved = resolveGlobeUvToCascWorld([u, v], candidates, activeWorld);
    if (!resolved) return null;

    const zone = coords ? visibleZoneAt(coords, false) : null;

    // On Azeroth globe view, ensure drop sits on actual landmass (inside shoreline or zone)
    // so Pegman highlights & lands on real continents rather than empty ocean corners!
    if (coords && !flatTransform && !isArgus() && (!region || isAzeroth(region))) {
      const base = visibleBase?.catalog === state.catalog ? visibleBase : null;
      const regLayer = base?.regions?.get(resolved.regionId);
      const islMatch = base?.islands?.filter(i => (i.id === 'siren-isle' ? 'khaz-algar' : i.id) === resolved.regionId);
      const shoreRings = [
        ...(regLayer?.shoreline || []),
        ...((islMatch || []).flatMap(i => i.shoreline || [])),
      ];
      if (shoreRings.length > 0 && !zone) {
        const onShore = pointInAnyRing(coords[0], coords[1], shoreRings);
        const onSeaLand = base?.seaLand?.(coords[0] - 1.5, coords[1] - 1.5, 3, 3);
        if (!onShore && !onSeaLand) return null;
      }
    }

    const zoneName = zone?.name || resolved.name;
    const worldUv = flatTransform || isArgus() ? [0.5, 0.5] : [u, v];

    return {
      id: `live3d-${resolved.regionId}-${Math.round(resolved.worldX)}-${Math.round(resolved.worldY)}`,
      isLive3dDrop: true,
      hasLivePano: false,
      regionId: resolved.regionId,
      zoneId: zone?.id || '',
      name: zoneName,
      subzone: zone?.name ? resolved.name : 'Live 3D Drop',
      worldPos: [resolved.worldX, resolved.worldY, 0],
      worldX: resolved.worldX,
      worldY: resolved.worldY,
      worldUv,
      continentUv: resolved.continentUv,
      zoneUv: [0.5, 0.5],
      mapDir: resolved.mapDir,
      wdtFid: resolved.wdtFid,
      atmosphere: resolved.atmosphere,
      defaultYawDeg: 0,
      loreSnippet: `Live 3D exploration in ${zoneName} (${resolved.name}). Click the ground to walk, use WASD, or press F to fly freely.`,
      eraMask: [state.expansion?.id || 'midnight'],
      links: [],
    };
  }

  function diveToWorldUv(u, v, onArrive, node = null) {
    const [wx, wy] = resolveStreetViewChartPoint(u, v, node);
    if (!canOrbit() || reducedMotion.matches) {
      onArrive?.();
      return;
    }
    const targetScale = Math.max(view.scale * 1.85, 6.2);
    const target = {
      ...centeredView(wx, wy, Math.min(14, targetScale)),
      tilt: Math.min(MAX_TILT_RAD, Math.max(view.tilt || 0, 0.72)),
      bearing: view.bearing || 0,
    };
    cameraMotion = {
      start: { ...view },
      target,
      started: performance.now(),
      duration: 540,
      distance: normalizeYaw(target.yaw - view.yaw),
      bearingDistance: 0,
      complete: onArrive,
    };
    schedule();
  }

  function focusChartPoint(point, targetScale = 1.65) {
    if (!Array.isArray(point) || point.length < 2 || flatTransform || isArgus()) return false;
    const target = {
      ...centeredView(point[0], point[1], Math.max(1.05, Math.min(6, targetScale))),
      tilt: view.tilt || 0,
      bearing: view.bearing || 0,
    };
    if (reducedMotion.matches) {
      cameraMotion = null;
      Object.assign(view, target);
      schedule();
      return true;
    }
    cameraMotion = {
      start: { ...view },
      target,
      started: performance.now(),
      duration: 820,
      distance: normalizeYaw(target.yaw - view.yaw),
      bearingDistance: 0,
    };
    schedule();
    return true;
  }

  function subscribeFrame(fn) {
    if (typeof fn !== 'function') return () => {};
    frameListeners.add(fn);
    return () => frameListeners.delete(fn);
  }

  return { refresh, reset, zoom, focus, travelJourney, renderPreview, departWorld, finishHandoff, cinematicDetail,
    cinematicDrift, cinematicGlide, stopCinematicDrift, pauseCinematic,
    startTourOrbit, pauseTourOrbit, stopTourOrbit, captureView, restoreView,
    focusMonument, clearMonumentFocus, focusChartPoint,
    setTilt, toggle3D, setBasemap, getBasemap, setBearing, orbitBy, resetNorth, getEarthPose,
    setFlightPose, getFlightLocation, sampleFlightElevation,
    projectWorldPoint, projectWorldUv, resolveCascDropAtScreen, getStreetViewLandShapes, diveToWorldUv, subscribeFrame };
}
