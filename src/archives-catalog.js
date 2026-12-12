import { DEFAULT_LOCALE, localizePath } from './i18n.js';
import { videoWatchPath } from './library-paths.js';
import { archiveAliases } from './archives-aliases.js';
import { archiveEditorial } from './archives-editorial.js';
import { classicMachinima } from './archives-machinima-classic.js';
import { modernMachinima } from './archives-machinima-modern.js';
import { publishedArchiveWorks } from './archives-works.js';

export const archivesPath = '/archives/';
export const archiveSubmitPath = '/archives/submit/';
export const archiveWorkPath = (id, locale = DEFAULT_LOCALE) => localizePath(`${archivesPath}${id}/`, locale);
export const archiveExhibitPath = (id, locale = DEFAULT_LOCALE) => localizePath(`${archivesPath}exhibits/${id}/`, locale);
export const archiveCollectionPath = (id, locale = DEFAULT_LOCALE) => localizePath(`${archivesPath}collections/${id}/`, locale);

export function archiveDestinationPath(work, locale = DEFAULT_LOCALE) {
  const canonical = archiveAliases.get(work.id);
  return canonical ? localizePath(canonical, locale) : archiveWorkPath(work.id, locale);
}

const blackTemple = { id: 'black-temple', label: 'Black Temple', path: '/atlas/retail/black-temple/' };
const shadowmoon = { id: 'shadowmoon-valley', label: 'Shadowmoon Valley', path: '/burning-crusade/outland/shadowmoon-valley/' };
const windrunnerSpire = { id: 'windrunner-spire', label: 'Windrunner Spire', path: '/atlas/retail/windrunner-spire/' };
const ghostlands = { id: 'ghostlands', label: 'Ghostlands', path: '/burning-crusade/eastern-kingdoms/ghostlands/' };
const pandaria = { id: 'pandaria', label: 'Pandaria', path: '/mists-of-pandaria/pandaria/' };
const jadeForest = { id: 'the-jade-forest', label: 'The Jade Forest', path: '/mists-of-pandaria/pandaria/the-jade-forest/' };

const archiveCompanions = [
  {
    id: 'harbingers-illidan', title: 'Harbingers: Illidan', kind: 'official-short', origin: 'official',
    description: 'Illidan demands a terrible price from the recruits who would join his fight against the Burning Legion.',
    series: 'Harbingers', year: 2016, language: 'en',
    image: '/src/home-tour-illidan.webp',
    destinations: [{ type: 'watch', url: archiveAliases.get('harbingers-illidan') }],
    places: [{ ...blackTemple, relationship: 'depicted' }, { ...shadowmoon, relationship: 'contextual' }],
    relatedIds: ['black-temple-2020', 'illidan-novel'],
  },
  {
    id: 'illidan-novel', title: 'World of Warcraft: Illidan', kind: 'book', origin: 'official',
    description: 'Follow Illidan and the demon hunters as they prepare a counterattack against the Burning Legion from Outland.',
    credit: 'William King', year: 2016, language: 'en',
    destinations: [{ type: 'details', url: archiveAliases.get('illidan-novel') }],
    places: [{ ...blackTemple, relationship: 'depicted' }, { ...shadowmoon, relationship: 'contextual' }],
    relatedIds: ['harbingers-illidan', 'black-temple-raid-tour'],
  },
  {
    id: 'black-temple-raid-tour', title: 'Black Temple Raid Tour', kind: 'audio-tour', origin: 'wowcosmos',
    description: 'Follow the raid route from the sewers beneath the temple to Illidan’s summit.',
    image: '/src/audio-tours/art/raid-black-temple-illidan.webp',
    destinations: [{ type: 'listen', url: archiveAliases.get('black-temple-raid-tour') }],
    places: [{ ...blackTemple, relationship: 'discussed' }],
    relatedIds: ['black-temple-2020', 'illidan-novel'],
  },
  {
    id: 'sylvanas-novel', title: 'World of Warcraft: Sylvanas', kind: 'book', origin: 'official',
    description: 'Trace Sylvanas Windrunner from her early life in Quel’Thalas through her fight to decide her own fate.',
    credit: 'Christie Golden', year: 2022, language: 'en',
    image: '/src/audio-tours/art/sylvanas-silvermoon-stand.webp',
    destinations: [{ type: 'details', url: archiveAliases.get('sylvanas-novel') }],
    places: [{ ...windrunnerSpire, relationship: 'referenced' }, { ...ghostlands, relationship: 'contextual' }],
    relatedIds: ['three-sisters', 'seasons'],
  },
  {
    id: 'pearl-of-pandaria', title: 'World of Warcraft: Pearl of Pandaria', kind: 'manga', origin: 'official',
    cover: '/src/archive-cover-pearl-of-pandaria.webp',
    description: 'Li Li Stormstout leaves the Wandering Isle to find her uncle Chen and a pearl said to reveal Pandaria.',
    credit: 'Micky Neilson, writer · Sean Galloway, artist', year: 2012, language: 'en',
    destinations: [{ type: 'details', url: archiveAliases.get('pearl-of-pandaria') }],
    places: [{ ...pandaria, relationship: 'referenced' }],
    relatedIds: ['li-lis-travel-journal', 'the-burdens-of-shaohao'],
  },
  {
    id: 'the-burdens-of-shaohao', title: 'The Burdens of Shaohao', kind: 'official-short', origin: 'official',
    description: 'A vision of the Great Sundering sends Pandaria’s last emperor across his homeland to learn how to save his people.',
    year: 2013, language: 'en', credit: 'Blizzard Entertainment',
    image: '/src/audio-tours/art/emperor-shaohao.webp',
    destinations: [{ type: 'watch', url: '/videos/-D--GWwca0g/' }],
    episodes: [
      { id: '-D--GWwca0g', title: 'The Vision', description: 'The Waterspeakers show Shaohao a world about to break.' },
      { id: 'afpRzcAAZVM', title: 'Doubt', description: 'The Jade Serpent asks the emperor to face his own uncertainty.' },
      { id: 'gMEHZPZTAVc', title: 'Despair', description: 'The Red Crane offers Shaohao a lesson in hope.' },
      { id: 'lom_plwy9iA', title: 'Fear', description: 'The Black Ox teaches Shaohao how to stand his ground.' },
      { id: 'BSWYMQEQhEo', title: 'Anger', description: 'On Kun-Lai Summit, Shaohao confronts the rage within him.' },
      { id: 'EREaWhXj4_Q', title: 'The Sundering', description: 'With the world breaking apart, Shaohao makes his final choice.' },
    ].map(episode => ({ ...episode, url: videoWatchPath(episode.id) })),
    feature: {
      audio: {
        id: 'pandaria-mists',
        image: '/src/audio-tours/art/jade-forest.webp',
        description: 'Hear what happened when the mists lifted, from the first landfall in the Jade Forest to the scars left on the Vale.',
      },
      books: [
        { id: 'exploring-azeroth-pandaria', title: 'Exploring Azeroth: Pandaria', description: 'Tour Pandaria with Li Li, Chen, and Catelyn the Blade.' },
        { id: 'pearl-of-pandaria', title: 'Pearl of Pandaria', description: 'Follow Li Li and Chen’s search for a pearl said to reveal Pandaria.' },
        { id: 'chronicle-volume-1', title: 'Warcraft Chronicle, Volume 1', description: 'See where the Great Sundering fits in the history of ancient Azeroth.' },
      ],
      atlasImage: '/src/adventure-pandaria.webp',
    },
    places: [
      { ...pandaria, relationship: 'depicted' },
      { id: 'vale-of-eternal-blossoms', label: 'Vale of Eternal Blossoms', path: '/mists-of-pandaria/pandaria/vale-of-eternal-blossoms/', relationship: 'depicted' },
      { ...jadeForest, relationship: 'depicted' },
      { id: 'krasarang-wilds', label: 'Krasarang Wilds', path: '/mists-of-pandaria/pandaria/krasarang-wilds/', relationship: 'depicted' },
      { id: 'townlong-steppes', label: 'Townlong Steppes', path: '/mists-of-pandaria/pandaria/townlong-steppes/', relationship: 'contextual' },
      { id: 'kun-lai-summit', label: 'Kun-Lai Summit', path: '/mists-of-pandaria/pandaria/kun-lai-summit/', relationship: 'depicted' },
    ],
    relatedIds: ['li-lis-travel-journal', 'pearl-of-pandaria'],
  },
];

export const archiveWorks = [...publishedArchiveWorks, ...classicMachinima, ...modernMachinima, ...archiveCompanions].map(work => {
  const editorial = archiveEditorial[work.id];
  if (!editorial) return work;
  return {
    ...work,
    editorial,
    image: editorial.image ?? work.image,
    imageAlt: editorial.imageAlt ?? work.imageAlt,
    imagePosition: editorial.imagePosition ?? work.imagePosition,
    imageCaption: editorial.imageCaption ?? work.imageCaption,
  };
});
export const archiveWorkById = new Map(archiveWorks.map(work => [work.id, work]));

export const archiveCollections = [
  { id: 'machinima', title: 'Machinima', description: 'Raid trailers, comedy, and music from filmmakers who build their sets in Azeroth.', kinds: ['machinima'], image: '/src/audio-tours/art/black-temple.webp' },
  { id: 'comics', title: 'Comics & Manga', description: 'Free digital issues, illustrated series, and collected editions.', kinds: ['comic', 'motion-comic', 'manga', 'fan-comic', 'adjacent-webcomic'], image: '/src/audio-tours/art/alleria-windrunner.webp' },
  { id: 'fiction', title: 'Stories & Cinematics', description: 'Read the short fiction and watch the moments that shaped Azeroth.', kinds: ['short-story', 'book', 'official-short'], image: '/src/audio-tours/art/emperor-shaohao.webp' },
  { id: 'audio', title: 'Audio & Music', description: 'Full-cast stories, narrated raid tours, Warcraft scores, and community podcasts.', kinds: ['audio-drama', 'audio-tour', 'soundtrack', 'podcast', 'fan-music'], image: '/src/audio-tours/art/suramar.webp' },
  { id: 'community', title: 'Player Culture', description: 'The films, fan comics, costumes, broadcasts, homes, and events made by Warcraft players.', kinds: ['machinima', 'fan-comic', 'podcast', 'housing', 'cosplay', 'event', 'esports', 'community-film', 'fan-art', 'fan-music'], image: '/src/audio-tours/art/stormwind-city.webp' },
  { id: 'universe', title: 'Beyond World of Warcraft', description: 'The strategy games, tabletop campaigns, related worlds, and screen adaptations.', kinds: ['game', 'game-history', 'tabletop', 'film', 'community-film', 'adjacent-webcomic', 'adjacent-series'], image: '/src/adventure-pandaria.webp' },
];

export const archiveCollectionById = new Map(archiveCollections.map(collection => [collection.id, collection]));

export function archiveWorksForCollection(id) {
  const kinds = archiveCollectionById.get(id)?.kinds;
  return kinds ? archiveWorks.filter(work => kinds.includes(work.kind)) : [];
}

const relationshipOrder = { depicted: 0, discussed: 1, referenced: 2, contextual: 3 };
const archivePlaceIndex = new Map();
for (const work of archiveWorks) {
  for (const place of work.places) {
    if (!archivePlaceIndex.has(place.id)) archivePlaceIndex.set(place.id, []);
    archivePlaceIndex.get(place.id).push({ work, place });
  }
}
for (const matches of archivePlaceIndex.values()) {
  matches.sort((left, right) => relationshipOrder[left.place.relationship] - relationshipOrder[right.place.relationship]);
}

export function archiveWorksForPlace(placeId, { edition, expansion, limit = 3 } = {}) {
  const matches = (archivePlaceIndex.get(placeId) || [])
    .filter(({ place }) => (!edition || !place.editions || place.editions.includes(edition))
      && (!expansion || !place.expansions || place.expansions.includes(expansion)))
    .map(({ work }) => work);
  return limit > 0 ? matches.slice(0, limit) : matches;
}

const trailWork = (workId, description) => ({ workId, description });
const trailPlace = (place, description) => ({ title: place.label, href: place.path, description });

export const archiveExhibits = [
  {
    id: 'black-temple', title: 'Black Temple: From Raid to Film',
    description: 'See how Illidan’s fortress became a story for filmmakers, novelists, and the players who stormed it.',
    image: '/src/audio-tours/art/black-temple.webp',
    steps: [
      trailWork('black-temple-2020', 'See the raid through a fan filmmaker’s lens.'),
      trailWork('harbingers-illidan', 'Watch Illidan ask what his recruits are willing to sacrifice.'),
      trailWork('illidan-novel', 'Follow the Illidari’s campaign beyond the walls.'),
      trailWork('black-temple-raid-tour', 'Hear the raid story on the way to Illidan.'),
      trailPlace(blackTemple, 'Open the raid in the atlas.'),
    ],
  },
  {
    id: 'windrunner-sisters', title: 'The Windrunner Sisters',
    description: 'Begin at the sisters’ ancestral home and follow three paths away from it.',
    image: '/src/audio-tours/art/alleria-windrunner.webp',
    steps: [
      trailWork('three-sisters', 'Begin with the reunion in the Ghostlands.'),
      trailPlace(windrunnerSpire, 'Find the family’s ancestral tower on the atlas.'),
      trailWork('seasons', 'Follow Alleria in a later chapter of her story.'),
      trailWork('a-thousand-years-of-war', 'Listen to Alleria and Turalyon’s story in three parts.'),
      trailWork('sylvanas-novel', 'Trace the other side of the family’s history.'),
    ],
  },
  {
    id: 'stories-of-pandaria', title: 'Stories of Pandaria',
    description: 'Follow an emperor’s pilgrimage, a young explorer’s travels, and the stories told along the way.',
    image: '/src/adventure-pandaria.webp',
    steps: [
      trailWork('the-burdens-of-shaohao', 'Start with the emperor’s story.'),
      trailWork('li-lis-travel-journal', 'See Pandaria through a young adventurer’s eyes.'),
      trailWork('pearl-of-pandaria', 'Find Li Li and Chen’s illustrated adventure.'),
      trailPlace(jadeForest, 'Visit the Jade Forest on the atlas.'),
    ],
  },
].map(exhibit => ({
  ...exhibit,
  steps: exhibit.steps.filter(step => !step.workId || archiveWorkById.has(step.workId)),
}));

export const archiveExhibitById = new Map(archiveExhibits.map(exhibit => [exhibit.id, exhibit]));

export const archivePaths = [
  archivesPath,
  archiveSubmitPath,
  ...archiveCollections.filter(collection => archiveWorksForCollection(collection.id).length).map(collection => archiveCollectionPath(collection.id)),
  ...archiveExhibits.map(exhibit => archiveExhibitPath(exhibit.id)),
  ...archiveWorks.filter(work => !archiveAliases.has(work.id)).map(work => archiveWorkPath(work.id)),
];
