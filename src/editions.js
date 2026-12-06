import { brackenhideHollow, elementalPlaneCharts } from './elemental-planes.js';
import { classicRegions, classicZones, classicWorldImage, classicWorldSource } from './classic-maps.js';
import { retailRegions, retailZones, retailWorldImage, retailWorldSource } from './retail-maps.js';
import { legionHallCharts } from './legion-order-halls.js';
import { retailSilithusPhases } from './retail-silithus.js';
import { retailTeldrassilPhases } from './retail-teldrassil.js';
import { zones } from './zones.js';
import { cities } from './travel.js';
import { regions } from './geometry.js';
import { gameMapImage, illustratedRegionAnchor, worldGameArt } from './game-maps.js';
import { centeredView, projectSphere } from './sphere.js';
import { chartPoint, localZoneChart, regionChart, worldChart, zoneTargets } from './map-projection.js';
import { foreverZoneBounds } from './forever-bounds.js';
import { classicZoneOutlines, foreverZoneOutlines } from './zone-outlines.js';
import { argusLayouts } from './argus-layout.js';
import { legionInvasionCharts } from './legion-invasions.js';
import { deepholm, maelstromChart, maelstromGlobeZones, maelstromRegion, maelstromSurfaceFocus } from './retail-maelstrom.js';
import { telogrusRiftChart } from './telogrus-rift.js';
import { cavernsOfTimeBranches, cavernsOfTimeHub } from './caverns-of-time.js';
import { registerVashjir, vashjirZones } from './vashjir-layout.js';
import { aqOutdoor } from './aq-layout.js';
import { easternArtwork } from './eastern-art-layout.js';
import { kalimdorArtLayouts } from './kalimdor-art-layout.js';
import { capitalLayouts, classicCapitalLayouts } from './capital-layout.js';
import { capitalMaskBounds } from './capital-masks.js';
import { flatMapExtent } from './flat-map.js';
import { midnightCharts } from './midnight-offworld.js';
import { cosmicRealmCharts } from './cosmic-realms.js';
import { shadowlandsZones } from './shadowlands-atlas.js';
import { firelandsZones } from './firelands-atlas.js';
import { emeraldDreamLandmarks } from './emerald-dream.js';
import { dornSurfaceZoom, isDornSurface, isSirenIsleSurface, sirenIsleSurfaceBounds, sirenIsleZoom } from './retail-dorn-surface.js';
import { isZaralekSurface, zaralekCavern } from './dragon-isles-layout.js';
import { coiledVaults, midnightSurfaceLayouts, registerQuelThalas, silvermoonLayout } from './midnight-surface.js';
import { gilneasCityLayout, gilneasZoneLayout } from './retail-gilneas-layout.js';
import { darkmoonIsland, registerAzerothIsland, wanderingIsle } from './azeroth-islands.js';
import { nazjatarRegion } from './nazjatar-layout.js';
import { islandExpeditions } from './island-expeditions.js';
import { kareshChart, tazaveshMarket } from './karesh.js';
import { playableDistantWorlds } from './playable-distant-worlds.js';
import { classicInstanceCharts, enrichInstanceRegion, enrichInstanceZone, foreverInstanceCharts, retailInstanceCharts } from './instances.js';
export { catalogForExpansion } from './era-maps.js';

const center = bounds => bounds && [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2];
const enlargeContinent = (bounds, [x, y]) =>
  bounds.map((value, index) => {
    const center = index % 2 ? y : x;
    return center + (value - center) * 1.33;
  });

export const originalContinentFrames = {
  kalimdor: enlargeContinent([-.124, .066, .580, .886], [.23, .49]),
  'eastern-kingdoms': enlargeContinent([.436, .085, 1.103, .866], [.78, .49]),
};
const foreverRegions = regions.map(region => {
  const skywall = region.id === 'zephras-isle';
  const bounds = originalContinentFrames[region.id];
  const source = {
    kalimdor: 'https://guildorder.com/games/wow_classic/maps/forever/kalimdor-1414',
    'eastern-kingdoms': 'https://guildorder.com/games/wow_classic/maps/forever/eastern-kingdoms-1415',
    'zephras-isle': 'https://guildorder.com/games/wow_classic/maps/forever/zephras-isle-2521',
  };
  return { ...region, ...(skywall ? { world: 'skywall', projection: 'plane', subtitle: 'Skywall · Skyborne starting zone' } :
    { world: 'azeroth', bounds, anchor: center(bounds) }), art: source[region.id],
    image: gameMapImage(region.id, zones.find(zone => zone.id === region.id)?.art) };
});

const foreverZones = zones.map(zone => {
  const bounds = zone.id === 'zephras-isle' ? [0, 0, 1, 1] : foreverZoneBounds[zone.id];
  const eastern = easternArtwork[zone.id];
  return { ...zone, image: gameMapImage(zone.region, zone.art), bounds, anchor: center(bounds),
    ...kalimdorArtLayouts[zone.id], ...(eastern ? {
      artBounds: eastern.bounds, coverage: eastern.coverage, paintPriority: eastern.paintPriority,
      detailOutline: eastern.detailOutline, artWarp: eastern.artWarp,
    } : {}) };
});
const foreverCapitals = cities.map(city => {
  const zone = zones.find(zone => zone.id === city.zone);
  const art = zone.hubs.find(hub => hub.name === city.name)?.art;
  const bounds = foreverZoneBounds[city.id === 'stormwind' ? 'stormwind-city' : city.id];
  return { ...city, region: zone.region, art, image: gameMapImage(zone.region, art),
    bounds, anchor: center(bounds), kind: 'capital' };
});

function createEdition(id, name, regions, places, image, art, summary) {
  const layouts = id === 'forever' ? capitalLayouts : id === 'classic' ? classicCapitalLayouts : {
    'gilneas-city': gilneasCityLayout, 'silvermoon-city': silvermoonLayout,
  };
  const landmarks = new Map(foreverZones.map(zone => [zone.id, zone]));
  const zones = places.map(raw => {
    const inherited = id === 'classic' && landmarks.get(raw.id);
    const place = inherited ? { ...raw, faction: inherited.faction } : raw;
    const layout = place.kind === 'capital' && layouts[place.id];
    if (!layout) return place;
    const parent = places.find(zone => zone.id === layout.zone);
    if (!parent?.bounds) return place;
    const [left, top, right, bottom] = parent.artBounds || parent.bounds;
    let placement;
    if (layout.preserveRegistration || !place.bounds) {
      const [x1, y1, x2, y2] = layout.zoneBounds;
      placement = [left + x1 * (right - left), top + y1 * (bottom - top),
        left + x2 * (right - left), top + y2 * (bottom - top)];
    } else if (parent.artBounds) {
      const [pLeft, pTop, pRight, pBottom] = parent.bounds;
      const remap = (x, y) => [
        left + (x - pLeft) / (pRight - pLeft) * (right - left),
        top + (y - pTop) / (pBottom - pTop) * (bottom - top),
      ];
      placement = [...remap(place.bounds[0], place.bounds[1]), ...remap(place.bounds[2], place.bounds[3])];
    } else {
      placement = place.bounds;
    }
    const coverage = layout.preserveRegistration ? layout.zoneOutline.map(ring => ring.map(([u, v]) =>
      [left + u * (right - left), top + v * (bottom - top)])) : place.coverage;
    return { ...place, layout, zone: layout.zone, bounds: placement, anchor: layout.continentAnchor, coverage };
  });
  return {
    id, name, regions, zones, image, art, summary,
    regionById: new Map(regions.map(region => [region.id, region])),
    zoneById: new Map(zones.map(zone => [zone.id, zone])),
    worlds: ['azeroth', ...new Set(regions.filter(region => !region.surfaceParent && !region.mapParent)
      .map(region => region.world).filter(world => world && world !== 'azeroth' && world !== 'skywall' && world !== 'elemental-plane'))],
    targets: new Map(regions.map(region => [region.id, zoneTargets(
      zones.filter(zone => zone.region === region.id && zone.kind !== 'capital' && zone.id !== region.id && !zone.parentZone && !zone.chartParent), regionChart(region), id === 'forever' ? foreverZoneOutlines : id === 'classic' ? classicZoneOutlines : {},
    )])),
  };
}

// The world chart has no canonical projection or scale. The atlas gives
// northern and southern coasts room on the globe while preserving their order.
const retailLayout = {
  kalimdor: [.104, .537, 1.61],
  'eastern-kingdoms': [.909, .533, 1.62],
  northrend: [.455, -.100, 1.52],
  pandaria: [.644, 1.079, 1.65],
  'broken-isles': [.577, .409, 1.35],
  'kul-tiras': [.733, .473, 1.30],
  zandalar: [.640, .676, 1.33],
  'dragon-isles': [.793, .207, 1.38],
  'khaz-algar': [.282, .893, 1.20],
};

function scaleRetailRegion(region) {
  if (region.id === 'quelthalas') {
    const easternKingdoms = retailRegions.find(parent => parent.id === 'eastern-kingdoms');
    return registerQuelThalas(region, scaleRetailRegion(easternKingdoms));
  }
  const layout = retailLayout[region.id];
  if (!layout) return region;
  const [x, y, scale] = layout;
  const [u, v] = region.anchor;
  const [left, top, right, bottom] = region.bounds;
  const layoutBounds = [x + (left - u) * scale, y + (top - v) * scale,
    x + (right - u) * scale, y + (bottom - v) * scale];
  const centers = { kalimdor: [.51, .50], 'eastern-kingdoms': [.49, .49],
    northrend: [.52, .49], pandaria: [.53, .50], 'khaz-algar': [.53, .50], 'dragon-isles': [.52, .48] };
  const [cx, cy] = centers[region.id] || [.5, .5];
  const [worldX, worldY] = chartPoint(worldChart, x, y);
  const view = centeredView(worldX, worldY, 1);
  const pixelRatio = projectSphere(worldX + 1, worldY, view)[0] /
    Math.abs(projectSphere(worldX, worldY + 1, view)[1]);
  const height = (layoutBounds[3] - layoutBounds[1]) / (region.id === 'kalimdor' || region.id === 'eastern-kingdoms' ? .84 : .74);
  const width = height * 1.5 * worldChart[3] / worldChart[2] / pixelRatio;
  return { ...region, layoutAnchor: [x, y], layoutBounds,
    detailBounds: [x - cx * width, y - cy * height, x + (1 - cx) * width, y + (1 - cy) * height] };
}

const retailSurfaceRegions = retailRegions.map(scaleRetailRegion);
const retailEasternKingdoms = retailSurfaceRegions.find(region => region.id === 'eastern-kingdoms');

export const editions = {
  forever: createEdition('forever', 'Forever', [...foreverRegions, ...foreverInstanceCharts], [...foreverZones, ...foreverCapitals],
    worldGameArt, 'https://wowforeveratlas.com/world', 'World of Warcraft: Forever'),
  classic: createEdition('classic', 'Classic Era', [...classicRegions.map(region => ({
    ...region, bounds: originalContinentFrames[region.id],
  })), ...classicInstanceCharts], classicZones,
    classicWorldImage, classicWorldSource, 'World of Warcraft Classic Era'),
  retail: createEdition('retail', 'Retail', [
    ...[...retailSurfaceRegions, ...playableDistantWorlds, ...[darkmoonIsland, wanderingIsle, nazjatarRegion, ...islandExpeditions].map(registerAzerothIsland), maelstromRegion, registerVashjir(retailEasternKingdoms), kareshChart, ...midnightCharts, ...cosmicRealmCharts, deepholm, ...elementalPlaneCharts, brackenhideHollow, telogrusRiftChart, ...legionInvasionCharts, cavernsOfTimeHub, ...cavernsOfTimeBranches, ...legionHallCharts].map(enrichInstanceRegion),
    ...retailInstanceCharts,
  ],
    [...retailZones.flatMap(zone => zone.id === 'silithus' ? retailSilithusPhases(zone)
      : zone.id === 'teldrassil' ? retailTeldrassilPhases(zone) : [
      { ...zone, ...argusLayouts[zone.id], ...midnightSurfaceLayouts[zone.id],
        ...(zone.id === 'ruins-of-gilneas' ? gilneasZoneLayout : {}),
        ...(zone.id === zaralekCavern.id ? { image: zaralekCavern.image } : {}) },
    ]), ...maelstromGlobeZones(worldChart), ...vashjirZones, ...emeraldDreamLandmarks, ...shadowlandsZones, ...firelandsZones, coiledVaults, tazaveshMarket,
      { ...aqOutdoor, zone: undefined }].map(enrichInstanceZone),
    retailWorldImage, retailWorldSource, 'World of Warcraft: Midnight'),
};

export function regionAnchor(edition, region) {
  if (edition === 'forever' || edition === 'classic') return illustratedRegionAnchor(region.id);
  const anchor = region.surface?.anchor || region.layoutAnchor || region.anchor || center(region.bounds);
  return chartPoint(worldChart, ...anchor);
}

export function displayMapRegion(region, place) {
  if (region?.seaIsland && region.anchor) return { ...region, projection: undefined, standaloneChart: false };
  if (region?.id === kareshChart.id && place?.id === tazaveshMarket.id) return { ...region, chartSize: place.chartSize };
  if (place?.detachedCityChart) return { ...region, projection: 'plane', standaloneChart: true, chartSize: [1024, 683] };
  return maelstromChart(region, place);
}

export function focusFor(region, zone) {
  if (isDornSurface(region, zone)) {
    return { point: chartPoint(worldChart, ...region.surface.anchor), scale: dornSurfaceZoom };
  }
  if (isSirenIsleSurface(region, zone)) {
    const [left, top, right, bottom] = sirenIsleSurfaceBounds(region.surface);
    return { point: chartPoint(worldChart, (left + right) / 2, (top + bottom) / 2), scale: sirenIsleZoom };
  }
  if (isZaralekSurface(region, zone)) {
    const frame = localZoneChart(region, zone);
    const point = chartPoint(frame, .5, .5);
    const scale = Math.max(4.5, Math.min(10.5, 620 / Math.max(frame[2], frame[3])));
    return { point, scale };
  }
  if (!zone && region?.surface) return { point: chartPoint(regionChart(region), .435, .41), scale: 3.25 };
  if (region?.seaIsland && region.anchor) return { point: chartPoint(worldChart, ...(region.layoutAnchor || region.anchor)), scale: 6 };
  const maelstrom = maelstromSurfaceFocus(region, zone, chartPoint, regionChart);
  if (maelstrom) return maelstrom;
  const display = displayMapRegion(region, zone);
  if (display.standaloneChart || ((!zone || zone.id === region.id) && display.projection === 'plane')) {
    return { point: chartPoint(flatMapExtent(display), ...(display.chartFocus || [.5, .5])), scale: 1 };
  }
  const frame = zone && zone.id !== region.id ? localZoneChart(region, zone) : regionChart(region);
  const point = chartPoint(frame, .5, .5);
  if (zone?.kind === 'capital') {
    const [u0, v0, u1, v1] = capitalMaskBounds(zone, region) || [0, 0, 1, 1];
    const cityCenter = chartPoint(frame, (u0 + u1) / 2, (v0 + v1) / 2);
    const camera = centeredView(...cityCenter, 1);
    const [left, top] = projectSphere(...chartPoint(frame, u0, v0), camera);
    const [right, bottom] = projectSphere(...chartPoint(frame, u1, v1), camera);
    const span = Math.max(right - left, top - bottom);
    return { point: cityCenter, scale: Math.max(2.7, Math.min(44, 1.32 / span)) };
  }
  if ((!zone || zone.id === region.id) && region.initialScale) return { point, scale: region.initialScale };
  if (!zone && region.world && region.world !== 'azeroth') return { point, scale: 1.255 };
  const scale = zone && zone.id !== region.id ? Math.max(3.15, Math.min(zone.chartInset ? 22 : 12, 800 / Math.max(frame[2], frame[3]))) :
    Math.max(1.31, Math.min(2.25, 865 / Math.max(frame[2], frame[3])));
  return { point, scale };
}
