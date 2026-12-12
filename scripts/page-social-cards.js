import {
  archiveCollectionPath, archiveCollections, archiveExhibitPath, archiveExhibits, archivePaths,
  archivesPath, archiveSubmitPath, archiveWorkPath, archiveWorks,
} from '../src/archives-catalog.js';
import {
  dataAtlasPath, expansionsPath, faqPath, fieldGuidePath, galleryPath, guidesPath, talentsPath, itemBrowsePath, itemComparePath, itemLootPath, itemsPath,
  newsPath, questHelpPath, searchPath, triviaPath, wowAchievementsPath,
} from '../src/library-paths.js';
import { questGuides } from '../src/quest-help-links.js';
import { expansionReleases } from './expansion-release-data.js';
import { guideRoutes } from './guide-catalogue.js';
import { classArtPath, classes, classesPath } from './class-catalogue.js';
import { chainPath, editions } from './quest-chains.js';
import { itemBrowsePreview } from './item-browse-preview.js';
import { achievementCategories, achievementRecords } from './wow-achievements-data.js';

const artwork = id => `src/audio-tours/art/${id}.webp`;
const archiveArt = 'brand/social/library-archive.jpg';
const guideArt = 'src/home-card-midnight.webp';
const questArt = 'src/quest-art/frontier.webp';
const archivePages = new Set(archivePaths);
const cardByRoute = new Map();

function addCard(route, title, kicker, backdrop, options = {}) {
  const { slug = route.slice(1, -1).replaceAll('/', '-'), ...details } = options;
  cardByRoute.set(route, {
    path: `/social/${slug}.png`,
    type: 'image/png',
    width: 1200,
    height: 630,
    title,
    kicker,
    backdrop,
    alt: [title, details.subtitle, kicker, 'WoWCosmos'].filter(Boolean).join(' · '),
    layout: 'editorial',
    ...details,
  });
}

addCard(classesPath, 'World of Warcraft Classes', 'Races, talents and lore', classArtPath('classes').slice(1));
for (const entry of classes) {
  addCard(entry.path, entry.name, entry.places[0][0], classArtPath(entry.id).slice(1));
}

addCard(archivesPath, 'Azeroth Archives', 'Warcraft culture & history', 'src/archives-cover.webp', {
  subtitle: 'Stories, art and the people behind them',
  theme: 'gilded',
});
addCard(archiveSubmitPath, 'Suggest a work', 'Azeroth Archives', archiveArt, { theme: 'gilded' });

for (const [collection, entries, pathFor] of [
  ['Collection', archiveCollections, archiveCollectionPath],
  ['Exhibit', archiveExhibits, archiveExhibitPath],
  ['', archiveWorks, archiveWorkPath],
]) {
  for (const { id, title, image } of entries) {
    const path = pathFor(id);
    if (archivePages.has(path)) {
      addCard(path, title, 'Azeroth Archives', image?.startsWith('/src/') ? image.slice(1) : archiveArt, {
        theme: 'gilded',
        subtitle: collection,
      });
    }
  }
}

const expansionArt = {
  classic: artwork('blackrock-mountain'),
  'burning-crusade': 'src/adventure-outland.webp',
  wrath: artwork('raid-icecrown-frozen-throne'),
  cataclysm: artwork('deathwing-cataclysm-stormwind'),
  mists: 'src/adventure-pandaria.webp',
  warlords: artwork('raid-blackrock-foundry-blackhand'),
  legion: artwork('suramar'),
  'battle-for-azeroth': artwork('jaina-lord-admiral'),
  shadowlands: 'src/shadowlands-ardenweald.webp',
  dragonflight: 'src/social-galaxy-dragonflight.webp',
  'the-war-within': 'src/social-galaxy-the-war-within.webp',
  midnight: guideArt,
  forever: 'src/home-card-forever.webp',
};
const patchArt = {
  '1.6': artwork('nefarian'),
  '1.7': artwork('hakkar'),
  '1.9': artwork('cthun'),
  '1.11': artwork('kelthuzad'),
  '2.1': artwork('black-temple'),
  '2.4': artwork('raid-sunwell-kiljaeden'),
  '3.1': 'src/ulduar-observatory.webp',
  '3.3': artwork('raid-icecrown-frozen-throne'),
  '4.1': artwork('boss-jindo-the-hexxer'),
  '4.2': artwork('ragnaros'),
  '4.3': artwork('boss-spine-of-deathwing'),
  '5.2': artwork('lei-shen'),
  '5.4': artwork('raid-siege-orgrimmar-garrosh'),
  '6.2': artwork('boss-archimonde'),
  '7.1': artwork('karazhan'),
  '7.2': artwork('tomb-of-sargeras'),
  '7.3': artwork('antorus'),
  '8.2': artwork('queen-azshara'),
  '8.3': artwork('nzoth'),
  '9.1': artwork('boss-sylvanas-windrunner'),
  '10.1': artwork('boss-echo-of-neltharion'),
  '10.1.5': artwork('nozdormu'),
  '10.2': artwork('raid-amirdrassil-fyrakk'),
  '11.1': artwork('boss-chrome-king-gallywix'),
  '11.2': 'src/lore-karesh.webp',
  '12.0.5': 'src/lore-silvermoon.webp',
};
const releaseArt = 'src/home-hero-cosmos.webp';
addCard(expansionsPath, 'WoW Expansions & Patches', 'Warcraft release history', releaseArt, {
  theme: 'astral',
});
for (const release of expansionReleases) {
  const route = `${expansionsPath}${release.id}/`;
  const backdrop = expansionArt[release.id] ?? releaseArt;
  addCard(route, release.name, 'Warcraft release history', backdrop);
  for (const patch of release.patches) {
    addCard(`${route}${patch.id}/`, patch.name, `Patch ${patch.version}`, patchArt[patch.version] ?? backdrop, {
      subtitle: release.name,
    });
  }
}

const guideTopicArt = {
  'retail/midnight': 'src/lore-silvermoon.webp',
  'retail/delves': artwork('brann-bronzebeard'),
  'forever/raids': artwork('onyxia'),
  'forever/dungeons': artwork('blackrock-mountain'),
  'forever/world-map': 'src/social-azeroth-forever.webp',
  'tbc-classic/attunements': artwork('karazhan'),
  'tbc-classic/reputation': artwork('shattrath-city'),
  'mop-classic/reputation': artwork('taran-zhu'),
};
const editionThemes = { retail: 'astral', forever: 'gilded', 'tbc-classic': 'ember', 'mop-classic': 'verdant' };
for (const [route, { edition, guide, fieldGuide, entry }] of guideRoutes) {
  if (entry) {
    const backdrop = entry.art.src.startsWith('/src/') ? entry.art.src.slice(1) : 'src/adventure-pandaria.webp';
    addCard(route, entry.title, 'Warcraft Field Guide', backdrop, { theme: 'gilded' });
  } else if (fieldGuide) {
    addCard(fieldGuidePath, fieldGuide.title, 'World of Warcraft', artwork('stormwind-city'), {
      subtitle: 'Characters, factions and places',
      theme: 'gilded',
    });
  } else if (edition) {
    const articleArt = guide?.art?.caption && guide.art.src.startsWith('/src/') ? guide.art.src.slice(1) : null;
    const backdrop = articleArt ?? guideTopicArt[`${edition.id}/${guide?.slug}`] ?? edition.art.slice(1);
    addCard(route, guide?.topic ?? `${edition.title} Guides`, 'World of Warcraft guides', backdrop, {
      subtitle: guide ? edition.title : '',
      theme: editionThemes[edition.id],
    });
  } else {
    addCard(guidesPath, 'World of Warcraft Guides', 'Builds, routes & walkthroughs', guideArt, {
      subtitle: 'Retail, Forever and Classic',
      theme: 'astral',
    });
  }
}

addCard(faqPath, 'World of Warcraft FAQ', 'Answers for new and returning players', artwork('stormwind-city'), {
  theme: 'tide',
});
for (const edition of editions) {
  addCard(chainPath(edition), 'The Defias Brotherhood', edition.title, artwork('edwin-vancleef'), {
    slug: `quest-chains-defias-brotherhood-${edition.id}`,
    subtitle: 'From Sentinel Hill to the Deadmines',
    theme: 'ember',
  });
}
addCard(talentsPath, 'WoW Talent Calculators', 'Find your class and plan your build', guideArt);
addCard(questHelpPath, 'WoW Quests', 'Quest search, chains & guides', questArt, { theme: 'verdant' });
const questHelpArt = {
  barrens: 'src/adventure-kalimdor.webp',
  westfall: artwork('edwin-vancleef'),
  duskwood: artwork('stratholme'),
};
for (const { path, name, maps } of questGuides) {
  addCard(path, name, 'WoW Quest Help', questHelpArt[maps[0]?.zoneKey] ?? questArt, { theme: 'verdant' });
}
addCard(`${newsPath}talebound-december-11-hotfix/`, 'Talebound hotfixes', 'World of Warcraft news', 'src/lore-silvermoon.webp', {
  subtitle: 'The Silvermoon reward route',
  theme: 'gilded',
});
const achievementArt = 'src/wow-achievements-hero.webp';
addCard(wowAchievementsPath, 'WoW Achievements', 'World of Warcraft guides', achievementArt);
for (const { id, name } of achievementCategories) {
  addCard(`${wowAchievementsPath}category/${id}/`, `${name} Achievements`, 'World of Warcraft', achievementArt);
}
for (const { slug, name, categoryId, icon } of achievementRecords) {
  const category = achievementCategories.find(({ id }) => id === categoryId);
  const backdrop = icon?.startsWith('/src/') ? icon.slice(1) : achievementArt;
  addCard(`${wowAchievementsPath}${slug}/`, name, 'WoW Achievement Guide', backdrop, { subtitle: category?.name });
}
addCard(searchPath, 'Search WoWCosmos', 'Explore the Warcraft atlas', 'src/home-hero-cosmos.webp', {
  subtitle: 'Places, guides, lore and more',
  theme: 'astral',
});
addCard(newsPath, 'World of Warcraft News', 'Raid updates & hotfixes', 'src/news-forever-raids-wide.webp', {
  theme: 'ember',
});
addCard(itemsPath, 'WoW Items & Mounts', 'World of Warcraft acquisition guides', 'src/item-art-ashes-of-alar.webp', {
  theme: 'ember',
});
addCard(itemBrowsePath, 'Retail Item Catalogue', 'World of Warcraft item drops', artwork('blackrock-mountain'), {
  ...itemBrowsePreview,
  theme: 'gilded',
});
addCard(itemComparePath, 'Compare WoW gear', 'Items & Mounts', 'src/item-art-arachnofrost-vest.webp', {
  subtitle: 'Armor, item levels and stat changes',
  theme: 'gilded',
});
addCard(itemLootPath, 'Retail Loot Lookup', 'World of Warcraft item drops', artwork('blackrock-mountain'), {
  theme: 'gilded',
});
addCard(dataAtlasPath, 'WoW Data Atlas', 'World of Warcraft in numbers', 'src/data-atlas-observatory.webp', {
  slug: 'data-atlas',
  theme: 'tide',
});

addCard(galleryPath, 'Art Gallery', 'World of Warcraft', artwork('jaina-lord-admiral'), {
  layout: 'section',
  subtitle: 'Concept art, portraits & scenes from Azeroth',
  alt: 'World of Warcraft Art Gallery with an illustration of Jaina Proudmoore.',
});
addCard(triviaPath, 'WoWCosmos Trivia', 'World of Warcraft quiz', 'src/home-hero-cosmos.webp', {
  layout: 'section',
  subtitle: 'Six categories. Three difficulties.',
  hero: 'src/trivia-crest.webp',
  alt: 'WoWCosmos Trivia with a celestial crest set with six jewels',
});

export const pageSocialCards = [...cardByRoute.values()];
export const pageSocialCard = route => cardByRoute.get(route);
