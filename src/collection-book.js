import { getLocale, tr } from './i18n.js';
import { achLabel, resetSaveFailureNotice, unsavedProgressNotice } from './achievements-i18n.js';
import { fallenVessels, sightingDifficulties } from './celestial-sightings-data.js';

const shipHuntLogoUrl = new URL('./ship-hunt-logo.webp', import.meta.url).href;

export function isFallenVesselsUnlocked(foundIds, entries) {
  if (!Array.isArray(entries) || entries.length === 0) return false;
  const knownIds = new Set(entries.map(entry => entry.id));
  const collected = new Set((foundIds || []).filter(id => knownIds.has(id)));
  return collected.size === entries.length;
}

const collectionUi = {
  fr: {
    'Draenei Ship Hunt': 'Chasse aux vaisseaux draeneï',
    'Draenei Ship Hunt rules': 'Règles de la Chasse aux vaisseaux draeneï',
    'Close Draenei Ship Hunt': 'Fermer la Chasse aux vaisseaux draeneï',
    'Hunt rules': 'Règles de la chasse',
    'Close collections': 'Fermer les collections',
    'Can you find them all?': 'Pouvez-vous tous les trouver ?',
    'Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.': 'Résolvez les indices et explorez les mondes qu’ils désignent. Les vaisseaux retrouvés se rassemblent près d’Azeroth.',
    Sightings: 'Observations',
    'Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while nine fixed vessels hold their canonical posts: Uluu, The Vindicaar, Micronax, Aurobos, The Fel Hammer, and the four wings of Tempest Keep.': 'Cherchez dans Burning Crusade ou toute extension ultérieure. Huit vaisseaux se cachent dans le cosmos (3 Faciles, 2 Moyens, 3 Difficiles), tandis que neuf vaisseaux fixes gardent leur emplacement canonique : Uluu, le Vindicaar, Micronax, Aurobos, le Marteau gangrené et les quatre ailes du donjon de la Tempête.',
    'Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.': 'Sélectionnez une silhouette pour obtenir un indice. Explorez son monde, sa lune, sa comète ou son royaume lointain pour découvrir l’observation.',
    Easy: 'Facile',
    Medium: 'Moyen',
    Hard: 'Difficile',
    'Special · Fixed': 'Spécial · Fixe',
    'Major world': 'Monde majeur',
    'Plane, rift, moon or Pantheon': 'Plan, faille, lune ou Panthéon',
    'Distant world, comet or invasion point': 'Monde lointain, comète ou point d’invasion',
    'Fixed location': 'Emplacement fixe',
    'Achievement unlocked': 'Haut fait débloqué',
    Achievements: 'Hauts faits',
    'Keeper of the Starways': 'Gardien des routes stellaires',
    'Collection sightings': 'Observations de collection',
    'Show next clue': 'Indice suivant',
    'Read about Hearthstone’s starships': 'Découvrir les vaisseaux de Hearthstone',
    'Discovery sound': 'Son de découverte',
    Sound: 'Son',
    'Restart hunt': 'Recommencer',
    'Undo restart': 'Annuler',
    'Continue the hunt': 'Continuer la chasse',
    'Confirm restart': 'Confirmer la réinitialisation',
    'Start from zero with the same hiding places?': 'Repartir de zéro avec les mêmes cachettes ?',
    'Keep progress': 'Garder la progression',
    'Sighting recorded': 'Observation enregistrée',
    'Dismiss discovery': 'Fermer la notification',
    'Undiscovered sighting': 'Observation non découverte',
    Clues: 'Indices',
    'Select a silhouette for a clue.': 'Sélectionnez une silhouette pour obtenir un indice.',
    'Sound on': 'Son activé',
    'Sound off': 'Son coupé',
    'Keeper of the Starways. All sightings recorded.': 'Gardien des routes stellaires. Toutes les observations sont enregistrées.',
    'Hunt restarted. No sightings recorded.': 'Chasse réinitialisée. Aucune observation enregistrée.',
    'Previous sightings restored.': 'Observations précédentes restaurées.',
    'Purpose': 'Fonction',
    'Key figures & bosses': 'Figures clés et boss',
    'Explore': 'Explorer',
    'Warcraft Wiki': 'Warcraft Wiki',
    'Wowhead': 'Wowhead',
    'Fallen Vessels of the Light': 'Vaisseaux déchus de la Lumière',
    'Crashed Dimensional Ships · Codex Reward': 'Vaisseaux dimensionnels écrasés · Récompense du codex',
    'Archive locked': 'Archive verrouillée',
    'Discover all sightings in the hunt to unlock the archived records of the three fallen Draenei vessels: The Genedar, The Xenedar, and The Exodar.': 'Découvrez toutes les observations de la chasse pour débloquer les archives des trois vaisseaux draeneï écrasés : le Genedar, le Xenedar et l’Exodar.',
    'The Genedar (Oshu’gun)': 'Le Genedar (Oshu’gun)',
    'Planetary Evacuation Vessel': 'Vaisseau d’évacuation planétaire',
    'Nagrand · Outland': 'Nagrand · Outreterre',
    'Visit Nagrand': 'Visiter Nagrand',
    'Carried Prophet Velen and the fleeing draenei from Argus across the cosmos before crashing in Nagrand, where the darkened naaru K’ure drew ancestral orc spirits to the “Mountain of Spirits.”': 'Transporta le prophète Velen et les Draeneï en fuite depuis Argus à travers le cosmos avant de s’écraser en Nagrand, où le naaru assombri K’ure attira les esprits ancestraux orcs vers la « Montagne des Esprits ».',
    'The Xenedar': 'Le Xenedar',
    'Army of the Light Flagship': 'Vaisseau amiral de l’Armée de la Lumière',
    'Krokuun · Argus': 'Krokuun · Argus',
    'Visit Krokuun': 'Visiter Krokuun',
    'Flagship of High Exarch Turalyon, Alleria Windrunner, and the Army of the Light, brought down over Krokuun by Burning Legion artillery during the final assault on Argus.': 'Vaisseau amiral du grand exarque Turalyon, d’Alleria Coursevent et de l’Armée de la Lumière, abattu au-dessus de Krokuun par l’artillerie de la Légion ardente lors de l’assaut final sur Argus.',
    'The Exodar': 'L’Exodar',
    'Tempest Keep Wing (Living Quarters)': 'Aile du donjon de la Tempête (quartiers d’habitation)',
    'Azuremyst Isle · Kalimdor': 'Île de Brume-Azur · Kalimdor',
    'Visit Azuremyst Isle': 'Visiter l’île de Brume-Azur',
    'Detached satellite wing of Tempest Keep seized by Prophet Velen and the draenei to escape Kael’thas’s blood elves, crashing onto Azuremyst Isle with its crystalline districts of Trade, the Light, Shamanism, and a demon museum.': 'Aile satellite détachée du donjon de la Tempête dont s’emparèrent le prophète Velen et les Draeneï pour échapper aux elfes de sang de Kael’thas, avant de s’écraser sur l’île de Brume-Azur avec ses quartiers cristallins du Commerce, de la Lumière, du Chamanisme et son musée démoniaque.',
    kicker: total => `Chasse aux vaisseaux draeneï · ${total} vaisseaux`,
    countLabel: (n, total) => `Collections, ${n} sur ${total} enregistrées`,
    clueFor: (n, tier) => tier ? `Afficher l’indice de l’observation ${n} (${tier})` : `Afficher l’indice de l’observation ${n}`,
    openIn: name => `Ouvrir ${name} dans la Chasse aux vaisseaux draeneï`,
    recorded: (name, n, total) => `${name} enregistré. ${n} sur ${total} observations trouvées.`,
  },
  es: {
    'Draenei Ship Hunt': 'Caza de naves draenei',
    'Draenei Ship Hunt rules': 'Reglas de la Caza de naves draenei',
    'Close Draenei Ship Hunt': 'Cerrar Caza de naves draenei',
    'Hunt rules': 'Reglas de la caza',
    'Close collections': 'Cerrar colecciones',
    'Can you find them all?': '¿Puedes encontrarlos todos?',
    'Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.': 'Resuelve las pistas y explora los mundos que señalan. Las naves recuperadas se reúnen junto a Azeroth.',
    Sightings: 'Avistamientos',
    'Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while nine fixed vessels hold their canonical posts: Uluu, The Vindicaar, Micronax, Aurobos, The Fel Hammer, and the four wings of Tempest Keep.': 'Busca en The Burning Crusade o cualquier expansión posterior. Ocho naves se esconden por el cosmos (3 Fáciles, 2 Medias, 3 Difíciles), mientras que nueve naves fijas permanecen en sus puestos canónicos: Uluu, el Vindicaar, Micronax, Aurobos, el Martillo Vil y las cuatro alas del Castillo de la Tempestad.',
    'Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.': 'Selecciona cualquier silueta para obtener una pista. Explora su mundo, luna, cometa o reino lejano para descubrir el avistamiento.',
    Easy: 'Fácil',
    Medium: 'Medio',
    Hard: 'Difícil',
    'Special · Fixed': 'Especial · Fijo',
    'Major world': 'Mundo principal',
    'Plane, rift, moon or Pantheon': 'Plano, falla, luna o Panteón',
    'Distant world, comet or invasion point': 'Mundo lejano, cometa o punto de invasión',
    'Fixed location': 'Ubicación fija',
    'Achievement unlocked': 'Logro desbloqueado',
    Achievements: 'Logros',
    'Keeper of the Starways': 'Guardián de las rutas estelares',
    'Collection sightings': 'Avistamientos de la colección',
    'Show next clue': 'Siguiente pista',
    'Read about Hearthstone’s starships': 'Leer sobre las naves de Hearthstone',
    'Discovery sound': 'Sonido de descubrimiento',
    Sound: 'Sonido',
    'Restart hunt': 'Reiniciar caza',
    'Undo restart': 'Deshacer reinicio',
    'Continue the hunt': 'Seguir buscando',
    'Confirm restart': 'Confirmar reinicio',
    'Start from zero with the same hiding places?': '¿Empezar de cero con los mismos escondites?',
    'Keep progress': 'Mantener progreso',
    'Sighting recorded': 'Avistamiento registrado',
    'Dismiss discovery': 'Descartar aviso',
    'Undiscovered sighting': 'Avistamiento por descubrir',
    Clues: 'Pistas',
    'Select a silhouette for a clue.': 'Selecciona una silueta para obtener una pista.',
    'Sound on': 'Sonido activado',
    'Sound off': 'Sonido silenciado',
    'Keeper of the Starways. All sightings recorded.': 'Guardián de las rutas estelares. Todos los avistamientos registrados.',
    'Hunt restarted. No sightings recorded.': 'Caza reiniciada. Ningún avistamiento registrado.',
    'Previous sightings restored.': 'Avistamientos anteriores restaurados.',
    'Purpose': 'Función',
    'Key figures & bosses': 'Figuras clave y jefes',
    'Explore': 'Explorar',
    'Warcraft Wiki': 'Warcraft Wiki',
    'Wowhead': 'Wowhead',
    'Fallen Vessels of the Light': 'Naves caídas de la Luz',
    'Crashed Dimensional Ships · Codex Reward': 'Naves dimensionales estrelladas · Recompensa del códice',
    'Archive locked': 'Archivo bloqueado',
    'Discover all sightings in the hunt to unlock the archived records of the three fallen Draenei vessels: The Genedar, The Xenedar, and The Exodar.': 'Descubre todos los avistamientos de la caza para desbloquear los registros archivados de las tres naves draenei caídas: El Genedar, El Xenedar y El Exodar.',
    'The Genedar (Oshu’gun)': 'El Genedar (Oshu’gun)',
    'Planetary Evacuation Vessel': 'Nave de evacuación planetaria',
    'Nagrand · Outland': 'Nagrand · Terrallende',
    'Visit Nagrand': 'Visitar Nagrand',
    'Carried Prophet Velen and the fleeing draenei from Argus across the cosmos before crashing in Nagrand, where the darkened naaru K’ure drew ancestral orc spirits to the “Mountain of Spirits.”': 'Transportó al profeta Velen y a los draenei que huían de Argus por el cosmos antes de estrellarse en Nagrand, donde el naaru oscurecido K’ure atrajo a los espíritus ancestrales orcos hacia la «Montaña de los Espíritus».',
    'The Xenedar': 'El Xenedar',
    'Army of the Light Flagship': 'Nave insignia del Ejército de la Luz',
    'Krokuun · Argus': 'Krokuun · Argus',
    'Visit Krokuun': 'Visitar Krokuun',
    'Flagship of High Exarch Turalyon, Alleria Windrunner, and the Army of the Light, brought down over Krokuun by Burning Legion artillery during the final assault on Argus.': 'Nave insignia del alto exarca Turalyon, Alleria Brisaveloz y el Ejército de la Luz, derribada sobre Krokuun por la artillería de la Legión Ardiente durante el asalto final a Argus.',
    'The Exodar': 'El Exodar',
    'Tempest Keep Wing (Living Quarters)': 'Ala del Castillo de la Tempestad (dependencias)',
    'Azuremyst Isle · Kalimdor': 'Isla Bruma Azur · Kalimdor',
    'Visit Azuremyst Isle': 'Visitar Isla Bruma Azur',
    'Detached satellite wing of Tempest Keep seized by Prophet Velen and the draenei to escape Kael’thas’s blood elves, crashing onto Azuremyst Isle with its crystalline districts of Trade, the Light, Shamanism, and a demon museum.': 'Ala satélite desprendida del Castillo de la Tempestad que tomaron el profeta Velen y los draenei para escapar de los elfos de sangre de Kael’thas, estrellándose en la Isla Bruma Azur con sus distritos cristalinos de Comercio, la Luz, el Chamanismo y un museo de demonios.',
    kicker: total => `Caza de naves draenei · ${total} naves`,
    countLabel: (n, total) => `Colecciones, ${n} de ${total} registrados`,
    clueFor: (n, tier) => tier ? `Mostrar pista del avistamiento ${n} (${tier})` : `Mostrar pista del avistamiento ${n}`,
    openIn: name => `Abrir ${name} en Caza de naves draenei`,
    recorded: (name, n, total) => `${name} registrado. ${n} de ${total} avistamientos encontrados.`,
  },
  de: {
    'Draenei Ship Hunt': 'Draenei-Schiffsjagd',
    'Draenei Ship Hunt rules': 'Regeln der Draenei-Schiffsjagd',
    'Close Draenei Ship Hunt': 'Draenei-Schiffsjagd schließen',
    'Hunt rules': 'Jagdregeln',
    'Close collections': 'Sammlungen schließen',
    'Can you find them all?': 'Kannst du alle finden?',
    'Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.': 'Löse Hinweise und erkunde die Welten, auf die sie deuten. Gefundene Schiffe versammeln sich neben Azeroth.',
    Sightings: 'Sichtungen',
    'Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while nine fixed vessels hold their canonical posts: Uluu, The Vindicaar, Micronax, Aurobos, The Fel Hammer, and the four wings of Tempest Keep.': 'Suche in The Burning Crusade oder einer späteren Erweiterung. Acht Raumschiffe verstecken sich im Kosmos (3 Leicht, 2 Mittel, 3 Schwer), während neun feste Schiffe an ihren kanonischen Orten verweilen: Uluu, die Vindikaar, Micronax, die Aurobos, die Teufelshammer und die vier Flügel der Festung der Stürme.',
    'Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.': 'Wähle eine Silhouette für einen Hinweis. Erkunde ihre Welt, ihren Mond, Kometen oder ein fernes Reich.',
    Easy: 'Leicht',
    Medium: 'Mittel',
    Hard: 'Schwer',
    'Special · Fixed': 'Spezial · Fest',
    'Major world': 'Hauptwelt',
    'Plane, rift, moon or Pantheon': 'Ebene, Riss, Mond oder Pantheon',
    'Distant world, comet or invasion point': 'Ferne Welt, Komet oder Invasionspunkt',
    'Fixed location': 'Fester Ort',
    'Achievement unlocked': 'Erfolg freigeschaltet',
    Achievements: 'Erfolge',
    'Keeper of the Starways': 'Hüter der Sternenpfade',
    'Collection sightings': 'Sammlungssichtungen',
    'Show next clue': 'Nächster Hinweis',
    'Read about Hearthstone’s starships': 'Über Hearthstones Raumschiffe lesen',
    'Discovery sound': 'Entdeckungsklang',
    Sound: 'Ton',
    'Restart hunt': 'Jagd neu starten',
    'Undo restart': 'Rückgängig',
    'Continue the hunt': 'Jagd fortsetzen',
    'Confirm restart': 'Neustart bestätigen',
    'Start from zero with the same hiding places?': 'Mit denselben Verstecken von vorn beginnen?',
    'Keep progress': 'Fortschritt behalten',
    'Sighting recorded': 'Sichtung aufgezeichnet',
    'Dismiss discovery': 'Hinweis schließen',
    'Undiscovered sighting': 'Unentdeckte Sichtung',
    Clues: 'Hinweise',
    'Select a silhouette for a clue.': 'Wähle eine Silhouette für einen Hinweis.',
    'Sound on': 'Ton an',
    'Sound off': 'Ton aus',
    'Keeper of the Starways. All sightings recorded.': 'Hüter der Sternenpfade. Alle Sichtungen aufgezeichnet.',
    'Hunt restarted. No sightings recorded.': 'Jagd neu gestartet. Keine Sichtungen aufgezeichnet.',
    'Previous sightings restored.': 'Vorherige Sichtungen wiederhergestellt.',
    'Purpose': 'Aufgabe',
    'Key figures & bosses': 'Schlüsselfiguren & Bosse',
    'Explore': 'Erkunden',
    'Warcraft Wiki': 'Warcraft Wiki',
    'Wowhead': 'Wowhead',
    'Fallen Vessels of the Light': 'Gefallene Schiffe des Lichts',
    'Crashed Dimensional Ships · Codex Reward': 'Abgestürzte Dimensionsschiffe · Kodex-Belohnung',
    'Archive locked': 'Archiv gesperrt',
    'Discover all sightings in the hunt to unlock the archived records of the three fallen Draenei vessels: The Genedar, The Xenedar, and The Exodar.': 'Entdecke alle Sichtungen der Jagd, um die archivierten Aufzeichnungen der drei abgestürzten Draenei-Schiffe freizuschalten: Die Genedar, die Xenedar und die Exodar.',
    'The Genedar (Oshu’gun)': 'Die Genedar (Oshu’gun)',
    'Planetary Evacuation Vessel': 'Planetares Evakuierungsschiff',
    'Nagrand · Outland': 'Nagrand · Scherbenwelt',
    'Visit Nagrand': 'Nagrand besuchen',
    'Carried Prophet Velen and the fleeing draenei from Argus across the cosmos before crashing in Nagrand, where the darkened naaru K’ure drew ancestral orc spirits to the “Mountain of Spirits.”': 'Trug den Propheten Velen und die fliehenden Draenei von Argus durch den Kosmos, bevor es in Nagrand abstürzte, wo der verdunkelte Naaru K’ure die Ahnengeister der Orcs zum „Berg der Geister“ zog.',
    'The Xenedar': 'Die Xenedar',
    'Army of the Light Flagship': 'Flaggschiff der Armee des Lichts',
    'Krokuun · Argus': 'Krokuun · Argus',
    'Visit Krokuun': 'Krokuun besuchen',
    'Flagship of High Exarch Turalyon, Alleria Windrunner, and the Army of the Light, brought down over Krokuun by Burning Legion artillery during the final assault on Argus.': 'Flaggschiff von Hochexarch Turalyon, Alleria Windläufer und der Armee des Lichts, das beim finalen Angriff auf Argus über Krokuun vom Geschützfeuer der Brennenden Legion abgeschossen wurde.',
    'The Exodar': 'Die Exodar',
    'Tempest Keep Wing (Living Quarters)': 'Flügel der Festung der Stürme (Wohnquartiere)',
    'Azuremyst Isle · Kalimdor': 'Azurmythosinsel · Kalimdor',
    'Visit Azuremyst Isle': 'Azurmythosinsel besuchen',
    'Detached satellite wing of Tempest Keep seized by Prophet Velen and the draenei to escape Kael’thas’s blood elves, crashing onto Azuremyst Isle with its crystalline districts of Trade, the Light, Shamanism, and a demon museum.': 'Abgetrennter Satellitenflügel der Festung der Stürme, den Prophet Velen und die Draenei kaperten, um Kael’thas’ Blutelfen zu entkommen, und der auf der Azurmythosinsel mit seinen Kristallvierteln für Handel, Licht, Schamanismus und einem Dämonenmuseum abstürzte.',
    kicker: total => `Draenei-Schiffsjagd · ${total} Raumschiffe`,
    countLabel: (n, total) => `Sammlungen, ${n} von ${total} aufgezeichnet`,
    clueFor: (n, tier) => tier ? `Hinweis für Sichtung ${n} anzeigen (${tier})` : `Hinweis für Sichtung ${n} anzeigen`,
    openIn: name => `${name} in der Draenei-Schiffsjagd öffnen`,
    recorded: (name, n, total) => `${name} aufgezeichnet. ${n} von ${total} Sichtungen gefunden.`,
  },
  it: {
    'Draenei Ship Hunt': 'Caccia alle navi draenei',
    'Draenei Ship Hunt rules': 'Regole della Caccia alle navi draenei',
    'Close Draenei Ship Hunt': 'Chiudi Caccia alle navi draenei',
    'Hunt rules': 'Regole della caccia',
    'Close collections': 'Chiudi collezioni',
    'Can you find them all?': 'Riesci a trovarle tutte?',
    'Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.': 'Risolvi gli indizi ed esplora i mondi indicati. Le navi recuperate si radunano accanto ad Azeroth.',
    Sightings: 'Avistamenti',
    'Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while nine fixed vessels hold their canonical posts: Uluu, The Vindicaar, Micronax, Aurobos, The Fel Hammer, and the four wings of Tempest Keep.': 'Cerca in The Burning Crusade o in qualsiasi espansione successiva. Otto astronavi si nascondono nel cosmo (3 Facili, 2 Medie, 3 Difficili), mentre nove vascelli fissi presidiano i loro luoghi canonici: Uluu, la Vindicaar, Micronax, Aurobos, la Vilmartello e le quattro ali di Forte Tempesta.',
    'Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.': 'Seleziona una sagoma per un indizio. Esplora il suo mondo, luna, cometa o reame lontano per scoprire l’avvistamento.',
    Easy: 'Facile',
    Medium: 'Medio',
    Hard: 'Difficile',
    'Special · Fixed': 'Speciale · Fisso',
    'Major world': 'Mondo principale',
    'Plane, rift, moon or Pantheon': 'Piano, fenditura, luna o Pantheon',
    'Distant world, comet or invasion point': 'Mondo lontano, cometa o punto d’invasione',
    'Fixed location': 'Posizione fissa',
    'Achievement unlocked': 'Impresa sbloccata',
    Achievements: 'Imprese',
    'Keeper of the Starways': 'Custode delle Vie Stellari',
    'Collection sightings': 'Avvistamenti della collezione',
    'Show next clue': 'Prossimo indizio',
    'Read about Hearthstone’s starships': 'Scopri le astronavi di Hearthstone',
    'Discovery sound': 'Suono di scoperta',
    Sound: 'Audio',
    'Restart hunt': 'Ricomincia caccia',
    'Undo restart': 'Annulla',
    'Continue the hunt': 'Continua la caccia',
    'Confirm restart': 'Conferma riavvio',
    'Start from zero with the same hiding places?': 'Ricominciare da zero con gli stessi nascondigli?',
    'Keep progress': 'Mantieni progressi',
    'Sighting recorded': 'Avvistamento registrato',
    'Dismiss discovery': 'Chiudi avviso',
    'Undiscovered sighting': 'Avvistamento non scoperto',
    Clues: 'Indizi',
    'Select a silhouette for a clue.': 'Seleziona una sagoma per un indizio.',
    'Sound on': 'Audio attivo',
    'Sound off': 'Audio disattivo',
    'Keeper of the Starways. All sightings recorded.': 'Custode delle Vie Stellari. Tutti gli avvistamenti registrati.',
    'Hunt restarted. No sightings recorded.': 'Caccia riavviata. Nessun avvistamento registrato.',
    'Previous sightings restored.': 'Avvistamenti precedenti ripristinati.',
    'Purpose': 'Scopo',
    'Key figures & bosses': 'Figure chiave e boss',
    'Explore': 'Esplora',
    'Warcraft Wiki': 'Warcraft Wiki',
    'Wowhead': 'Wowhead',
    'Fallen Vessels of the Light': 'Vascelli caduti della Luce',
    'Crashed Dimensional Ships · Codex Reward': 'Navi dimensionali precipitate · Ricompensa del codice',
    'Archive locked': 'Archivio bloccato',
    'Discover all sightings in the hunt to unlock the archived records of the three fallen Draenei vessels: The Genedar, The Xenedar, and The Exodar.': 'Scopri tutti gli avvistamenti della caccia per sbloccare gli archivi dei tre vascelli draenei caduti: La Genedar, La Xenedar e L’Exodar.',
    'The Genedar (Oshu’gun)': 'La Genedar (Oshu’gun)',
    'Planetary Evacuation Vessel': 'Vascello di evacuazione planetaria',
    'Nagrand · Outland': 'Nagrand · Terre Esterne',
    'Visit Nagrand': 'Visita Nagrand',
    'Carried Prophet Velen and the fleeing draenei from Argus across the cosmos before crashing in Nagrand, where the darkened naaru K’ure drew ancestral orc spirits to the “Mountain of Spirits.”': 'Trasportò il Profeta Velen e i Draenei in fuga da Argus attraverso il cosmo prima di precipitare a Nagrand, dove il naaru oscurato K’ure attirò gli spiriti ancestrali degli Orchi verso la «Montagna degli Spiriti».',
    'The Xenedar': 'La Xenedar',
    'Army of the Light Flagship': 'Ammiraglia dell’Armata della Luce',
    'Krokuun · Argus': 'Krokuun · Argus',
    'Visit Krokuun': 'Visita Krokuun',
    'Flagship of High Exarch Turalyon, Alleria Windrunner, and the Army of the Light, brought down over Krokuun by Burning Legion artillery during the final assault on Argus.': 'Ammiraglia dell’Alto Esarca Turalyon, di Alleria Ventolesto e dell’Armata della Luce, abbattuta sopra Krokuun dall’artiglieria della Legione Infuocata durante l’assalto finale ad Argus.',
    'The Exodar': 'L’Exodar',
    'Tempest Keep Wing (Living Quarters)': 'Ala di Forte Tempesta (alloggi)',
    'Azuremyst Isle · Kalimdor': 'Isola Brumazzurra · Kalimdor',
    'Visit Azuremyst Isle': 'Visita Isola Brumazzurra',
    'Detached satellite wing of Tempest Keep seized by Prophet Velen and the draenei to escape Kael’thas’s blood elves, crashing onto Azuremyst Isle with its crystalline districts of Trade, the Light, Shamanism, and a demon museum.': 'Ala satellite staccata da Forte Tempesta e conquistata dal Profeta Velen e dai Draenei per sfuggire agli Elfi del Sangue di Kael’thas, precipitata sull’Isola Brumazzurra con i suoi quartieri cristallini del Commercio, della Luce, dello Sciamanesimo e un museo di demoni.',
    kicker: total => `Caccia alle navi draenei · ${total} astronavi`,
    countLabel: (n, total) => `Collezioni, ${n} su ${total} registrati`,
    clueFor: (n, tier) => tier ? `Mostra indizio per l’avvistamento ${n} (${tier})` : `Mostra indizio per l’avvistamento ${n}`,
    openIn: name => `Apri ${name} in Caccia alle navi draenei`,
    recorded: (name, n, total) => `${name} registrato. ${n} su ${total} avvistamenti trovati.`,
  },
};

function label(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return collectionUi[locale]?.[text] || text;
}

const bookIcon = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5h13a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2v-13Zm0 13a2 2 0 0 1 2-2h13m-8-8 .7 2.2 2.3.8-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.8.7-2.2Z"/></svg>`;

const awardIcon = `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="32" stroke-width="1" stroke-dasharray="2 6"/><ellipse cx="50" cy="50" rx="48" ry="16" transform="rotate(-30 50 50)" stroke-width="1.3"/><ellipse cx="50" cy="50" rx="48" ry="16" transform="rotate(30 50 50)" stroke-width="1.3"/><path d="M50 23l6 21 21 6-21 6-6 21-6-21-21-6 21-6 6-21Z" stroke-width="2"/><path d="M50 40v20m-10-10h20" stroke-width="1.2"/></svg>`;

const lockIcon = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1.2" fill="currentColor"/></svg>`;

const vesselIcon = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 16 9l5 3-5 3-4 7-4-7-5-3 5-3 4-7Z"/><circle cx="12" cy="12" r="2.2"/></svg>`;

function artwork(entry, defer = false) {
  const art = document.createElement('span');
  art.className = 'collection-art';
  if (entry.art) {
    const image = document.createElement('img');
    image.src = entry.art;
    image.alt = '';
    image.decoding = 'async';
    if (defer) image.loading = 'lazy';
    art.append(image);
  } else {
    art.innerHTML = bookIcon;
  }
  return art;
}

const STARSHIP_3D_SHOWCASE = {
  vindicaar: { slug: 'vindicaar', lighting: 'gold' },
  'the-vindicaar': { slug: 'vindicaar', lighting: 'gold' },
  'tempest-eye': { slug: 'tempest-keep', lighting: 'void' },
  arcatraz: { slug: 'tempest-keep', lighting: 'void' },
  mechanar: { slug: 'tempest-keep', lighting: 'frost' },
  botanica: { slug: 'tempest-keep', lighting: 'void' },
  'tempest-keep': { slug: 'tempest-keep', lighting: 'void' },
  'fel-hammer': { slug: 'fel-hammer', lighting: 'fel' },
  'the-fel-hammer': { slug: 'fel-hammer', lighting: 'fel' },
  aurobos: { slug: 'aurobos', lighting: 'gold' },
  genedar: { slug: 'genedar', lighting: 'void' },
  xenedar: { slug: 'xenedar', lighting: 'gold' },
  exodar: { slug: 'exodar', lighting: 'gold' },
};

let defaultCollectionInspect3D = null;
let ui3DModulePromise = null;
const showcase3DCache = new Map();

export function registerCollectionInspect3D(handler) {
  defaultCollectionInspect3D = typeof handler === 'function' ? handler : null;
}

async function resolveStarship3DEntry(id) {
  const spec = STARSHIP_3D_SHOWCASE[id];
  if (!spec) return null;
  if (showcase3DCache.has(spec.slug)) return { ...spec, entry: showcase3DCache.get(spec.slug) };
  try {
    if (!ui3DModulePromise) {
      ui3DModulePromise = import('./boss-viewer-3d-ui.js').catch(error => {
        ui3DModulePromise = null;
        throw error;
      });
    }
    const ui = await ui3DModulePromise;
    const entry = await ui?.getShowcase3DEntry?.(spec.slug);
    // A missing bundled entry may become available after the remote catalog loads.
    if (entry) showcase3DCache.set(spec.slug, entry);
    return entry ? { ...spec, entry } : null;
  } catch {
    return null;
  }
}

export function createCollectionBook({
  entries, getProgress, playSound, getClue, nextSighting, openHunt, openAchievements, navigateRoute, onInspect3D, restart, undoRestart, canUndoRestart,
  refreshProgress, hasUnsavedProgress = () => false, resetSaveFailed = () => false,
  getSoundEnabled = () => true, setSoundEnabled = () => {},
}) {
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const launchers = [...document.querySelectorAll('.collection-launch')];
  const initialLocale = getLocale();
  const heroKicker = collectionUi[initialLocale]?.kicker
    ? collectionUi[initialLocale].kicker(entries.length)
    : `Draenei Ship Hunt · ${entries.length} Starships`;
  const dialog = document.createElement('dialog');
  dialog.className = 'collection-book';
  dialog.id = 'collection-book';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'collection-brand collection-title');
  dialog.setAttribute('aria-describedby', 'collection-intro');
  dialog.innerHTML = `
    <header class="collection-hero">
      <div class="collection-hero-actions">
        <button class="collection-rules-toggle" type="button" aria-label="${label('Draenei Ship Hunt rules')}" aria-controls="collection-rules" aria-expanded="false"><span aria-hidden="true">ⓘ</span></button>
        <form method="dialog"><button class="collection-close" type="submit" aria-label="${label('Close Draenei Ship Hunt')}" autofocus>×</button></form>
      </div>
      <div class="collection-hero-brand">
        <div class="collection-hero-emblem">
          <img
            class="collection-hero-logo"
            src="${shipHuntLogoUrl}"
            alt="${label('Draenei Ship Hunt')}"
            width="920"
            height="725"
            fetchpriority="low"
            decoding="async"
          >
        </div>
        <div class="collection-hero-copy">
          <p id="collection-brand" class="collection-hero-kicker">${heroKicker}</p>
          <h1 id="collection-title">${label('Can you find them all?')}</h1>
          <p id="collection-intro" class="collection-hero-intro">${label('Solve lore clues and explore the worlds they point to. Recovered ships gather beside Azeroth.')}</p>
          <div class="collection-hero-controls">
            <div class="collection-progress">
              <label for="collection-progress">${label('Sightings')}</label>
              <output for="collection-progress"></output>
              <progress id="collection-progress" max="${entries.length}" value="0"></progress>
            </div>
          </div>
        </div>
      </div>
      <div id="collection-rules" class="collection-rules" hidden>
        <h2>${label('Hunt rules')}</h2>
        <p>${label('Hunt in The Burning Crusade or any later expansion. Eight starships hide across the cosmos (3 Easy, 2 Medium, 3 Hard), while nine fixed vessels hold their canonical posts: Uluu, The Vindicaar, Micronax, Aurobos, The Fel Hammer, and the four wings of Tempest Keep.')}</p>
        <p>${label('Select any silhouette for a lore clue. Explore its world, moon, comet, or distant realm to discover the sighting.')}</p>
      </div>
    </header>
    <div class="collection-achievement" hidden>
      <div class="collection-achievement-crest">${awardIcon}</div>
      <div><p>${label('Achievement unlocked')}</p><h2>${label('Keeper of the Starways')}</h2></div>
      <div class="collection-rings" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>
    <div class="collection-pages">
      <section class="collection-detail" aria-labelledby="collection-detail-title">
        <div class="collection-detail-art"></div>
        <div class="collection-detail-copy" aria-live="polite">
          <div class="collection-detail-meta" hidden>
            <span class="collection-tier"></span>
            <span class="collection-scope"></span>
          </div>
          <p class="collection-category"></p>
          <h2 id="collection-detail-title"></h2>
          <p class="collection-description"></p>
          <div class="collection-landmark" hidden></div>
        </div>
      </section>
      <ul class="collection-slots" aria-label="${label('Collection sightings')}"></ul>
    </div>
    <section class="collection-fallen" aria-labelledby="collection-fallen-title">
      <header class="collection-fallen-head">
        <p class="collection-fallen-kicker">${label('Crashed Dimensional Ships · Codex Reward')}</p>
        <h2 id="collection-fallen-title">${label('Fallen Vessels of the Light')}</h2>
      </header>
      <div class="collection-fallen-locked">
        <span class="collection-fallen-lock">${lockIcon}</span>
        <div>
          <p class="collection-fallen-locked-title">${label('Archive locked')}</p>
          <p class="collection-fallen-locked-copy">${label('Discover all sightings in the hunt to unlock the archived records of the three fallen Draenei vessels: The Genedar, The Xenedar, and The Exodar.')}</p>
        </div>
      </div>
      <div class="collection-fallen-grid" hidden></div>
    </section>
    <footer class="collection-footer">
      <p class="collection-save-notice" hidden></p>
      <button class="collection-button collection-next-clue" type="button">${label('Show next clue')}</button>
      <button class="collection-button collection-achievements" type="button" ${openAchievements ? '' : 'hidden'}>${label('Achievements')}</button>
      <a class="collection-source" href="https://hearthstone.wiki.gg/wiki/Starship#Starships" target="_blank" rel="noopener noreferrer" hidden>${label('Read about Hearthstone’s starships')} ↗</a>
      <button class="collection-button collection-sound" type="button" aria-label="${label('Discovery sound')}" aria-pressed="true">
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h3l4-3v10l-4-3H3z"/><path class="collection-sound-waves" d="M13 8a3 3 0 0 1 0 4m2-6a6 6 0 0 1 0 8"/><path class="collection-sound-slash" d="m13 8 4 4m0-4-4 4"/></svg>
        ${label('Sound')}
      </button>
      <button class="collection-button collection-restart" type="button" aria-controls="collection-restart-confirm" aria-expanded="false" hidden>${label('Restart hunt')}</button>
      <button class="collection-button collection-undo" type="button" hidden>${label('Undo restart')}</button>
      <button class="collection-button collection-continue" type="button">${label('Continue the hunt')} <span aria-hidden="true">→</span></button>
      <div id="collection-restart-confirm" class="collection-restart-confirm" role="group" aria-label="${label('Confirm restart')}" hidden>
        <p>${label('Start from zero with the same hiding places?')}</p>
        <button class="collection-button collection-cancel-restart" type="button">${label('Keep progress')}</button>
        <button class="collection-button collection-confirm-restart" type="button">${label('Restart hunt')}</button>
      </div>
    </footer>`;

  const close = dialog.querySelector('.collection-close');
  const continueHunt = dialog.querySelector('.collection-continue');
  const counter = dialog.querySelector('output');
  const progress = dialog.querySelector('progress');
  const slots = dialog.querySelector('.collection-slots');
  const detail = dialog.querySelector('.collection-detail');
  const detailArt = dialog.querySelector('.collection-detail-art');
  const detailMeta = dialog.querySelector('.collection-detail-meta');
  const detailTier = dialog.querySelector('.collection-detail-meta .collection-tier');
  const detailScope = dialog.querySelector('.collection-detail-meta .collection-scope');
  const detailTitle = dialog.querySelector('#collection-detail-title');
  const category = dialog.querySelector('.collection-category');
  const description = dialog.querySelector('.collection-description');
  const landmarkBox = dialog.querySelector('.collection-landmark');
  const fallenLocked = dialog.querySelector('.collection-fallen-locked');
  const fallenGrid = dialog.querySelector('.collection-fallen-grid');
  const nextClue = dialog.querySelector('.collection-next-clue');
  const rules = dialog.querySelector('#collection-rules');
  const rulesToggle = dialog.querySelector('.collection-rules-toggle');
  const restartButton = dialog.querySelector('.collection-restart');
  const undoButton = dialog.querySelector('.collection-undo');
  const saveNotice = dialog.querySelector('.collection-save-notice');
  const restartConfirm = dialog.querySelector('.collection-restart-confirm');
  const cancelRestart = dialog.querySelector('.collection-cancel-restart');
  const soundButton = dialog.querySelector('.collection-sound');
  const achievement = dialog.querySelector('.collection-achievement');
  const sourceLink = dialog.querySelector('.collection-source');

  const live = document.createElement('p');
  live.className = 'collection-live';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');

  const toast = document.createElement('aside');
  toast.className = 'collection-toast';
  toast.hidden = true;
  toast.innerHTML = `<div class="collection-toast-art"></div>
    <div class="collection-toast-copy">
      <p class="collection-toast-kicker"><span class="collection-toast-brand">${label('Draenei Ship Hunt')}</span> · ${label('Sighting recorded')}</p>
      <button class="collection-toast-open" type="button"></button>
      <button class="collection-toast-hunt" type="button" hidden>${label('Continue the hunt')} <span aria-hidden="true">→</span></button>
    </div>
    <button class="collection-toast-dismiss" type="button" aria-label="${label('Dismiss discovery')}">×</button>`;
  const toastOpen = toast.querySelector('.collection-toast-open');
  const toastHunt = toast.querySelector('.collection-toast-hunt');
  const toastArt = toast.querySelector('.collection-toast-art');

  const modalLive = live.cloneNode();
  dialog.append(modalLive);
  document.body.append(dialog, live, toast);

  let opener;
  let continuing = false;
  let selected;
  let select3DToken = 0;
  let fallen3DToken = 0;
  let toastTimer;
  let toastAnimation;
  let toastEntry;
  const tiles = new Map();

  for (const entry of entries) {
    const item = document.createElement('li');
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'collection-slot';
    if (entry.difficulty) tile.dataset.difficulty = entry.difficulty;
    tile.style.setProperty('--sighting', entry.accent || 'var(--chrome-focus)');
    const tierBadge = document.createElement('span');
    tierBadge.className = 'collection-tier';
    if (entry.difficulty) tierBadge.dataset.difficulty = entry.difficulty;
    const caption = document.createElement('span');
    caption.className = 'collection-slot-caption';
    tile.append(tierBadge, artwork(entry, true), caption);
    tile.addEventListener('click', () => {
      select(entry.id);
      detail.scrollIntoView({ block: 'nearest' });
    });

    item.append(tile);
    slots.append(item);
    tiles.set(entry.id, { tile, tierBadge, caption });
  }

  function jumpToRoute(route) {
    if (!route || !navigateRoute) return;
    hideToast();
    if (dialog.open) {
      continuing = true;
      opener = undefined;
      dialog.close();
    }
    navigateRoute(route);
  }

  function inspectVessel3D(payload) {
    const handler = onInspect3D || defaultCollectionInspect3D;
    if (!handler || !payload) return;
    hideToast();
    if (dialog.open) {
      continuing = true;
      opener = undefined;
      dialog.close();
    }
    handler(payload);
  }

  function createView3DButton({ slug, entry, title, subtitle, kicker, lighting }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'collection-button collection-landmark-jump collection-view-3d';
    btn.textContent = `⬡ ${label('View 3D')}`;
    btn.addEventListener('click', () => inspectVessel3D({
      showcaseSlug: slug,
      entry,
      title,
      subtitle,
      kicker,
      lighting,
    }));
    return btn;
  }

  function hydrateFallenVessels3D(locale) {
    if (!dialog.open || !(onInspect3D || defaultCollectionInspect3D)) return;
    const token = ++fallen3DToken;
    for (const vessel of fallenVessels) {
      const card = fallenGrid.querySelector(`[data-vessel="${vessel.id}"]`);
      if (!card || card.querySelector('.collection-view-3d')) continue;
      resolveStarship3DEntry(vessel.id).then(resolved => {
        if (token !== fallen3DToken || !dialog.open || fallenGrid.hidden || !resolved || !card.isConnected || card.querySelector('.collection-view-3d')) return;
        let actions = card.querySelector('.collection-landmark-actions');
        if (!actions) {
          actions = document.createElement('div');
          actions.className = 'collection-landmark-actions';
          card.append(actions);
        }
        actions.append(createView3DButton({
          slug: resolved.slug,
          entry: resolved.entry,
          title: label(vessel.name, locale),
          subtitle: label(vessel.location, locale),
          kicker: label('Fallen Vessels of the Light', locale),
          lighting: resolved.lighting,
        }));
      });
    }
  }

  function hydrateSelected3D(known, locale) {
    const token = ++select3DToken;
    if (!known || !dialog.open || !(onInspect3D || defaultCollectionInspect3D)) return;
    if (!STARSHIP_3D_SHOWCASE[known.id]) return;
    resolveStarship3DEntry(known.id).then(resolved => {
      if (token !== select3DToken || !dialog.open || selected !== known.id || !resolved) return;
      if (landmarkBox.querySelector('.collection-view-3d')) return;
      let actions = landmarkBox.querySelector('.collection-landmark-actions');
      if (!actions) {
        actions = document.createElement('div');
        actions.className = 'collection-landmark-actions';
        landmarkBox.append(actions);
      }
      const btn = createView3DButton({
        slug: resolved.slug,
        entry: resolved.entry,
        title: label(known.name, locale),
        subtitle: known.category ? label(known.category, locale) : '',
        kicker: label('Starship 3D', locale),
        lighting: resolved.lighting,
      });
      actions.prepend(btn);
      landmarkBox.hidden = false;
    });
  }

  function renderFallenVessels(locale) {
    fallenGrid.replaceChildren();
    for (const vessel of fallenVessels) {
      const card = document.createElement('article');
      card.className = 'collection-fallen-card';
      card.dataset.vessel = vessel.id;
      card.style.setProperty('--vessel-accent', vessel.accent);

      const header = document.createElement('div');
      header.className = 'collection-fallen-card-head';
      const icon = document.createElement('span');
      icon.className = 'collection-fallen-icon';
      icon.innerHTML = vesselIcon;
      const heading = document.createElement('div');
      const role = document.createElement('p');
      role.className = 'collection-fallen-role';
      role.textContent = label(vessel.role, locale);
      const title = document.createElement('h3');
      title.textContent = label(vessel.name, locale);
      const loc = document.createElement('p');
      loc.className = 'collection-fallen-location';
      loc.textContent = label(vessel.location, locale);
      heading.append(role, title, loc);
      header.append(icon, heading);

      const summary = document.createElement('p');
      summary.className = 'collection-fallen-summary';
      summary.textContent = label(vessel.summary, locale);

      card.append(header, summary);

      const actions = document.createElement('div');
      actions.className = 'collection-landmark-actions';
      if (navigateRoute && vessel.route) {
        const jump = document.createElement('button');
        jump.type = 'button';
        jump.className = 'collection-button collection-fallen-jump';
        jump.textContent = `${label(vessel.jumpLabel, locale)} →`;
        jump.addEventListener('click', () => jumpToRoute(vessel.route));
        actions.append(jump);
      }
      if (actions.childElementCount || STARSHIP_3D_SHOWCASE[vessel.id]) {
        card.append(actions);
      }

      fallenGrid.append(card);
    }
    hydrateFallenVessels3D(locale);
  }

  function select(id, collected = new Set(getProgress())) {
    selected = id;
    const locale = getLocale();
    const entry = byId.get(id);
    const known = collected.has(id) && entry;
    const tier = entry?.difficulty ? sightingDifficulties[entry.difficulty] : null;
    detail.style.setProperty('--sighting', known?.accent || 'var(--chrome-focus)');
    detail.toggleAttribute('data-known', Boolean(known));
    detailArt.replaceChildren();
    if (known) detailArt.append(artwork(known));
    else detailArt.innerHTML = awardIcon;
    detailMeta.hidden = !tier;
    if (tier) {
      detailTier.dataset.difficulty = entry.difficulty;
      detailTier.textContent = label(tier.label, locale);
      detailScope.hidden = Boolean(known);
      detailScope.textContent = known ? '' : label(tier.scope, locale);
    }
    category.hidden = !known?.category;
    category.textContent = known?.category ? label(known.category, locale) : '';
    detailTitle.textContent = known?.name ? label(known.name, locale) : label(entry ? 'Undiscovered sighting' : 'Clues', locale);
    description.textContent = known?.description ? label(known.description, locale) : (entry ? label(getClue(id), locale) : label('Select a silhouette for a clue.', locale));

    landmarkBox.replaceChildren();
    const landmark = known?.landmark;
    landmarkBox.hidden = !landmark;
    if (landmark) {
      const specs = document.createElement('dl');
      specs.className = 'collection-landmark-specs';
      if (landmark.purpose) {
        const dt = document.createElement('dt');
        dt.textContent = label('Purpose', locale);
        const dd = document.createElement('dd');
        dd.textContent = label(landmark.purpose, locale);
        specs.append(dt, dd);
      }
      if (landmark.bosses?.length) {
        const dt = document.createElement('dt');
        dt.textContent = label('Key figures & bosses', locale);
        const dd = document.createElement('dd');
        dd.textContent = landmark.bosses.map(name => label(name, locale)).join(' · ');
        specs.append(dt, dd);
      }
      landmarkBox.append(specs);

      const actionsEl = document.createElement('div');
      actionsEl.className = 'collection-landmark-actions';
      if (navigateRoute && landmark.zoneRoute) {
        const explore = document.createElement('button');
        explore.type = 'button';
        explore.className = 'collection-button collection-landmark-jump';
        explore.textContent = `${label('Explore', locale)} ${label(landmark.zoneLabel, locale)} →`;
        explore.addEventListener('click', () => jumpToRoute(landmark.zoneRoute));
        actionsEl.append(explore);
      }
      if (landmark.wikiUrl) {
        const wiki = document.createElement('a');
        wiki.className = 'collection-landmark-link';
        wiki.href = landmark.wikiUrl;
        wiki.target = '_blank';
        wiki.rel = 'noopener noreferrer';
        wiki.textContent = `${label('Warcraft Wiki', locale)} ↗`;
        actionsEl.append(wiki);
      }
      if (landmark.wowheadUrl) {
        const wowhead = document.createElement('a');
        wowhead.className = 'collection-landmark-link';
        wowhead.href = landmark.wowheadUrl;
        wowhead.target = '_blank';
        wowhead.rel = 'noopener noreferrer';
        wowhead.textContent = `${label('Wowhead', locale)} ↗`;
        actionsEl.append(wowhead);
      }
      if (actionsEl.childElementCount) landmarkBox.append(actionsEl);
    }

    hydrateSelected3D(known, locale);

    for (const [tileId, { tile }] of tiles) tile.setAttribute('aria-pressed', String(tileId === id));
  }

  function showRestartConfirmation(show) {
    restartConfirm.hidden = !show;
    restartButton.setAttribute('aria-expanded', String(show));
  }

  function refresh() {
    const locale = getLocale();
    const ui = collectionUi[locale];
    const collected = new Set(getProgress().filter(id => byId.has(id)));
    const complete = collected.size === entries.length;
    if (toastEntry && !collected.has(toastEntry)) hideToast();
    counter.textContent = `${collected.size} / ${entries.length}`;
    progress.value = collected.size;
    nextClue.hidden = complete;
    restartButton.hidden = !collected.size;
    undoButton.hidden = !canUndoRestart();
    saveNotice.hidden = !hasUnsavedProgress() && !resetSaveFailed();
    saveNotice.textContent = achLabel(resetSaveFailed() ? resetSaveFailureNotice : unsavedProgressNotice);
    if (!collected.size) showRestartConfirmation(false);
    const launcherAria = ui?.countLabel ? ui.countLabel(collected.size, entries.length) : `Collections, ${collected.size} of ${entries.length} recorded`;
    for (const launcher of launchers) {
      const count = launcher.querySelector('.collection-count');
      count.textContent = collected.size;
      count.hidden = collected.size === 0;
      launcher.setAttribute('aria-label', launcherAria);
      launcher.toggleAttribute('data-complete', complete);
    }
    for (const [index, entry] of entries.entries()) {
      const { tile, tierBadge, caption } = tiles.get(entry.id);
      const known = collected.has(entry.id);
      const name = label(entry.name, locale);
      const tier = entry.difficulty ? sightingDifficulties[entry.difficulty] : null;
      const tierText = tier ? label(tier.label, locale) : '';
      tierBadge.hidden = !tierText;
      tierBadge.textContent = tierText;
      tile.toggleAttribute('data-found', known);
      caption.hidden = !known;
      caption.textContent = known ? name : '';
      tile.setAttribute('aria-label', known
        ? (tierText ? `${name} · ${tierText}` : name)
        : (ui?.clueFor ? ui.clueFor(index + 1, tierText) : (tierText ? `Show clue for sighting ${index + 1} (${tierText})` : `Show clue for sighting ${index + 1}`)));
    }
    const shown = selected ?? [...collected].at(-1);
    const shownIsKnown = collected.has(shown);
    const clueChanged = !shownIsKnown && byId.has(shown) && description.textContent !== label(getClue(shown), locale);
    if (shown !== selected || !detailArt.hasChildNodes() || detail.hasAttribute('data-known') !== shownIsKnown || clueChanged) {
      select(shown, collected);
    }
    const soundEnabled = getSoundEnabled();
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundButton.title = label(soundEnabled ? 'Sound on' : 'Sound off', locale);
    sourceLink.hidden = !complete;
    achievement.hidden = !complete;
    fallenLocked.hidden = complete;
    fallenGrid.hidden = !complete;
    if (complete && !fallenGrid.hasChildNodes()) renderFallenVessels(locale);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastAnimation?.cancel();
    toast.hidden = true;
  }

  function open(trigger, id) {
    refreshProgress?.();
    refresh();
    if (id && getProgress().includes(id)) select(id);
    hideToast();
    if (dialog.open) return;
    rules.hidden = true;
    rulesToggle.setAttribute('aria-expanded', 'false');
    showRestartConfirmation(false);
    opener = trigger;
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
    const collected = new Set(getProgress());
    const locale = getLocale();
    if (selected && collected.has(selected)) {
      hydrateSelected3D(byId.get(selected), locale);
    }
    if (!fallenGrid.hidden) {
      hydrateFallenVessels3D(locale);
    }
  }

  function showToast(entry) {
    const locale = getLocale();
    const ui = collectionUi[locale];
    const name = label(entry.name, locale);
    toastEntry = entry.id;
    toast.style.setProperty('--sighting', entry.accent || 'var(--chrome-focus)');
    toastArt.replaceChildren(artwork(entry));
    toastOpen.textContent = name;
    toastOpen.setAttribute('aria-label', ui?.openIn ? ui.openIn(name) : `Open ${name} in Draenei Ship Hunt`);
    toastHunt.hidden = !openHunt;
    toast.hidden = false;
    toastAnimation?.cancel();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      toastAnimation = toast.animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }],
        { duration: 360, easing: 'cubic-bezier(.16, .71, .3, 1)' });
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (!toast.matches(':hover, :focus-within')) hideToast();
    }, 4800);
  }

  function discovered(id, { first, complete, trigger } = {}) {
    const entry = byId.get(id);
    if (!entry) return;
    refresh();
    playSound?.(complete ? 'complete' : 'discover');
    if (first || complete || dialog.open) {
      open(trigger, id);
      const { tile } = tiles.get(id);
      tile.classList.remove('collection-discovered');
      requestAnimationFrame(() => tile.classList.add('collection-discovered'));
      if (complete) {
        achievement.classList.remove('collection-earned');
        requestAnimationFrame(() => achievement.classList.add('collection-earned'));
      }
    } else showToast(entry);
    const locale = getLocale();
    const ui = collectionUi[locale];
    const name = label(entry.name, locale);
    const status = dialog.open ? modalLive : live;
    status.textContent = complete
      ? label('Keeper of the Starways. All sightings recorded.', locale)
      : (ui?.recorded ? ui.recorded(name, progress.value, entries.length) : `${name} recorded. ${progress.value} of ${entries.length} sightings found.`);
  }

  for (const launcher of launchers) launcher.addEventListener('click', () => open(launcher));
  dialog.addEventListener('close', () => {
    achievement.classList.remove('collection-earned');
    for (const { tile } of tiles.values()) tile.classList.remove('collection-discovered');
    if (continuing) {
      continuing = false;
      return;
    }
    if (opener?.isConnected && opener.getClientRects().length && !opener.disabled && !opener.closest('[inert]')) {
      opener.focus({ preventScroll: true });
    } else {
      launchers.find(button => button.getClientRects().length)?.focus({ preventScroll: true });
    }
  });
  if (typeof HTMLDialogElement === 'undefined' || !('closedBy' in HTMLDialogElement.prototype)) {
    const outside = event => {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', event => { pressedOutside = outside(event); });
    dialog.addEventListener('pointerup', event => {
      if (pressedOutside && outside(event) && dialog.open) dialog.close();
      pressedOutside = false;
    });
  }
  toastOpen.addEventListener('click', () => open(undefined, toastEntry));
  function goToHunt() {
    hideToast();
    if (dialog.open) {
      continuing = true;
      opener = undefined;
      dialog.close();
    }
    openHunt?.();
  }
  continueHunt.addEventListener('click', goToHunt);
  toastHunt.addEventListener('click', goToHunt);
  dialog.querySelector('.collection-achievements')?.addEventListener('click', () => {
    if (dialog.open) {
      continuing = true;
      opener = undefined;
      dialog.close();
    }
    openAchievements?.();
  });
  toast.querySelector('.collection-toast-dismiss').addEventListener('click', () => {
    hideToast();
    launchers.find(button => button.getClientRects().length)?.focus({ preventScroll: true });
  });
  function scheduleToastDismiss() {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (!toast.matches(':hover, :focus-within')) hideToast();
    }, 2200);
  }
  toast.addEventListener('pointerleave', scheduleToastDismiss);
  toast.addEventListener('focusout', scheduleToastDismiss);
  soundButton.addEventListener('click', () => {
    setSoundEnabled(!getSoundEnabled());
    refresh();
  });
  rulesToggle.addEventListener('click', () => {
    rules.hidden = !rules.hidden;
    rulesToggle.setAttribute('aria-expanded', String(!rules.hidden));
  });
  nextClue.addEventListener('click', () => {
    const next = nextSighting(selected);
    if (!next) return;
    select(next);
    detail.scrollIntoView({ block: 'nearest' });
  });
  restartButton.addEventListener('click', () => {
    showRestartConfirmation(restartConfirm.hidden);
    if (!restartConfirm.hidden) cancelRestart.focus();
  });
  cancelRestart.addEventListener('click', () => {
    showRestartConfirmation(false);
    restartButton.focus();
  });
  dialog.querySelector('.collection-confirm-restart').addEventListener('click', () => {
    showRestartConfirmation(false);
    if (restart()) {
      select(undefined, new Set());
      modalLive.textContent = hasUnsavedProgress()
        ? achLabel(unsavedProgressNotice)
        : label('Hunt restarted. No sightings recorded.');
    } else if (resetSaveFailed()) modalLive.textContent = achLabel(resetSaveFailureNotice);
    continueHunt.focus();
  });
  undoButton.addEventListener('click', () => {
    if (undoRestart()) {
      modalLive.textContent = hasUnsavedProgress()
        ? achLabel(unsavedProgressNotice)
        : label('Previous sightings restored.');
    } else if (resetSaveFailed()) modalLive.textContent = achLabel(resetSaveFailureNotice);
    (restartButton.hidden ? continueHunt : restartButton).focus();
  });

  function dismiss() {
    clearTimeout(toastTimer);
    toast.hidden = true;
    delete toast.dataset.visible;
    if (dialog.open) dialog.close();
  }

  refresh();
  return { open, discovered, refresh, dismiss };
}
