import { talentRoutes } from './talent-catalogue.js';
import { archivePaths, archivesPath, archiveWorkPath, archiveWorks } from '../src/archives-catalog.js';
import { audioTours } from '../src/audio-tours-data.js';
import { getArtworkGalleryCatalog } from '../src/artwork-gallery-data.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { escape as escapeXml } from '../src/cartography.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { DEFAULT_LOCALE, LOCALES, localizePath, tr } from '../src/i18n.js';
import { libraryPaths } from './library-catalog.js';
import { galleryPagePaths, galleryPageSize } from './gallery-page.js';
import { instanceDirectoryPath } from './instance-directory-page.js';
import { dataAtlasReportPaths } from './data-atlas-page.js';
import { expansionReleasePaths } from './expansion-pages.js';
import { guideRoutes } from './guide-catalogue.js';
import { classPaths, classesPath } from './class-catalogue.js';
import { questChainPaths } from './quest-chains.js';
import { questRecordIds } from './quest-catalog.js';
import { questRecordPath } from '../src/quest-record-links.js';
import { itemLootNames } from './item-loot-page.js';
import { itemPaths } from './items-page.js';
import { wowAchievementPaths } from './wow-achievements-page.js';
import { newsPaths } from './atlas-news-page.js';
import { policyPages } from './policy-pages.js';
import { questHelpPath, questHelpPaths } from './quest-help-content.js';
import {
  addonPath,
  bossQuizPath,
  bossQuizPartyPath,
  communityPath,
  dataAtlasPath,
  expansionsPath,
  faqPath,
  guidesPath,
  talentsPath,
  galleryPath,
  itemBrowsePath, itemRecordPath, itemsPath,
  libraryPath,
  merchandisePath,
  modelsEmbedDocsPath,
  modelsPath,
  newsPath,
  playPath,
  spacePath,
  storeDigitalPath,
  storePath,
  toursPath,
  triviaPath,
  videosPath,
  videoWatchPath,
  wowAchievementsPath,
} from '../src/library-paths.js';
import { loreVideos, youtubePlayerUrl, youtubeThumbUrl } from '../src/lore-videos.js';
import { tourPaths } from './tours-page.js';
import { canonicalSocialEntries, socialDestination, socialPath } from '../src/social-catalog.js';

const itemSitemapPath = '/sitemap-items.xml';
const questSitemapPath = '/sitemap-quests.xml';
const videoSitemapPath = '/sitemap-videos.xml';
const gallerySitemapPath = '/sitemap-gallery.xml';

const totalUnique3DModels = new Set([
  ...Object.values(boss3DManifest).map(entry => entry.file),
  ...Object.values(showcase3DManifest).map(entry => entry.file),
]).size;

export const modelDetailPaths = canonicalModelEntries.map(entry => `${modelsPath}${entry.slug}/`);

function canonicalPaths() {
  return [
    '/',
    ...canonicalSocialEntries().map(socialPath),
    playPath,
    bossQuizPath,
    bossQuizPartyPath,
    spacePath,
    addonPath,
    ...tourPaths,
    ...galleryPagePaths(),
    modelsPath,
    modelsEmbedDocsPath,
    ...libraryPaths,
    videosPath,
    ...loreVideos.map(video => videoWatchPath(video.id)),
    merchandisePath,
    storePath,
    storeDigitalPath,
    communityPath,
    ...archivePaths,
    ...questHelpPaths,
    ...policyPages.keys(),
  ];
}

function renderUrlset(origin, locale, paths, monolingualPaths = []) {
  // A new build does not establish when each page's content last changed.
  const urls = paths.map(path => {
    const loc = escapeXml(new URL(localizePath(path, locale), origin).href);
    const alternates = [
      ...LOCALES.map(code => {
        const href = escapeXml(new URL(localizePath(path, code), origin).href);
        return `    <xhtml:link rel="alternate" hreflang="${code}" href="${href}"/>`;
      }),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(new URL(localizePath(path, DEFAULT_LOCALE), origin).href)}"/>`,
    ];
    return `  <url>\n    <loc>${loc}</loc>\n${alternates.join('\n')}\n  </url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    ...monolingualPaths.map(path => `  <url><loc>${escapeXml(new URL(path, origin).href)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
}

function renderSitemapIndex(origin) {
  const paths = [
    ...LOCALES.map(locale => `/sitemap-${locale}.xml`),
    ...LOCALES.map(locale => `/sitemap-models-${locale}.xml`),
    videoSitemapPath,
    gallerySitemapPath,
    itemSitemapPath,
    questSitemapPath,
  ];
  const sitemaps = paths.map(path => {
    const loc = escapeXml(new URL(path, origin).href);
    return `  <sitemap><loc>${loc}</loc></sitemap>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemaps,
    '</sitemapindex>',
    '',
  ].join('\n');
}

function renderLocaleSitemap(origin, locale) {
  return renderUrlset(origin, locale, canonicalPaths(),
    locale === DEFAULT_LOCALE ? [
      dataAtlasPath, ...dataAtlasReportPaths, faqPath, triviaPath, instanceDirectoryPath,
      ...questChainPaths, ...itemPaths, itemBrowsePath, ...wowAchievementPaths,
      ...newsPaths, ...expansionReleasePaths, ...guideRoutes.keys(), ...talentRoutes.keys(), ...classPaths,
    ] : []);
}

function renderModelsLocaleSitemap(origin, locale) {
  return renderUrlset(origin, locale, modelDetailPaths);
}

function renderGallerySitemap(origin) {
  const artwork = getArtworkGalleryCatalog();
  const pages = galleryPagePaths().flatMap((path, index) => [
    '  <url>',
    `    <loc>${escapeXml(new URL(path, origin).href)}</loc>`,
    ...artwork.slice(index * galleryPageSize, (index + 1) * galleryPageSize).map(({ src }) =>
      `    <image:image><image:loc>${escapeXml(new URL(src, origin).href)}</image:loc></image:image>`),
    '  </url>',
  ]);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...pages,
    '</urlset>',
    '',
  ].join('\n');
}

function renderVideoSitemap(origin) {
  const archiveVideos = archiveWorks.flatMap(work => {
    const video = work.destinations.find(destination => destination.type === 'watch' && destination.videoId);
    if (!/^[A-Za-z0-9_-]{11}$/.test(video?.videoId ?? '')
      || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(work.published ?? '')
      || Number.isNaN(Date.parse(work.published))) return [];
    return [{
      id: video.videoId,
      path: archiveWorkPath(work.id),
      title: work.title,
      summary: work.description,
      uploadDate: work.published,
      durationSeconds: work.durationSeconds,
    }];
  });
  const videos = [
    ...loreVideos.map(video => ({ ...video, path: videoWatchPath(video.id) })),
    ...archiveVideos,
  ];
  const entries = LOCALES.flatMap(locale => videos.map(video => {
    const url = new URL(localizePath(video.path, locale), origin).href;
    return [
      '  <url>',
      `    <loc>${escapeXml(url)}</loc>`,
      '    <video:video>',
      `      <video:thumbnail_loc>${escapeXml(youtubeThumbUrl(video.id))}</video:thumbnail_loc>`,
      `      <video:title>${escapeXml(tr(video.title, locale))}</video:title>`,
      `      <video:description>${escapeXml(tr(video.summary, locale))}</video:description>`,
      `      <video:player_loc>${escapeXml(youtubePlayerUrl(video.id))}</video:player_loc>`,
      ...(Number.isInteger(video.durationSeconds) && video.durationSeconds > 0 && video.durationSeconds <= 28800
        ? [`      <video:duration>${video.durationSeconds}</video:duration>`] : []),
      ...(video.uploadDate ? [`      <video:publication_date>${escapeXml(video.uploadDate)}</video:publication_date>`] : []),
      '    </video:video>',
      '  </url>',
    ].join('\n');
  }));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}

function renderLlmsTxt(origin) {
  const page = hash => new URL(socialPath(socialDestination(hash)), origin).href;
  const sitemap = new URL('/sitemap.xml', origin).href;
  const formattedModels = totalUnique3DModels.toLocaleString('en-US');
  const formattedPages = canonicalModelEntries.length.toLocaleString('en-US');
  return `# WoWCosmos

> WoWCosmos is an interactive fan atlas of the World of Warcraft universe. Explore Azeroth as a globe, zoom into continents, zones and cities, or open Worlds to browse the Great Dark Beyond and other realms.

Use the timeline to switch between Classic, Retail expansion eras, and World of Warcraft: Forever. An era controls which destinations are available. Use the directory to search for a place, or select a place on the map and open Lore & places for its background, portals and connected destinations. On mobile, Browse groups destinations by realm and Map opens the spatial view.

Retail offers cartographic and lore layouts for Azeroth. Supported eras have travel overlays, and Cinematic mode tours selected locations. Where available, Published map opens the source chart. In Lore & places, use Share to copy a link that preserves the destination and its edition or era.

The atlas combines Blizzard's in-game cartography with destinations documented in Warcraft lore. Some worlds and landmarks are illustrated from descriptions. Positions, scale, distances and connections can be approximate. WoWCosmos is a fan project. World of Warcraft, its expansion logos and Blizzard game artwork belong to Blizzard Entertainment.

## Language editions

WoWCosmos is available in five languages: English at \`/\` (default), French at \`/fr/\`, Spanish at \`/es/\`, German at \`/de/\`, and Italian at \`/it/\`:

- [Français](${new URL('/fr/', origin).href}): French edition of the atlas, Warcraft Lore Library, and catalogue.
- [Español](${new URL('/es/', origin).href}): Spanish edition of the atlas, Warcraft Lore Library, and catalogue.
- [Deutsch](${new URL('/de/', origin).href}): German edition of the atlas, Warcraft Lore Library, and catalogue.
- [Italiano](${new URL('/it/', origin).href}): Italian edition of the atlas, Warcraft Lore Library, and catalogue.

## Start exploring

- [WoWCosmos home](${new URL('/', origin).href}): Choose your Warcraft world (Forever, Retail Midnight, or Classic) and explore audio tours, achievements, lore library, videos, community, and merchandise.
- [WoWCosmos atlas](${page('')}): Open the Great Dark Beyond in the current Retail era.
- [Azeroth in Retail](${page('#retail/world')}): Rotate the globe and explore continents, zones and cities.
- [Azeroth in Classic](${page('#classic/world')}): View the world with the Classic map catalog.
- [Azeroth in Forever](${page('#world')}): Explore the Forever map catalog.
- [Worlds in Legion](${page('#retail/era/legion/worlds')}): See which destinations and realms are available in the Legion era.

## Featured destinations

- [Outland](${page('#retail/outland')}): Explore the shattered world linked to Azeroth through the Dark Portal.
- [Draenor](${page('#retail/draenor')}): Explore Draenor as depicted in Warlords of Draenor.
- [Argus](${page('#retail/argus')}): Find Krokuun, Eredath and the Antoran Wastes.
- [K’aresh](${page('#retail/karesh')}): Explore the shattered world and Tazavesh.
- [Shadowlands](${page('#retail/shadowlands')}): Browse the realms of the afterlife.
- [White Lady](${page('#retail/worlds/moon/white-lady')}): Inspect the larger, pale moon of Azeroth.
- [Blue Child](${page('#retail/worlds/moon/blue-child')}): Inspect Azeroth's smaller, blue moon.

## Games, guides and tools

- [World of Warcraft Classes](${new URL(classesPath, origin).href}): Compare classes across game versions, see their Legion artifacts, and discover their stories and creators.
- [WoW Talent Calculators](${new URL(talentsPath, origin).href}): Plan and share a talent build for your version of WoW.
- [World of Warcraft Guides](${new URL(guidesPath, origin).href}): Browse game-edition guides and the illustrated Warcraft Field Guide to factions and notable characters.
- [Azeroth by the Numbers](${new URL(dataAtlasPath, origin).href}): Explore atlas records, modeled settlement populations, expansion history, and the Barrens before and after the Shattering.
- [World of Warcraft expansion and patch history](${new URL(expansionsPath, origin).href}): Browse the launch timeline and content patches, with playable atlas destinations and additions by release.
- [Quests](${new URL(questHelpPath, origin).href}): Look up quests, follow quest chains, find missing NPCs, and copy in-game waypoints.
- [World of Warcraft FAQ](${new URL(faqPath, origin).href}): Search answers about WoW editions, coordinates, questing, characters and world size.
- [WoW Achievements](${new URL(wowAchievementsPath, origin).href}): Browse Retail achievement guides with objectives, points, rewards and related routes.
- [Items & Mounts](${new URL(itemsPath, origin).href}): Find how to obtain selected items and mounts, with loot sources and atlas routes.
- [Warcraft News](${new URL(newsPath, origin).href}): Read player-facing game updates with links to affected atlas locations.
- [WoWCosmos Trivia](${new URL(triviaPath, origin).href}): Play a free World of Warcraft quiz across six categories and three difficulties, with explanations and links to the atlas, lore and models.
- [WoWGuesser](${new URL(playPath, origin).href}): Play the 360-degree Azeroth GeoGuessr-style geography challenge across Normal, Heroic, and Mythic tiers, Daily Azeroth seeds, Lore Rivals, and shareable friend challenges.
- [Who's That Raid Boss?!](${new URL(bossQuizPath, origin).href}): Guess World of Warcraft Raid Bosses, World Bosses, Heroes, and Battle Pets from live 3D silhouettes across Easy, Medium, Hard, and Insane modes with Daily Challenges, Ranked Leaderboards, and Borderlands comic reveals.
- [Great Dark Beyond Space Sim](${new URL(spacePath, origin).href}): Pilot iconic Warcraft starships across Azeroth, Argus, Outland, Draenor, and K'aresh in a 3D space flight simulator.
- [WoWCosmos World of Warcraft Addon](${new URL(addonPath, origin).href}): Download the free in-game companion addon (core + optional Chronicles and Raid Lore audio packs) for Retail (Midnight / The War Within) and Classic, with a World Map Lore Side Drawer and ${audioTours.length} narrated audio tours.
- [Narrated Audio Tours](${new URL(toursPath, origin).href}): Browse ${audioTours.length} guided Expansion Stories, Character Sagas, World Chronicles, and Raid Lore Tours (narrated in English) and launch any tour directly into the autoplaying atlas.
- [Warcraft Artwork Gallery](${new URL(galleryPath, origin).href}): Search and filter official Blizzard Entertainment artwork, WoWCosmos concept art, and credited community artwork featured across our Audio Tours with source attribution links.
- [3D Model Viewer](${new URL(modelsPath, origin).href}): Explore ${formattedModels} animated World of Warcraft 3D bosses, heroes, legendary weapons, mounts, world bosses, starships, and monuments in full screen with dedicated lore dossiers across ${formattedPages} individual model pages (\`/models/<slug>/\`), skeletal animations, Borderlands comic splashes, side-by-side scale compare, and 360-degree video export.
- [3D Model Embed API & Developer Docs](${new URL(modelsEmbedDocsPath, origin).href}): Embed any of ${formattedModels}+ animated World of Warcraft 3D models on fan sites, guild portals, wikis, and blogs with a single iframe tag, live playground, and JavaScript postMessage API.
- [Warcraft Lore Library](${new URL(libraryPath, origin).href}): Browse physical books by title, author, or category and see where they connect to the atlas.
- [Warcraft Lore Videos](${new URL(videosPath, origin).href}): Watch verified Warcraft lore videos, novel recaps, and official Blizzard animated shorts linked to Azeroth’s map and library.
- [WoWCosmos Store](${new URL(storePath, origin).href}): Browse the unified store hub for Warcraft books, physical collectibles, and digital game keys.
- [Digital Store](${new URL(storeDigitalPath, origin).href}): Compare Battle.net gift cards, World of Warcraft game time, and expansion keys.
- [Merchandise](${new URL(merchandisePath, origin).href}): Explore Warcraft figures, games, and accessories with links to the Blizzard Gear Store and Amazon.
- [Azeroth Archives](${new URL(archivesPath, origin).href}): Explore original Warcraft comics, fan films, audio stories, and player history through the places they connect to.
- [Warcraft Community Hub](${new URL(communityPath, origin).href}): Browse top World of Warcraft influencers, lore creators, ranked fan-made websites, and interactive Azeroth maps.
- [Sitemap](${sitemap}): Sitemap index linking to five core language sitemaps, five dedicated 3D model sitemaps, and a video sitemap covering all five languages.
- [Contributing guide](https://raw.githubusercontent.com/AdamJSturrock/wowcosmos/main/CONTRIBUTING.md): Local setup, map review and contribution guidance.
`;
}

export const siteDiscovery = new Map([
  ['/sitemap.xml', { contentType: 'application/xml; charset=utf-8', render: renderSitemapIndex }],
  ...LOCALES.map(locale => [
    `/sitemap-${locale}.xml`,
    { contentType: 'application/xml; charset=utf-8', render: origin => renderLocaleSitemap(origin, locale) },
  ]),
  ...LOCALES.map(locale => [
    `/sitemap-models-${locale}.xml`,
    { contentType: 'application/xml; charset=utf-8', render: origin => renderModelsLocaleSitemap(origin, locale) },
  ]),
  [videoSitemapPath, { contentType: 'application/xml; charset=utf-8', render: renderVideoSitemap }],
  [gallerySitemapPath, { contentType: 'application/xml; charset=utf-8', render: renderGallerySitemap }],
  [itemSitemapPath, {
    contentType: 'application/xml; charset=utf-8',
    render: origin => renderUrlset(origin, DEFAULT_LOCALE, [], itemLootNames().map(([id]) => itemRecordPath(id))),
  }],
  [questSitemapPath, {
    contentType: 'application/xml; charset=utf-8',
    render: origin => renderUrlset(origin, DEFAULT_LOCALE, [], questRecordIds().map(id => questRecordPath(id))),
  }],
  ['/robots.txt', {
    contentType: 'text/plain; charset=utf-8',
    render: origin => `User-agent: *\nAllow: /\nDisallow: /atlas-redirects.json\nDisallow: /models-dossier.json\nDisallow: /quest-record-data/\n\nSitemap: ${new URL('/sitemap.xml', origin).href}\n`,
  }],
  ['/llms.txt', { contentType: 'text/plain; charset=utf-8', render: renderLlmsTxt }],
]);
