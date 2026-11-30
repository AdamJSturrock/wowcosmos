import { escape } from './cartography.js';
import { distantWorldCatalog } from './distant-world-catalog.js';
import { editions } from './editions.js';
import { expansionById, foreverExpansion, worldsExploreNext } from './expansion-timeline.js';
import { bookCitationPath, renderPlaceBookLinks } from './library-links.js';
import { loreReferences, placeMedia } from './lore-media.js';
import { placeLore } from './place-lore.js';
import { placeHistory } from './place-lore-history.js';
import { atlasPath, socialDestination, socialPath } from './social-catalog.js';
import { portalDestination, portalLinksFor } from './world-portals.js';
import { everdrifter } from './worlds-everdrifter.js';

export function locationLore(entry) {
  const { placeId: id, placeKind: kind, edition } = entry;
  const catalog = editions[edition];
  const expansion = expansionById.get(entry.expansion) || foreverExpansion;
  const find = id => catalog.regionById.get(id) || catalog.zoneById.get(id);
  const place = kind === 'region' ? catalog.regionById.get(id) : catalog.zoneById.get(id);
  const inspector = kind === 'sighting' ? everdrifter : kind === 'distant-world' ? distantWorldCatalog.find(world => world.id === id) : undefined;
  const story = placeLore(id, place);
  const [historyTitle, history, citation] = placeHistory(id) || [];
  const parent = find(place?.zone || place?.parentZone || place?.region || place?.surfaceParent || place?.mapParent);
  const cosmos = kind === 'moon' || inspector || (place?.world && place.world !== 'azeroth');
  const placeType = kind === 'city' ? 'Capital' : kind === 'moon' ? 'Moon of Azeroth' : inspector?.kind || inspector?.category;
  const relatedEntries = new Map();
  const addRoute = route => {
    const related = socialDestination(route);
    if (route === related.hash && socialPath(entry) !== socialPath(related)) relatedEntries.set(socialPath(related), related);
  };
  const addPlace = item => {
    if (!item || item.id === id) return;
    const type = item.id === 'azeroth' ? 'world' : !item.region ? 'region' : item.kind === 'capital' ? 'city' : 'zone';
    const route = atlasPath(type, item.id, edition, expansion);
    if (type === 'world' || route !== atlasPath('world', undefined, edition, expansion)) addRoute(route);
  };

  if (parent) addPlace(parent);
  else if (id !== 'worlds') addRoute(atlasPath(cosmos ? 'worlds' : 'world', undefined, edition, expansion));
  if (kind === 'moon') {
    const worlds = atlasPath('worlds', undefined, edition, expansion);
    addRoute(`${worlds}/moon/${id === 'white-lady' ? 'blue-child' : 'white-lady'}`);
    addRoute(atlasPath('world', undefined, edition, expansion));
  }
  if (inspector?.mapId) addPlace(find(inspector.mapId));
  story.nearby.map(find).forEach(addPlace);
  const state = { catalog, expansion, edition };
  portalLinksFor(state, id).map(link => portalDestination(state, link)).forEach(addPlace);
  if (id === 'worlds') {
    const { worlds, featured } = worldsExploreNext(catalog, expansion);
    worlds.forEach(addPlace);
    featured.forEach(addPlace);
  }
  if (id === 'azeroth') catalog.regions.filter(region => !region.world || region.world === 'azeroth').slice(0, 8).forEach(addPlace);
  if (place) {
    catalog.targets.get(place.id)?.slice(0, 8).forEach(({ zone }) => addPlace(zone));
    if (kind === 'city') addPlace(catalog.regionById.get(place.region));
  }

  const media = placeMedia({ id, place, catalog, expansion, source: story.source, loreSources: story.references });
  const sources = [
    ...(citation ? [citation] : []),
    ...(inspector?.source ? [inspector.source] : []),
    ...(inspector?.references || inspector?.sources || []),
    ...media.references.map(({ label, url }) => [label, url]),
  ];
  const lead = inspector?.description || story.lead || (kind === 'moon' ? entry.description : '');
  const context = parent?.name || inspector?.realm || (kind === 'moon' ? 'Azeroth' : place && (cosmos ? 'Great Dark Beyond' : 'Azeroth'));
  return {
    id, title: entry.title, lead, note: inspector?.note || story.note, historyTitle, history, context,
    facts: [
      (placeType || (kind !== 'region' && place?.subtitle)) && ['Location', placeType || place.subtitle],
      (inspector?.encounter || place?.encounterEra) && ['Story era', inspector?.encounter || place.encounterEra],
      ['Atlas map', entry.expansionName],
      place?.levels && ['Levels shown on this map', place.levels],
    ].filter(Boolean),
    landmarks: place?.landmarks || place?.hubs || [],
    chartNote: inspector?.surface?.notes,
    related: [...relatedEntries.values()].slice(0, 10),
    references: loreReferences(sources),
  };
}

export function locationPageTitle(entry) {
  return entry.placeId
    ? `${entry.title} · ${entry.expansionName} Map & Lore · WoWCosmos`
    : 'WoWCosmos · A World of Warcraft atlas';
}

export function renderLocationLore(lore) {
  const { lead, note, historyTitle, history, facts, landmarks, chartNote, related, references } = lore;
  return `
    ${lead ? `<p class="location-lore-lead">${escape(lead)}</p>` : ''}
    ${history ? `<section><h3>${escape(historyTitle)}</h3><p>${escape(history)}</p></section>` : ''}
    ${note ? `<p>${escape(note)}</p>` : ''}
    <dl class="location-lore-facts">${facts.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    ${chartNote ? `<p>${escape(chartNote)}</p>` : ''}
    ${landmarks.length ? `<section><h3>Landmarks</h3><ul>${landmarks.map(item =>
      `<li><strong>${escape(item.name)}</strong>${item.description ? `<p>${escape(item.description)}</p>` : ''}</li>`).join('')}</ul></section>` : ''}
    ${related.length ? `<nav aria-label="Related locations"><h3>Explore nearby and connected places</h3><ul>${related.map(place =>
      `<li><a href="${escape(socialPath(place))}" data-atlas-route="${escape(place.hash)}">${escape(place.title)}</a></li>`).join('')}</ul></nav>` : ''}
    ${references.length ? `<section><h3>Sources</h3><ul>${references.map(({ label, url }) =>
      `<li><a href="${escape(bookCitationPath(label, url) || url)}">${escape(label)}</a></li>`).join('')}</ul></section>` : ''}`;
}

export function createLocationLoreDialog(dialog) {
  const title = dialog.querySelector('h2');
  const context = dialog.querySelector('.location-lore-context');
  const article = dialog.querySelector('.location-lore-article');
  const books = dialog.querySelector('.lore-books');
  let entry;
  let lore;

  function update(next) {
    if (next === entry) return;
    if (dialog.open) dialog.close();
    entry = next;
    lore = locationLore(entry);
    if (dialog.dataset.route === entry.hash) return;
    dialog.dataset.route = entry.hash;
    title.textContent = lore.title;
    context.textContent = lore.context || '';
    article.innerHTML = renderLocationLore(lore);
  }

  function open() {
    renderPlaceBookLinks(books, lore.id, lore.references);
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  return { update, open };
}
