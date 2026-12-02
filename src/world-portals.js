import { availableAtExpansion } from './expansion-timeline.js';
import { cavernsOfTimePortalLinks, dragonblightTimelineLinks } from './caverns-of-time.js';
import { orderHallPortalLinks } from './legion-order-halls.js';
import { midnightPortalLinks } from './midnight-offworld.js';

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

export function portalLinksFor(state, area) {
  if (state.edition !== 'retail') return [];
  const links = [...(worldPortalLinks[area] || []), ...(orderHallPortalLinks[area] || [])];
  if (area !== 'blasted-lands' && area !== 'eastern-kingdoms') return links;
  return [...links, { id: 'dark-portal', name: 'The Dark Portal', zone: 'blasted-lands', anchor: [.549, .50],
    destination: darkPortalDestination(state.edition, state.expansion) }];
}

export function portalDestination(state, link) {
  if (!link.destination) return null;
  const region = state.catalog.regionById.get(link.destination);
  const zone = state.catalog.zoneById.get(link.destination);
  const destination = region || zone;
  if (!destination || !availableAtExpansion(state.expansion, region?.id || zone.region)) return null;
  return { ...destination, kind: region ? 'region' : zone.kind === 'capital' ? 'city' : 'zone' };
}

const abyssalBreach = {
  name: 'Abyssal Breach · Throne of the Tides', destination: 'throne-of-the-tides',
  zone: 'abyssal-depths', anchor: [.70, .29],
};

export const worldPortalLinks = {
  ...midnightPortalLinks,
  ...cavernsOfTimePortalLinks,
  vashjir: [abyssalBreach],
  'abyssal-depths': [abyssalBreach],
  'throne-of-the-tides': [
    { name: 'Throne of Neptulon', destination: 'throne-of-neptulon' },
    { name: 'Return to Vashj’ir', destination: 'abyssal-depths' },
  ],
  'throne-of-neptulon': [
    { name: 'Abyssal Halls', destination: 'throne-of-the-tides' },
    { name: 'Return to Vashj’ir', destination: 'abyssal-depths' },
  ],
  'mount-hyjal': [
    { name: 'Firelands', destination: 'firelands' },
    { name: 'Molten Front', destination: 'molten-front' },
  ],
  firelands: [{ name: 'Return to Mount Hyjal', destination: 'mount-hyjal' }],
  'molten-front': [
    { name: 'Return to Mount Hyjal', destination: 'mount-hyjal' },
    { name: 'Firelands Raid', destination: 'firelands-raid' },
  ],
  'firelands-raid': [
    { name: 'Sulfuron Keep', destination: 'sulfuron-keep' },
    { name: 'The Anvil of Conflagration', destination: 'anvil-of-conflagration' },
    { name: 'Molten Front', destination: 'molten-front' },
    { name: 'Return to Mount Hyjal', destination: 'mount-hyjal' },
  ],
  'anvil-of-conflagration': [
    { name: 'Firelands Raid', destination: 'firelands-raid' },
    { name: 'Sulfuron Keep', destination: 'sulfuron-keep' },
  ],
  'sulfuron-keep': [
    { name: 'Firelands Raid', destination: 'firelands-raid' },
    { name: 'The Anvil of Conflagration', destination: 'anvil-of-conflagration' },
  ],
  uldum: [
    { name: 'The Vortex Pinnacle', destination: 'vortex-pinnacle' },
    { name: 'Throne of the Four Winds', destination: 'throne-of-the-four-winds' },
  ],
  'vortex-pinnacle': [
    { name: 'Throne of the Four Winds', destination: 'throne-of-the-four-winds' },
    { name: 'Return to Uldum', destination: 'uldum' },
  ],
  'throne-of-the-four-winds': [
    { name: 'The Vortex Pinnacle', destination: 'vortex-pinnacle' },
    { name: 'Return to Uldum', destination: 'uldum' },
  ],
  'elwynn-forest': [{ name: 'Darkmoon Faire portal', destination: 'darkmoon-island', zone: 'elwynn-forest', anchor: [.419,.695] }],
  mulgore: [{ name: 'Darkmoon Faire portal', destination: 'darkmoon-island', zone: 'mulgore', anchor: [.365,.393] }],
  'darkmoon-island': [
    { name: 'Elwynn Forest portal', destination: 'elwynn-forest' },
    { name: 'Mulgore portal', destination: 'mulgore' },
  ],
  dornogal: [{ name: 'Portal to Tazavesh', destination: 'tazavesh-the-veiled-market' }],
  'khaz-algar': [{ name: 'Portal to Tazavesh · Dornogal', destination: 'tazavesh-the-veiled-market', anchor: [.177, .196] }],
  'tazavesh-the-veiled-market': [{ name: 'Return to Dornogal', destination: 'dornogal' }],
  'invasion-val': [{ name: 'Val · Midnight', destination: 'val' }],
  'invasion-naigtal': [{ name: 'Naigtal · Midnight', destination: 'naigtal' }],
  val: [{ name: 'Val · Legion Invasion Point', destination: 'invasion-val' }],
  naigtal: [{ name: 'Naigtal · Legion Invasion Point', destination: 'invasion-naigtal' }],
  'antoran-wastes': [{ name: 'Enter Antorus, the Burning Throne', destination: 'antorus', zone: 'antoran-wastes', detailAnchor: [.547, .628] }],
  antorus: [{ name: 'Return to the Antoran Wastes', destination: 'antoran-wastes' },
    { name: 'Portal to Elunaria', destination: 'elunaria' }, { name: 'Seat of the Pantheon', destination: 'seat-of-the-pantheon' }],
  'seat-of-the-pantheon': [{ name: 'Return to Antorus', destination: 'antorus' }],
  elunaria: [{ name: 'Elarian Sanctuary', destination: 'elarian-sanctuary' }, { name: 'Return to Antorus', destination: 'antorus' }],
  'elarian-sanctuary': [{ name: 'Return to Elunaria', destination: 'elunaria' }],
  'the-maelstrom-rift': [{ name: 'Enter Deepholm', destination: 'deepholm' }],
  deepholm: [{ name: 'Return to the Maelstrom', destination: 'the-maelstrom-rift' }],
  'dragon-isles': [ancientBough],
  'the-azure-span': [{ name: 'Brackenhide Hollow', destination: 'brackenhide-hollow', zone: 'the-azure-span', anchor: [.116, .488] }],
  'ohnahran-plains': [ancientBough],
  dragonblight: dragonblightTimelineLinks,
  thaldraszus: [
    { name: 'Temporal Conflux · Azmerloth', destination: 'azmerloth' },
    { name: 'Time Rift · Azmourne', destination: 'azmourne' },
    { name: 'Caverns of Time', destination: 'caverns-of-time' },
  ],
};
