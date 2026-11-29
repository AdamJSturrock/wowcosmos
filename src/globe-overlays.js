import { availableAtExpansion } from './expansion-timeline.js';
import { escape } from './cartography.js';
import { factions, routeKinds } from './geometry.js';
import { chartPoint, localZoneChart, regionChart, targetPath } from './map-projection.js';
import { paintedFlights } from './painted-flights.js';
import { buildPaintedTravel } from './painted-travel.js';
import { routes, stops } from './travel.js';
import { aqScarabWall, zulGurub } from './aq-layout.js';
import { coiledVaultEntrances, coiledVaults } from './midnight-surface.js';
import { theramoreMap } from './kalimdor-art-layout.js';
import { subdividePath, visiblePath } from './sphere.js';

const travelByBase = new WeakMap();
const directions = '<defs><marker id="painted-route-arrow" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1L7 4L1 7Z" fill="#e3b881"/></marker></defs>';
const shipPort = '<circle class="travel-stop-halo" r="6.7"/><circle class="travel-stop-ring" r="6"/><circle class="travel-stop-center" r="3.1"/>';
const flightStop = '<circle class="travel-stop-halo" r="4.7"/><circle class="travel-stop-ring" r="4"/><circle class="travel-stop-center" r="1.7"/>';

function showPoint(project, point, width, height) {
  const [x, y, depth] = project(...point);
  return depth > .12 && x >= 0 && x <= width && y >= 0 && y <= height ? [x.toFixed(1), y.toFixed(1)] : null;
}

function transitOverlay(state, project, width, height, base) {
  if (!base || !state.routes || state.edition === 'retail') return '';
  if (!travelByBase.has(base)) travelByBase.set(base, buildPaintedTravel(state.catalog, base.regions));
  const entries = travelByBase.get(base);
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

function skydockOverlay(state, project, width, height) {
  if (!state.routes || state.edition !== 'forever' || state.city) return '';
  const { catalog } = state;
  return routes.filter(route => route.mode === 'airship').map(route => {
    const dock = [stops[route.from], stops[route.to]].find(stop => {
      const zone = catalog.zoneById.get(stop.zone);
      return state.zone ? stop.zone === state.zone : zone.region === state.region;
    });
    if (!dock) return '';
    const zone = catalog.zoneById.get(dock.zone);
    const frame = localZoneChart(catalog.regionById.get(zone.region), zone);
    const point = showPoint(project, chartPoint(frame, dock.x, dock.y), width, height);
    if (!point) return '';
    const label = escape(`${dock.name} · ${route.name}`);
    return `<g class="map-target painted-port skydock-pin" data-action="route" data-id="${route.id}"
      role="button" tabindex="0" aria-label="${label}" transform="translate(${point.join(',')})">
      <title>${label}</title><circle r="8"/><text y="3.3" text-anchor="middle">✦</text></g>`;
  }).join('');
}

function flightOverlay(state, project, width, height, scale) {
  if (!state.flights || scale < 1.19 || state.edition === 'retail') return '';
  return state.catalog.regions.map(region => {
    const { links, nodes } = paintedFlights(state.edition, region.id);
    const rect = regionChart(region);
    const lines = links.map(link => {
      const points = link.points.map(([u, v]) => chartPoint(rect, u, v));
      const d = visiblePath(subdividePath(points), project);
      return d.includes('L') ? `<g class="painted-flight"><path class="travel-dotted-rim" d="${d}"/><path class="travel-dots" d="${d}"/></g>` : '';
    }).join('');
    const airports = nodes.map(node => {
      const point = showPoint(project, chartPoint(rect, node.u, node.v), width, height);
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

function placeOverlay(state, project, width, height, scale) {
  const { catalog } = state;
  const skywall = catalog.regionById.get(state.region)?.world === 'skywall';
  if (!state.hubs || scale < 2.6 && !skywall) return '';
  const zone = catalog.zoneById.get(state.city || state.zone || (skywall && state.region));
  const attached = state.city ? zone?.landmarks : zone?.hubs;
  if (!attached?.length) return '';
  const rect = localZoneChart(catalog.regionById.get(zone.region), zone);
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

function raidEntrance(state, project, width, height) {
  if (state.edition === 'retail') return '';
  const entrance = [aqScarabWall, zulGurub].find(raid => raid.zone === state.zone);
  if (!entrance) return '';
  const zone = state.catalog.zoneById.get(state.zone);
  const frame = localZoneChart(state.catalog.regionById.get(zone.region), zone);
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

function underwaterEntrance(state, project, width, height, scale) {
  const region = state.catalog.regionById.get('vashjir');
  if (!region || !availableAtExpansion(state.expansion, region.id) || state.region === region.id || scale < 1.24 || scale >= 2.2) return '';
  const parent = state.catalog.regionById.get(region.surfaceParent);
  const frame = regionChart(parent);
  const point = showPoint(project, chartPoint(frame, ...region.surfaceAnchor), width, height);
  if (!point) return '';
  const rings = region.surfaceOutline.map(ring => ring.map(([x, y]) => chartPoint(frame, x, y)));
  const paintedEdge = targetPath(rings, project);
  const name = escape(region.name);
  return `<g class="map-target submerged-entry" data-action="region" data-id="${region.id}" role="button" tabindex="0" aria-label="${name}">
      <title>${name}</title>${paintedEdge ? `<path class="submerged-footprint" d="${paintedEdge}"/>` : ''}
      <g transform="translate(${point.join(',')})"><circle r="11"/>
        <path class="submerged-waves" d="M-5 -2Q-2 -5 1 -2T6 -2 M-5 2Q-2 -1 1 2T6 2 M-5 6Q-2 3 1 6T6 6"/>
        <text y="-16">${name}</text></g>
    </g>`;
}

export function drawPaintedOverlays(state, project, width, height, scale, base, interaction, coastClips) {
  const world = state.catalog.regionById.get(state.region)?.world;
  if (world === 'skywall') return interaction + placeOverlay(state, project, width, height, scale) +
    skydockOverlay(state, project, width, height);
  if (world && world !== 'azeroth') return interaction;
  return factionOverlay(state, project, coastClips) + flightOverlay(state, project, width, height, scale) + interaction +
    transitOverlay(state, project, width, height, base) + placeOverlay(state, project, width, height, scale) +
    raidEntrance(state, project, width, height) + underwaterEntrance(state, project, width, height, scale) +
    coiledVaultGates(state, project, width, height) + skydockOverlay(state, project, width, height);
}
