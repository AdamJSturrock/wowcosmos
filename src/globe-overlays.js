import { escape } from './cartography.js';
import { characterJourneyOverlay } from './character-journey.js';
import { availableAtExpansion } from './expansion-timeline.js';
import { PRE_CATA_TO_MINIMAP, resolvePlaceRect } from './gathering.js';
import { factions, routeKinds } from './geometry.js';
import { chartPoint, localZoneChart, regionChart, targetPath } from './map-projection.js';
import { paintedFlights } from './painted-flights.js';
import { buildPaintedTravel, buildRetailOceanGrid, routeRetailBoat } from './painted-travel.js';
import { retailTransitRoutes, routes, stops } from './travel.js';
import { aqScarabWall, zulGurub } from './aq-layout.js';
import { coiledVaultEntrances, coiledVaults } from './midnight-surface.js';
import { theramoreMap } from './kalimdor-art-layout.js';
import { subdividePath, visiblePath } from './sphere.js';
import { launchEventOverlay } from './launch-events.js';
import { worldBossOverlay } from './world-bosses-map.js';
import { worldLandmarksOverlay } from './world-landmarks.js';

const travelByBase = new WeakMap();
const travelByBaseMinimap = new WeakMap();
const retailOceanByBase = new WeakMap();
const retailBoatPathsByBase = new WeakMap();
const directions = '<defs><marker id="painted-route-arrow" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1L7 4L1 7Z" fill="#e3b881"/></marker></defs>';
const shipPort = '<circle class="travel-stop-halo" r="6.7"/><circle class="travel-stop-ring" r="6"/><circle class="travel-stop-center" r="3.1"/>';
const flightStop = '<circle class="travel-stop-halo" r="4.7"/><circle class="travel-stop-ring" r="4"/><circle class="travel-stop-center" r="1.7"/>';
const portalStop = '<circle class="travel-stop-halo" r="5.6"/><path class="travel-stop-ring" d="M0 -5 4.6 0 0 5 -4.6 0Z"/><circle class="travel-stop-center" r="1.6"/>';
const portalStyle = '--route-color:#b78af7;--travel-ink:#b78af7;--travel-rim:#3d1d66;--travel-light:#e8d6ff;--travel-dot:2.4px;--travel-step:7px';

function isPreCataMinimap(state, basemap) {
  return basemap === 'minimap' && (state.edition === 'forever' || state.edition === 'classic');
}

function minimapUv(regionId, u, v) {
  const affine = PRE_CATA_TO_MINIMAP[regionId];
  return affine ? [affine.ax * u + affine.bx, affine.ay * v + affine.by] : [u, v];
}

function showPoint(project, point, width, height) {
  const [x, y, depth] = project(...point);
  return depth > .12 && x >= 0 && x <= width && y >= 0 && y <= height ? [x.toFixed(1), y.toFixed(1)] : null;
}

function retailArcPoints(from, to, mode) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const bow = mode === 'portal' ? 0.14 : mode === 'zeppelin' ? 0.12 : 0.10;
  const sign = mode === 'portal' ? -1 : 1;
  return Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    const curve = Math.sin(t * Math.PI) * bow * sign;
    return [x1 + dx * t + dy * curve, y1 + dy * t - dx * curve];
  });
}

function retailStopTarget(catalog, stop) {
  const zoneId = (stop.zone && catalog.zoneById.has(stop.zone) && stop.zone) ||
    (stop.classicZone && catalog.zoneById.has(stop.classicZone) && stop.classicZone) || null;
  if (zoneId) {
    const zone = catalog.zoneById.get(zoneId);
    return { action: zone.kind === 'capital' ? 'city' : 'zone', id: zone.id };
  }
  return { action: 'region', id: stop.region };
}

function retailEndpointChartPoint(catalog, region, stop) {
  if (region.surface && stop.zone === 'dornogal') {
    const dorn = catalog.zoneById.get('dornogal');
    if (dorn) return chartPoint(localZoneChart(region, dorn), 0.5, 0.5);
  }
  return chartPoint(regionChart(region), stop.u, stop.v);
}

function retailTransitOverlay(state, project, width, height, base) {
  const { catalog, expansion } = state;
  const year = expansion?.year ?? Infinity;
  let ocean = null;
  let boatCache = null;
  if (base) {
    if (!retailOceanByBase.has(base)) {
      retailOceanByBase.set(base, buildRetailOceanGrid(catalog, base));
    }
    ocean = retailOceanByBase.get(base);
    if (!retailBoatPathsByBase.has(base)) {
      retailBoatPathsByBase.set(base, new Map());
    }
    boatCache = retailBoatPathsByBase.get(base);
  }
  const entries = [];
  for (const route of retailTransitRoutes) {
    if (year < route.minYear) continue;
    const fromRegion = catalog.regionById.get(route.from.region);
    const toRegion = catalog.regionById.get(route.to.region);
    if (!fromRegion || !toRegion) continue;
    if (expansion && (!availableAtExpansion(expansion, fromRegion.id) || !availableAtExpansion(expansion, toRegion.id))) continue;
    const fromPoint = retailEndpointChartPoint(catalog, fromRegion, route.from);
    const toPoint = retailEndpointChartPoint(catalog, toRegion, route.to);
    let points = null;
    if (route.mode === 'boat' && ocean) {
      if (boatCache.has(route.id)) {
        points = boatCache.get(route.id);
      } else {
        points = routeRetailBoat(ocean, fromPoint, toPoint);
        boatCache.set(route.id, points);
      }
    }
    if (!points) {
      points = retailArcPoints(fromPoint, toPoint, route.mode);
    }
    entries.push({
      route,
      fromPoint,
      toPoint,
      points,
    });
  }
  if (!entries.length) return '';

  const lines = entries.map(({ route, points }) => {
    const d = visiblePath(subdividePath(points), project);
    if (!d.includes('L')) return '';
    const active = route.id === state.route;
    const isPortal = route.mode === 'portal';
    const style = isPortal ? portalStyle : `--route-color:${routeKinds[route.mode].color}`;
    return `<g class="map-target painted-route retail-route${active ? ' selected' : ''}" data-action="route" data-id="${escape(route.id)}" data-route-id="${route.id}" data-mode="${route.mode}"
        role="button" tabindex="0" aria-label="${escape(route.name)}" style="${style}">
      <title>${escape(route.name)}</title>
      <path class="travel-dotted-rim" d="${d}"/>
      <path class="painted-route-stroke travel-dots" data-mode="${route.mode}" d="${d}"/>
      <path class="painted-route-hit" d="${d}"/>
    </g>`;
  }).join('');

  const pinMap = new Map();
  for (const { route, fromPoint, toPoint } of entries) {
    for (const [stop, pt] of [[route.from, fromPoint], [route.to, toPoint]]) {
      const key = `${route.mode}:${stop.region}:${stop.zone || ''}:${stop.name}`;
      if (!pinMap.has(key)) {
        pinMap.set(key, { stop, point: pt, mode: route.mode });
      }
    }
  }
  const pins = [...pinMap.values()].map(({ stop, point: chartPt, mode }) => {
    const point = showPoint(project, chartPt, width, height);
    if (!point) return '';
    const target = retailStopTarget(catalog, stop);
    const isPortal = mode === 'portal';
    const symbol = mode === 'boat' ? shipPort : mode === 'zeppelin' ? flightStop : portalStop;
    return `<g class="map-target painted-port retail-port" data-action="${target.action}" data-id="${escape(target.id)}" data-mode="${mode}"${isPortal ? ` style="${portalStyle}"` : ''} transform="translate(${point.join(',')})"
        role="button" tabindex="0" aria-label="${escape(stop.name)}">
      <title>${escape(stop.name)}</title>${symbol}
    </g>`;
  }).join('');

  return directions + lines + pins;
}

function transitOverlay(state, project, width, height, base, basemap) {
  if (!state.routes) return '';
  if (state.edition === 'retail') return retailTransitOverlay(state, project, width, height, base);
  if (!base) return '';
  const minimap = isPreCataMinimap(state, basemap);
  const cache = minimap ? travelByBaseMinimap : travelByBase;
  if (!cache.has(base)) cache.set(base, buildPaintedTravel(state.catalog, base.regions, { minimap }));
  const entries = cache.get(base);
  const lines = entries.map(({ route, points }) => {
    const d = visiblePath(subdividePath(points), project);
    if (!d.includes('L')) return '';
    const active = route.id === state.route;
    const dotted = route.mode === 'boat' || route.mode === 'zeppelin';
    const arrow = route.directed && project(...points.at(-1))[2] > .12;
    return `<g class="map-target painted-route ${active ? 'selected' : ''}" data-action="route" data-id="${route.id}" data-mode="${route.mode}"
        role="button" tabindex="0" aria-label="${escape(route.name)}" style="--route-color:${routeKinds[route.mode].color}">
      <title>${escape(route.name)}</title>
      ${dotted ? `<path class="travel-dotted-rim" d="${d}"/>` : ''}
      <path class="painted-route-stroke${dotted ? ' travel-dots' : ''}" data-mode="${route.mode}" d="${d}" ${arrow ? 'marker-end="url(#painted-route-arrow)"' : ''}/>
      <path class="painted-route-hit" d="${d}"/>
    </g>`;
  }).join('');
  const stops = new Map(entries.flatMap(({ from, to, route }) =>
    [from, to].map(port => [port.id, { ...port, mode: route.mode }])));
  const pins = [...stops.values()].map(port => {
    const point = showPoint(project, port.point, width, height);
    if (!point) return '';
    const symbol = port.mode === 'boat' ? shipPort : port.mode === 'zeppelin' ? flightStop : '<circle r="5"/>';
    return `<g class="map-target painted-port" data-action="stop" data-id="${port.id}" data-mode="${port.mode}" transform="translate(${point.join(',')})"
        role="button" tabindex="0" aria-label="${escape(port.name)}">
      <title>${escape(port.name)}</title>${symbol}
    </g>`;
  }).join('');
  return directions + lines + pins;
}

function skydockOverlay(state, project, width, height, basemap) {
  if (!state.routes || state.edition !== 'forever' || state.city) return '';
  const { catalog } = state;
  return routes.filter(route => route.mode === 'airship').map(route => {
    const dock = [stops[route.from], stops[route.to]].find(stop => {
      const zone = catalog.zoneById.get(stop.zone);
      return state.zone ? stop.zone === state.zone : zone.region === state.region;
    });
    if (!dock) return '';
    const zone = catalog.zoneById.get(dock.zone);
    const frame = resolvePlaceRect(catalog, zone.id, {
      basemap: basemap || 'artwork',
      edition: state.edition,
      expansion: state.expansion,
    }) || localZoneChart(catalog.regionById.get(zone.region), zone);
    const point = showPoint(project, chartPoint(frame, dock.x, dock.y), width, height);
    if (!point) return '';
    const label = escape(`${dock.name} · ${route.name}`);
    return `<g class="map-target painted-port skydock-pin" data-action="route" data-id="${route.id}"
      role="button" tabindex="0" aria-label="${label}" transform="translate(${point.join(',')})">
      <title>${label}</title><circle r="8"/><text y="3.3" text-anchor="middle">✦</text></g>`;
  }).join('');
}

function flightOverlay(state, project, width, height, scale, basemap) {
  if (!state.flights || scale < 1.19 || state.edition === 'retail') return '';
  const minimap = isPreCataMinimap(state, basemap);
  return state.catalog.regions.map(region => {
    const { links, nodes } = paintedFlights(state.edition, region.id);
    const rect = regionChart(region);
    const toPoint = minimap && PRE_CATA_TO_MINIMAP[region.id]
      ? (u, v) => chartPoint(rect, ...minimapUv(region.id, u, v))
      : (u, v) => chartPoint(rect, u, v);
    const lines = links.map(link => {
      const points = link.points.map(([u, v]) => toPoint(u, v));
      const d = visiblePath(subdividePath(points), project);
      return d.includes('L') ? `<g class="painted-flight"><path class="travel-dotted-rim" d="${d}"/><path class="travel-dots" d="${d}"/></g>` : '';
    }).join('');
    const airports = nodes.map(node => {
      const point = showPoint(project, toPoint(node.u, node.v), width, height);
      if (!point) return '';
      return `<g class="painted-flight-node" transform="translate(${point.join(',')})"><title>${escape(node.name)}</title>${flightStop}</g>`;
    }).join('');
    return lines + airports;
  }).join('');
}

function factionOverlay(state, project, coastClips) {
  if (!state.factions || state.edition === 'retail') return '';
  return state.catalog.regions.map(region => state.catalog.targets.get(region.id).map(target => {
    const { zone, paths, registered } = target;
    const style = factions[zone.faction];
    const d = registered && style && targetPath(paths, project);
    const clip = coastClips.get(region.id);
    return d ? `<path class="painted-faction" d="${d}" fill="${style.color}" stroke="${style.color}"
      ${clip ? `clip-path="url(#${clip.id})"` : ''}/>` : '';
  }).join('')).join('');
}

function placeOverlay(state, project, width, height, scale, basemap) {
  const { catalog } = state;
  const skywall = catalog.regionById.get(state.region)?.world === 'skywall';
  if (!state.hubs || scale < 2.6 && !skywall) return '';
  const zone = catalog.zoneById.get(state.city || state.zone || (skywall && state.region));
  const attached = state.city ? zone?.landmarks : zone?.hubs;
  if (!attached?.length) return '';
  const rect = resolvePlaceRect(catalog, zone.id, {
    basemap: basemap || 'artwork',
    edition: state.edition,
    expansion: state.expansion,
  }) || localZoneChart(catalog.regionById.get(zone.region), zone);
  return attached.map((place, id) => {
    if (place.kind === 'capital' || !Number.isFinite(place.x) || !Number.isFinite(place.y)) return '';
    const location = state.edition === 'forever' && zone.id === theramoreMap.zone && place.name === 'Theramore Isle'
      ? theramoreMap.settlement : [place.x, place.y];
    const point = showPoint(project, chartPoint(rect, ...location), width, height);
    if (!point) return '';
    const name = escape(place.name);
    return `<g class="map-target painted-hub" data-action="${state.city ? 'landmark' : 'hub'}" data-id="${id}" role="button"
      tabindex="0" aria-label="${name}" transform="translate(${point.join(',')})"><title>${name}</title><circle r="4"/></g>`;
  }).join('');
}

function raidEntrance(state, project, width, height, basemap) {
  if (state.cinematic || state.audioTour?.tour || state.edition === 'retail' || state.instancesFilter !== 'off') return '';
  const entrance = [aqScarabWall, zulGurub].find(raid => raid.zone === state.zone);
  if (!entrance) return '';
  const zone = state.catalog.zoneById.get(state.zone);
  const frame = resolvePlaceRect(state.catalog, zone.id, {
    basemap: basemap || 'artwork',
    edition: state.edition,
    expansion: state.expansion,
  }) || localZoneChart(state.catalog.regionById.get(zone.region), zone);
  const point = showPoint(project, chartPoint(frame, ...entrance.anchor), width, height);
  if (!point) return '';
  return `<g class="map-target painted-hub aq-gate" data-action="gate" data-id="${entrance.id}" role="button" tabindex="0"
    aria-label="${escape(entrance.name)}" transform="translate(${point.join(',')})">
    <title>${escape(entrance.name)}</title><circle r="8"/><text y="3.5">◈</text></g>`;
}

function coiledVaultGates(state, project, width, height) {
  if (state.edition !== 'retail' || state.zone !== coiledVaults.parentZone) return '';
  const zone = state.catalog.zoneById.get(state.zone);
  const frame = localZoneChart(state.catalog.regionById.get(zone.region), zone);
  const name = escape(coiledVaults.name);
  return coiledVaultEntrances.map(anchor => {
    const point = showPoint(project, chartPoint(frame, ...anchor), width, height);
    return point && `<g class="map-target painted-hub aq-gate" data-action="zone" data-id="${coiledVaults.id}"
      role="button" tabindex="0" aria-label="${name} entrance" transform="translate(${point.join(',')})">
      <title>${name}</title><circle r="8"/><text y="3.5">◈</text></g>`;
  }).filter(Boolean).join('');
}

export function drawPaintedOverlays(state, project, width, height, scale, base, interaction, coastClips, options = {}) {
  const { basemap } = options;
  const world = state.catalog.regionById.get(state.region)?.world;
  const journey = characterJourneyOverlay(state, project, width, height);
  const landmarks = worldLandmarksOverlay(state, project, width, height, scale, options.swordHit, options.landmarkHits);
  const bosses = worldBossOverlay(state, project, width, height, scale, options.landmarkHits, {
    hoveredId: options.hoveredLandmarkId || null,
    animTimeMs: options.animTimeMs ?? 0,
  });
  const launchEv = launchEventOverlay(state, project, width, height, options.animTimeMs ?? 0, coastClips);
  if (world === 'skywall') return interaction + placeOverlay(state, project, width, height, scale, basemap) +
    skydockOverlay(state, project, width, height, basemap) + journey;
  if (world && world !== 'azeroth') return interaction + landmarks + bosses + journey;
  return factionOverlay(state, project, coastClips) + flightOverlay(state, project, width, height, scale, basemap) + interaction +
    transitOverlay(state, project, width, height, base, basemap) + placeOverlay(state, project, width, height, scale, basemap) +
    raidEntrance(state, project, width, height, basemap) +
    coiledVaultGates(state, project, width, height) + skydockOverlay(state, project, width, height, basemap) +
    landmarks + bosses + launchEv + journey;
}
