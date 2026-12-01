import { escape } from './cartography.js';
import { celestialEntry } from './celestial-catalog.js';
import { distantWorldCatalog } from './distant-world-catalog.js';
import { editions } from './editions.js';
import { expansionById, foreverExpansion, worldsExploreNext } from './expansion-timeline.js';
import { getLocale, localizePath, t, tr } from './i18n.js';
import { bookCitationPath, renderPlaceBookLinks } from './library-links.js';
import { buildLocationKeywords, buildMetaDescription, eraLoreVariant } from './lore/era-variants.js';
import { deepPlaceLore } from './lore/index.js';
import { loreReferences, placeMedia } from './lore-media.js';
import { placeLore } from './place-lore.js';
import { placeHistory } from './place-lore-history.js';
import { atlasPath, socialDestination, socialPath } from './social-catalog.js';
import { activateVideoFacade, renderPlaceVideos, resetVideoFacades } from './videos-embed.js';
import { renderPlaceMusic, resetZoneMusic, toggleZoneMusic } from './zone-music-player.js';
import { portalDestination, portalLinksFor } from './world-portals.js';
import { everdrifter } from './worlds-everdrifter.js';

const uiLabels = {
  fr: {
    Capital: 'Capitale',
    Location: 'Lieu',
    'Story era': 'Époque',
    'Atlas map': 'Carte de l’atlas',
    'Levels shown on this map': 'Niveaux affichés sur cette carte',
    Landmarks: 'Lieux notables',
    'Related locations': 'Lieux associés',
    'Explore nearby and connected places': 'Explorer ensuite',
    'Origins & History': 'Origines et histoire',
    'In This Era': 'À cette époque',
    'Geography & Landmarks': 'Géographie et lieux notables',
    'Peoples, Factions & Notable Figures': 'Peuples, factions et figures marquantes',
    'Role Across the Eras': 'Rôle à travers les époques',
    'Cosmic Context & Mysteries': 'Contexte cosmique et mystères',
  },
  es: {
    Capital: 'Capital',
    Location: 'Lugar',
    'Story era': 'Época',
    'Atlas map': 'Mapa del atlas',
    'Levels shown on this map': 'Niveles mostrados en este mapa',
    Landmarks: 'Lugares notables',
    'Related locations': 'Ubicaciones relacionadas',
    'Explore nearby and connected places': 'Explorar a continuación',
    'Origins & History': 'Orígenes e historia',
    'In This Era': 'En esta época',
    'Geography & Landmarks': 'Geografía y lugares notables',
    'Peoples, Factions & Notable Figures': 'Pueblos, facciones y figuras notables',
    'Role Across the Eras': 'Papel a través de las épocas',
    'Cosmic Context & Mysteries': 'Contexto cósmico y misterios',
  },
  de: {
    Capital: 'Hauptstadt',
    Location: 'Ort',
    'Story era': 'Ära',
    'Atlas map': 'Atlaskarte',
    'Levels shown on this map': 'Auf dieser Karte gezeigte Stufen',
    Landmarks: 'Bemerkenswerte Orte',
    'Related locations': 'Verwandte Orte',
    'Explore nearby and connected places': 'Als Nächstes erkunden',
    'Origins & History': 'Ursprünge und Geschichte',
    'In This Era': 'In dieser Ära',
    'Geography & Landmarks': 'Geografie und Wahrzeichen',
    'Peoples, Factions & Notable Figures': 'Völker, Fraktionen und bekannte Persönlichkeiten',
    'Role Across the Eras': 'Rolle im Wandel der Zeitalter',
    'Cosmic Context & Mysteries': 'Kosmischer Kontext und Mysterien',
  },
  it: {
    Capital: 'Capitale',
    Location: 'Luogo',
    'Story era': 'Epoca',
    'Atlas map': 'Mappa dell’atlante',
    'Levels shown on this map': 'Livelli mostrati su questa mappa',
    Landmarks: 'Luoghi notevoli',
    'Related locations': 'Luoghi correlati',
    'Explore nearby and connected places': 'Esplora poi',
    'Origins & History': 'Origini e storia',
    'In This Era': 'In questa era',
    'Geography & Landmarks': 'Geografia e luoghi notevoli',
    'Peoples, Factions & Notable Figures': 'Popoli, fazioni e figure celebri',
    'Role Across the Eras': 'Ruolo attraverso le ere',
    'Cosmic Context & Mysteries': 'Contesto cosmico e misteri',
  },
};

function labelFor(text, locale, secondary) {
  if (!text) return text;
  if (!locale || locale === 'en') return text;
  const direct = tr(text, locale);
  if (direct !== text) return direct;
  if (secondary) {
    const alt = tr(secondary, locale);
    if (alt !== secondary) return alt;
  }
  return uiLabels[locale]?.[text] || text;
}

export function locationLore(entry, locale = getLocale()) {
  const T = value => (value ? tr(value, locale) : value);
  const L = (value, alt) => labelFor(value, locale, alt);
  const { placeId: id, placeKind: kind, edition } = entry;
  const catalog = editions[edition];
  const expansion = expansionById.get(entry.expansion) || foreverExpansion;
  const find = id => catalog.regionById.get(id) || catalog.zoneById.get(id);
  const place = kind === 'region' ? catalog.regionById.get(id) : catalog.zoneById.get(id);
  const inspector = kind === 'sighting' ? everdrifter
    : kind === 'distant-world' ? distantWorldCatalog.find(world => world.id === id)
    : kind === 'celestial' ? celestialEntry(id)
    : undefined;
  const story = placeLore(id, place);
  const [historyTitle, history, citation] = placeHistory(id) || [];
  const parent = find(place?.zone || place?.parentZone || place?.region || place?.surfaceParent || place?.mapParent);
  const cosmos = kind === 'moon' || inspector || (place?.world && place.world !== 'azeroth');
  const placeType = kind === 'city' ? L('Capital') : kind === 'moon' ? T('Moon of Azeroth') : T(inspector?.kind || inspector?.category);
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
  if (inspector?.related) {
    inspector.related.forEach(relatedId => {
      if (relatedId === 'azeroth') addRoute(atlasPath('world', undefined, edition, expansion));
      else addPlace(find(relatedId));
    });
  }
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
  const dossier = deepPlaceLore(id || 'worlds');
  const variant = eraLoreVariant(entry);
  const rawSections = [
    ...(variant?.sections || []),
    ...(dossier?.sections || []),
  ];
  const sections = rawSections
    .map(section => ({
      heading: L(section.heading),
      paragraphs: (section.paragraphs || []).map(p => T(p)).filter(Boolean),
    }))
    .filter(section => section.heading && section.paragraphs.length);
  const lead = variant?.lead || inspector?.description || story.lead || (kind === 'moon' ? entry.description : '');
  const context = parent?.name || inspector?.realm || inspector?.context || (kind === 'moon' ? 'Azeroth' : place && (cosmos ? 'Great Dark Beyond' : 'Azeroth'));
  const rawLandmarks = place?.landmarks || place?.hubs || [];
  return {
    id,
    title: T(entry.title),
    lead: T(lead),
    sections,
    note: T(variant?.note || inspector?.note || story.note),
    historyTitle: T(historyTitle),
    history: T(history),
    context: T(context),
    facts: [
      (placeType || (kind !== 'region' && place?.subtitle)) && [L('Location'), placeType || T(place.subtitle)],
      (inspector?.encounter || place?.encounterEra) && [L('Story era'), T(inspector?.encounter || place.encounterEra)],
      [L('Atlas map'), T(entry.expansionName)],
      place?.levels && [L('Levels shown on this map'), place.levels],
    ].filter(Boolean),
    landmarks: !locale || locale === 'en' ? rawLandmarks : rawLandmarks.map(item => ({
      ...item,
      name: T(item.name),
      description: item.description ? T(item.description) : undefined,
    })),
    chartNote: T(inspector?.surface?.notes),
    related: [...relatedEntries.values()].slice(0, 10),
    references: loreReferences(sources).map(ref => ({ ...ref, rawLabel: ref.label, label: T(ref.label) })),
  };
}

export function locationPageTitle(entry, locale = getLocale()) {
  const displayTitle = entry?.placeId === 'amirdrassil-in-the-dream' && entry?.title === 'Amirdrassil'
    ? 'Amirdrassil, the Dream’s Hope'
    : entry?.title;
  if (!locale || locale === 'en') {
    return entry.placeId
      ? `${displayTitle} · ${entry.expansionName} Map & Lore · WoWCosmos`
      : 'WoWCosmos · A World of Warcraft atlas';
  }
  if (!entry.placeId) {
    const homeTitle = t('site.title.home', undefined, locale);
    return homeTitle === 'site.title.home' ? 'WoWCosmos · A World of Warcraft atlas' : homeTitle;
  }
  const vars = { title: tr(displayTitle, locale), expansion: tr(entry.expansionName, locale) };
  const pageTitle = t('site.title.pageEra', vars, locale);
  return pageTitle === 'site.title.pageEra' ? `${vars.title} · ${vars.expansion} · WoWCosmos` : pageTitle;
}

export function locationMetaDescription(entry, locale = getLocale()) {
  if (!entry) return '';
  if (!locale || locale === 'en') {
    const { placeId: id, placeKind: kind, edition } = entry;
    const catalog = edition ? editions[edition] : undefined;
    const place = catalog && id ? (kind === 'region' ? catalog.regionById.get(id) : catalog.zoneById.get(id)) : undefined;
    const story = id ? placeLore(id, place) : {};
    const history = id ? placeHistory(id)?.[1] : '';
    const dossier = id ? deepPlaceLore(id) : undefined;
    const parent = catalog && place
      ? (catalog.regionById.get(place.zone || place.region) || catalog.zoneById.get(place.zone))
      : undefined;
    return buildMetaDescription(entry, {
      lead: entry.loreSummary || story.lead || entry.description,
      note: story.note,
      history,
      dossier,
      context: parent?.name || '',
    });
  }
  const translated = tr(entry.description || '', locale);
  return translated || entry.description || '';
}

export function locationKeywords(entry, locale = getLocale()) {
  if (!entry) return [];
  const { placeId: id, placeKind: kind, edition } = entry;
  const catalog = edition ? editions[edition] : undefined;
  const place = catalog && id ? (kind === 'region' ? catalog.regionById.get(id) : catalog.zoneById.get(id)) : undefined;
  const parent = catalog && place
    ? (catalog.regionById.get(place.zone || place.region) || catalog.zoneById.get(place.zone))
    : undefined;
  const keywords = buildLocationKeywords(entry, {
    context: parent?.name || '',
    landmarks: place?.landmarks || place?.hubs || [],
  });
  if (!locale || locale === 'en') return keywords;
  return [...new Set(keywords.map(term => tr(term, locale)))];
}

export function renderLocationLore(lore, locale = getLocale()) {
  const { lead, sections = [], note, historyTitle, history, facts, landmarks, chartNote, related, references } = lore;
  const L = (text, alt) => labelFor(text, locale, alt);
  return `
    ${lead ? `<p class="location-lore-lead">${escape(lead)}</p>` : ''}
    ${sections.length
      ? sections.map(section => `<section class="lore-dossier-section"><h3>${escape(section.heading)}</h3>${section.paragraphs.map(p => `<p>${escape(p)}</p>`).join('')}</section>`).join('')
      : history ? `<section><h3>${escape(historyTitle)}</h3><p>${escape(history)}</p></section>` : ''}
    ${note ? `<p>${escape(note)}</p>` : ''}
    <dl class="location-lore-facts">${facts.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    ${chartNote ? `<p>${escape(chartNote)}</p>` : ''}
    ${landmarks.length ? `<section><h3>${escape(L('Landmarks', 'Notable places'))}</h3><ul>${landmarks.map(item =>
      `<li><strong>${escape(item.name)}</strong>${item.description ? `<p>${escape(item.description)}</p>` : ''}</li>`).join('')}</ul></section>` : ''}
    ${related.length ? `<nav aria-label="${escape(L('Related locations'))}"><h3>${escape(L('Explore nearby and connected places', 'Explore next'))}</h3><ul>${related.map(place =>
      `<li><a href="${escape(localizePath(socialPath(place), locale))}" data-atlas-route="${escape(place.hash)}">${escape(tr(place.title, locale))}</a></li>`).join('')}</ul></nav>` : ''}
    ${references.length ? `<section><h3>${escape(tr('Sources', locale))}</h3><ul>${references.map(({ label, rawLabel, url }) => {
      const bookHref = bookCitationPath(rawLabel || label, url, locale);
      return bookHref
        ? `<li><a href="${escape(bookHref)}">${escape(label)}</a></li>`
        : `<li><a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a></li>`;
    }).join('')}</ul></section>` : ''}`;
}

export function createLocationLoreDialog(dialog) {
  const title = dialog.querySelector('h2');
  const context = dialog.querySelector('.location-lore-context');
  const article = dialog.querySelector('.location-lore-article');
  const music = dialog.querySelector('.lore-music');
  const videos = dialog.querySelector('.lore-videos');
  const books = dialog.querySelector('.lore-books');
  let entry;
  let lore;

  if (videos || music) {
    dialog.addEventListener('close', () => {
      if (music) resetZoneMusic(music);
      if (videos) resetVideoFacades(videos);
    });
  }
  dialog.addEventListener('click', event => {
    const musicToggle = event.target.closest('.lore-music-toggle');
    if (musicToggle) {
      toggleZoneMusic(musicToggle);
      return;
    }
    const playButton = event.target.closest('.yt-play-button');
    if (playButton) activateVideoFacade(playButton);
  });

  function update(next) {
    const locale = getLocale();
    if (next === entry && dialog.dataset.locale === locale) return;
    if (dialog.open) dialog.close();
    entry = next;
    lore = locationLore(entry, locale);
    if (dialog.dataset.route === entry.hash && (locale === 'en' && !dialog.dataset.locale || dialog.dataset.locale === locale)) return;
    dialog.dataset.route = entry.hash;
    dialog.dataset.locale = locale;
    title.textContent = lore.title;
    context.textContent = lore.context || '';
    article.innerHTML = renderLocationLore(lore, locale);
  }

  function open() {
    if (music) renderPlaceMusic(music, lore.id, entry?.edition, entry?.expansion);
    if (videos) renderPlaceVideos(videos, lore.id);
    renderPlaceBookLinks(books, lore.id, lore.references, getLocale());
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  return { update, open };
}
