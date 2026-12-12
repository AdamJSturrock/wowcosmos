import { archivesPath } from '../src/archives-catalog.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath } from '../src/i18n.js';
import { atlasRootPath, toursPath } from '../src/library-paths.js';
import { searchCopy } from '../src/search-copy.js';
import { queryLimit } from '../src/site-search.js';

const copy = {
  en: { close: 'Close search', atlas: 'Interactive Atlas', tours: 'Audio Tours', archives: 'Azeroth Archives', all: 'View all results', matches: 'Quick matches', loading: 'Looking for matches…', noMatches: 'No quick matches. Try another search.', unavailable: 'Quick matches are unavailable. You can still search.' },
  fr: { close: 'Fermer la recherche', atlas: 'Atlas interactif', tours: 'Visites audio', archives: 'Archives d’Azeroth', all: 'Voir tous les résultats', matches: 'Résultats rapides', loading: 'Recherche de résultats…', noMatches: 'Aucun résultat rapide. Essayez une autre recherche.', unavailable: 'Les résultats rapides sont indisponibles. Vous pouvez toujours lancer la recherche.' },
  es: { close: 'Cerrar búsqueda', atlas: 'Atlas interactivo', tours: 'Rutas de audio', archives: 'Archivos de Azeroth', all: 'Ver todos los resultados', matches: 'Resultados rápidos', loading: 'Buscando resultados…', noMatches: 'No hay resultados rápidos. Prueba otra búsqueda.', unavailable: 'Los resultados rápidos no están disponibles. Aún puedes buscar.' },
  de: { close: 'Suche schließen', atlas: 'Interaktiver Atlas', tours: 'Audiotouren', archives: 'Archive von Azeroth', all: 'Alle Ergebnisse anzeigen', matches: 'Schnellergebnisse', loading: 'Suche läuft…', noMatches: 'Keine Schnellergebnisse. Versuche einen anderen Suchbegriff.', unavailable: 'Schnellergebnisse sind nicht verfügbar. Du kannst die Suche weiterhin starten.' },
  it: { close: 'Chiudi la ricerca', atlas: 'Atlante interattivo', tours: 'Tour audio', archives: 'Archivi di Azeroth', all: 'Mostra tutti i risultati', matches: 'Risultati rapidi', loading: 'Ricerca in corso…', noMatches: 'Nessun risultato rapido. Prova un’altra ricerca.', unavailable: 'I risultati rapidi non sono disponibili. Puoi comunque cercare.' },
};

const icons = {
  search: '<circle cx="8.75" cy="8.75" r="5.25"/><path d="m12.6 12.6 4 4"/>',
  close: '<path d="m5.5 5.5 9 9m0-9-9 9"/>',
  atlas: '<circle cx="10" cy="10" r="6.75"/><path d="m12.7 7.3-1.3 4.1-4.1 1.3 1.3-4.1Z"/>',
  tours: '<path d="M3.5 10.5v-1a6.5 6.5 0 1 1 13 0v1"/><rect x="3.5" y="10" width="3" height="5.5" rx="1"/><rect x="13.5" y="10" width="3" height="5.5" rx="1"/>',
  archives: '<path d="M10 6.2C8.7 4.8 7 4.5 3.5 5v9.5c3.5-.5 5.2-.2 6.5 1.2 1.3-1.4 3-1.7 6.5-1.2V5c-3.5-.5-5.2-.2-6.5 1.2Zm0 0v9.5"/>',
  arrow: '<path d="M4.5 10h10.25m-4-4 4 4-4 4"/>',
};

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

export function renderSearchDialog(locale = DEFAULT_LOCALE) {
  const messages = copy[locale] || copy[DEFAULT_LOCALE];
  const common = searchCopy(locale);
  const action = localizePath('/search/', locale);
  const featuredLinks = [[atlasRootPath, 'atlas'], [toursPath, 'tours'], [archivesPath, 'archives']];
  return `<dialog id="site-search-dialog" class="site-search-dialog" aria-labelledby="site-search-dialog-title" data-search-locale="${escape(locale)}" data-search-matches="${escape(messages.matches)}" data-search-loading="${escape(messages.loading)}" data-search-no-matches="${escape(messages.noMatches)}" data-search-unavailable="${escape(messages.unavailable)}">
    <div class="site-search-dialog-head">
      <h2 id="site-search-dialog-title">${escape(common.title)}</h2>
      <button class="site-search-dismiss" type="button" data-search-dismiss aria-label="${escape(messages.close)}">${icon('close')}</button>
    </div>
    <form id="site-search-quick-form" class="site-search-quick-form" action="${escape(action)}" method="get" role="search" aria-labelledby="site-search-dialog-title">
      ${icon('search')}
      <input name="q" type="search" required autofocus maxlength="${queryLimit}" enterkeyhint="search" autocomplete="off" inputmode="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="site-search-suggestions" aria-label="${escape(common.title)}" placeholder="${escape(common.placeholder)}">
      <button type="submit">${escape(common.search)}</button>
    </form>
    <div class="site-search-dialog-body">
      <p class="site-search-announcement" role="status" data-search-announcement></p>
      <p class="site-search-dialog-status" aria-hidden="true" data-search-status hidden></p>
      <div id="site-search-suggestions" class="site-search-suggestions" role="listbox" aria-label="${escape(messages.matches)}" hidden></div>
      <nav class="site-search-explore" data-search-explore aria-label="${escape(common.browse)}">
        <p>${escape(common.browse)}</p>
        <ul>${featuredLinks.map(([path, key]) => `<li><a href="${escape(localizePath(path, locale))}">${icon(key, 18)}<span>${escape(messages[key])}</span></a></li>`).join('')}</ul>
      </nav>
    </div>
    <div class="site-search-dialog-bottom" data-search-bottom hidden>
      <button type="submit" form="site-search-quick-form">${escape(messages.all)} ${icon('arrow', 18)}</button>
    </div>
  </dialog>`;
}
