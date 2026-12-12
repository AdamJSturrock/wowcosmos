import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { localizePath } from '../src/i18n.js';
import { questAvailabilityCopy, questAvailabilityFilters } from '../src/quest-availability.js';
import { questResultDetails } from '../src/quest-catalog.js';
import { questPageSize, questRecordPath } from '../src/quest-record-links.js';
import { questHelpPath, questGuides } from './quest-help-content.js';
import { chainPath, defiasChain, editions } from './quest-chains.js';
import { questCatalogConfig, questCatalogEntry, questFirstPage, questRecordIds } from './quest-catalog.js';

export const questHeroArt = '/src/quest-art/frontier.webp';
export const defiasArt = '/src/audio-tours/art/edwin-vancleef.webp';

const labels = {
  en: {
    mapLabel: 'Map',
    editionCount: '{count} editions',
    pageNav: 'Quest pages',
    previous: 'Previous',
    next: 'Next',
    pageStatus: 'Page {page} of {pages}',
    resultRange: '{first}–{last} of {count} quests',
    intro: 'Find a quest by name, ID, NPC, or zone.',
    search: 'Search',
    browse: 'Browse quests',
    show: 'Show',
    everything: 'Everything',
    quests: 'Quests',
    chains: 'Chains',
    guides: 'Guides',
    retry: 'Try again',
    chain: 'Quest chain',
    chainFacts: '7 quests · Alliance · Level 14+',
    chainDescription: 'From Sentinel Hill to the Deadmines, with every stop in order.',
    guideTitle: 'Quest guides',
    loading: 'Loading quests…',
    noResults: 'No quests match. Try a different name, ID, or game version.',
    error: 'The quest list could not load.',
    matchCount: '{count} quests',
    howToBrowse: 'Browse quests in the atlas',
    clearFilters: 'Clear filters',
    matchOne: '{count} quest',
    partial: 'Some quest results could not load.',
    editorialCount: '{count} matching guides or chains',
  },
  fr: {
    mapLabel: 'Carte',
    editionCount: '{count} versions',
    pageNav: 'Pages de quêtes',
    previous: 'Précédente',
    next: 'Suivante',
    pageStatus: 'Page {page} sur {pages}',
    resultRange: '{first}–{last} quêtes sur {count}',
    intro: 'Recherchez une quête par nom, identifiant, PNJ ou zone.',
    search: 'Rechercher',
    browse: 'Parcourir les quêtes',
    show: 'Afficher',
    everything: 'Tout',
    quests: 'Quêtes',
    chains: 'Séries',
    guides: 'Guides',
    retry: 'Réessayer',
    chain: 'Série de quêtes',
    chainFacts: '7 quêtes · Alliance · Niveau 14+',
    chainDescription: 'De la colline des Sentinelles aux Mortemines, étape par étape.',
    guideTitle: 'Guides de quêtes',
    loading: 'Chargement des quêtes…',
    noResults: 'Aucun résultat. Essayez un autre nom, identifiant ou une autre version.',
    error: 'Impossible de charger la liste de quêtes.',
    matchCount: '{count} quêtes',
    howToBrowse: 'Parcourir les quêtes dans l’atlas',
    clearFilters: 'Effacer les filtres',
    matchOne: '{count} quête',
    partial: 'Certains résultats n’ont pas pu être chargés.',
    editorialCount: '{count} guides ou séries correspondent',
  },
  es: {
    mapLabel: 'Mapa',
    editionCount: '{count} versiones',
    pageNav: 'Páginas de misiones',
    previous: 'Anterior',
    next: 'Siguiente',
    pageStatus: 'Página {page} de {pages}',
    resultRange: '{first}–{last} de {count} misiones',
    intro: 'Busca una misión por nombre, ID, PNJ o zona.',
    search: 'Buscar',
    browse: 'Explorar misiones',
    show: 'Mostrar',
    everything: 'Todo',
    quests: 'Misiones',
    chains: 'Cadenas',
    guides: 'Guías',
    retry: 'Reintentar',
    chain: 'Cadena de misiones',
    chainFacts: '7 misiones · Alianza · Nivel 14+',
    chainDescription: 'De la Colina del Centinela a las Minas de la Muerte, paso a paso.',
    guideTitle: 'Guías de misiones',
    loading: 'Cargando misiones…',
    noResults: 'No hay coincidencias. Prueba otro nombre, ID o versión.',
    error: 'No se pudo cargar la lista de misiones.',
    matchCount: '{count} misiones',
    howToBrowse: 'Explorar misiones en el atlas',
    clearFilters: 'Borrar filtros',
    matchOne: '{count} misión',
    partial: 'Algunos resultados no se pudieron cargar.',
    editorialCount: '{count} guías o cadenas coinciden',
  },
  de: {
    mapLabel: 'Karte',
    editionCount: '{count} Versionen',
    pageNav: 'Questseiten',
    previous: 'Zurück',
    next: 'Weiter',
    pageStatus: 'Seite {page} von {pages}',
    resultRange: '{first}–{last} von {count} Quests',
    intro: 'Suche nach Questname, ID, NPC oder Gebiet.',
    search: 'Suchen',
    browse: 'Quests durchsuchen',
    show: 'Anzeigen',
    everything: 'Alles',
    quests: 'Quests',
    chains: 'Questreihen',
    guides: 'Guides',
    retry: 'Erneut versuchen',
    chain: 'Questreihe',
    chainFacts: '7 Quests · Allianz · Stufe 14+',
    chainDescription: 'Von der Späherkuppe bis zu den Todesminen, Schritt für Schritt.',
    guideTitle: 'Quest-Guides',
    loading: 'Quests werden geladen…',
    noResults: 'Keine Treffer. Versuche es mit einem anderen Namen, einer ID oder einer Spielversion.',
    error: 'Die Questliste konnte nicht geladen werden.',
    matchCount: '{count} Quests',
    howToBrowse: 'Quests im Atlas durchsuchen',
    clearFilters: 'Filter löschen',
    matchOne: '{count} Quest',
    partial: 'Einige Ergebnisse konnten nicht geladen werden.',
    editorialCount: '{count} passende Guides oder Questreihen',
  },
  it: {
    mapLabel: 'Mappa',
    editionCount: '{count} versioni',
    pageNav: 'Pagine delle missioni',
    previous: 'Precedente',
    next: 'Successiva',
    pageStatus: 'Pagina {page} di {pages}',
    resultRange: '{first}–{last} di {count} missioni',
    intro: 'Cerca una missione per nome, ID, PNG o zona.',
    search: 'Cerca',
    browse: 'Sfoglia le missioni',
    show: 'Mostra',
    everything: 'Tutto',
    quests: 'Missioni',
    chains: 'Serie',
    guides: 'Guide',
    retry: 'Riprova',
    chain: 'Serie di missioni',
    chainFacts: '7 missioni · Alleanza · Livello 14+',
    chainDescription: 'Dalla Collina della Sentinella alle Miniere della Morte, tappa per tappa.',
    guideTitle: 'Guide alle missioni',
    loading: 'Caricamento delle missioni…',
    noResults: 'Nessun risultato. Prova un altro nome, ID o versione.',
    error: 'Impossibile caricare l’elenco delle missioni.',
    matchCount: '{count} missioni',
    howToBrowse: 'Sfoglia le missioni nell’atlante',
    clearFilters: 'Azzera i filtri',
    matchOne: '{count} missione',
    partial: 'Impossibile caricare alcuni risultati.',
    editorialCount: '{count} guide o serie corrispondenti',
  },
};

const featuredEdition = editions.find(edition => edition.id === 'classic');
const featuredName = 'The Defias Brotherhood';

const atlasChains = [
  {
    title: 'Northshire to Goldshire',
    zone: 'Elwynn Forest',
    summary: 'Meet Marshal McBride at Northshire Abbey, push the kobolds out of Echo Ridge, then carry his report to Goldshire.',
    quests: [[783], [7], [15], [21], [54]],
  },
  {
    title: 'Iverron’s Antidote',
    zone: 'Teldrassil',
    summary: 'Find Iverron by the cave, gather ingredients for Dirania’s antidote, then deliver it before time runs out.',
    quests: [[4495], [3519], [3521, 'Gather the antidote ingredients'], [3522, 'Deliver Iverron’s Antidote']],
  },
];

function renderAtlasChains(locale, stepsLabel) {
  return `<ul class="quest-mini-chains">${atlasChains.map(chain => {
    const steps = chain.quests.map(([id, label]) => ({
      ...questCatalogEntry('classic', id, locale), label,
    }));
    const foreverStart = questCatalogEntry('forever', steps[0].id, locale);
    const terms = [chain.zone, ...steps.flatMap(step => [step.id, step.name, step.npc])].filter(Boolean).join(' ');
    return `<li class="quest-mini-chain" data-quest-editorial-card data-quest-editions="classic forever" data-quest-terms="${escape(terms)}">
      <h3 lang="en">${escape(chain.title)}</h3>
      <p lang="en">${escape(chain.summary)}</p>
      <div class="quest-feature-editions">
        <a href="${escape(steps[0].href)}">Classic Era <span aria-hidden="true">›</span></a>
        <a href="${escape(foreverStart.href)}">WoW: Forever <span aria-hidden="true">›</span></a>
      </div>
      <details class="quest-feature-steps"><summary>${escape(stepsLabel)}</summary>
        <ol lang="en">${steps.map(step => `<li><a href="${questRecordPath(step.id, 'classic')}" hreflang="en">${escape(step.label || step.name)}</a></li>`).join('')}</ol>
      </details>
    </li>`;
  }).join('')}</ul>`;
}


export function questHubLinks(locale) {
  return [
    ...editions.map(edition => ({ name: `${featuredName} · ${edition.title}`, path: chainPath(edition) })),
    ...questGuides.map(guide => ({ name: guide.name, path: localizePath(guide.path, locale) })),
  ];
}

function renderFirstPage(locale, editionList, { mapLabel, editionCount }) {
  const number = new Intl.NumberFormat(locale);
  const copy = questAvailabilityCopy(locale);
  return questFirstPage(locale).map(({ quest, edition, editionCount: count }) => {
    const { id, name, zone, atlas, availability } = quest;
    const editionTitle = editionList.find(item => item.id === edition).title;
    const details = questResultDetails(quest, copy);
    return `
    <li class="quest-result"><a class="quest-result__link" href="${questRecordPath(id, edition)}" hreflang="en">
      <span class="quest-result__icon" aria-hidden="true">!</span>
      <span class="quest-result__body"><span class="quest-result__name" lang="en">${escape(name)}</span><span class="quest-result__context">${escape([zone, `#${id}`].filter(Boolean).join(' · '))}</span>${details ? `<span class="quest-result__context">${escape(details)}</span>` : ''}</span>
      <span class="quest-result__edition">${escape(count > 1 ? editionCount.replace('{count}', number.format(count)) : editionTitle)}<span class="quest-result__availability is-${availability.status}">${escape(`${count > 1 ? editionTitle + ' · ' : ''}${copy[availability.status]}`)}</span></span>
      <span class="quest-result__arrow" aria-hidden="true">›</span>
    </a>${availability.status === 'historic' ? '' : `<a class="quest-result__map" href="${escape(atlas)}" aria-label="${escape(mapLabel + ' · ' + name)}">${escape(mapLabel)}</a>`}</li>`;
  }).join('');
}

function pagination({ pageNav, previous, next, pageStatus }, locale, pages) {
  const number = new Intl.NumberFormat(locale);
  return `<nav class="quest-pagination" aria-label="${escape(pageNav)}" data-quest-pagination>
    <a data-quest-page="previous" aria-disabled="true"><span aria-hidden="true">‹</span> ${escape(previous)}</a>
    <span data-quest-page-status>${escape(pageStatus.replace('{page}', number.format(1)).replace('{pages}', number.format(pages)))}</span>
    <a data-quest-page="next" href="?page=2#browse" rel="next">${escape(next)} <span aria-hidden="true">›</span></a>
  </nav>`;
}

export function renderQuestHub(copy, locale, breadcrumbs) {
  const {
    intro, search, browse, show, everything, quests, chains, guides, retry, chain,
    chainFacts, chainDescription, guideTitle, loading, noResults, error, matchCount, matchOne, resultRange,
    pageStatus, editorialCount, partial, howToBrowse, clearFilters, mapLabel, editionCount,
  } = labels[locale];
  const editionList = questCatalogConfig();
  const availability = questAvailabilityCopy(locale);
  const total = questRecordIds().length;
  const number = new Intl.NumberFormat(locale);
  const firstPageStatus = resultRange.replace('{first}', number.format(1))
    .replace('{last}', number.format(questPageSize)).replace('{count}', number.format(total));
  const pageNav = pagination(labels[locale], locale, Math.ceil(total / questPageSize));
  const defaultChain = defiasChain(featuredEdition);
  const localizedHub = localizePath(questHelpPath, locale);

  return `<div class="quest-hub" data-quest-catalog data-quest-count="${total}" data-map-label="${escape(mapLabel)}" data-edition-count="${escape(editionCount)}" data-loading="${escape(loading)}" data-no-results="${escape(noResults)}"
      data-error="${escape(error)}" data-match-count="${escape(matchCount)}" data-result-range="${escape(resultRange)}" data-page-status="${escape(pageStatus)}"
      data-match-one="${escape(matchOne)}" data-partial="${escape(partial)}" data-editorial-count="${escape(editorialCount)}">
    <header class="quest-hero" style="--quest-art:url('${questHeroArt}')">
      <div class="quest-wrap">
        <div class="quest-crumbs">${breadcrumbs}</div>
        <div class="quest-hero-copy">
          <h1>${escape(copy.hub)}</h1>
          <p>${escape(intro)}</p>
        </div>
        <form id="quest-search-form" class="quest-search" role="search" action="${escape(localizedHub)}" data-quest-search>
          <input type="hidden" name="zone" value="">
          <div class="quest-search-field">
            <label for="quest-search-input">${escape(copy.search)}</label>
            ${brandIcon('search', { size: 22 })}
            <input id="quest-search-input" type="search" name="q" placeholder="${escape('Westfall, Mankrik, 155…')}" autocomplete="off" maxlength="120" enterkeyhint="search" aria-controls="quest-catalog-results">
            <button type="submit">${escape(search)}</button>
          </div>
        </form>
        <nav class="quest-hub-jumps" aria-label="${escape(browse)}">
          <a href="#browse">${escape(browse)}</a><a href="#chains">${escape(chains)}</a><a href="#guides">${escape(guides)}</a>
        </nav>
      </div>
    </header>
    <div class="quest-wrap quest-hub-layout">
      <section class="quest-browse" id="browse" aria-labelledby="quest-browse-title">
        <header class="quest-section-heading">
          <h2 id="quest-browse-title" tabindex="-1">${escape(browse)}</h2>
          <div class="quest-filters">
            <label>${escape(copy.filters)}
              <select name="edition" form="quest-search-form" aria-controls="quest-catalog-results">
                <option value="all">${escape(copy.all)}</option>
                ${editionList.map(edition => `<option value="${escape(edition.id)}">${escape(edition.title)}</option>`).join('')}
              </select>
            </label>
            <label>${escape(show)}
              <select name="type" form="quest-search-form" aria-controls="quest-catalog-results">
                <option value="all">${escape(everything)}</option><option value="quests">${escape(quests)}</option>
                <option value="chains">${escape(chains)}</option><option value="guides">${escape(guides)}</option>
              </select>
            </label>
            <label>${escape(availability.availability)}
              <select name="availability" form="quest-search-form" aria-controls="quest-catalog-results">
                ${questAvailabilityFilters.map(status => `<option value="${status}">${escape(availability[status])}</option>`).join('')}
              </select>
            </label>
          </div>
        </header>
        <div class="quest-results-toolbar">
          <span class="quest-results-status" role="status" data-quest-status>${escape(firstPageStatus)}</span>
          <a class="quest-reset" href="${escape(localizedHub)}" data-quest-reset hidden>${escape(clearFilters)}</a>
          ${pageNav}
        </div>
        <ul class="quest-results" data-quest-default>${renderFirstPage(locale, editionList, labels[locale])}</ul>
        <ul id="quest-catalog-results" class="quest-results" data-quest-results hidden></ul>
        ${pageNav}
        <button class="quest-more" type="button" data-quest-retry hidden>${escape(retry)}</button>
        <noscript><p><a href="${escape(localizePath('/atlas/', locale))}">${escape(howToBrowse)}</a></p></noscript>
      </section>
      <aside class="quest-sidebar" aria-label="${escape(guideTitle)}">
        <section id="chains" class="quest-feature" data-quest-editorial="chains" aria-label="${escape(chains)}">
          <div data-quest-editorial-card data-quest-editions="classic forever" data-quest-terms="65 132 135 141 142 155 166 Gryan Stoutmantle Wiley the Black Mathias Shaw Westfall Lakeshire Stormwind VanCleef">
            <div class="quest-feature-art"><img src="${defiasArt}" alt="" width="581" height="760" decoding="async"></div>
            <div class="quest-feature-body">
              <span class="quest-feature-type">${escape(chain)}</span>
              <h2 id="quest-chain-title"><a href="${chainPath(featuredEdition)}" lang="en">${featuredName}</a></h2>
              <p>${escape(chainDescription)}</p>
              <p class="quest-feature-facts">${escape(chainFacts)}</p>
              <div class="quest-feature-editions">${editions.map(edition => `<a href="${chainPath(edition)}" lang="en">${escape(edition.title)} <span aria-hidden="true">›</span></a>`).join('')}</div>
              <details class="quest-feature-steps">
                <summary>${escape(copy.steps)}</summary>
                <ol lang="en">${defaultChain.route.map(step => `<li><a href="${chainPath(featuredEdition)}#step-${step.number}">${escape(step.title)}</a></li>`).join('')}</ol>
              </details>
            </div>
          </div>
          ${renderAtlasChains(locale, copy.steps)}
        </section>
        <section id="guides" class="quest-guides" data-quest-editorial="guides" aria-labelledby="quest-guides-title">
          <h2 id="quest-guides-title">${escape(guideTitle)}</h2>
          <ul class="quest-guide-list">${questGuides.map(guide => `
            <li class="quest-guide-link" data-quest-editorial-card data-quest-terms="${escape(guide.terms)}" data-quest-editions="${guide.maps.map(map => map.edition).join(' ')}">
              <a href="${escape(localizePath(guide.path, locale))}"><strong lang="en">${escape(guide.name)}</strong>
                <small>${escape(copy[guide.key + 'Title'])}</small><span class="quest-result-arrow" aria-hidden="true">›</span></a>
            </li>`).join('')}</ul>
        </section>
      </aside>
    </div>
  </div>`;
}
