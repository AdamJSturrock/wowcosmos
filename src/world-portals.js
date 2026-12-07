import { availableAtExpansion } from './expansion-timeline.js';
import { cavernsOfTimePortalLinks, dragonblightTimelineLinks } from './caverns-of-time.js';
import { elementalPlanePortalLinks } from './elemental-planes.js';
import { orderHallPortalLinks } from './legion-order-halls.js';
import { midnightPortalLinks } from './midnight-offworld.js';
import { instanceById, instancePortalLinks } from './instances.js';

export const ancientBough = {
  id: 'ancient-bough-entrance',
  name: 'Ancient Bough · Emerald Dream',
  destination: 'emerald-dream',
  zone: 'ohnahran-plains',
  anchor: [.1864, .5184],
  realmAnchor: [318 / 1024, 387 / 683],
};

export function darkPortalDestination(edition, expansion) {
  if (edition !== 'retail') return null;
  return expansion.year < 2014 ? 'outland' : 'draenor';
}

function mergePortalMaps(...maps) {
  const merged = {};
  for (const map of maps) {
    for (const [area, list] of Object.entries(map)) {
      if (!merged[area]) merged[area] = [];
      for (const raw of list) {
        const inst = raw.destination && !raw.instanceKind && area !== 'kalimdor' && area !== 'eastern-kingdoms'
          ? instanceById.get(raw.destination)
          : null;
        const entry = inst && area === 'caverns-of-time'
          ? { ...raw, instanceKind: inst.kind }
          : raw;
        const key = entry.instanceHub
          ? `hub:${entry.hubId}`
          : entry.destination
            ? `dest:${entry.destination}`
            : `id:${entry.id || entry.name}`;
        if (merged[area].some(existing => (
          existing.instanceHub
            ? `hub:${existing.hubId}`
            : existing.destination
              ? `dest:${existing.destination}`
              : `id:${existing.id || existing.name}`
        ) === key)) continue;
        merged[area].push(entry);
      }
    }
  }
  return merged;
}

export function portalLinksFor(state, area) {
  if (!area) return [];
  if (state.edition !== 'retail') {
    return (instancePortalLinks[area] || []).filter(link => {
      if (link.instanceHub) {
        return link.members.some(id =>
          (state.catalog.regionById.has(id) || state.catalog.zoneById.has(id)) &&
          availableAtExpansion(state.expansion, id));
      }
      return Boolean(portalDestination(state, link));
    });
  }
  const links = [...(worldPortalLinks[area] || []), ...(orderHallPortalLinks[area] || [])];
  if (area !== 'blasted-lands' && area !== 'eastern-kingdoms') return links;
  return [{ id: 'dark-portal', name: 'The Dark Portal', zone: 'blasted-lands', anchor: [.549, .50],
    destination: darkPortalDestination(state.edition, state.expansion) }, ...links];
}

export function portalDestination(state, link) {
  if (!link.destination) return null;
  if (link.minYear && state.expansion?.year < link.minYear) return null;
  const region = state.catalog.regionById.get(link.destination);
  const zone = state.catalog.zoneById.get(link.destination);
  const destination = region || zone;
  if (!destination || !availableAtExpansion(state.expansion, region?.id || zone.region)) return null;
  return { ...destination, kind: region ? 'region' : zone.kind === 'capital' ? 'city' : 'zone' };
}

const coreWorldPortalLinks = {
  'elwynn-forest': [{ name: 'Darkmoon Faire portal', destination: 'darkmoon-island', zone: 'elwynn-forest', anchor: [.419,.695] }],
  mulgore: [{ name: 'Darkmoon Faire portal', destination: 'darkmoon-island', zone: 'mulgore', anchor: [.365,.393] }],
  'darkmoon-island': [
    { name: 'Elwynn Forest portal', destination: 'elwynn-forest' },
    { name: 'Mulgore portal', destination: 'mulgore' },
  ],
  'stormwind-city': [
    { name: 'Portal to Shattrath City', destination: 'shattrath-city' },
    { name: 'Portal to Dalaran · Crystalsong Forest', destination: 'dalaran-northrend' },
    { name: 'Portal to Caverns of Time', destination: 'caverns-of-time', minYear: 2007 },
    { name: 'Portal to The Jade Forest', destination: 'the-jade-forest' },
    { name: 'Portal to Stormshield · Ashran', destination: 'stormshield' },
    { name: 'Portal to Dalaran · Broken Isles', destination: 'dalaran-broken-isles' },
    { name: 'Portal to Boralus', destination: 'boralus' },
    { name: 'Portal to Oribos', destination: 'oribos' },
    { name: 'Portal to Valdrakken', destination: 'valdrakken' },
    { name: 'Portal to Dornogal', destination: 'dornogal' },
    { name: 'Portal to Silvermoon City', destination: 'silvermoon-city', minYear: 2026 },
  ],
  orgrimmar: [
    { name: 'Portal to Shattrath City', destination: 'shattrath-city' },
    { name: 'Portal to Dalaran · Crystalsong Forest', destination: 'dalaran-northrend' },
    { name: 'Portal to Caverns of Time', destination: 'caverns-of-time', minYear: 2007 },
    { name: 'Portal to The Jade Forest', destination: 'the-jade-forest' },
    { name: 'Portal to Warspear · Ashran', destination: 'warspear' },
    { name: 'Portal to Dalaran · Broken Isles', destination: 'dalaran-broken-isles' },
    { name: 'Portal to Dazar’alor', destination: 'dazaralor' },
    { name: 'Portal to Oribos', destination: 'oribos' },
    { name: 'Portal to Valdrakken', destination: 'valdrakken' },
    { name: 'Portal to Dornogal', destination: 'dornogal' },
    { name: 'Portal to Silvermoon City', destination: 'silvermoon-city', minYear: 2026 },
  ],
  'shattrath-city': [
    { name: 'Portal to Stormwind', destination: 'stormwind-city', minYear: 2007 },
    { name: 'Portal to Orgrimmar', destination: 'orgrimmar', minYear: 2007 },
    { name: 'Portal to Isle of Quel’Danas', destination: 'isle-of-queldanas', minYear: 2007 },
  ],
  'dalaran-northrend': [
    { name: 'Portal to Stormwind', destination: 'stormwind-city', minYear: 2008 },
    { name: 'Portal to Orgrimmar', destination: 'orgrimmar', minYear: 2008 },
    { name: 'Portal to Caverns of Time', destination: 'caverns-of-time', minYear: 2008 },
  ],
  boralus: [
    { name: 'Portal to Stormwind', destination: 'stormwind-city', minYear: 2018 },
    { name: 'Portal to Ironforge', destination: 'ironforge', minYear: 2018 },
    { name: 'Portal to The Exodar', destination: 'the-exodar', minYear: 2018 },
    { name: 'Portal to Silithus', destination: 'silithus', minYear: 2018 },
  ],
  dazaralor: [
    { name: 'Portal to Orgrimmar', destination: 'orgrimmar', minYear: 2018 },
    { name: 'Portal to Thunder Bluff', destination: 'thunder-bluff', minYear: 2018 },
    { name: 'Portal to Silvermoon City', destination: 'silvermoon-city', minYear: 2018 },
    { name: 'Portal to Silithus', destination: 'silithus', minYear: 2018 },
  ],
  oribos: [
    { name: 'Portal to Stormwind', destination: 'stormwind-city', minYear: 2020 },
    { name: 'Portal to Orgrimmar', destination: 'orgrimmar', minYear: 2020 },
  ],
  valdrakken: [
    { name: 'Portal to Stormwind', destination: 'stormwind-city', minYear: 2022 },
    { name: 'Portal to Orgrimmar', destination: 'orgrimmar', minYear: 2022 },
  ],
  dornogal: [
    { name: 'Portal to Tazavesh', destination: 'tazavesh-the-veiled-market' },
    { name: 'Portal to Stormwind', destination: 'stormwind-city', minYear: 2024 },
    { name: 'Portal to Orgrimmar', destination: 'orgrimmar', minYear: 2024 },
  ],
  'silvermoon-city': [
    { name: 'Portal to Orgrimmar', destination: 'orgrimmar', minYear: 2007 },
    { name: 'Portal to Stormwind', destination: 'stormwind-city', minYear: 2026 },
  ],
  'khaz-algar': [{ name: 'Portal to Tazavesh · Dornogal', destination: 'tazavesh-the-veiled-market', anchor: [.177, .196] }],
  'tazavesh-the-veiled-market': [{ name: 'Return to Dornogal', destination: 'dornogal' }],
  'invasion-val': [{ name: 'Val · Midnight', destination: 'val' }],
  'invasion-naigtal': [{ name: 'Naigtal · Midnight', destination: 'naigtal' }],
  val: [{ name: 'Val · Legion Invasion Point', destination: 'invasion-val' }],
  naigtal: [{ name: 'Naigtal · Legion Invasion Point', destination: 'invasion-naigtal' }],
  'antoran-wastes': [{ name: 'Enter Antorus, the Burning Throne', destination: 'antorus', zone: 'antoran-wastes', detailAnchor: [.547, .628], instanceKind: 'raid' }],
  antorus: [{ name: 'Return to the Antoran Wastes', destination: 'antoran-wastes' },
    { name: 'Portal to Elunaria', destination: 'elunaria' }, { name: 'Seat of the Pantheon', destination: 'seat-of-the-pantheon' }],
  'seat-of-the-pantheon': [{ name: 'Return to Antorus', destination: 'antorus' }],
  elunaria: [{ name: 'Elarian Sanctuary', destination: 'elarian-sanctuary' }, { name: 'Return to Antorus', destination: 'antorus' }],
  'elarian-sanctuary': [{ name: 'Return to Elunaria', destination: 'elunaria' }],
  'the-maelstrom-rift': [{ name: 'Enter Deepholm', destination: 'deepholm' }],
  deepholm: [{ name: 'Return to the Maelstrom', destination: 'the-maelstrom-rift' }],
  'dragon-isles': [ancientBough],
  'the-azure-span': [{ name: 'Brackenhide Hollow', destination: 'brackenhide-hollow', zone: 'the-azure-span', anchor: [.116, .488], instanceKind: 'dungeon' }],
  'brackenhide-hollow': [{ name: 'Return to the Azure Span', destination: 'the-azure-span' }],
  'ohnahran-plains': [ancientBough],
  dragonblight: dragonblightTimelineLinks,
  thaldraszus: [
    { name: 'Temporal Conflux · Azmerloth', destination: 'azmerloth' },
    { name: 'Time Rift · Azmourne', destination: 'azmourne' },
    { name: 'Caverns of Time', destination: 'caverns-of-time' },
  ],
};

export const worldPortalLinks = mergePortalMaps(
  midnightPortalLinks,
  cavernsOfTimePortalLinks,
  coreWorldPortalLinks,
  elementalPlanePortalLinks,
  instancePortalLinks,
);
