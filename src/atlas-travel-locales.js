import { localizePath } from './i18n.js';

const labels = {
  en: { heading: 'Travel', action: 'Travel & lore' },
  fr: { heading: 'Accès', action: 'Accès et histoire' },
  es: { heading: 'Cómo llegar', action: 'Acceso e historia' },
  de: { heading: 'Anreise', action: 'Anreise & Geschichte' },
  it: { heading: 'Come arrivare', action: 'Accesso e storia' },
};

const translations = new Map([
  ['/midnight/quelthalas/harandar/', {
    description: {
      fr: 'Entrez en Harandar par Brise-Clémente pendant la campagne de Midnight. Une fois le portail de Lune-d’Argent débloqué, utilisez-le pour revenir.',
      es: 'Entra en Harandar por Aldea Brisa Pura durante la campaña de Midnight. Regresa por Lunargenta cuando desbloquees su portal.',
      de: 'Reise während der Kampagne von Midnight über Morgenluft nach Harandar. Nach der Freischaltung kannst du über Silbermond zurückkehren.',
      it: 'Raggiungi Harandar da Brezzaserena durante la campagna di Midnight. Una volta sbloccato il portale di Lunargenta, usalo per tornare.',
    },
    answers: {
      'How do you get to Harandar in WoW: Midnight?': {
        fr: ['Comment se rendre en Harandar dans WoW: Midnight ?', 'Prenez la quête « Harandar » sur la carte de reconnaissance à Lune-d’Argent. Retrouvez Orweyna à Brise-Clémente, dans le bois des Chants éternels, puis empruntez le portail qu’elle ouvre pendant « Les racines du mal ».'],
        es: ['¿Cómo se llega a Harandar en WoW: Midnight?', 'Acepta la misión «Harandar» en el mapa de exploración de Lunargenta. Reúnete con Orweyna en Aldea Brisa Pura, en el Bosque Canción Eterna, y cruza el portal que abre durante «En la raíz de todo».'],
        de: ['Wie kommst du in WoW: Midnight nach Harandar?', 'Nimm die Quest „Harandar“ an der Erkundungskarte in Silbermond an. Triff Orweyna in Morgenluft im Immersangwald und nimm das Portal, das sie während „Wege der Wurzeln“ öffnet.'],
        it: ['Come si arriva ad Harandar in WoW: Midnight?', 'Accetta la missione «Harandar» dalla mappa di ricognizione a Lunargenta. Incontra Orweyna a Brezzaserena, nei Boschi di Cantoeterno, e attraversa il portale che apre durante «La radice del problema».'],
      },
      'Where is the Harandar portal if you left during the campaign?': {
        fr: ['Où est le portail vers Harandar si vous avez quitté la zone pendant la campagne ?', 'Retournez à Brise-Clémente si vous n’avez pas encore débloqué le portail de Lune-d’Argent. Une fois débloqué, ce portail se trouve dans les jardins à l’ouest de la ville (Gardens of Remembrance).'],
        es: ['¿Dónde está el portal a Harandar si saliste durante la campaña?', 'Vuelve a Aldea Brisa Pura si saliste antes de desbloquear el portal de Lunargenta. Una vez desbloqueado, lo encontrarás en los jardines al oeste de la ciudad (Gardens of Remembrance).'],
        de: ['Wo ist das Portal nach Harandar, wenn du das Gebiet während der Kampagne verlassen hast?', 'Kehre nach Morgenluft zurück, wenn du das Portal in Silbermond noch nicht freigeschaltet hast. Danach findest du es in den Gärten im Westen der Stadt (Gardens of Remembrance).'],
        it: ['Dov’è il portale per Harandar se hai lasciato la zona durante la campagna?', 'Se non hai ancora sbloccato il portale di Lunargenta, torna a Brezzaserena. Dopo averlo sbloccato, lo trovi nei giardini a ovest della città (Gardens of Remembrance).'],
      },
    },
    links: {
      'Silvermoon City map': { fr: 'Carte de Lune-d’Argent', es: 'Mapa de Lunargenta', de: 'Karte von Silbermond', it: 'Mappa di Lunargenta' },
      'Eversong Woods map': { fr: 'Carte du bois des Chants éternels', es: 'Mapa del Bosque Canción Eterna', de: 'Karte des Immersangwalds', it: 'Mappa dei Boschi di Cantoeterno' },
    },
  }],
  ['/atlas/retail/the-voidspire/', {
    description: {
      fr: 'Dans WoW: Midnight, l’entrée de la Flèche du Vide se trouve à 45,4 / 64,0 dans la Tempête du Vide. Repérez aussi le PNJ du mode histoire.',
      es: 'La entrada a la Aguja del Vacío está en 45,4 / 64,0 en Tormenta del Vacío. Encuentra el acceso y el PNJ del modo historia en WoW: Midnight.',
      de: 'Der Eingang zur Leerenspitze liegt in WoW: Midnight bei 45,4 / 64,0 im Leerensturm. Finde auch den NSC für den Storymodus.',
      it: 'L’ingresso del Pinnacolo del Vuoto è a 45,4 / 64,0 nella Tempesta del Vuoto. Trova anche il PNG della modalità Storia in WoW: Midnight.',
    },
    answers: {
      'Where is the Voidspire raid entrance?': {
        fr: ['Où se trouve l’entrée du raid de la Flèche du Vide ?', 'L’entrée se trouve près du centre de la Tempête du Vide, aux coordonnées 45,4 / 64,0 (carte n° 2405).'],
        es: ['¿Dónde está la entrada a la banda de la Aguja del Vacío?', 'La entrada está cerca del centro de Tormenta del Vacío, en 45,4 / 64,0 (ID de mapa 2405).'],
        de: ['Wo liegt der Eingang zur Leerenspitze?', 'Der Eingang liegt nahe der Mitte des Leerensturms bei 45,4 / 64,0 (Karten-ID 2405).'],
        it: ['Dov’è l’ingresso dell’incursione del Pinnacolo del Vuoto?', 'L’ingresso si trova vicino al centro della Tempesta del Vuoto, alle coordinate 45,4 / 64,0 (mappa 2405).'],
      },
      'How do you enter the Voidspire in Story Mode?': {
        fr: ['Comment entrer dans la Flèche du Vide en mode histoire ?', 'Terminez la suite « Tête de pont » jusqu’à « La guerre de l’Ombre et de la Lumière », puis la quête « L’assaut de l’avant-garde ». Parlez à Venzilion le Brise-Réalité près de la pierre d’invocation, devant le raid, à 44,6 / 66,0 dans la Tempête du Vide.'],
        es: ['¿Cómo se entra en la Aguja del Vacío en modo historia?', 'Completa la cadena «Posición» hasta «La guerra de la Luz y las Sombras» y luego la misión «La carga de la Vanguardia». Habla con Venzilion el Quiebrarrealidades junto a la piedra de invocación, fuera de la banda, en 44,6 / 66,0 en Tormenta del Vacío.'],
        de: ['Wie betrittst du die Leerenspitze im Storymodus?', 'Schließe die Questreihe „Stützpunkt“ bis „Krieg von Licht und Schatten“ ab und erledige danach „Angriff der Vorhut“. Sprich mit Venzilion dem Realitätsreißer am Beschwörungsstein vor dem Schlachtzug bei 44,6 / 66,0 im Leerensturm.'],
        it: ['Come si entra nel Pinnacolo del Vuoto in modalità Storia?', 'Completa la serie «Avamposto» fino a «La guerra tra la Luce e l’Ombra», poi completa «Cambio dell’Avanguardia». Parla con Venzilion lo Spaccarealtà presso la pietra di evocazione fuori dall’incursione, a 44,6 / 66,0 nella Tempesta del Vuoto.'],
      },
    },
    links: {
      'The Voidspire audio tour': { fr: 'Visite audio de la Flèche du Vide', es: 'Visita guiada en audio de la Aguja del Vacío', de: 'Audiotour durch die Leerenspitze', it: 'Audioguida del Pinnacolo del Vuoto' },
    },
  }],
  ['/forever/kalimdor/mount-hyjal/', {
    description: {
      fr: 'Rejoignez le mont Hyjal dans WoW: Forever par la gorge du Sombre-Murmure. Trouvez Hyjal Summit près de Nordrassil et les entrées de Barrow Deeps.',
      es: 'Llega al Monte Hyjal por la Garganta Susurro Oscuro en WoW: Forever. Encuentra Hyjal Summit junto a Nordrassil y las entradas a Barrow Deeps.',
      de: 'Reise in WoW: Forever über die Dunkelflüsterschlucht zum Berg Hyjal. Finde Hyjal Summit bei Nordrassil und die Eingänge zu Barrow Deeps.',
      it: 'Raggiungi il Monte Hyjal dalla Gola di Sussurroscuro in WoW: Forever. Trova Hyjal Summit vicino a Nordrassil e gli ingressi di Barrow Deeps.',
    },
    answers: {
      'How do you get to Mount Hyjal in WoW: Forever?': {
        fr: ['Comment se rendre au mont Hyjal dans WoW: Forever ?', 'Depuis le Berceau-de-l’Hiver, suivez la route qui traverse la gorge du Sombre-Murmure. Les deux factions peuvent prendre le vol vers Fayran Elthas au mont Hyjal après avoir débloqué ce trajet.'],
        es: ['¿Cómo se llega al Monte Hyjal en WoW: Forever?', 'Desde Cuna del Invierno, sigue la carretera por la Garganta Susurro Oscuro. Ambas facciones pueden volar hasta Fayran Elthas en el Monte Hyjal si ya han desbloqueado esa ruta de vuelo.'],
        de: ['Wie kommst du in WoW: Forever zum Berg Hyjal?', 'Folge von Winterquell aus dem Weg durch die Dunkelflüsterschlucht. Wenn du die Flugroute bereits freigeschaltet hast, kannst du mit beiden Fraktionen zu Fayran Elthas am Berg Hyjal fliegen.'],
        it: ['Come si arriva al Monte Hyjal in WoW: Forever?', 'Da Fontefredda, segui la strada attraverso la Gola di Sussurroscuro. Dopo aver sbloccato la tratta, entrambe le fazioni possono prendere il volo fino a Fayran Elthas sul Monte Hyjal.'],
      },
      'Where is the Hyjal Summit raid entrance?': {
        fr: ['Où se trouve l’entrée du raid Hyjal Summit ?', 'L’entrée se trouve près de Nordrassil, aux coordonnées 89,0 / 32,0 sur la carte du mont Hyjal dans WoW: Forever. Le raid est prévu pour 20 personnages de niveau 60.'],
        es: ['¿Dónde está la entrada de la banda Hyjal Summit?', 'La entrada está cerca de Nordrassil, en 89,0 / 32,0 en el mapa del Monte Hyjal de WoW: Forever. Es una banda para 20 jugadores de nivel 60.'],
        de: ['Wo ist der Eingang zum Schlachtzug Hyjal Summit?', 'Der Eingang liegt nahe Nordrassil bei 89,0 / 32,0 auf der Karte des Bergs Hyjal in WoW: Forever. Der Schlachtzug ist für 20 Spieler auf Stufe 60 ausgelegt.'],
        it: ['Dov’è l’ingresso dell’incursione Hyjal Summit?', 'L’ingresso è vicino a Nordrassil, alle coordinate 89,0 / 32,0 sulla mappa del Monte Hyjal in WoW: Forever. L’incursione è per 20 giocatori di livello 60.'],
      },
      'Where do you enter Barrow Deeps from Mount Hyjal?': {
        fr: ['Comment entrer dans Barrow Deeps depuis le mont Hyjal ?', 'Montez la rampe au nord des Contreforts souillés. Ce raid à 10 est aussi accessible depuis le Berceau-de-l’Hiver ou le bastion de Gueule-Noire, en Azshara.'],
        es: ['¿Por dónde se entra en Barrow Deeps desde el Monte Hyjal?', 'Sube por la rampa al norte de las Laderas Corruptas. También puedes entrar a esta banda para 10 jugadores desde Cuna del Invierno o por el Bastión Fauce Negra en Azshara.'],
        de: ['Wie betrittst du Barrow Deeps vom Berg Hyjal aus?', 'Geh die Rampe im Norden der Verderbten Ausläufer hinauf. Weitere Eingänge zum Schlachtzug für 10 Spieler findest du in Winterquell und in der Feste Schwarzschlund in Azshara.'],
        it: ['Da dove si entra a Barrow Deeps dal Monte Hyjal?', 'Sali la rampa nella parte settentrionale delle Alture Contaminate. Puoi entrare in questa incursione per 10 giocatori anche da Fontefredda o da Forte Faucenera, ad Azshara.'],
      },
      'Do you have to fight the Hyjal Summit bosses in order?': {
        fr: ['Les boss de Hyjal Summit doivent-ils être affrontés dans un ordre précis ?', 'Le raid commence par un combat contre un ancien gardien. Ensuite, votre groupe peut choisir entre plusieurs chemins qui traversent les ruines en surface et sous terre avant les derniers combats.'],
        es: ['¿Hay que derrotar a los jefes de Hyjal Summit en orden?', 'La banda empieza con un combate contra un guardián ancestral. Después, tu grupo puede elegir entre varias rutas por las ruinas de la superficie y del subsuelo antes de llegar a los encuentros finales.'],
        de: ['Musst du die Bosse in Hyjal Summit in einer bestimmten Reihenfolge besiegen?', 'Der Schlachtzug beginnt mit einem Kampf gegen einen uralten Wächter. Danach kann deine Gruppe zwischen mehreren Wegen durch die ober- und unterirdischen Ruinen wählen, bevor sie die letzten Gegner erreicht.'],
        it: ['I boss di Hyjal Summit vanno affrontati in un ordine preciso?', 'L’incursione inizia con uno scontro contro un antico guardiano. Poi il gruppo può scegliere tra vari percorsi nelle rovine in superficie e nel sottosuolo prima degli ultimi scontri.'],
      },
    },
    links: {
      'Winterspring map': { fr: 'Carte du Berceau-de-l’Hiver', es: 'Mapa de Cuna del Invierno', de: 'Karte von Winterquell', it: 'Mappa di Fontefredda' },
      'Azshara map': { fr: 'Carte d’Azshara', es: 'Mapa de Azshara', de: 'Karte von Azshara', it: 'Mappa di Azshara' },
    },
  }],
]);

export function atlasTravelLabels(locale) {
  return labels[locale] || labels.en;
}

export function localizedTravelAnswer(path, locale, original) {
  if (!original || locale === 'en') return original;
  const translation = translations.get(path);
  const description = translation?.description[locale];
  if (!description) return undefined;

  const answers = original.answers.flatMap(entry => {
    const translated = translation.answers[entry.question]?.[locale];
    if (!translated) return [];
    const [question, answer] = translated;
    return [{ ...entry, question, answer }];
  });
  const links = original.links.map(link => ({
    ...link,
    label: translation.links[link.label]?.[locale] || link.label,
    href: link.href.startsWith('/') ? localizePath(link.href, locale) : link.href,
  }));
  return { description, answers, links };
}
