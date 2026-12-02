import { escape } from './cartography.js';
import { celestialEntry } from './celestial-catalog.js';
import { distantWorldCatalog } from './distant-world-catalog.js';
import { editions } from './editions.js';
import { expansionById, foreverExpansion, worldsExploreNext } from './expansion-timeline.js';
import { getLocale, localizePath, t, tr } from './i18n.js';
import { instanceById, instanceHubById } from './instances-data.js';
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
    'Origins & Setting': 'Origines et cadre',
    'Campaign & Story Context': 'Campagne et contexte narratif',
    'Campaign & Key Encounters': 'Campagne et combats clés',
    'Bosses & Key Encounters': 'Boss et affrontements clés',
    'Bosses & Encounters': 'Boss et rencontres',
    'Aftermath & Legacy': 'Conséquences et héritage',
    'Era Changes & Legacy': 'Évolutions et héritage',
    'In This Era': 'À cette époque',
    'Geography & Landmarks': 'Géographie et lieux notables',
    'Peoples, Factions & Notable Figures': 'Peuples, factions et figures marquantes',
    'Role Across the Eras': 'Rôle à travers les époques',
    'Cosmic Context & Mysteries': 'Contexte cosmique et mystères',
    'Instance overview': 'Aperçu de l’instance',
    Dungeon: 'Donjon',
    Raid: 'Raid',
    Floor: 'Étage',
    Floors: 'Étages',
    Bosses: 'Boss',
    Entrance: 'Entrée',
    Expansion: 'Extension',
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
    'Origins & Setting': 'Orígenes y escenario',
    'Campaign & Story Context': 'Campaña y contexto',
    'Campaign & Key Encounters': 'Campaña y encuentros clave',
    'Bosses & Key Encounters': 'Jefes y encuentros clave',
    'Bosses & Encounters': 'Jefes y encuentros',
    'Aftermath & Legacy': 'Consecuencias y legado',
    'Era Changes & Legacy': 'Cambios de era y legado',
    'In This Era': 'En esta época',
    'Geography & Landmarks': 'Geografía y lugares notables',
    'Peoples, Factions & Notable Figures': 'Pueblos, facciones y figuras notables',
    'Role Across the Eras': 'Papel a través de las épocas',
    'Cosmic Context & Mysteries': 'Contexto cósmico y misterios',
    'Instance overview': 'Resumen de la estancia',
    Dungeon: 'Mazmorra',
    Raid: 'Banda',
    Floor: 'Nivel',
    Floors: 'Niveles',
    Bosses: 'Jefes',
    Entrance: 'Entrada',
    Expansion: 'Expansión',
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
    'Origins & Setting': 'Ursprünge und Schauplatz',
    'Campaign & Story Context': 'Kampagne und Handlung',
    'Campaign & Key Encounters': 'Kampagne und Schlüsselkämpfe',
    'Bosses & Key Encounters': 'Bosse und Schlüsselbegegnungen',
    'Bosses & Encounters': 'Bosse und Begegnungen',
    'Aftermath & Legacy': 'Nachwirkungen und Vermächtnis',
    'Era Changes & Legacy': 'Epochenwandel und Vermächtnis',
    'In This Era': 'In dieser Ära',
    'Geography & Landmarks': 'Geografie und Wahrzeichen',
    'Peoples, Factions & Notable Figures': 'Völker, Fraktionen und bekannte Persönlichkeiten',
    'Role Across the Eras': 'Rolle im Wandel der Zeitalter',
    'Cosmic Context & Mysteries': 'Kosmischer Kontext und Mysterien',
    'Instance overview': 'Instanzübersicht',
    Dungeon: 'Dungeon',
    Raid: 'Schlachtzug',
    Floor: 'Ebene',
    Floors: 'Ebenen',
    Bosses: 'Bosse',
    Entrance: 'Eingang',
    Expansion: 'Erweiterung',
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
    'Origins & Setting': 'Origini e ambientazione',
    'Campaign & Story Context': 'Campagna e contesto narrativo',
    'Campaign & Key Encounters': 'Campagna e scontri chiave',
    'Bosses & Key Encounters': 'Boss e scontri chiave',
    'Bosses & Encounters': 'Boss e scontri',
    'Aftermath & Legacy': 'Conseguenze ed eredità',
    'Era Changes & Legacy': 'Evoluzione ed eredità',
    'In This Era': 'In questa era',
    'Geography & Landmarks': 'Geografia e luoghi notevoli',
    'Peoples, Factions & Notable Figures': 'Popoli, fazioni e figure celebri',
    'Role Across the Eras': 'Ruolo attraverso le ere',
    'Cosmic Context & Mysteries': 'Contesto cosmico e misteri',
    'Instance overview': 'Panoramica dell’istanza',
    Dungeon: 'Spedizione',
    Raid: 'Incursione',
    Floor: 'Piano',
    Floors: 'Piani',
    Bosses: 'Boss',
    Entrance: 'Ingresso',
    Expansion: 'Espansione',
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

function fallbackBossSummary(boss, instance, dossier, floorName) {
  const sections = dossier?.sections || [];
  const targetSection = sections.find(s => /Bosses|Campaign/i.test(s.heading)) || sections[0];
  const rawName = String(boss.name || '').replace(/['’]/g, "'");
  const coreName = rawName.split(',')[0].replace(/^The\s+/i, '').trim();
  if (targetSection && coreName.length >= 4) {
    const needle = coreName.toLowerCase();
    for (const para of targetSection.paragraphs || []) {
      const sentences = para.split(/(?<=[.!?])\s+/);
      const hit = sentences.find(sentence => sentence.replace(/['’]/g, "'").toLowerCase().includes(needle));
      if (hit) return hit;
    }
  }
  const where = floorName && floorName.toLowerCase() !== String(instance.name || '').toLowerCase()
    ? `${floorName} inside ${instance.name}`
    : instance.name;
  return `${boss.name} confronts challengers within ${where}.`;
}

export function locationLore(entry, locale = getLocale()) {
  const T = value => (value ? tr(value, locale) : value);
  const L = (value, alt) => labelFor(value, locale, alt);
  const { placeId: id, placeKind: kind, edition } = entry;
  const catalog = editions[edition];
  const expansion = expansionById.get(entry.expansion) || foreverExpansion;
  const find = targetId => catalog.regionById.get(targetId) || catalog.zoneById.get(targetId);
  const place = kind === 'region' ? catalog.regionById.get(id) : catalog.zoneById.get(id);
  const instance = id ? instanceById.get(id) : undefined;
  const hub = instance?.hubId ? instanceHubById.get(instance.hubId) : undefined;
  const inspector = kind === 'sighting' ? everdrifter
    : kind === 'distant-world' ? distantWorldCatalog.find(world => world.id === id)
    : kind === 'celestial' ? celestialEntry(id)
    : undefined;
  const story = placeLore(id, place);
  const [historyTitle, history, citation] = placeHistory(id) || [];
  const parent = find(place?.zone || place?.parentZone || place?.region || place?.surfaceParent || place?.mapParent || hub?.parentZone || instance?.parentZone || instance?.parentRegion);
  const cosmos = kind === 'moon' || inspector || (place?.world && place.world !== 'azeroth');
  const placeType = kind === 'city' ? L('Capital')
    : kind === 'moon' ? T('Moon of Azeroth')
    : instance ? L(instance.kind === 'raid' ? 'Raid' : 'Dungeon')
    : T(inspector?.kind || inspector?.category);
  const relatedEntries = new Map();
  const addRoute = route => {
    const related = socialDestination(route);
    if (route === related.hash && socialPath(entry) !== socialPath(related)) relatedEntries.set(socialPath(related), related);
  };
  const routeForPlace = item => {
    if (!item || item.id === id) return null;
    const type = item.id === 'azeroth' ? 'world' : !item.region ? 'region' : item.kind === 'capital' ? 'city' : 'zone';
    const route = atlasPath(type, item.id, edition, expansion);
    if (type !== 'world' && route === atlasPath('world', undefined, edition, expansion)) return null;
    const dest = socialDestination(route);
    return route === dest.hash ? dest : null;
  };
  const addPlace = item => {
    const dest = routeForPlace(item);
    if (dest && socialPath(entry) !== socialPath(dest)) relatedEntries.set(socialPath(dest), dest);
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

  let instanceMeta = null;
  let bosses = [];
  if (instance) {
    const instExpansion = expansionById.get(instance.expansion);
    const floorNames = new Map((instance.floors || []).map(f => [f.floor, f.name]));
    const entrancePlace = find(hub?.parentZone) || find(instance.parentZone) || find(instance.parentRegion);
    const entranceDest = routeForPlace(entrancePlace);
    const entranceName = entrancePlace?.name || hub?.name || parent?.name || '';
    instanceMeta = {
      id: instance.id,
      kind: instance.kind,
      kindLabel: L(instance.kind === 'raid' ? 'Raid' : 'Dungeon'),
      expansion: instance.expansion,
      expansionName: T(instExpansion?.name || entry.expansionName),
      floorCount: (instance.floors || []).length || 1,
      bossCount: (instance.bosses || []).length,
      entrance: entranceName ? {
        name: T(entranceName),
        href: entranceDest ? localizePath(socialPath(entranceDest), locale) : null,
        hash: entranceDest ? entranceDest.hash : null,
      } : null,
    };
    bosses = (instance.bosses || []).map(boss => {
      const floorNumber = boss.floor || 1;
      const rawFloorName = floorNames.get(floorNumber) || '';
      const floorBadge = rawFloorName && rawFloorName.toLowerCase() !== String(instance.name || '').toLowerCase()
        ? `${L('Floor')} ${floorNumber} · ${T(rawFloorName)}`
        : `${L('Floor')} ${floorNumber}`;
      const localizedName = (locale && locale !== 'en' && boss.names?.[locale]) || T(boss.name);
      const rawSummary = (boss.summary || '').trim() || fallbackBossSummary(boss, instance, dossier, rawFloorName);
      return {
        id: boss.id,
        name: localizedName,
        floor: floorNumber,
        floorBadge,
        summary: T(rawSummary),
      };
    });
  }

  return {
    id,
    title: T(entry.title),
    lead: T(lead),
    sections,
    note: T(variant?.note || inspector?.note || story.note),
    historyTitle: T(historyTitle),
    history: T(history),
    context: T(context),
    instanceMeta,
    bosses,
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

export function renderInstanceMetaStrip(instanceMeta, locale = getLocale()) {
  if (!instanceMeta) return '';
  const L = (text, alt) => labelFor(text, locale, alt);
  const entranceHtml = instanceMeta.entrance
    ? instanceMeta.entrance.href
      ? `<a href="${escape(instanceMeta.entrance.href)}" data-atlas-route="${escape(instanceMeta.entrance.hash)}">${escape(instanceMeta.entrance.name)}</a>`
      : escape(instanceMeta.entrance.name)
    : '';
  return `<section class="instance-meta-strip" aria-label="${escape(L('Instance overview'))}" data-instance-kind="${escape(instanceMeta.kind)}">
      <span class="instance-meta-badge instance-meta-badge--${escape(instanceMeta.kind)}">${escape(instanceMeta.kindLabel)}</span>
      ${instanceMeta.expansionName ? `<span class="instance-meta-item"><strong>${escape(L('Expansion'))}</strong> ${escape(instanceMeta.expansionName)}</span>` : ''}
      <span class="instance-meta-item"><strong>${escape(L('Floors'))}</strong> ${escape(String(instanceMeta.floorCount))}</span>
      <span class="instance-meta-item"><strong>${escape(L('Bosses'))}</strong> ${escape(String(instanceMeta.bossCount))}</span>
      ${entranceHtml ? `<span class="instance-meta-item"><strong>${escape(L('Entrance'))}</strong> ${entranceHtml}</span>` : ''}
    </section>`;
}

export function renderBossRoster(bosses, locale = getLocale()) {
  if (!Array.isArray(bosses) || !bosses.length) return '';
  const L = (text, alt) => labelFor(text, locale, alt);
  const heading = L('Bosses & Encounters');
  return `<section class="lore-boss-roster" aria-label="${escape(heading)}"><h3>${escape(heading)}</h3><ol class="lore-boss-list">${bosses.map(boss =>
    `<li class="lore-boss-card" data-boss-id="${escape(String(boss.id))}" data-boss-floor="${escape(String(boss.floor))}" tabindex="-1"><div class="lore-boss-card-head"><span class="lore-boss-floor-badge">${escape(boss.floorBadge)}</span><strong class="lore-boss-name">${escape(boss.name)}</strong></div>${boss.summary ? `<p class="lore-boss-summary">${escape(boss.summary)}</p>` : ''}</li>`).join('')}</ol></section>`;
}

export function renderLocationLore(lore, locale = getLocale()) {
  const { lead, sections = [], note, historyTitle, history, facts, landmarks, chartNote, related, references, instanceMeta, bosses = [] } = lore;
  const L = (text, alt) => labelFor(text, locale, alt);
  return `
    ${lead ? `<p class="location-lore-lead">${escape(lead)}</p>` : ''}
    ${renderInstanceMetaStrip(instanceMeta, locale)}
    ${sections.length
      ? sections.map(section => `<section class="lore-dossier-section"><h3>${escape(section.heading)}</h3>${section.paragraphs.map(p => `<p>${escape(p)}</p>`).join('')}</section>`).join('')
      : history ? `<section><h3>${escape(historyTitle)}</h3><p>${escape(history)}</p></section>` : ''}
    ${renderBossRoster(bosses, locale)}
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

  function clearBossFocus() {
    const focused = article?.querySelectorAll?.('.lore-boss-card.is-focused, .lore-boss-card[data-boss-focused]');
    focused?.forEach(node => {
      node.classList?.remove('is-focused');
      if (node.dataset) delete node.dataset.bossFocused;
    });
  }

  dialog.addEventListener('close', () => {
    clearBossFocus();
    if (music) resetZoneMusic(music);
    if (videos) resetVideoFacades(videos);
  });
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

  function open({ preserveScroll = false } = {}) {
    if (music) renderPlaceMusic(music, lore.id, entry?.edition, entry?.expansion);
    if (videos) renderPlaceVideos(videos, lore.id);
    if (books) renderPlaceBookLinks(books, lore.id, lore.references, getLocale());
    if (!dialog.open) dialog.showModal();
    if (!preserveScroll) dialog.scrollTop = 0;
  }

  function focusBoss(bossId, { openDialog = true } = {}) {
    if (bossId == null || !article) return null;
    if (openDialog && !dialog.open) open({ preserveScroll: true });
    clearBossFocus();
    const safeId = String(bossId).replace(/["\\]/g, '\\$&');
    const card = article.querySelector(`[data-boss-id="${safeId}"]`);
    if (!card) return null;
    card.classList?.add('is-focused');
    if (card.dataset) card.dataset.bossFocused = 'true';
    card.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    card.focus?.({ preventScroll: true });
    return card;
  }

  return { update, open, focusBoss };
}
