const playableAvailability = Object.freeze({ status: 'playable' });
const retailAvailability = Object.freeze({ status: 'historic', removedIn: '4.0.3a' });
const unknownAvailability = Object.freeze({ status: 'unknown' });

const preCataclysmQuestIds = new Set([55, 65, 132, 135, 141, 142, 155, 166, 325, 4921]);
const foreverPlayableQuestIds = new Set([65, 132, 135, 141, 142, 155, 166, 4921]);

export function questAvailabilityFor(edition, questId) {
  const id = Number(questId);
  // A record retained in game data alone does not establish when players can accept it.
  if (edition === 'forever' && foreverPlayableQuestIds.has(id)) return playableAvailability;
  if (!preCataclysmQuestIds.has(id)) return unknownAvailability;
  if (edition === 'classic') return playableAvailability;
  if (edition === 'retail') return retailAvailability;
  return unknownAvailability;
}

export function compareQuestAvailability(a, b) {
  const order = { playable: 0, unknown: 1, historic: 2 };
  return order[a.status] - order[b.status];
}

export const questAvailabilityFilters = ['all', 'playable', 'historic', 'unknown'];

const copies = {
  en: {
    availability: 'Availability', all: 'Any availability', playable: 'Playable', historic: 'Historical', unknown: 'Unverified',
    removed: 'Removed in patch {patch}.',
    unverified: 'Quest availability is unverified for this edition.',
    findPlayable: 'Find playable editions',
    start: 'Start', turnIn: 'Turn in', level: 'Requires level {level}', alliance: 'Alliance', horde: 'Horde',
  },
  fr: {
    availability: 'Disponibilité', all: 'Toutes', playable: 'Jouable', historic: 'Historique', unknown: 'Non vérifiée',
    removed: 'Quête retirée dans la mise à jour {patch}.',
    unverified: 'La disponibilité de cette quête n’est pas vérifiée pour cette version.',
    findPlayable: 'Voir les versions jouables',
    start: 'Début', turnIn: 'Retour', level: 'Niveau {level} requis', alliance: 'Alliance', horde: 'Horde',
  },
  es: {
    availability: 'Disponibilidad', all: 'Cualquiera', playable: 'Disponible', historic: 'Histórica', unknown: 'Sin verificar',
    removed: 'Misión retirada en el parche {patch}.',
    unverified: 'La disponibilidad de esta misión no está verificada para esta versión.',
    findPlayable: 'Ver versiones jugables',
    start: 'Inicio', turnIn: 'Entrega', level: 'Requiere nivel {level}', alliance: 'Alianza', horde: 'Horda',
  },
  de: {
    availability: 'Verfügbarkeit', all: 'Alle', playable: 'Spielbar', historic: 'Historisch', unknown: 'Unbestätigt',
    removed: 'Mit Patch {patch} entfernt.',
    unverified: 'Die Verfügbarkeit dieser Quest ist für diese Version nicht bestätigt.',
    findPlayable: 'Spielbare Versionen finden',
    start: 'Start', turnIn: 'Abgabe', level: 'Benötigt Stufe {level}', alliance: 'Allianz', horde: 'Horde',
  },
  it: {
    availability: 'Disponibilità', all: 'Qualsiasi', playable: 'Disponibile', historic: 'Storica', unknown: 'Non verificata',
    removed: 'Missione rimossa con la patch {patch}.',
    unverified: 'La disponibilità della missione non è verificata per questa versione.',
    findPlayable: 'Trova le versioni giocabili',
    start: 'Inizio', turnIn: 'Consegna', level: 'Richiede il livello {level}', alliance: 'Alleanza', horde: 'Orda',
  },
};

export function questAvailabilityCopy(locale) {
  return copies[locale] || copies.en;
}

export function questAvailabilityNote(availability, copy) {
  if (availability.removedIn) return copy.removed.replace('{patch}', availability.removedIn);
  return availability.status === 'unknown' ? copy.unverified : '';
}
