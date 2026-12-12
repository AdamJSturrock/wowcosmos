import { catalogForExpansion, editions } from './editions.js';
import { availableAtExpansion, expansionById, expansions, foreverExpansion, regionReleaseExpansion } from './expansion-timeline.js';
import { ALL_TIMELINE_EVENTS, eventPatchSlug } from './launch-events-data.js';
import { buildMetaDescription, eraLoreVariant } from './lore/era-variants.js';
import { deepPlaceLore } from './lore/index.js';
import { placeLore } from './place-lore.js';
import { placeHistory } from './place-lore-history.js';

import { retailLandSpan } from './retail-continent-coasts.js';
import { celestialCatalog } from './celestial-catalog.js';
import { distantWorldCatalog } from './distant-world-catalog.js';
import { everdrifter } from './worlds-everdrifter.js';
import { huntAvailable } from './celestial-sightings.js';
import { instanceById } from './instances-data.js';

const distantWorlds = new Set(distantWorldCatalog.map(world => world.id));
const eraSlugs = {
  wrath: 'wrath-of-the-lich-king',
  mists: 'mists-of-pandaria',
  warlords: 'warlords-of-draenor',
};
const azerothHighlights = {
  wrath: 'northrend', cataclysm: 'the-maelstrom', mists: 'pandaria',
  legion: 'broken-isles', 'battle-for-azeroth': 'zandalar', dragonflight: 'dragon-isles',
  'the-war-within': 'khaz-algar', midnight: 'quelthalas',
};
const azerothArt = era => `src/social-azeroth-${era}.webp`;
const galaxyArt = expansion => `src/social-galaxy-${expansion}.webp`;
const expansionLogo = id => `src/era-logo-${id}.webp`;
const moonArt = 'src/moon-sky-plates.webp';
const moonDestinations = [
  ['white-lady', 'White Lady', 'The larger, pale moon of Azeroth. It shares the sky with the Blue Child.', [97, 92, 520, 520]],
  ['blue-child', 'Blue Child', 'The smaller of Azeroth’s two moons. It has a blue hue and shares the sky with the White Lady.', [761, 398, 284, 284]],
];
const featuredArt = {
  argus: 'src/argus-skybox.webp',
  naigtal: 'src/invasion-naigtal.webp',
  'emerald-dream-echo': 'src/emerald-dream-chart.webp',
  karesh: 'src/karesh-preview.webp',
  predacea: 'src/predacea-preview.webp',
  'zephras-isle': 'src/zephras-preview.webp',
};
const originalDungeonShareArt = {
  deadmines: 'src/instances/deadmines-guide-art.webp',
  'shadowfang-keep': 'src/adventure-eastern-kingdoms.webp',
  'scarlet-halls': 'src/tirisfal-blighted.webp',
  'scarlet-monastery': 'src/tirisfal-blighted.webp',
  scholomance: 'src/lore-eastern-plaguelands.webp',
};

export function eventAtlasPath(event) {
  if (!event?.patch || !event?.expansionId) return '';
  const expansion = expansionById.get(event.expansionId);
  if (!expansion) return '';
  const edition = expansion.edition || 'retail';
  const prefix = expansion.regions ? `#retail/era/${expansion.id}/` : edition === 'forever' ? '#' : `#${edition}/`;
  return `${prefix}event/${eventPatchSlug(event)}`;
}

export function atlasPath(kind, id, edition, expansion) {
  const catalog = catalogForExpansion(editions[edition], expansion);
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
  if (/^src\/(?:instances\/)?[a-z0-9-]+\.webp$/.test(image)) return image;
  const subMatch = /\/src\/((?:instances\/)?[a-z0-9-]+\.webp)$/.exec(image);
  if (subMatch && image === new URL(subMatch[1], import.meta.url).href) return `src/${subMatch[1]}`;
  const filename = image.split('/').at(-1);
  return /^[a-z0-9-]+\.webp$/.test(filename) && image === new URL(filename, import.meta.url).href
    ? `src/${filename}` : null;
}

function isCanonicalInstanceChart(region) {
  if (!region?.standaloneChart) return false;
  const inst = instanceById.get(region.id);
  return Boolean((inst && !inst.isExistingAtlasChart) || region.isInstance || region.instanceChart);
}

function summary(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 155) return clean;
  const trim = clean.slice(0, 154);
  return (trim.slice(0, trim.lastIndexOf(' ')) || trim) + '…';
}

function pathKey(hash) {
  return hash ? hash.slice(1).replaceAll('/', '--') : 'atlas';
}

function makeEntry({ hash, segments, title, illustration, cardTitle, backdrop, description, kicker, context, art, artCrop, artLayout,
  sourceArt, surface, expansion, logo, mapSubject, mapFocus, mapKicker, mapExpansion, placeId, placeKind, loreSummary, loreNote, loreHistory,
  launchEventId, patch, eventYear, eventSubtitle }) {
  const key = pathKey(hash);
  const edition = expansion.edition || 'retail';
  const entry = {
    key, hash, segments, title, description: summary(description), kicker,
    hashtags: hashtagsFor(title, context), art, artCrop, artLayout, sourceArt, surface, cardTitle, backdrop,
    cardKey: illustration || key, mapSubject, mapFocus, mapKicker, mapExpansion, placeId, placeKind, loreSummary,
    launchEventId, patch, eventYear, eventSubtitle,
    expansion: expansion.id,
    edition,
    expansionName: expansion.name,
    expansionLogo: illustration ? undefined : (logo || expansionLogo(expansion.id)),
  };
  const variant = eraLoreVariant(entry);
  if (variant?.lead) entry.loreSummary = variant.lead;
  entry.description = summary(buildMetaDescription(entry, {
    lead: variant?.lead || description,
    note: variant?.note || loreNote,
    history: loreHistory,
    dossier: placeId ? deepPlaceLore(placeId) : undefined,
    context,
  }));
  return entry;
}

const home = makeEntry({
  hash: '', title: 'WoWCosmos', kicker: 'Interactive Warcraft atlas',
  art: galaxyArt('midnight'), artLayout: 'panorama', expansion: expansions.at(-1),
  description: 'Explore Azeroth, the Great Dark Beyond, and the realms of World of Warcraft in an interactive fan atlas.',
});

const realmBackdrops = {
  shadowlands: 'src/shadowlands-mist.webp',
  argus: 'src/argus-skybox.webp',
  naigtal: 'src/invasion-naigtal.webp',
  deepholm: 'src/realm-earth-sky.webp',
  water: 'src/realm-water-sky.webp',
  fire: 'src/realm-fire-sky.webp',
  'telogrus-rift': 'src/telogrus-sky.webp',
  karesh: 'src/telogrus-sky.webp',
  timeways: 'src/timeways-sky.webp',
};

function realmBackdrop(region) {
  const realm = region.id === 'caverns-of-time' || region.mapParent === 'caverns-of-time'
    ? 'timeways' : region.realmSky || region.element?.toLowerCase();
  return realmBackdrops[realm] || realmBackdrops[region.world] || realmBackdrops[region.id] ||
    (region.netherWorld || region.world === 'outland' ? 'src/twisting-nether-dust.webp' : undefined);
}

// Bounds of subjects that share a plate with a large adjacent area.
const mapFocusByPlace = {
  shadowlands: [.17, .73],
  darkshore: [.31, .61],
  'deadwind-pass': [.25, .63],
  'stranglethorn-vale': [.14, .62],
  kezan: [.07, .77],
};

// Standalone charts can belong to a different expansion than their parent map.
const chartExpansions = {
  'azuremyst-isle': 'burning-crusade',
  'bloodmyst-isle': 'burning-crusade',
  'the-exodar': 'burning-crusade',
  ghostlands: 'burning-crusade',
  'the-motherlode': 'battle-for-azeroth',
};

const tbcQuelThalasIds = new Set(['eversong-woods', 'silvermoon-city', 'isle-of-queldanas']);

function regionSegments(catalog, region) {
  const ids = [region.id];
  let parent = catalog.regionById.get(region.surfaceParent || region.mapParent);
  while (parent && !ids.includes(parent.id)) {
    ids.unshift(parent.id);
    parent = catalog.regionById.get(parent.surfaceParent || parent.mapParent);
  }
  return ids;
}

function placeEntry(catalog, expansion, kind, place) {
  const region = kind === 'region' ? place : catalog.regionById.get(place.region);
  const parent = kind === 'region' ? catalog.regionById.get(region.surfaceParent || region.mapParent) :
    catalog.zoneById.get(place.zone) || region;
  const context = parent?.name || (region.world && region.world !== 'azeroth' ? 'Great Dark Beyond' : 'Azeroth');
  const canonicalChart = kind === 'zone' && catalog.regionById.get(place.id);
  const mapSubject = place.id === 'invasion-naigtal' ? 'naigtal' : place.id;
  const mapExpansion = (region.id === 'eastern-kingdoms' && tbcQuelThalasIds.has(mapSubject) ? 'burning-crusade' : undefined) ||
    chartExpansions[mapSubject] ||
    regionReleaseExpansion(place.id)?.id || regionReleaseExpansion(region.id)?.id;
  const featured = featuredArt[mapSubject] || originalDungeonShareArt[mapSubject];
  const viewArt = kind === 'region' && place.id === 'shadowlands' ? 'src/social-shadowlands-view.webp'
    : kind === 'region' && place.id === 'firelands' ? 'src/firelands-realms.webp'
    : undefined;
  const art = viewArt || featured || localArtwork(canonicalChart) || localArtwork(place);
  const image = canonicalChart?.image || place.image;
  const backdrop = realmBackdrop(region);
  const surface = kind === 'region' && distantWorlds.has(place.id) ? place.id : undefined;
  const timelineLanding = kind === 'region' && expansion.regions?.[0] === place.id;
  const mapKicker = mapSubject === 'naigtal' ? 'Fungal world' :
    kind === 'region' || canonicalChart ? (canonicalChart || place).subtitle || context : context;
  const mapFocus = mapFocusByPlace[place.id] ||
    (kind === 'region' && catalog.id === 'retail' && (!art || art.startsWith('src/adventure-')) ? retailLandSpan(place.id) : undefined);
  const history = placeHistory(place.id)?.[1];
  const story = placeLore(place.id, place);
  const loreSummary = story.lead || (history && history.split('. ')[0] + '.');
  const segments = regionSegments(catalog, region);
  if (kind === 'city' && place.zone && place.zone !== region.id) segments.push(place.zone);
  if (kind !== 'region') segments.push(place.id);
  const title = place.id === 'the-motherlode' ? 'The Motherlode'
    : place.id === 'amirdrassil-in-the-dream' ? 'Amirdrassil, the Dream’s Hope'
    : place.id === 'firelands-raid' ? 'Firelands Raid'
    : place.name;
  return makeEntry({
    hash: atlasPath(kind, place.id, catalog.id, expansion),
    segments,
    placeId: place.id,
    placeKind: kind,
    title,
    loreSummary,
    loreNote: story.note,
    loreHistory: history,
    description: loreSummary || `Explore ${place.name} on the WoWCosmos interactive atlas.`,
    kicker: timelineLanding && place.name !== expansion.name ? expansion.name : mapKicker,
    context,
    mapSubject, mapFocus, mapKicker, mapExpansion,
    art,
    artCrop: art && !viewArt && !featured && !canonicalChart ? place.sourceCrop : undefined,
    sourceArt: !art && /^https:\/\//.test(image || '') ? image : undefined,
    surface,
    artLayout: featured || surface ? undefined : 'map',
    backdrop: backdrop === art ? undefined : backdrop,
    expansion,
  });
}

function shareUnchangedMaps(entries) {
  const groups = new Map();
  for (const entry of entries) {
    if (!entry.mapSubject) continue;
    const artwork = entry.surface || entry.art || entry.sourceArt;
    const version = JSON.stringify([entry.mapSubject, entry.title, artwork, entry.artCrop,
      entry.artLayout, entry.mapFocus, entry.backdrop]);
    const group = groups.get(version);
    if (group) group.push(entry);
    else groups.set(version, [entry]);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const current = group.find(entry => entry.hash === `#retail/${entry.mapSubject}`) ||
      group.find(entry => entry.hash.startsWith('#retail/') && !entry.hash.startsWith('#retail/era/'));
    const reference = current || group[0];
    const hasOneEra = group.every(entry => entry.expansion === reference.expansion);
    const mapExpansion = reference.mapExpansion || group.find(entry => entry.mapExpansion)?.mapExpansion;
    // A base-game continent can contain modern charts with no documented version.
    const releaseLogo = mapExpansion && mapExpansion !== 'classic' && !reference.surface
      ? expansionLogo(mapExpansion)
      : undefined;
    const logo = hasOneEra ? reference.expansionLogo : releaseLogo;
    for (const entry of group) {
      entry.cardKey = reference.key;
      entry.kicker = reference.mapKicker;
      entry.expansionLogo = logo;
    }
  }
}

let byHash;
let byPath;

function groupCanonicalRoutes(entries) {
  const groups = new Map();
  const paths = new Map([['/atlas/', home]]);
  home.path = '/atlas/';
  for (const entry of entries) {
    if (entry === home || entry.hash === '#retail/worlds') {
      entry.path = '/atlas/';
      continue;
    }
    const version = `${entry.edition}/${entry.cardKey}`;
    const group = groups.get(version);
    if (group) group.push(entry);
    else groups.set(version, [entry]);
  }
  for (const group of groups.values()) {
    const canonical = group.find(entry => entry.expansion === entry.mapExpansion) ||
      group.find(entry => entry.hash === `#retail/${entry.mapSubject}`) || group.at(-1);
    const prefix = eraSlugs[canonical.expansion] || canonical.expansion;
    const path = canonical.canonicalPath || ('/' + [prefix, ...canonical.segments].join('/') + '/');
    if (paths.has(path)) throw new Error(`Conflicting atlas versions at ${path}`);
    paths.set(path, canonical);
    for (const entry of group) entry.path = path;
  }
  return paths;
}

function destinationIndex() {
  if (byHash) return byHash;
  const entries = [home];
  for (const expansion of [...expansions, foreverExpansion]) {
    const catalog = catalogForExpansion(editions[expansion.edition || 'retail'], expansion);
    const world = atlasPath('world', undefined, catalog.id, expansion);
    const worlds = atlasPath('worlds', undefined, catalog.id, expansion);
    const era = expansion.id === 'midnight' ? 'Retail · Midnight' : expansion.name;
    const highlight = catalog.regionById.get(azerothHighlights[expansion.id]);
    const map = highlight && placeEntry(catalog, expansion, 'region', highlight);
    entries.push(makeEntry({
      hash: world, segments: [], title: 'Azeroth', kicker: map ? `${era} · Azeroth` : era, context: expansion.name, placeId: 'azeroth',
      cardTitle: map?.title, description: placeLore('azeroth').lead,
      art: map ? map.art : azerothArt(expansion.id), artCrop: map?.artCrop, sourceArt: map?.sourceArt,
      backdrop: map?.backdrop, mapFocus: map?.mapFocus, artLayout: map ? 'map' : 'panorama', expansion,
    }), makeEntry({
      hash: worlds, segments: ['worlds'], title: 'Great Dark Beyond', kicker: era, context: expansion.name, placeId: 'worlds',
      description: `Explore the worlds, moons, and magical realms of Warcraft in ${expansion.name}.`,
      art: galaxyArt(expansion.id), artLayout: 'panorama', expansion,
    }));
    for (const [id, title, description, artCrop] of moonDestinations) {
      entries.push(makeEntry({
        hash: `${worlds}/moon/${id}`, segments: ['worlds', 'moons', id], illustration: `illustration--moon--${id}`,
        title, description, kicker: 'Moon of Azeroth', context: 'Azeroth', art: moonArt, artCrop, expansion, placeId: id, placeKind: 'moon',
      }));
    }
    if (catalog.id === 'retail') for (const world of distantWorldCatalog) {
      entries.push(makeEntry({
        hash: `${worlds}/world/${world.id}`, segments: ['worlds', world.id], illustration: `illustration--world--${world.id}`,
        title: world.name, description: world.description,
        kicker: world.kind + ' · ' + world.realm, context: world.realm,
        surface: world.id, expansion, placeId: world.id, placeKind: 'distant-world',
      }));
    }
    for (const item of celestialCatalog) {
      if (!item.allEditions && catalog.id !== 'retail') continue;
      entries.push(makeEntry({
        hash: `${worlds}/world/${item.id}`, segments: ['worlds', item.id], illustration: `illustration--world--${item.id}`,
        title: item.name, description: item.description,
        kicker: item.category, context: item.context,
        art: item.art, artCrop: item.artCrop, expansion, placeId: item.id, placeKind: 'celestial',
      }));
    }
    if (huntAvailable(catalog.id, expansion)) {
      entries.push(makeEntry({
        hash: `${worlds}/world/${everdrifter.id}`, segments: ['worlds', everdrifter.id], illustration: 'illustration--world--uluu',
        title: everdrifter.name, description: everdrifter.description, kicker: everdrifter.category,
        context: 'Great Dark Beyond', art: everdrifter.art, expansion, placeId: everdrifter.id, placeKind: 'sighting',
      }));
    }
    for (const region of catalog.regions) {
      if (isCanonicalInstanceChart(region)) continue;
      if (availableAtExpansion(expansion, region.id)) entries.push(placeEntry(catalog, expansion, 'region', region));
    }
    for (const place of catalog.zones) {
      const parentRegion = catalog.regionById.get(place.region);
      if (isCanonicalInstanceChart(parentRegion)) continue;
      if (place.id !== place.region && availableAtExpansion(expansion, place.region)) {
        entries.push(placeEntry(catalog, expansion, place.kind === 'capital' ? 'city' : 'zone', place));
      }
    }
  }
  // Emit a single canonical static route (/atlas/retail/<instanceId>/) per standalone
  // dungeon/raid chart from Retail without multiplying per-era duplicates.
  const retailLatest = expansions.at(-1);
  const retailCatalog = catalogForExpansion(editions.retail, retailLatest);
  const instanceEraHashes = [];
  for (const region of retailCatalog.regions) {
    if (!isCanonicalInstanceChart(region)) continue;
    const inst = instanceById.get(region.id);
    const releaseExp = expansions.find(exp => exp.id === (inst?.expansion || region.expansion)) || retailLatest;
    const entryExp = availableAtExpansion(retailLatest, region.id) ? retailLatest : releaseExp;
    const entryCatalog = entryExp === retailLatest ? retailCatalog : catalogForExpansion(editions.retail, entryExp);
    const entryRegion = entryCatalog.regionById.get(region.id) || region;
    const entry = placeEntry(entryCatalog, entryExp, "region", entryRegion);
    entry.hash = `#retail/${region.id}`;
    entry.segments = [region.id];
    entry.key = `retail--${region.id}`;
    entry.edition = "retail";
    entry.canonicalPath = `/atlas/retail/${region.id}/`;
    entry.instanceId = region.id;
    entry.instanceKind = inst?.kind || region.instanceKind;
    if (region.id === "blackrock-depths-raid") entry.title = "Blackrock Depths (Raid)";
    else if (region.id === "eye-of-azshara-dungeon") entry.title = "Eye of Azshara (Dungeon)";
    else if (region.id === "city-of-threads") entry.title = "City of Threads (Dungeon)";
    entry.expansion = releaseExp.id;
    entry.expansionName = releaseExp.name;
    entry.expansionLogo = expansionLogo(releaseExp.id);
    entry.cardKey = `retail--${region.id}`;
    const deepLead = deepPlaceLore(region.id)?.sections?.[0]?.paragraphs?.[0];
    if (deepLead) {
      entry.loreSummary = deepLead;
      entry.description = summary(buildMetaDescription(entry, {
        lead: deepLead,
        note: placeLore(region.id)?.note || inst?.summary || "",
      }));
    } else if (!entry.loreSummary && inst?.summary) {
      entry.loreSummary = inst.summary;
      entry.description = summary(inst.summary);
    }
    entries.push(entry);
    if (region.id === 'deadmines') {
      instanceEraHashes.push(['#classic/deadmines', entry], ['#deadmines', entry]);
    }
    for (const exp of expansions) {
      if (exp.regions && availableAtExpansion(exp, region.id)) {
        instanceEraHashes.push([`#retail/era/${exp.id}/${region.id}`, entry]);
      }
    }
  }
  // Emit canonical shareable pages (/<era>/patch-<x-y>/) for every expansion launch and content patch event.
  const entriesByHash = new Map(entries.map(entry => [entry.hash, entry]));
  for (const ev of ALL_TIMELINE_EVENTS) {
    const expansion = expansionById.get(ev.expansionId);
    if (!expansion) continue;
    const edition = expansion.edition || 'retail';
    const worldHash = atlasPath('world', undefined, edition, expansion);
    const focus = ev.phases?.[0]?.cameraFocus;
    const zoneHash = focus?.zone ? atlasPath('zone', focus.zone, edition, expansion) : '';
    const regionHash = focus?.region ? atlasPath('region', focus.region, edition, expansion) : '';
    const candidates = [
      zoneHash && zoneHash !== worldHash ? entriesByHash.get(zoneHash) : null,
      regionHash && regionHash !== worldHash ? entriesByHash.get(regionHash) : null,
      entriesByHash.get(worldHash),
    ].filter(Boolean);
    const visual = candidates.find(item =>
      (item.art && /^src\/[a-z-]+\.webp$/.test(item.art)) || item.sourceArt || item.surface,
    ) || entriesByHash.get(worldHash);
    const patchSlug = eventPatchSlug(ev);
    const patchLogo = ev.isPatch || ev.patch === '1.9'
      ? `src/patch-logo-${String(ev.patch).replace(/\./g, '-')}.webp`
      : expansionLogo(expansion.id);
    const lead = `Relive Patch ${ev.patch} (${ev.title}) in ${expansion.name}: ${ev.phases?.[0]?.caption || ev.subtitle}`;
    const note = ev.phases?.[1]?.caption || ev.subtitle;
    entries.push(makeEntry({
      hash: eventAtlasPath(ev),
      segments: [patchSlug],
      title: ev.title,
      kicker: `Patch ${ev.patch} · ${expansion.name}`,
      context: expansion.name,
      description: lead,
      loreSummary: lead,
      loreNote: note,
      art: visual?.art && /^src\/[a-z-]+\.webp$/.test(visual.art) ? visual.art : undefined,
      artCrop: visual?.art && /^src\/[a-z-]+\.webp$/.test(visual.art) ? visual.artCrop : undefined,
      sourceArt: !(visual?.art && /^src\/[a-z-]+\.webp$/.test(visual.art)) ? visual?.sourceArt : undefined,
      surface: !(visual?.art && /^src\/[a-z-]+\.webp$/.test(visual.art)) && !visual?.sourceArt ? visual?.surface : undefined,
      backdrop: visual?.backdrop,
      mapFocus: visual?.mapFocus,
      artLayout: visual?.artLayout,
      logo: patchLogo,
      expansion,
      placeKind: 'event',
      launchEventId: ev.id,
      patch: ev.patch,
      eventYear: ev.year,
      eventSubtitle: ev.subtitle,
    }));
  }
  shareUnchangedMaps(entries);
  byPath = groupCanonicalRoutes(entries);
  byHash = new Map(entries.map(entry => [entry.hash, entry]));
  for (const [eraHash, entry] of instanceEraHashes) {
    if (!byHash.has(eraHash)) byHash.set(eraHash, { ...entry, hash: eraHash });
  }
  return byHash;
}

export function socialEntries() {
  return [...destinationIndex().values()];
}

export function socialDestination(hash) {
  return destinationIndex().get(hash) || home;
}

export function canonicalSocialEntries() {
  destinationIndex();
  return [...byPath.values()];
}

export function socialDestinationForPath(path) {
  destinationIndex();
  return byPath.get(path.endsWith('/') ? path : path + '/');
}

export function socialPath(entry) {
  return entry.path;
}
