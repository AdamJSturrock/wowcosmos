import { tr } from './i18n.js';

const kindDetails = {
  machinima: ['Machinima', 'film'],
  comic: ['Comic', 'scroll'],
  'motion-comic': ['Motion comic', 'film'],
  manga: ['Manga', 'scroll'],
  'official-short': ['Official short', 'film'],
  'audio-tour': ['Audio tour', 'headphones'],
  'adjacent-comic': ['Webcomic', 'scroll'],
  'fan-art': ['Fan art', 'palette'],
  'fan-music': ['Fan music', 'music'],
  documentary: ['Documentary', 'film'],
  adaptation: ['Screen adaptation', 'film'],
  'fan-comic': ['Fan comic', 'scroll'],
  'adjacent-webcomic': ['Webcomic', 'scroll'],
  'short-story': ['Short story', 'scroll'],
  'audio-drama': ['Audio drama', 'headphones'],
  soundtrack: ['Soundtrack', 'music'],
  film: ['Film', 'film'],
  'community-film': ['Documentary', 'film'],
  'adjacent-series': ['Web series', 'film'],
  podcast: ['Podcast', 'headphones'],
  event: ['Event', 'flag'],
  esports: ['Esports', 'trophy'],
  housing: ['Housing', 'temple'],
  cosplay: ['Cosplay', 'camera'],
  art: ['Artwork', 'palette'],
  game: ['Game', 'bolt'],
  'game-history': ['Game history', 'compass-needle'],
  tabletop: ['Tabletop', 'cube'],
  book: ['Book', 'scroll'],
  video: ['Video', 'film'],
  tour: ['Audio tour', 'headphones'],
};

const originLabels = {
  official: 'Official Warcraft',
  fan: 'Fan creation',
  community: 'Player history',
  adjacent: 'Related world',
  wowcosmos: 'WoWCosmos',
};

const texts = {
  'Azeroth Archives': ['Archives d’Azeroth', 'Archivos de Azeroth', 'Archive von Azeroth', 'Archivi di Azeroth'],
  'Follow Warcraft’s stories from the map to the page and screen. Explore official lore, fan films, and moments made by players.': [
    'Suivez les histoires de Warcraft de la carte à l’écran et sur le papier. Explorez le récit officiel, les films des fans et les moments marquants des joueurs.',
    'Sigue las historias de Warcraft desde el mapa hasta la página y la pantalla. Explora el relato oficial, las películas de fans y los momentos creados por jugadores.',
    'Folge den Geschichten von Warcraft von der Karte bis zur Buchseite und zum Bildschirm. Entdecke offizielle Erzählungen, Fanfilme und Erlebnisse der Spielerschaft.',
    'Segui le storie di Warcraft dalla mappa alla pagina e allo schermo. Esplora la storia ufficiale, i film dei fan e i momenti creati dai giocatori.',
  ],
  'Explore exhibits': ['Découvrir les expositions', 'Explorar exposiciones', 'Ausstellungen erkunden', 'Esplora le mostre'],
  'Featured exhibits': ['Expositions à la une', 'Exposiciones destacadas', 'Ausgewählte Ausstellungen', 'Mostre in evidenza'],
  'Browse the Archives': ['Parcourir les archives', 'Explorar los archivos', 'Archive durchsuchen', 'Sfoglia gli archivi'],
  'Search the Archives': ['Rechercher dans les archives', 'Buscar en los archivos', 'In den Archiven suchen', 'Cerca negli archivi'],
  'Title, creator, or place': ['Titre, artiste ou lieu', 'Título, autor o lugar', 'Titel, Urheber oder Ort', 'Titolo, autore o luogo'],
  'Collections': ['Collections', 'Colecciones', 'Sammlungen', 'Collezioni'],
  'Suggest a work': ['Proposer une œuvre', 'Sugerir una obra', 'Ein Werk vorschlagen', 'Suggerisci un’opera'],
  'Community directory': ['Annuaire communautaire', 'Directorio de la comunidad', 'Community-Verzeichnis', 'Elenco della community'],
  'Creator profile': ['Profil de l’artiste', 'Perfil del autor', 'Profil des Urhebers', 'Profilo dell’autore'],
  'Issue navigation': ['Navigation par numéro', 'Navegación por número', 'Ausgabennavigation', 'Navigazione per numero'],
  'Previous issue': ['Numéro précédent', 'Número anterior', 'Vorherige Ausgabe', 'Numero precedente'],
  'Next issue': ['Numéro suivant', 'Número siguiente', 'Nächste Ausgabe', 'Numero successivo'],
  'Machinima': ['Machinima', 'Machinima', 'Machinima', 'Machinima'],
  'Comics & Manga': ['BD et mangas', 'Cómics y manga', 'Comics und Manga', 'Fumetti e manga'],
  'Stories & Cinematics': ['Récits et cinématiques', 'Historias y cinemáticas', 'Geschichten und Filmsequenzen', 'Storie e filmati'],
  'Audio & Music': ['Audio et musique', 'Audio y música', 'Audio und Musik', 'Audio e musica'],
  'Player Culture': ['Culture des joueurs', 'Cultura de los jugadores', 'Spielerkultur', 'Cultura dei giocatori'],
  'Beyond World of Warcraft': ['Au-delà de World of Warcraft', 'Más allá de World of Warcraft', 'Jenseits von World of Warcraft', 'Oltre World of Warcraft'],
  'Official short': ['Court métrage officiel', 'Corto oficial', 'Offizieller Kurzfilm', 'Cortometraggio ufficiale'],
  'Fan art': ['Art des fans', 'Arte de fans', 'Fankunst', 'Arte dei fan'],
  'Fan music': ['Musique des fans', 'Música de fans', 'Fanmusik', 'Musica dei fan'],
  'Screen adaptation': ['Adaptation à l’écran', 'Adaptación audiovisual', 'Verfilmung', 'Adattamento per lo schermo'],
  'Browse the Gallery': ['Parcourir la galerie', 'Explorar la galería', 'Zur Galerie', 'Sfoglia la galleria'],
  'Format': ['Format', 'Formato', 'Format', 'Formato'],
  'Type': ['Type', 'Tipo', 'Art', 'Tipo'],
  'All formats': ['Tous les formats', 'Todos los formatos', 'Alle Formate', 'Tutti i formati'],
  'All types': ['Tous les types', 'Todos los tipos', 'Alle Arten', 'Tutti i tipi'],
  'Clear filters': ['Effacer les filtres', 'Borrar filtros', 'Filter zurücksetzen', 'Cancella filtri'],
  '{count} result': ['{count} résultat', '{count} resultado', '{count} Ergebnis', '{count} risultato'],
  '{count} results': ['{count} résultats', '{count} resultados', '{count} Ergebnisse', '{count} risultati'],
  'No works match these filters.': ['Aucune œuvre ne correspond à ces filtres.', 'Ninguna obra coincide con estos filtros.', 'Keine Werke entsprechen diesen Filtern.', 'Nessuna opera corrisponde a questi filtri.'],
  'Breadcrumb': ['Fil d’Ariane', 'Ruta de navegación', 'Navigationspfad', 'Percorso di navigazione'],
  'Explore another exhibit': ['Découvrir une autre exposition', 'Explorar otra exposición', 'Eine weitere Ausstellung erkunden', 'Esplora un’altra mostra'],
  'Continue the exhibit': ['Poursuivre l’exposition', 'Continuar la exposición', 'Zurück zur Ausstellung', 'Continua la mostra'],
  'Related works': ['Œuvres associées', 'Obras relacionadas', 'Verwandte Werke', 'Opere correlate'],
  'On the map': ['Sur la carte', 'En el mapa', 'Auf der Karte', 'Sulla mappa'],
  'Appears in this work': ['Apparaît dans cette œuvre', 'Aparece en esta obra', 'Kommt in diesem Werk vor', 'Compare in quest’opera'],
  'Discussed in this work': ['Abordé dans cette œuvre', 'Se trata en esta obra', 'Wird in diesem Werk besprochen', 'Trattato in quest’opera'],
  'Referenced in this work': ['Mentionné dans cette œuvre', 'Se menciona en esta obra', 'Wird in diesem Werk erwähnt', 'Citato in quest’opera'],
  'Related location': ['Lieu associé', 'Lugar relacionado', 'Verwandter Ort', 'Luogo correlato'],
  'Watch at source': ['Voir sur le site d’origine', 'Ver en el sitio original', 'An der Quelle ansehen', 'Guarda sul sito originale'],
  'Read at source': ['Lire sur le site d’origine', 'Leer en el sitio original', 'An der Quelle lesen', 'Leggi sul sito originale'],
  'Listen at source': ['Écouter sur le site d’origine', 'Escuchar en el sitio original', 'An der Quelle anhören', 'Ascolta sul sito originale'],
  'Find a copy': ['Trouver un exemplaire', 'Encontrar un ejemplar', 'Exemplar finden', 'Trova una copia'],
  'View details': ['Voir les détails', 'Ver detalles', 'Details ansehen', 'Vedi i dettagli'],
  'Visit': ['Visiter', 'Visitar', 'Besuchen', 'Visita'],
  'Play video': ['Lire la vidéo', 'Reproducir vídeo', 'Video abspielen', 'Riproduci il video'],
  'Series': ['Série', 'Serie', 'Reihe', 'Serie'],
  'Issue': ['Numéro', 'Número', 'Ausgabe', 'Numero'],
  'Credit': ['Crédit', 'Créditos', 'Urheber', 'Crediti'],
  'Release year': ['Année de parution', 'Año de publicación', 'Erscheinungsjahr', 'Anno di uscita'],
  'Language': ['Langue', 'Idioma', 'Sprache', 'Lingua'],
  'Official Warcraft': ['Warcraft officiel', 'Warcraft oficial', 'Offizielles Warcraft', 'Warcraft ufficiale'],
  'Fan creation': ['Création de fans', 'Creación de fans', 'Fanwerk', 'Creazione dei fan'],
  'Player history': ['Histoire des joueurs', 'Historia de jugadores', 'Spielergeschichte', 'Storia dei giocatori'],
  'Related world': ['Univers associé', 'Mundo relacionado', 'Verwandte Welt', 'Mondo correlato'],
  'Comic': ['Bande dessinée', 'Cómic', 'Comic', 'Fumetto'],
  'Motion comic': ['Bande dessinée animée', 'Cómic animado', 'Animierter Comic', 'Fumetto animato'],
  'Fan comic': ['Bande dessinée de fans', 'Cómic de fans', 'Fancomic', 'Fumetto dei fan'],
  'Short story': ['Nouvelle', 'Relato corto', 'Kurzgeschichte', 'Racconto breve'],
  'Audio drama': ['Fiction audio', 'Ficción sonora', 'Hörspiel', 'Audiodramma'],
  'Soundtrack': ['Bande originale', 'Banda sonora', 'Soundtrack', 'Colonna sonora'],
  'Film': ['Film', 'Película', 'Film', 'Film'],
  'Documentary': ['Documentaire', 'Documental', 'Dokumentation', 'Documentario'],
  'Web series': ['Série web', 'Serie web', 'Webserie', 'Serie web'],
  'Event': ['Événement', 'Evento', 'Veranstaltung', 'Evento'],
  'Housing': ['Logement', 'Vivienda', 'Behausungen', 'Alloggiamento'],
  'Artwork': ['Œuvre graphique', 'Obra gráfica', 'Kunstwerk', 'Opera grafica'],
  'Game': ['Jeu', 'Juego', 'Spiel', 'Gioco'],
  'Game history': ['Histoire du jeu', 'Historia del juego', 'Spielgeschichte', 'Storia del gioco'],
  'Tabletop': ['Jeu de table', 'Juego de mesa', 'Brettspiel', 'Gioco da tavolo'],
  'Book': ['Livre', 'Libro', 'Buch', 'Libro'],
  'Video': ['Vidéo', 'Vídeo', 'Video', 'Video'],
  'Audio tour': ['Visite audio', 'Visita con audio', 'Audiotour', 'Tour audio'],
};

const localeColumns = { fr: 0, es: 1, de: 2, it: 3 };

export function archiveText(text, locale) {
  return texts[text]?.[localeColumns[locale]] ?? tr(text, locale);
}

export function kindLabel(kind, locale) {
  return archiveText(kindDetails[kind]?.[0] ?? String(kind || '').replaceAll('-', ' '), locale);
}

export function archiveKindIcon(kind) {
  return kindDetails[kind]?.[1] ?? 'scroll';
}

export function originLabel(origin, locale) {
  return archiveText(originLabels[origin] ?? String(origin || '').replaceAll('-', ' '), locale);
}
