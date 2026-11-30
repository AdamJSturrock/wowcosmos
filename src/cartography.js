import { getLocale, tr } from './i18n.js';
import { zones } from './zones.js';
import { cities, routes, stops } from './travel.js';
import { seaDocks, seaLanes } from './sea-lanes.js';
import { illustratedRegionAnchor } from './game-maps.js';
import { subdividePath, textureBounds, visiblePath } from './sphere.js';
import {
  factions, terrain, regions, regionPaths, zoneCells, projectWorld, localPoint, polygon,
  randomFrom, routeKinds, routeCurve,
} from './geometry.js';

const oceanNames = {
  fr: {
    'The Veiled Sea': 'La Mer Voilée',
    'The Great Sea': 'La Grande Mer',
    'The Forbidding Sea': 'La Mer Interdite',
  },
  es: {
    'The Veiled Sea': 'El Mar Velado',
    'The Great Sea': 'El Mare Magnum',
    'The Forbidding Sea': 'El Mar Adusto',
  },
  de: {
    'The Veiled Sea': 'Das Verhüllte Meer',
    'The Great Sea': 'Das Große Meer',
    'The Forbidding Sea': 'Das Verbotene Meer',
  },
  it: {
    'The Veiled Sea': 'Il Mare Velato',
    'The Great Sea': 'Il Grande Mare',
    'The Forbidding Sea': 'Il Mare Proibito',
  },
};

function label(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return oceanNames[locale]?.[text] || text;
}

export const zoneById = new Map(zones.map(zone => [zone.id, zone]));
export const regionById = new Map(regions.map(region => [region.id, region]));
export const cityById = new Map(cities.map(city => [city.id, city]));
export const routeById = new Map(routes.map(route => [route.id, route]));
export const zonesByRegion = new Map(regions.map(region => [region.id, zones.filter(zone => zone.region === region.id)]));
const cellsByRegion = new Map(regions.map(region => [region.id, zoneCells(zonesByRegion.get(region.id))]));
const glyphs = { capital: '★', quest: '◆', port: '⚓', tram: '▤', landmark: '•' };

export function escape(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function routeArrow(id) {
  return `<marker id="${id}" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
    <path d="M0 0L6 3 0 6 2 3Z" fill="#f48d76"/>
  </marker>`;
}

export const defs = `
  <pattern id="grain" width="95" height="89" patternUnits="userSpaceOnUse">
    <path d="M4 10h2m23 8h1m27-13h2m16 4h1m13 30h2m-89-7h1m18 5h1m22 2h2m21 2h1m-13 28h1m-24-14h2m-26 6h1m16 18h2m48 1h2m16-18h2m1-43h2M12 48h1m47 10h1m26 23h2" fill="none" stroke="#fff6d2" stroke-width="1.7" opacity=".32"/>
    <path d="M12 15l2 1m11 39 2 1m58-8 1 1m-10 25 2 1m-20-44 2 1m-23-15 1 1m8 65 1 1" fill="none" stroke="#111d22" stroke-width="2" opacity=".45"/>
  </pattern>
  <pattern id="water" width="71" height="53" patternUnits="userSpaceOnUse">
    <path d="M4 17q6-5 12 0t12 0m9 22q6-5 12 0t12 0" fill="none" stroke="#93b8af" opacity=".27" stroke-width="1"/>
  </pattern>
  ${routeArrow("route-arrow")}
  ${regions.map(region => `<clipPath id="shore-${region.id}"><path d="${regionPaths[region.id]}"/></clipPath>`).join('')}
`;

function target(action, id, label, classes = '') {
  return `class="map-target ${classes}" data-action="${action}" data-id="${escape(id)}" role="button" tabindex="0" aria-label="${escape(label)}"`;
}

function compass(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" class="map-decoration" opacity=".76">
    <circle r="34" fill="#253d40" fill-opacity=".2" stroke="#b5996b" stroke-width="1"/>
    <circle r="25" fill="none" stroke="#c8af7d" stroke-dasharray="1 4"/>
    <path d="M0-45L7-7 35 0 7 7 0 43-7 7-35 0-7-7Z" fill="#dfc28c" stroke="#66583e"/>
    <path d="M0-45V43L-7 7-35 0-7-7Z" fill="#9d8054"/>
    <text y="-49" class="map-label" font-size="13">N</text>
  </g>`;
}

function renderRegion(region, state, world, locale = getLocale()) {
  const zones = zonesByRegion.get(region.id);
  const coast = regionPaths[region.id];
  const [x, y, scale] = world ? region.world : [0, 0, 1];
  const sites = zones.map(zone => {
    const cell = cellsByRegion.get(region.id).get(zone.id);
    const palette = terrain[zone.terrain];
    const tint = state.factions ? factions[zone.faction].color : palette[0];
    return `<path d="${cell}" fill="${tint}" stroke="#1f332e" stroke-opacity="${world && !state.factions ? .37 : .73}" stroke-width="${world ? 1 : 2}"/>`;
  }).join('');
  const hits = world
    ? ''
    : zones.map(zone => {
      const name = label(zone.name, locale);
      return `<g ${target('zone', zone.id, name)}><title>${escape(name)}</title><path class="hit" d="${cellsByRegion.get(region.id).get(zone.id)}" fill="transparent"/></g>`;
    }).join('');
  const random = randomFrom(region.id);
  const ridges = Array.from({ length: 65 }, () => {
    const x = 190 + random() * 650;
    const y = 75 + random() * 760;
    return mountain(x, y, 7 + random() * 14, '#dad0a1', '#36433b', .29);
  }).join('');
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path class="map-decoration" d="${coast}" fill="#172a2d" stroke="#1b3836" stroke-width="27" opacity=".75" transform="translate(3 7)"/>
    <path class="map-decoration" d="${coast}" fill="#74846b" stroke="#a6b28b" stroke-width="7" paint-order="stroke"/>
    <g clip-path="url(#shore-${region.id})">
      ${sites}
      <g class="map-decoration">${ridges}<path d="${coast}" fill="url(#grain)"/></g>
      ${hits}
    </g>
    <path class="map-decoration" d="${coast}" fill="none" stroke="#d3c594" stroke-opacity=".66" stroke-width="1.8"/>
    ${world ? '' : zones.map(zone => `<text x="${zone.x}" y="${zone.y + 17}" class="zone-label">${escape(label(zone.name, locale))}</text>`).join('')}
  </g>`;
}

function mountain(x, y, size, light, dark, opacity = 1) {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size / 20).toFixed(2)})" opacity="${opacity}">
    <path d="M-24 13L-10-5-2 4 9-17 27 13Z" fill="${dark}" stroke="#243431" stroke-width=".9"/>
    <path d="M-10-5l4 9-4-2-5 4zm19-12 6 15-6-4-7 7z" fill="${light}"/>
  </g>`;
}

function pointMarker(point, x, y, context, mode, id, showLabel, locale = getLocale()) {
  const glyph = glyphs[point.kind] || glyphs.landmark;
  const color = factions[point.faction]?.color || '#efd08d';
  const size = context === 'world' ? 7 : context === 'region' ? 7 : 11;
  const textOffset = size + 5;
  const name = label(point.name, locale);
  return `<g ${target(mode, id, name, 'marker-target')} transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
    <title>${escape(name)}</title>
    <circle r="${size + 6}" fill="transparent"/>
    <circle r="${size}" class="marker-shape" stroke="${color}" stroke-width="1.25" fill="#203034"/>
    <text x="0" y=".5" text-anchor="middle" dominant-baseline="central" fill="${color}" font-size="${size + 2}">${glyph}</text>
    ${showLabel ? `<text x="${textOffset}" y="5" class="poi-label">${escape(name)}</text>` : ''}
  </g>`;
}

function regionPoint(region, [x, y]) {
  const [left, top, scale] = region.world;
  return [(x - left) / scale, (y - top) / scale];
}

function positionStop(stop, context, key) {
  const zone = zoneById.get(stop.zone);
  const dock = seaDocks.get(key);
  if (dock && context === 'world') return dock;
  if (dock && context === 'region') return regionPoint(regionById.get(zone.region), dock);
  const x = zone.x + (stop.x - .5) * 80;
  const y = zone.y + (stop.y - .5) * 73;
  if (context === 'world') return projectWorld(regionById.get(zone.region), x, y);
  if (context === 'region') return [x, y];
  return localPoint(stop);
}

function routeMark(route, d, active, arrow = route.directed, arrowId = 'route-arrow', locale = getLocale()) {
  const info = routeKinds[route.mode];
  const stroke = active ? info.highlight : info.color;
  const name = label(route.name, locale);
  return `<g ${target('route', route.id, name, 'route-target')}>
    <title>${escape(name)}</title>
    <path d="${d}" fill="none" stroke="transparent" stroke-width="14"/>
    <path d="${d}" fill="none" stroke="#19292b" stroke-width="${active ? 6 : 4}" stroke-linejoin="round" stroke-linecap="round" opacity=".77" pointer-events="none"/>
    <path class="route-line" d="${d}" fill="none" stroke="${stroke}" stroke-width="${active ? 3.6 : 1.9}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${info.dash}" opacity="${active ? 1 : .82}" ${arrow ? `marker-end="url(#${arrowId})"` : ''} pointer-events="none"/>
  </g>`;
}

function routeBetween(route, from, to, active, locale = getLocale()) {
  return routeMark(route, routeCurve(from, to, route.id), active, route.directed, 'route-arrow', locale);
}

function routeLayer(state, context, id, locale = getLocale()) {
  if (!state.routes) return '';
  return routes.map(route => {
    const start = stops[route.from];
    const end = stops[route.to];
    const a = zoneById.get(start.zone);
    const b = zoneById.get(end.zone);
    if (context === 'region' && a.region !== id && b.region !== id) return '';
    if (context === 'zone' && a.id !== id && b.id !== id) return '';
    const active = state.route === route.id;
    const lane = seaLanes.get(route.id);
    if (lane && context === 'region') {
      const region = regionById.get(id);
      const [x, y, width, height] = region.focus;
      const projected = lane.map(point => regionPoint(region, point));
      const [endX, endY] = projected.at(-1);
      const arrow = route.directed && endX >= x && endX <= x + width && endY >= y && endY <= y + height;
      return routeMark(route, 'M' + projected.map(point => point.map(value => value.toFixed(1)).join(',')).join('L'), active, arrow, 'route-arrow', locale);
    }
    // The zone diagrams have no registered shoreline. Keep the docks as
    // transport markers and show the ocean crossing on the continent/globe.
    if (lane && context === 'zone') return '';
    const from = positionStop(start, context, route.from);
    const to = positionStop(end, context, route.to);
    if (context === 'region' && a.region !== b.region) {
      const endpoint = a.region === id ? from : to;
      const other = regionById.get(a.region === id ? b.region : a.region);
      const current = regionById.get(id);
      const harborEdge = [other.world[0] < current.world[0] ? 148 : 840, endpoint[1] * .84 + 93];
      return routeBetween(route, a.region === id ? from : harborEdge, b.region === id ? to : harborEdge, active, locale);
    }
    if (context === 'zone' && a.id !== b.id) {
      const endpoint = a.id === id ? from : to;
      const other = a.id === id ? b : a;
      const current = zoneById.get(id);
      const edge = [other.x < current.x ? 42 : 958, other.y < current.y ? endpoint[1] * .42 + 125 : endpoint[1] * .6 + 280];
      return routeBetween(route, a.id === id ? from : edge, b.id === id ? to : edge, active, locale);
    }
    return routeBetween(route, from, to, active, locale);
  }).join('');
}

function stopMarkers(state, context, id, locale = getLocale()) {
  return Object.entries(stops).map(([key, stop]) => {
    const city = cityById.get(key);
    const zone = zoneById.get(stop.zone);
    if (context === 'region' && zone.region !== id) return '';
    if (context === 'zone' && zone.id !== id) return '';
    if (!(city ? state.hubs : state.routes || state.hubs)) return '';
    const [x, y] = positionStop(stop, context, key);
    const label = context === 'zone' || (context === 'region' && Boolean(city));
    return pointMarker(stop, x, y, context, city ? 'city' : 'stop', key, label, locale);
  }).join('');
}

const continents = regions.filter(region => region.id !== 'zephras-isle');

export function drawGlobeTexture(state, locale = getLocale()) {
  const [x, y, width, height] = textureBounds;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1280" viewBox="${textureBounds.join(' ')}" preserveAspectRatio="none">
    <defs>${defs}
      <radialGradient id="ocean-ink" cx=".53" cy=".47" r=".72">
        <stop stop-color="#37636a"/><stop offset="1" stop-color="#1c3b4a"/>
      </radialGradient>
    </defs>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="url(#ocean-ink)"/>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="url(#water)" opacity=".74"/>
    <g fill="none" stroke="#a9c9c0" stroke-width="1.4" opacity=".23">
      ${Array.from({ length: 11 }, (_, i) => `<path d="M${x},${y + (i + 1) * height / 12}h${width}"/>`).join('')}
      ${Array.from({ length: 23 }, (_, i) => `<path d="M${x + (i + 1) * width / 24},${y}v${height}"/>`).join('')}
    </g>
    ${continents.map(region => renderRegion(region, state, true, locale)).join('')}
  </svg>`;
}

function globeRoutePoints(route) {
  if (seaLanes.has(route.id)) return subdividePath(seaLanes.get(route.id));
  const from = positionStop(stops[route.from], 'world');
  const to = positionStop(stops[route.to], 'world');
  const curve = routeCurve(from, to, route.id);
  const [cx, cy] = curve.slice(curve.indexOf('Q') + 1).split(' ')[0].split(',').map(Number);
  return Array.from({ length: 48 }, (_, i) => {
    const t = i / 47;
    const rest = 1 - t;
    return [from[0] * rest * rest + 2 * cx * t * rest + to[0] * t * t,
      from[1] * rest * rest + 2 * cy * t * rest + to[1] * t * t];
  });
}

const globeRoutes = routes.filter(route => route.mode !== 'airship').map(route => [route, globeRoutePoints(route)]);

export function drawGlobeOverlay(state, project, width, height, locale = getLocale()) {
  const lines = state.gameArt || !state.routes ? '' : globeRoutes.map(([route, points]) => {
    const path = visiblePath(points, project);
    if (!path.includes('L')) return '';
    return routeMark(route, path, state.route === route.id, route.directed && project(...points.at(-1))[2] > .08, 'globe-route-arrow', locale);
  }).join('');
  const markers = state.gameArt ? '' : Object.entries(stops).map(([key, stop]) => {
    const capital = cityById.has(key);
    if (capital ? !state.hubs : !state.routes || !seaDocks.has(key)) return '';
    const [x, y, depth] = project(...positionStop(stop, 'world', key));
    if (depth < .15) return '';
    return pointMarker(stop, x, y, 'world', capital ? 'city' : 'stop', key, false, locale);
  }).join('');
  const mobile = width < 580;
  const labels = continents.map((region, index) => {
    const world = state.gameArt ? illustratedRegionAnchor(region.id) : projectWorld(region, index === 0 ? 480 : 490, 155);
    const [x, y, depth] = project(...world);
    if (depth < .23 || x < 30 || x > width - 30 || y < 35 || y > height - 40) return '';
    const text = label(region.name, locale);
    const baseWidth = index === 0 ? 106 : 167;
    const labelWidth = (!locale || locale === 'en' ? baseWidth : Math.max(baseWidth, text.length * 7.6 + 20)) * (mobile ? .73 : 1);
    const name = escape(text);
    return `<g ${target('region', region.id, text)} transform="translate(${x},${y - 13})">
      <rect width="${labelWidth}" height="25" x="${-labelWidth / 2}" y="-18" rx="12" fill="#122429ee" stroke="#a19a6e" class="hit"/>
      <text class="map-label" font-size="${mobile ? 8.5 : 11}" y="-2">${name}</text></g>`;
  }).join('');
  const ocean = state.gameArt ? '' : [[246, 416, 'The Veiled Sea'], [647, 434, 'The Great Sea'], [961, 743, 'The Forbidding Sea']]
    .map(([wx, wy, name]) => {
      const [x, y, depth] = project(wx, wy);
      return depth > .49 && !mobile ? `<text class="ocean-label" x="${x}" y="${y}" font-size="10">${escape(label(name, locale).toUpperCase())}</text>` : '';
    }).join('');
  return `<defs>${routeArrow('globe-route-arrow')}</defs>${ocean}${lines}${markers}${labels}`;
}

function regionMap(state, region, locale = getLocale()) {
  return `<rect x="0" y="0" width="1000" height="900" fill="url(#water)" class="map-decoration"/>
    ${renderRegion(region, state, false, locale)}
    ${routeLayer(state, 'region', region.id, locale)}
    ${stopMarkers(state, 'region', region.id, locale)}
    ${compass(804, 152, .8)}`;
}

function contours(seed, biome, city, colors) {
  const random = randomFrom(seed);
  const grid = Array.from({ length: 16 }, () => [115 + random() * 770, 130 + random() * 505, 18 + random() * 66]);
  return grid.map(([x, y, span]) => {
    const rotation = -45 + random() * 90;
    const rings = Array.from({ length: 3 }, (_, layer) => {
      const radius = span * (1 + layer * .23);
      const points = [[-.95,.1],[-.7,-.45],[-.23,-.7],[.25,-.66],[.72,-.31],[1,.17],[.72,.52],[.25,.62],[-.35,.52],[-.74,.42]];
      const d = polygon(points.map(([a, b]) => [a * radius, b * radius]));
      return `<path d="${d}" fill="${layer === 0 ? colors[2] : 'none'}" fill-opacity=".26" stroke="${colors[1]}" stroke-opacity=".28"/>`;
    }).join('');
    let feature = '';
    if (!city && ['forest', 'jungle', 'blight'].includes(biome)) {
      feature = Array.from({ length: 4 }, () => {
        const tx = (random() - .5) * span;
        const ty = (random() - .5) * span * .55;
        return `<path d="M0-10l-5 8h3l-5 7H7L2-2h3Z" fill="${colors[2]}" stroke="${colors[1]}" stroke-opacity=".45" transform="translate(${tx},${ty})"/>`;
      }).join('');
    } else if (!city && biome === 'desert') {
      feature = `<path d="M-30 10q14-25 39-14t28-5M-17 15q17-17 42-13" fill="none" stroke="${colors[1]}" stroke-width="2" opacity=".67"/>`;
    } else if (!city) {
      feature = mountain(2, 0, 11 + random() * 15, colors[1], colors[2], .68);
    }
    return `<g transform="translate(${x},${y}) rotate(${rotation})">${rings}${feature}</g>`;
  }).join('');
}

function cityBlocks(seed, worldPoints, colors) {
  const random = randomFrom(seed);
  const roads = worldPoints.slice(1).map(([x, y], i) => {
    const [fromX, fromY] = worldPoints[i];
    return `M${fromX},${fromY}L${(fromX + x) / 2},${(fromY + y) / 2}L${x},${y}`;
  }).join('');
  const blocks = worldPoints.map(([x, y]) => Array.from({ length: 13 }, () => {
    const angle = random() * 6.28;
    const distance = 19 + random() * 57;
    const size = 5 + random() * 13;
    return `<rect x="${x + Math.cos(angle) * distance}" y="${y + Math.sin(angle) * distance}" width="${size + 4}" height="${size}" rx="1" fill="${colors[1]}" fill-opacity=".61" stroke="${colors[2]}" opacity=".88"/>`;
  }).join('')).join('');
  return `<path d="${roads}" fill="none" stroke="${colors[2]}" stroke-width="12" stroke-linejoin="round"/><path d="${roads}" fill="none" stroke="${colors[1]}" stroke-width="2" stroke-dasharray="6 2"/>${blocks}`;
}

function detailMap(state, zone, city, locale = getLocale()) {
  const current = city || zone;
  const pal = terrain[current.terrain];
  const random = randomFrom(current.id);
  const profile = Array.from({ length: 6 }, () => .74 + random() * .35);
  const outline = polygon(Array.from({ length: 60 }, (_, i) => {
    const angle = i / 60 * Math.PI * 2;
    const notch = i % 10 / 10;
    const radius = profile[Math.floor(i / 10)] * (1 - notch) + profile[(Math.floor(i / 10) + 1) % 6] * notch + random() * .11;
    return [500 + Math.cos(angle) * 438 * radius, 379 + Math.sin(angle) * 308 * radius];
  }));
  const river = `M${340 + random() * 220},35 C210,210 755,243 554,355 S155,482 ${530 + random() * 170},725`;
  const hasRiver = ['forest', 'grass', 'swamp', 'snow', 'jungle', 'coast', 'arcane'].includes(current.terrain);
  const roads = zone.hubs.slice(1).map((hub, i) => {
    const [x, y] = localPoint(zone.hubs[i], i);
    const [tx, ty] = localPoint(hub, i + 1);
    return `M${x},${y}Q${(x + tx) / 2 - 56},${(y + ty) / 2 - 19} ${tx},${ty}`;
  }).join('');
  const points = city ? city.landmarks.map((landmark, index) => localPoint(landmark, index)) : [];
  const zonePoints = zone.hubs.map((hub, index) => ({ hub, index })).filter(({ hub }) =>
    !Object.values(stops).some(stop => stop.zone === zone.id && stop.name.toLowerCase() === hub.name.toLowerCase()));
  return `
    <rect x="0" y="0" width="1000" height="760" fill="url(#water)" class="map-decoration"/>
    <clipPath id="detail-clip"><path d="${outline}"/></clipPath>
    <path d="${outline}" fill="#263c3f" stroke="#20383b" stroke-width="15" transform="translate(0 6)"/>
    <path d="${outline}" fill="${state.factions ? factions[current.faction].color : pal[0]}" stroke="${pal[1]}" stroke-width="3"/>
    <g clip-path="url(#detail-clip)" class="map-decoration">
      ${contours(current.id, current.terrain, Boolean(city), pal)}
      ${city ? cityBlocks(city.id, points, pal) : ''}
      ${!city && hasRiver ? `<path d="${river}" fill="none" stroke="#263f48" stroke-width="13"/><path d="${river}" fill="none" stroke="#668d8c" stroke-width="6"/>` : ''}
      ${!city ? `<path d="${roads}" fill="none" stroke="#e0cb92" stroke-dasharray="4 4" opacity=".65" stroke-width="2"/>` : ''}
      <path d="${outline}" fill="url(#grain)"/>
    </g>
    ${city || !state.routes ? '' : routeLayer(state, 'zone', zone.id, locale)}
    ${state.hubs && city ? city.landmarks.map((landmark, index) => pointMarker({ ...landmark, faction: city.faction, kind: 'landmark' }, ...points[index], 'city', 'landmark', String(index), true, locale)).join('') : ''}
    ${state.hubs && !city ? zonePoints.map(({ hub, index }) => pointMarker(hub, ...localPoint(hub, index), 'zone', 'hub', String(index), true, locale)).join('') : ''}
    ${city ? '' : stopMarkers(state, 'zone', zone.id, locale)}
    ${compass(874, 101, .72)}`;
}

export function drawMap(state, locale = getLocale()) {
  if (!state.region) return '';
  const region = regionById.get(state.region);
  const zone = zoneById.get(state.zone);
  const city = cityById.get(state.city);
  if (!zone) return regionMap(state, region, locale);
  return detailMap(state, zone, city, locale);
}
