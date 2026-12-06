import { atlasUrl } from './atlas-url.js';
import { escape } from './cartography.js';
import { getLocale, tr } from './i18n.js';
import { isMurlocMode, murlocize } from './murloc-mode.js';

const observatoryUi = {
  fr: {
    'Ulduar Observatory': 'Observatoire d’Ulduar',
    'Terrestrial Watchtower · Halls of Lightning': 'Tour de guet terrestre · Salles de Foudre',
    'Open full Ulduar hologram image in a new tab': 'Ouvrir l’hologramme d’Ulduar dans un nouvel onglet',
    'The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.': 'Les trois grands corps autour de la projection d’Azeroth ne sont pas identifiés. Leurs orbites sont inconnues.',
    'Unidentified bodies in the display': 'Corps non identifiés dans l’affichage',
    'Pale green body': 'Corps vert pâle',
    'Violet ringed body': 'Corps annelé violet',
    'Blue ringed body': 'Corps annelé bleu',
    'Open full celestial display image in a new tab': 'Ouvrir l’affichage céleste dans un nouvel onglet',
    'In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.': 'Dans cet affichage séparé, quatre grands globes et plusieurs corps plus petits flottent sous un champ de constellations. Leurs identités et leur lien avec Azeroth sont inconnus.',
    'Open Caverns of Time sky image': 'Ouvrir l’image du ciel des Grottes du temps',
    'The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.': 'Le ciel des Grottes du temps montre plusieurs corps, dont un muni d’anneaux. Leurs noms sont inconnus.',
    'Find Ulduar in The Storm Peaks': 'Trouver Ulduar aux Pics Foudroyés',
    'Terrestrial Watchtower': 'Tour de guet terrestre',
    'Blizzard’s dungeon guide': 'Guide des donjons de Blizzard',
  },
  es: {
    'Ulduar Observatory': 'Observatorio de Ulduar',
    'Terrestrial Watchtower · Halls of Lightning': 'Atalaya Terrestre · Cámaras de Relámpagos',
    'Open full Ulduar hologram image in a new tab': 'Abrir imagen completa del holograma de Ulduar en una nueva pestaña',
    'The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.': 'Los tres grandes cuerpos alrededor de la proyección de Azeroth no están identificados. Sus órbitas son desconocidas.',
    'Unidentified bodies in the display': 'Cuerpos no identificados en la exhibición',
    'Pale green body': 'Cuerpo verde pálido',
    'Violet ringed body': 'Cuerpo violeta con anillos',
    'Blue ringed body': 'Cuerpo azul con anillos',
    'Open full celestial display image in a new tab': 'Abrir imagen completa del cielo en una nueva pestaña',
    'In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.': 'En esta exhibición aparte, cuatro grandes globos y varios cuerpos menores flotan bajo un campo de constelaciones. Se desconocen sus identidades y relación con Azeroth.',
    'Open Caverns of Time sky image': 'Abrir imagen del cielo de las Cavernas del Tiempo',
    'The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.': 'El cielo de las Cavernas del Tiempo muestra varios cuerpos, incluido uno con anillos. Sus nombres son desconocidos.',
    'Find Ulduar in The Storm Peaks': 'Buscar Ulduar en Las Cumbres Tormentosas',
    'Terrestrial Watchtower': 'Atalaya Terrestre',
    'Blizzard’s dungeon guide': 'Guía de mazmorras de Blizzard',
  },
  de: {
    'Ulduar Observatory': 'Observatorium von Ulduar',
    'Terrestrial Watchtower · Halls of Lightning': 'Irdischer Wachturm · Hallen der Blitze',
    'Open full Ulduar hologram image in a new tab': 'Vollständiges Ulduar-Hologramm in neuem Tab öffnen',
    'The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.': 'Die drei großen Körper um Azeroths Projektion sind nicht identifiziert. Ihre Umlaufbahnen sind unbekannt.',
    'Unidentified bodies in the display': 'Unbekannte Körper in der Darstellung',
    'Pale green body': 'Blassgrüner Körper',
    'Violet ringed body': 'Violetter beringter Körper',
    'Blue ringed body': 'Blauer beringter Körper',
    'Open full celestial display image in a new tab': 'Vollständige Himmelsdarstellung in neuem Tab öffnen',
    'In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.': 'In dieser separaten Darstellung schweben vier große Kugeln und mehrere kleinere Körper unter einem Sternbildfeld. Ihre Identität und Beziehung zu Azeroth sind unbekannt.',
    'Open Caverns of Time sky image': 'Himmel der Höhlen der Zeit öffnen',
    'The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.': 'Der Himmel der Höhlen der Zeit zeigt mehrere Körper, darunter einen mit Ringen. Ihre Namen sind unbekannt.',
    'Find Ulduar in The Storm Peaks': 'Ulduar in den Sturmgipfeln finden',
    'Terrestrial Watchtower': 'Irdischer Wachturm',
    'Blizzard’s dungeon guide': 'Blizzards Dungeonkompendium',
  },
  it: {
    'Ulduar Observatory': 'Osservatorio di Ulduar',
    'Terrestrial Watchtower · Halls of Lightning': 'Torre di Guardia Terrestre · Sale del Fulmine',
    'Open full Ulduar hologram image in a new tab': 'Apri l’ologramma completo di Ulduar in una nuova scheda',
    'The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.': 'I tre grandi corpi attorno alla proiezione di Azeroth non sono identificati. Le loro orbite sono sconosciute.',
    'Unidentified bodies in the display': 'Corpi non identificati nella mostra',
    'Pale green body': 'Corpo verde pallido',
    'Violet ringed body': 'Corpo viola ad anelli',
    'Blue ringed body': 'Corpo blu ad anelli',
    'Open full celestial display image in a new tab': 'Apri l’immagine celeste completa in una nuova scheda',
    'In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.': 'In questa esposizione separata, quattro grandi globi e diversi corpi più piccoli fluttuano sotto un campo di costellazioni. Identità e legame con Azeroth sono sconosciuti.',
    'Open Caverns of Time sky image': 'Apri l’immagine del cielo delle Caverne del Tempo',
    'The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.': 'Il cielo delle Caverne del Tempo mostra diversi corpi, incluso uno con anelli. I loro nomi sono sconosciuti.',
    'Find Ulduar in The Storm Peaks': 'Trova Ulduar nelle Cime Tempestose',
    'Terrestrial Watchtower': 'Torre di Guardia Terrestre',
    'Blizzard’s dungeon guide': 'Guida alle spedizioni di Blizzard',
  },
};

function label(text, locale = getLocale()) {
  if (!text) return text;
  let resolved = text;
  if (locale && locale !== 'en') {
    const direct = tr(text, locale);
    resolved = direct !== text ? direct : (observatoryUi[locale]?.[text] || text);
  }
  return isMurlocMode() ? murlocize(resolved) : resolved;
}

export function renderUlduarObservatoryMarkup(locale = getLocale()) {
  const L = text => label(text, locale);
  const image = new URL('./ulduar-observatory.webp', import.meta.url).href;
  const celestialDisplay = new URL('./ulduar-celestial-display.webp', import.meta.url).href;
  const caverns = new URL('./caverns-of-time-sky.webp', import.meta.url).href;
  const stormPeaksRoute = '#retail/northrend/the-storm-peaks';

  return `<div class="location-lore-panel-inner location-lore-observatory">
    <p class="location-lore-observatory-kicker">${escape(L('Terrestrial Watchtower · Halls of Lightning'))}</p>
    <a class="worlds-observatory-image" href="${escape(image)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(L('Open full Ulduar hologram image in a new tab'))}">
      <img src="${escape(image)}" width="1100" height="500" loading="lazy" alt="Ulduar's glowing Azeroth projection with green, violet and blue bodies in the surrounding arches">
    </a>
    <p>${escape(L('The three large bodies around Azeroth’s projection are unidentified. Their orbits are unknown.'))}</p>
    <ul class="worlds-observatory-bodies" aria-label="${escape(L('Unidentified bodies in the display'))}">
      <li><span aria-hidden="true"></span>${escape(L('Pale green body'))}</li>
      <li><span aria-hidden="true"></span>${escape(L('Violet ringed body'))}</li>
      <li><span aria-hidden="true"></span>${escape(L('Blue ringed body'))}</li>
    </ul>
    <figure class="worlds-observatory-display">
      <a class="worlds-observatory-image" href="${escape(celestialDisplay)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(L('Open full celestial display image in a new tab'))}">
        <img src="${escape(celestialDisplay)}" width="1920" height="1080" loading="lazy" alt="Four large blue, orange, violet and pale globes float beneath constellations alongside smaller spheres">
      </a>
      <figcaption>${escape(L('In this separate display, four large globes and several smaller bodies hang beneath a field of constellations. Their identities and relationship to Azeroth are unknown.'))}</figcaption>
    </figure>
    <figure class="worlds-observatory-display">
      <a class="worlds-observatory-image" href="${escape(caverns)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(L('Open Caverns of Time sky image'))}">
        <img src="${escape(caverns)}" loading="lazy" alt="Purple and red celestial bodies and a large ringed body against a star field">
      </a>
      <figcaption>${escape(L('The Caverns of Time sky shows several bodies, including a ringed one. Their names are unknown.'))}</figcaption>
    </figure>
    <footer class="location-lore-observatory-footer">
      <a href="${escape(atlasUrl(stormPeaksRoute))}" data-atlas-route="${stormPeaksRoute}">${escape(L('Find Ulduar in The Storm Peaks'))}</a>
      <a href="https://warcraft.wiki.gg/wiki/Terrestrial_Watchtower" target="_blank" rel="noopener noreferrer">${escape(L('Terrestrial Watchtower'))} ↗</a>
      <a href="https://worldofwarcraft.blizzard.com/en-us/news/24165125/take-a-timewalk-through-turbulent-timeways" target="_blank" rel="noopener noreferrer">${escape(L('Blizzard’s dungeon guide'))} ↗</a>
    </footer>
  </div>`;
}
