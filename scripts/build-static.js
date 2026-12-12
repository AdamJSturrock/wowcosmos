import { renderTalentPage } from './talent-pages.js';
import { talentDataPaths, talentRoutes } from './talent-catalogue.js';
import { rmSync } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { loadAllLocales, LOCALES, localizePath } from '../src/i18n.js';
import { archiveAliases } from '../src/archives-aliases.js';
import { archivePaths, archiveWorkPath } from '../src/archives-catalog.js';
import { renderArchiveRoute } from './archive-routes.js';
import { libraryBooks, libraryIndexPath, renderLibraryIndex } from './library-catalog.js';
import { libraryCardPath, libraryCards } from './library-metadata.js';
import { renderLibraryPage } from './library-pages.js';
import { coverPath, coverWidths, downloadableCover, renderCoverFallbackRedirects } from './library-cover-sources.js';
import { renderCoverVariants } from './library-cover-images.js';
import { renderAddonPage } from './addon-page.js';
import { renderCommunityPage } from './community-page.js';
import { renderDigitalStorePage, renderStoreHubPage } from './digital-store-page.js';
import { expansionReleasePaths, renderExpansionReleasePage } from './expansion-pages.js';
import { renderFaqPage } from './faq-page.js';
import { dataAtlasReportPaths, renderDataAtlasPage } from './data-atlas-page.js';
import { buildDataAtlasReports } from './data-atlas-reports.js';
import { questHelpPaths } from './quest-help-content.js';
import { renderQuestHelpPage } from './quest-help-page.js';
import { questChainPages, questChainRedirects } from './quest-chains.js';
import { questCatalogShards, questRecordFiles } from './quest-catalog.js';
import { renderQuestChainsPage } from './quest-chains-page.js';
import { guideRoutes } from './guide-catalogue.js';
import { classPaths } from './class-catalogue.js';
import { renderClassesPage } from './classes-page.js';
import { renderGuidesPage } from './guides-page.js';
import { itemBrowsePaths, renderItemBrowsePage } from './item-browse-page.js';
import { itemPaths, renderItemsPage } from './items-page.js';
import { wowAchievementPaths, renderWowAchievementsPage } from './wow-achievements-page.js';
import { itemLootShards, itemSearchNameShards, renderItemLootPage } from './item-loot-page.js';
import { renderItemComparePage } from './item-compare-page.js';
import { newsPaths, renderAtlasNewsPage } from './atlas-news-page.js';
import { homeSocialImagePath, renderHomePage } from './home-page.js';
import { renderMerchandisePage } from './merchandise-page.js';
import { renderModelsEmbedDocsPage } from './models-embed-docs-page.js';
import { renderModelsEmbedPage } from './models-embed-page.js';
import { renderModelsPage } from './models-page.js';
import { buildModelDossierData } from './build-model-dossier-data.mjs';
import { renderBossQuizPage } from './boss-quiz-page.js';
import { renderBossQuizPartyPage } from './boss-quiz-party-page.js';
import { renderPlayPage } from './play-page.js';
import { renderSpacePage } from './space-page.js';
import { renderNotFoundPage } from './not-found-page.js';
import { renderToursPage, tourCards, tourSocialImagePath } from './tours-page.js';
import { galleryCataloguePath, galleryPagePaths, renderGalleryCatalogue, renderGalleryPage } from './gallery-page.js';
import { instanceDirectoryPath, renderInstanceDirectoryPage } from './instance-directory-page.js';
import { renderTriviaPage } from './trivia-page.js';
import { renderVideoWatchPage } from './video-watch-page.js';
import { renderVideosPage } from './videos-page.js';
import { loreVideos } from '../src/lore-videos.js';
import {
  addonPath, bookPath, bossQuizPartyPath, bossQuizPath, communityPath, dataAtlasPath, faqPath, itemComparePath, itemLootPath, libraryPath, merchandisePath,
  modelsEmbedDocsPath, modelsEmbedPath, modelsPath, playPath, spacePath,
  storeDigitalPath, storePath,
  tourPath, toursPath, triviaPath, videosPath, videoWatchPath,
} from '../src/library-paths.js';
import { policyPages, renderPolicyPage } from './policy-pages.js';
import { renderLandingCard, renderLibraryCard, renderSectionCard, renderSocialCard, renderTourCard, sectionSocialCards } from './render-social-card.js';
import { audioTours } from '../src/audio-tours-data.js';
import { siteDiscovery } from './site-discovery.js';
import { buildSearchIndexes } from './build-search-index.js';
import { renderSearchPage, searchPath } from './search-page.js';
import { legacyAtlasPaths, productionOrigin, renderSocialPage, socialCards } from './social-pages.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { atlasRedirectManifest } from '../server/atlas-redirect.js';
import { verifyEditorialDist } from './verify-editorial-seo.js';
import { atomicPublishDist, cleanupStaleStagingDirs, verifyDist } from './verify-dist.js';

await loadAllLocales(['core', 'lore', 'catalogue', 'videos', 'community', 'audio', 'instances']);

const project = new URL('../', import.meta.url);
const finalOutput = new URL('dist/', project);
const output = new URL(`.dist-staging-${process.pid}-${Date.now()}/`, project);
const origin = new URL(process.env.SITE_ORIGIN || productionOrigin).origin;
const rawTemplate = await readFile(new URL('index.html', project), 'utf8');

async function inlineCssFile(fileUrl, seen = new Set()) {
  const key = fileUrl.href;
  if (seen.has(key)) return '';
  seen.add(key);
  const css = await readFile(fileUrl, 'utf8');
  const lines = css.split('\n');
  const out = [];
  for (const line of lines) {
    const match = /^\s*@import\s+['"](\.[^'"]+)['"]\s*;\s*$/.exec(line);
    if (match) {
      out.push(await inlineCssFile(new URL(match[1], fileUrl), seen));
    } else {
      out.push(line);
    }
  }
  return out.join('\n');
}

const atlasCssLinks = [...rawTemplate.matchAll(/^[ \t]*<link rel="stylesheet" href="(\/src\/[a-z0-9-]+\.css)">\r?\n?/gm)];
const bundledCssParts = [];
const seenCss = new Set();
for (const [, href] of atlasCssLinks) {
  bundledCssParts.push(await inlineCssFile(new URL(href.slice(1), project), seenCss));
}
const atlasBundleCss = bundledCssParts.join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\n{3,}/g, '\n\n')
  .trim() + '\n';

let bundleLinkInserted = false;
const template = rawTemplate.replace(/^[ \t]*<link rel="stylesheet" href="\/src\/[a-z0-9-]+\.css">\r?\n?/gm, () => {
  if (bundleLinkInserted) return '';
  bundleLinkInserted = true;
  return '  <link rel="stylesheet" href="/src/atlas-bundle.css">\n';
});

await cleanupStaleStagingDirs(project);
let published = false;
const cleanupStagingSync = () => {
  if (published) return;
  try { rmSync(output, { recursive: true, force: true }); } catch {}
};
const handleSignal = (signal, code) => {
  cleanupStagingSync();
  process.exit(code);
};
process.once('SIGINT', () => handleSignal('SIGINT', 130));
process.once('SIGTERM', () => handleSignal('SIGTERM', 143));

try {
await rm(output, { recursive: true, force: true });
await Promise.all(['src/', 'src/addon/', 'src/gathering/', 'src/vendor/', 'src/models/', 'src/space-sim/', 'src/space-sim/ui/', 'src/i18n/', 'src/lore/', 'src/instances/', 'src/quest-art/', 'src/audio-tours/', 'src/audio-tours/themes/', 'src/audio-tours/art/', 'src/audio-tours/titles/', 'src/audio-tours/cutouts/', 'src/community/', 'src/digital/', 'brand/', 'social/library/', 'social/tours/', 'covers/', 'tours/', 'videos/', 'merchandise/', 'community/', 'addon/'].map(folder => mkdir(new URL(folder, output), { recursive: true })));
const sources = await readdir(new URL('src/', project), { withFileTypes: true });
const addonAssets = await readdir(new URL('src/addon/', project), { withFileTypes: true }).catch(() => []);
const gatheringFiles = await readdir(new URL('src/gathering/', project), { withFileTypes: true }).catch(() => []);
const vendorSources = await readdir(new URL('src/vendor/', project), { withFileTypes: true }).catch(() => []);
const modelFiles = await readdir(new URL('src/models/', project), { withFileTypes: true }).catch(() => []);
const spaceSimFiles = await readdir(new URL('src/space-sim/', project), { withFileTypes: true }).catch(() => []);
const spaceSimUiFiles = await readdir(new URL('src/space-sim/ui/', project), { withFileTypes: true }).catch(() => []);
const audioTourFiles = await readdir(new URL('src/audio-tours/', project), { withFileTypes: true }).catch(() => []);
const audioThemeFiles = await readdir(new URL('src/audio-tours/themes/', project), { withFileTypes: true }).catch(() => []);
const audioArtFiles = await readdir(new URL('src/audio-tours/art/', project), { withFileTypes: true }).catch(() => []);
const audioTitleFiles = await readdir(new URL('src/audio-tours/titles/', project), { withFileTypes: true }).catch(() => []);
const audioCutoutFiles = await readdir(new URL('src/audio-tours/cutouts/', project), { withFileTypes: true }).catch(() => []);
const communityFiles = await readdir(new URL('src/community/', project), { withFileTypes: true }).catch(() => []);
const digitalFiles = await readdir(new URL('src/digital/', project), { withFileTypes: true }).catch(() => []);
const i18nSources = await readdir(new URL('src/i18n/', project), { withFileTypes: true }).catch(() => []);
const loreSources = await readdir(new URL('src/lore/', project), { withFileTypes: true }).catch(() => []);
const instanceFiles = await readdir(new URL('src/instances/', project), { withFileTypes: true }).catch(() => []);
const questArt = await readdir(new URL('src/quest-art/', project), { withFileTypes: true });
const brand = await readdir(new URL('brand/', project), { withFileTypes: true });
const files = [
  ...sources.filter(asset => asset.isFile() && /^[a-z0-9-]+\.(css|js|mp3|mp4|webm|webp)$/.test(asset.name))
    .map(asset => `src/${asset.name}`),
  ...addonAssets.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/addon/${asset.name}`),
  ...gatheringFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.(json|webp)$/.test(asset.name))
    .map(asset => `src/gathering/${asset.name}`),
  ...vendorSources.filter(asset => asset.isFile() && /^[a-z0-9.-]+\.(js|wasm)$/.test(asset.name))
    .map(asset => `src/vendor/${asset.name}`),
  ...modelFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.glb$/.test(asset.name))
    .map(asset => `src/models/${asset.name}`),
  ...spaceSimFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.(css|js)$/.test(asset.name))
    .map(asset => `src/space-sim/${asset.name}`),
  ...spaceSimUiFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/space-sim/ui/${asset.name}`),
  ...audioTourFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.mp3$/.test(asset.name))
    .map(asset => `src/audio-tours/${asset.name}`),
  ...audioThemeFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.mp3$/.test(asset.name))
    .map(asset => `src/audio-tours/themes/${asset.name}`),
  ...audioArtFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/audio-tours/art/${asset.name}`),
  ...audioTitleFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/audio-tours/titles/${asset.name}`),
  ...audioCutoutFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/audio-tours/cutouts/${asset.name}`),
  ...communityFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/community/${asset.name}`),
  ...digitalFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/digital/${asset.name}`),
  ...i18nSources.filter(asset => asset.isFile() && /^[a-z-]+\.js$/.test(asset.name))
    .map(asset => `src/i18n/${asset.name}`),
  ...loreSources.filter(asset => asset.isFile() && /^[a-z-]+\.js$/.test(asset.name))
    .map(asset => `src/lore/${asset.name}`),
  ...instanceFiles.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/instances/${asset.name}`),
  ...questArt.filter(asset => asset.isFile() && /^[a-z0-9-]+\.webp$/.test(asset.name))
    .map(asset => `src/quest-art/${asset.name}`),
  ...brand.filter(asset => asset.isFile()).map(asset => `brand/${asset.name}`),
];
await Promise.all(files.map(file => copyFile(new URL(file, project), new URL(file, output))));
buildModelDossierData();
await copyFile(new URL('src/models-dossier.json', project), new URL('models-dossier.json', output));
await copyFile(new URL('brand/favicon.ico', project), new URL('favicon.ico', output));
await Promise.all([...siteDiscovery].map(([path, { render }]) =>
  writeFile(new URL(path.slice(1), output), render(origin))));

for (const [path, render] of [[faqPath, renderFaqPage], [triviaPath, renderTriviaPage], [instanceDirectoryPath, renderInstanceDirectoryPage]]) {
  const directory = new URL(path.slice(1), output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), render(origin));
}

const dataAtlasReports = await buildDataAtlasReports();
await Promise.all([dataAtlasPath, ...dataAtlasReportPaths].map(async path => {
  const directory = new URL(path.slice(1), output);
  const html = renderDataAtlasPage(origin, dataAtlasReports, path);
  if (!html) throw new Error(`No Data Atlas report for ${path}`);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), html);
}));

await Promise.all([...questChainPages].map(async ([path, edition]) => {
  const directory = new URL(path.slice(1), output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), renderQuestChainsPage(origin, edition));
}));

await Promise.all([...questCatalogShards(), ...questRecordFiles()].map(async ([path, body]) => {
  const file = new URL(path.slice(1), output);
  await mkdir(new URL('./', file), { recursive: true });
  await writeFile(file, body);
}));

await Promise.all([...guideRoutes.keys()].map(async path => {
  const directory = new URL(path.slice(1), output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), renderGuidesPage(path, origin));
}));

await Promise.all([...talentDataPaths].map(async path => {
  const file = new URL(path.slice(1), output);
  await mkdir(new URL('./', file), { recursive: true });
  await copyFile(new URL('../data' + path, import.meta.url), file);
}));

const lootDirectory = new URL(itemLootPath.slice(1), output);
await mkdir(lootDirectory, { recursive: true });
await writeFile(new URL('index.html', lootDirectory), renderItemLootPage(origin));
await Promise.all([...itemLootShards(), ...itemSearchNameShards()].map(async ([path, body]) => {
  const file = new URL(path.slice(1), output);
  await mkdir(new URL('./', file), { recursive: true });
  await writeFile(file, body);
}));

for (const [paths, render] of [
  [classPaths, renderClassesPage],
  [talentRoutes.keys(), renderTalentPage],
  [itemPaths, renderItemsPage],
  [itemBrowsePaths(), renderItemBrowsePage],
  [[itemComparePath], (_path, origin) => renderItemComparePage(origin)],
  [wowAchievementPaths, renderWowAchievementsPage],
  [newsPaths, renderAtlasNewsPage],
  [expansionReleasePaths, renderExpansionReleasePage],
]) {
  for (const path of paths) {
    const directory = new URL(path.slice(1), output);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL('index.html', directory), render(path, origin));
  }
}

for (const locale of LOCALES) {
  for (const path of policyPages.keys()) {
    const directory = new URL(localizePath(path, locale).slice(1), output);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL('index.html', directory), renderPolicyPage(path, origin, locale));
  }
}

await Promise.all([
  writeFile(new URL('src/atlas-bundle.css', output), atlasBundleCss),
  writeFile(new URL(libraryIndexPath.slice(1), output), renderLibraryIndex()),
  writeFile(new URL(atlasRedirectManifest.slice(1), output), JSON.stringify(legacyAtlasPaths)),
  ...LOCALES.map(async locale => {
    const merchDir = new URL(localizePath(merchandisePath, locale).slice(1), output);
    await mkdir(merchDir, { recursive: true });
    await writeFile(new URL('index.html', merchDir), renderMerchandisePage(origin, locale));
    const storeDigitalDir = new URL(localizePath(storeDigitalPath, locale).slice(1), output);
    await mkdir(storeDigitalDir, { recursive: true });
    await writeFile(new URL('index.html', storeDigitalDir), renderDigitalStorePage(origin, locale));
    const videosDir = new URL(localizePath(videosPath, locale).slice(1), output);
    await mkdir(videosDir, { recursive: true });
    await writeFile(new URL('index.html', videosDir), renderVideosPage(origin, locale));

    await Promise.all(galleryPagePaths().map(async (path, index) => {
      const galleryDir = new URL(localizePath(path, locale).slice(1), output);
      await mkdir(galleryDir, { recursive: true });
      await writeFile(new URL('index.html', galleryDir), renderGalleryPage(origin, locale, index + 1));
    }));
    await writeFile(new URL(localizePath(galleryCataloguePath, locale).slice(1), output), renderGalleryCatalogue(locale));
    const modelsDir = new URL(localizePath(modelsPath, locale).slice(1), output);
    await mkdir(modelsDir, { recursive: true });
    await writeFile(new URL('index.html', modelsDir), renderModelsPage(origin, locale));
    const modelsEmbedDir = new URL(localizePath(modelsEmbedPath, locale).slice(1), output);
    await mkdir(modelsEmbedDir, { recursive: true });
    await writeFile(new URL('index.html', modelsEmbedDir), renderModelsEmbedPage(origin, locale));
    const modelsEmbedDocsDir = new URL(localizePath(modelsEmbedDocsPath, locale).slice(1), output);
    await mkdir(modelsEmbedDocsDir, { recursive: true });
    await writeFile(new URL('index.html', modelsEmbedDocsDir), renderModelsEmbedDocsPage(origin, locale));
    for (const path of questHelpPaths) {
      const directory = new URL(localizePath(path, locale).slice(1), output);
      await mkdir(directory, { recursive: true });
      await writeFile(new URL('index.html', directory), renderQuestHelpPage(path, origin, locale));
    }
    for (const archivePath of archivePaths) {
      const archiveDir = new URL(localizePath(archivePath, locale).slice(1), output);
      await mkdir(archiveDir, { recursive: true });
      await writeFile(new URL('index.html', archiveDir), renderArchiveRoute(archivePath, origin, locale));
    }

    const communityDir = new URL(localizePath(communityPath, locale).slice(1), output);
    await mkdir(communityDir, { recursive: true });
    await writeFile(new URL('index.html', communityDir), renderCommunityPage(origin, locale));
    const addonDir = new URL(localizePath(addonPath, locale).slice(1), output);
    await mkdir(addonDir, { recursive: true });
    await writeFile(new URL('index.html', addonDir), renderAddonPage(origin, locale));
    const playDir = new URL(localizePath(playPath, locale).slice(1), output);
    await mkdir(playDir, { recursive: true });
    await writeFile(new URL('index.html', playDir), renderPlayPage(origin, locale));
    const bossQuizDir = new URL(localizePath(bossQuizPath, locale).slice(1), output);
    await mkdir(bossQuizDir, { recursive: true });
    await writeFile(new URL('index.html', bossQuizDir), renderBossQuizPage(origin, locale));
    const bossQuizPartyDir = new URL(localizePath(bossQuizPartyPath, locale).slice(1), output);
    await mkdir(bossQuizPartyDir, { recursive: true });
    await writeFile(new URL('index.html', bossQuizPartyDir), renderBossQuizPartyPage(origin, locale));
    const spaceDir = new URL(localizePath(spacePath, locale).slice(1), output);
    await mkdir(spaceDir, { recursive: true });
    await writeFile(new URL('index.html', spaceDir), renderSpacePage(origin, locale));
  }),
  writeFile(new URL('_headers', output), [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '',
    '/models/embed/*',
    '  Content-Security-Policy: frame-ancestors *',
    '',
    '/*/models/embed/*',
    '  Content-Security-Policy: frame-ancestors *',
    '',
    galleryCataloguePath,
    '  Cache-Control: public, max-age=300',
    '  X-Robots-Tag: noindex',
    '',
    '/*/gallery/catalogue.json',
    '  Cache-Control: public, max-age=300',
    '  X-Robots-Tag: noindex',
    '',
    '/search-thumbnails/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/search-index/*',
    '  Cache-Control: public, max-age=300',
    '  X-Robots-Tag: noindex',
    '',
    '/talent-data/*',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '  X-Robots-Tag: noindex',
    '',
    '/quest-catalog/*',
    '  Cache-Control: public, max-age=300',
    '  X-Robots-Tag: noindex',
    '',
    '/covers/*',
    '  Cache-Control: public, max-age=604800',
    '',
    '/brand/*',
    '  Cache-Control: public, max-age=604800',
    '',
    '/social/*',
    '  Cache-Control: public, max-age=86400',
    '',
    '/models-dossier.json',
    '  Cache-Control: public, max-age=3600',
    '',
    '/src/audio-tours/*.mp3',
    '  Cache-Control: public, max-age=604800',
    '',
    '/src/vendor/*',
    '  Cache-Control: public, max-age=604800',
    '',
    '/src/models/*.glb',
    '  Content-Type: model/gltf-binary',
    '  Cache-Control: public, max-age=604800',
    '',
    '/src/space-sim/*.css',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '',
    '/src/space-sim/*.js',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '',
    '/src/*.webp',
    '  Cache-Control: public, max-age=604800',
    '',
    '/src/*.mp4',
    '  Cache-Control: public, max-age=604800',
    '',
    '/src/*.webm',
    '  Cache-Control: public, max-age=604800',
    '',
    '/src/*.css',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '',
    '/src/*.js',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '',
  ].join('\n')),
]);
const covers = libraryBooks.filter(downloadableCover).values();
const optimizedCovers = new Set();
await Promise.all(Array.from({ length: 6 }, async () => {
  for (const book of covers) {
    const variants = await renderCoverVariants(book, coverWidths).catch(() => undefined);
    if (!variants) {
      console.warn(`Using source image for ${book.id}`);
      continue;
    }
    await Promise.all(coverWidths.map((width, index) =>
      writeFile(new URL(coverPath(book.id, width).slice(1), output), variants[index])));
    optimizedCovers.add(book.id);
  }
}));
const archiveRedirects = LOCALES.flatMap(locale => [...archiveAliases].flatMap(([id, target]) => {
  const source = archiveWorkPath(id, locale);
  const destination = localizePath(target, locale);
  return [source, source.slice(0, -1)].map(path => `${path} ${destination} 301\n`);
})).join('');
const questRedirects = [...questChainRedirects].map(([from, to]) => `${from} ${to} 301\n`).join('');
await writeFile(new URL('_redirects', output),
  archiveRedirects + questRedirects + renderCoverFallbackRedirects(libraryBooks, optimizedCovers));
for (const locale of LOCALES) {
  const homeDir = new URL(localizePath('/', locale).slice(1), output);
  if (locale !== 'en') await mkdir(homeDir, { recursive: true });
  await writeFile(new URL('index.html', homeDir), renderHomePage(origin, locale, optimizedCovers));
  const searchDirectory = new URL(localizePath(searchPath, locale).slice(1), output);
  await mkdir(searchDirectory, { recursive: true });
  await writeFile(new URL('index.html', searchDirectory), renderSearchPage(locale, origin));

  await Promise.all(loreVideos.map(async video => {
    const watchDir = new URL(videoWatchPath(video.id, locale).slice(1), output);
    await mkdir(watchDir, { recursive: true });
    await writeFile(new URL('index.html', watchDir), renderVideoWatchPage(video, origin, locale, optimizedCovers));
  }));
  await writeFile(new URL('404.html', homeDir), renderNotFoundPage(origin, locale));
  const storeDir = new URL(localizePath(storePath, locale).slice(1), output);
  await mkdir(storeDir, { recursive: true });
  await writeFile(new URL('index.html', storeDir), renderStoreHubPage(origin, locale, optimizedCovers));
  await Promise.all([undefined, ...libraryBooks].map(async book => {
    const directory = new URL(localizePath(book ? bookPath(book.id) : libraryPath, locale).slice(1), output);
    await mkdir(directory, { recursive: true });
    const html = renderLibraryPage(origin, book, optimizedCovers, locale);
    await writeFile(new URL('index.html', directory), html);
  }));
  await Promise.all([undefined, ...audioTours].map(async tour => {
    const directory = new URL(localizePath(tour ? tourPath(tour.id) : toursPath, locale).slice(1), output);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL('index.html', directory), renderToursPage(origin, tour, locale));
  }));
}

const entries = canonicalSocialEntries();
for (const locale of LOCALES) {
  for (const entry of entries) {
    const localized = localizePath(socialPath(entry), locale);
    const directory = new URL(localized.slice(1), output);
    if (localized !== '/') await mkdir(directory, { recursive: true });
    await writeFile(new URL('index.html', directory), renderSocialPage(template, entry, origin, locale));
  }
}

const cards = [...socialCards()];
const pending = [
  [homeSocialImagePath, null, (_, root) => renderLandingCard(root)],
  ...sectionSocialCards.map(section => [section.path, section, renderSectionCard]),
  ...cards.map(([path, entry]) => [path, entry, renderSocialCard]),
  ...libraryCards.map(book => [libraryCardPath(book), book, renderLibraryCard]),
  ...tourCards.map(tour => [tourSocialImagePath(tour), tour, renderTourCard]),
].values();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const [path, entry, render] of pending) {
    const buffer = await render(entry, project);
    await writeFile(new URL(path.slice(1), output), buffer);
  }
}));
const searchCounts = await buildSearchIndexes(output, origin);
console.log(`Built search indexes (${Object.entries(searchCounts).map(([locale, count]) => `${locale}: ${count}`).join(', ')}).`);
const verified = await verifyDist(output);
const editorial = await verifyEditorialDist(output, origin);
await atomicPublishDist(output, finalOutput);
published = true;
const totalPages = (entries.length + libraryCards.length + tourCards.length + policyPages.size + 1) * LOCALES.length;
console.log(`Built ${totalPages} HTML pages across ${LOCALES.length} locales (${entries.length} atlas, ${tourCards.length} tours, ${libraryCards.length} library, ${policyPages.size} policy, 1 merchandise per locale), ${verified.socialCount} verified social preview images, ${optimizedCovers.size} responsive book covers, and ${editorial.pageCount} editorial pages verified for search and social.`);
} catch (err) {
  await rm(output, { recursive: true, force: true }).catch(() => {});
  throw err;
}
