import { editions } from './editions.js';
import { availableAtExpansion, expansions, foreverExpansion } from './expansion-timeline.js';
import { placeLore } from './place-lore.js';

const atlasArt = 'src/retail-world.webp';
const galaxyArt = expansion => `src/social-galaxy-${expansion}.webp`;
const moonArt = 'src/moon-sky-plates.webp';
const moonDestinations = [
  ['white-lady', 'White Lady', 'The larger, pale moon of Azeroth. It shares the sky with the Blue Child.', [97, 92, 520, 520]],
  ['blue-child', 'Blue Child', 'The smaller of Azeroth’s two moons. It has a blue hue and shares the sky with the White Lady.', [761, 398, 284, 284]],
];
const featuredArt = {
  argus: 'src/argus-skybox.webp',
  'emerald-dream-echo': 'src/emerald-dream-chart.webp',
  karesh: 'src/karesh-preview.webp',
  predacea: 'src/predacea-preview.webp',
  'telogrus-rift': 'src/telogrus-sky.webp',
  'zephras-isle': 'src/zephras-preview.webp',
};

export function atlasPath(kind, id, edition, expansion) {
  const catalog = editions[edition];
  const prefix = expansion.regions ? `#retail/era/${expansion.id}/` : edition === 'forever' ? '#' : `#${edition}/`;
  if (kind === 'city' || kind === 'zone') {
    const place = catalog.zoneById.get(id);
    if (!place || !availableAtExpansion(expansion, place.region)) return prefix + 'world';
    if (place.region === place.id) return prefix + place.id;
    return prefix + (place.zone ? `${place.region}/${place.zone}/${id}` : `${place.region}/${id}`);
  }
  if (kind === 'region') return prefix + (availableAtExpansion(expansion, id) ? id : 'world');
  return prefix + (kind === 'worlds' ? 'worlds' : 'world');
}

function hashtagFor(name) {
  return (name || '').replace(/['’]/g, '').split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean).map(word => word[0].toUpperCase() + word.slice(1)).join('');
}

function hashtagsFor(title, context) {
  const tags = ['WoWCosmos', 'WorldOfWarcraft', hashtagFor(title), hashtagFor(context)];
  return [...new Set(tags.filter(Boolean))];
}

function localArtwork(place) {
  const image = place?.image;
  if (typeof image !== 'string') return null;
  const filename = image.split('/').at(-1);
  return /^[a-z-]+\.webp$/.test(filename) && image === new URL(filename, import.meta.url).href
    ? `src/${filename}` : null;
}

function summary(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 155) return clean;
  const trim = clean.slice(0, 154);
  return (trim.slice(0, trim.lastIndexOf(' ')) || trim) + '…';
}

function pathKey(hash) {
  return hash ? hash.slice(1).replaceAll('/', '--') : 'home';
}

function makeEntry({ hash, defaultHash = hash, title, description, kicker, context, art, artCrop, artLayout }) {
  return {
    key: pathKey(hash), hash, title, description: summary(description), kicker,
    hashtags: hashtagsFor(title, context), art, artCrop, artLayout,
    cardKey: pathKey(defaultHash),
  };
}

const home = makeEntry({
  hash: '', title: 'WoWCosmos', kicker: 'Interactive Warcraft atlas',
  art: galaxyArt('midnight'), artLayout: 'panorama',
  description: 'Explore Azeroth, the Great Dark Beyond, and the realms of World of Warcraft in an interactive fan atlas.',
});

function placeEntry(catalog, expansion, kind, place) {
  const region = kind === 'region' ? place : catalog.regionById.get(place.region);
  const parent = kind === 'region' ? catalog.regionById.get(region.surfaceParent || region.mapParent) :
    catalog.zoneById.get(place.zone) || region;
  const context = parent?.name || (region.world && region.world !== 'azeroth' ? 'Great Dark Beyond' : 'Azeroth');
  const featured = featuredArt[place.id];
  const directArt = featured || localArtwork(place);
  const timelineLanding = kind === 'region' && expansion.regions?.[0] === place.id;
  return makeEntry({
    hash: atlasPath(kind, place.id, catalog.id, expansion),
    defaultHash: atlasPath(kind, place.id, catalog.id, expansion.regions && !timelineLanding ? expansions.at(-1) : expansion),
    title: place.name,
    description: placeLore(place.id, place).lead || `Explore ${place.name} on the WoWCosmos interactive atlas.`,
    kicker: timelineLanding ? expansion.name : kind === 'region' ? place.subtitle || context : context,
    context,
    art: directArt || featuredArt[region.id] || localArtwork(region),
    artCrop: directArt && !featured ? place.sourceCrop : undefined,
  });
}

let byHash;

function destinationIndex() {
  if (byHash) return byHash;
  const entries = [home];
  for (const expansion of [...expansions, foreverExpansion]) {
    const catalog = editions[expansion.edition || 'retail'];
    const defaultExpansion = expansion.regions ? expansions.at(-1) : expansion;
    const world = atlasPath('world', undefined, catalog.id, expansion);
    const worlds = atlasPath('worlds', undefined, catalog.id, expansion);
    const defaultWorlds = atlasPath('worlds', undefined, catalog.id, defaultExpansion);
    const era = expansion.id === 'midnight' ? 'Retail · Midnight' : expansion.name;
    entries.push(makeEntry({
      hash: world, title: 'Azeroth', kicker: era, context: expansion.name,
      description: placeLore('azeroth').lead, art: atlasArt,
    }), makeEntry({
      hash: worlds, title: 'Great Dark Beyond', kicker: era, context: expansion.name,
      description: `Explore the worlds, moons, and magical realms of Warcraft in ${expansion.name}.`,
      art: galaxyArt(expansion.id), artLayout: 'panorama',
    }));
    for (const [id, title, description, artCrop] of moonDestinations) {
      entries.push(makeEntry({
        hash: `${worlds}/moon/${id}`, defaultHash: `${defaultWorlds}/moon/${id}`,
        title, description, kicker: 'Moon of Azeroth', context: 'Azeroth', art: moonArt, artCrop,
      }));
    }
    for (const region of catalog.regions) {
      if (availableAtExpansion(expansion, region.id)) entries.push(placeEntry(catalog, expansion, 'region', region));
    }
    for (const place of catalog.zones) {
      if (place.id !== place.region && availableAtExpansion(expansion, place.region)) {
        entries.push(placeEntry(catalog, expansion, place.kind === 'capital' ? 'city' : 'zone', place));
      }
    }
  }
  byHash = new Map(entries.map(entry => [entry.hash, entry]));
  return byHash;
}

export function socialEntries() {
  return [...destinationIndex().values()];
}

export function socialDestination(hash) {
  return destinationIndex().get(hash) || home;
}

export function socialPath(entry) {
  return entry.hash ? `/share/${entry.key}/` : '/';
}
