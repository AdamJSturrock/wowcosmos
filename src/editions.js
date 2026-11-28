import { classicRegions, classicZones, classicWorldImage, classicWorldSource } from './classic-maps.js';
import { retailRegions, retailZones, retailWorldImage, retailWorldSource } from './retail-maps.js';
import { zones } from './zones.js';
import { cities } from './travel.js';
import { regions } from './geometry.js';
import { gameMapImage, illustratedRegionAnchor, worldGameArt } from './game-maps.js';
import { chartPoint, localZoneChart, regionChart, worldChart, zoneTargets } from './map-projection.js';
import { foreverZoneBounds } from './forever-bounds.js';

const center = bounds => bounds && [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2];
const foreverRegions = regions.map(region => {
  const bounds = region.id === 'kalimdor' ? [-.10, .058, .53, .914] :
    region.id === 'eastern-kingdoms' ? [.35, .02, 1.01, .98] : [.35, .29, .65, .69];
  const source = {
    kalimdor: 'https://guildorder.com/games/wow_classic/maps/forever/kalimdor-1414',
    'eastern-kingdoms': 'https://guildorder.com/games/wow_classic/maps/forever/eastern-kingdoms-1415',
    'zephras-isle': 'https://guildorder.com/games/wow_classic/maps/forever/zephras-isle-2521',
  };
  return { ...region, world: 'azeroth', bounds, anchor: center(bounds), art: source[region.id],
    image: gameMapImage(region.id, zones.find(zone => zone.id === region.id)?.art) };
});

const foreverZones = zones.map(zone => {
  const bounds = foreverZoneBounds[zone.id];
  return { ...zone, image: gameMapImage(zone.region, zone.art), bounds, anchor: center(bounds) };
});
const foreverCapitals = cities.map(city => {
  const zone = zones.find(zone => zone.id === city.zone);
  const art = zone.hubs.find(hub => hub.name === city.name)?.art;
  const bounds = foreverZoneBounds[city.id === 'stormwind' ? 'stormwind-city' : city.id];
  return { ...city, region: zone.region, art, image: gameMapImage(zone.region, art),
    bounds, anchor: center(bounds), kind: 'capital' };
});

function createEdition(id, name, regions, zones, image, art, summary) {
  return {
    id, name, regions, zones, image, art, summary,
    regionById: new Map(regions.map(region => [region.id, region])),
    zoneById: new Map(zones.map(zone => [zone.id, zone])),
    worlds: ['azeroth', ...new Set(regions.map(region => region.world).filter(world => world && world !== 'azeroth'))],
    targets: new Map(regions.map(region => [region.id, zoneTargets(
      zones.filter(zone => zone.region === region.id && zone.kind !== 'capital' && zone.id !== region.id), regionChart(region),
    )])),
  };
}

export const editions = {
  forever: createEdition('forever', 'Forever', foreverRegions, [...foreverZones, ...foreverCapitals],
    worldGameArt, 'https://wowforeveratlas.com/world', 'World of Warcraft: Forever'),
  classic: createEdition('classic', 'Classic Era', classicRegions, classicZones,
    classicWorldImage, classicWorldSource, 'World of Warcraft Classic Era'),
  retail: createEdition('retail', 'Retail', retailRegions, retailZones,
    retailWorldImage, retailWorldSource, 'World of Warcraft: Midnight'),
};

export function regionAnchor(edition, region) {
  if (edition === 'forever') return illustratedRegionAnchor(region.id);
  const anchor = region.anchor || center(region.bounds);
  return chartPoint(worldChart, ...anchor);
}

export function focusFor(region, zone) {
  const frame = zone && zone.id !== region.id ? localZoneChart(region, zone) : regionChart(region);
  const point = chartPoint(frame, .5, .5);
  const scale = zone && zone.id !== region.id ? Math.max(2.7, Math.min(12, 650 / Math.max(frame[2], frame[3]))) :
    Math.max(1.48, Math.min(2.25, 950 / Math.max(frame[2], frame[3])));
  return { point, scale };
}
