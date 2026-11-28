import { escape } from './cartography.js';
import { factions, routeKinds } from './geometry.js';
import { chartPoint, localZoneChart, regionChart, targetPath } from './map-projection.js';
import { paintedFlights } from './painted-flights.js';
import { buildPaintedTravel } from './painted-travel.js';
import { aqScarabWall, zulGurub } from './aq-layout.js';
import { theramoreMap } from './kalimdor-art-layout.js';
import { subdividePath, visiblePath } from './sphere.js';

const travelByBase = new WeakMap();
const directions = '<defs><marker id="painted-route-arrow" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1L7 4L1 7Z" fill="#f0ae91"/></marker></defs>';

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
    const arrow = route.directed && project(...points.at(-1))[2] > .12;
    return `<g class="map-target painted-route ${active ? 'selected' : ''}" data-action="route" data-id="${route.id}"
        role="button" tabindex="0" aria-label="${escape(route.name)}" style="--route-color:${routeKinds[route.mode].color}">
      <title>${escape(route.name)}</title>
      <path class="painted-route-stroke" data-mode="${route.mode}" d="${d}" ${arrow ? 'marker-end="url(#painted-route-arrow)"' : ''}/>
      <path class="painted-route-hit" d="${d}"/>
    </g>`;
  }).join('');
  const stops = new Map(entries.flatMap(({ from, to }) => [[from.id, from], [to.id, to]]));
  const pins = [...stops.values()].map(port => {
    const point = showPoint(project, port.point, width, height);
    if (!point) return '';
    return `<g class="map-target painted-port" data-action="stop" data-id="${port.id}" transform="translate(${point.join(',')})"
        role="button" tabindex="0" aria-label="${escape(port.name)}">
      <title>${escape(port.name)}</title><circle r="5"/>
    </g>`;
  }).join('');
  return directions + lines + pins;
}

function flightOverlay(state, project, width, height, scale) {
  if (!state.flights || scale < 1.19 || state.edition === 'retail') return '';
  return state.catalog.regions.map(region => {
    const { links, nodes } = paintedFlights(state.edition, region.id);
    const rect = regionChart(region);
    const lines = links.map(link => {
      const points = link.points.map(([u, v]) => chartPoint(rect, u, v));
      const d = visiblePath(subdividePath(points), project);
      return d.includes('L') ? `<path class="painted-flight" data-faction="${link.faction}" d="${d}"/>` : '';
    }).join('');
    const airports = nodes.map(node => {
      const point = showPoint(project, chartPoint(rect, node.u, node.v), width, height);
      if (!point) return '';
      return `<circle class="painted-flight-node" data-faction="${node.faction}" cx="${point[0]}" cy="${point[1]}" r="3.1"><title>${escape(node.name)}</title></circle>`;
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
  if (!state.hubs || scale < 2.6) return '';
  const { catalog } = state;
  const zone = catalog.zoneById.get(state.city || state.zone);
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

export function drawPaintedOverlays(state, project, width, height, scale, base, interaction, coastClips) {
  const world = state.catalog.regionById.get(state.region)?.world;
  if (world && world !== 'azeroth') return interaction;
  return factionOverlay(state, project, coastClips) + flightOverlay(state, project, width, height, scale) + interaction +
    transitOverlay(state, project, width, height, base) + placeOverlay(state, project, width, height, scale) +
    raidEntrance(state, project, width, height);
}
