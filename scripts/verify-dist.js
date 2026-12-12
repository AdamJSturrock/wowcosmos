import { talentIconTiles } from '../src/talent-icon-tiles.js';
import { talentRoutes, talentDataPaths } from './talent-catalogue.js';
import { readdir, rename, rm, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { audioTours } from '../src/audio-tours-data.js';
import { presentationForTour, tourFallbackArt } from '../src/audio-tour-stage.js';
import { archivePaths } from '../src/archives-catalog.js';
import { getArtworkGalleryCatalog } from '../src/artwork-gallery-data.js';
import { LOCALES, localizePath } from '../src/i18n.js';
import { dataAtlasPath, faqPath, itemComparePath, itemLootPath, tourPath, toursPath, triviaPath, videoWatchPath } from '../src/library-paths.js';
import { loreVideos } from '../src/lore-videos.js';
import { dataAtlasReportPaths } from './data-atlas-page.js';
import { homeSocialImagePath } from './home-page.js';
import { expansionReleasePaths } from './expansion-pages.js';
import { guideRoutes } from './guide-catalogue.js';
import { classArtPath, classPaths, classes } from './class-catalogue.js';
import { galleryCataloguePath, galleryPagePaths } from './gallery-page.js';
import { instanceDirectoryPath } from './instance-directory-page.js';
import { mopTalentGuides } from './guides/mop-talent-planners.js';
import { mopClassArt, mopTalentArt } from './mop-talent-planner-page.js';
import { questChainPaths } from './quest-chains.js';
import { questCatalogPaths, questRecordDataPaths } from './quest-catalog.js';
import { libraryCardPath, libraryCards } from './library-metadata.js';
import { itemBrowsePaths } from './item-browse-page.js';
import { itemPaths } from './items-page.js';
import { wowAchievementPaths } from './wow-achievements-page.js';
import { itemLootShards, itemSearchNameShards } from './item-loot-page.js';
import { newsImagePaths, newsPaths } from './atlas-news-page.js';
import { questHelpPaths } from './quest-help-content.js';
import { sectionSocialCards } from './render-social-card.js';
import { siteDiscovery } from './site-discovery.js';
import { searchPath } from './search-page.js';
import { socialCards } from './social-pages.js';
import { verifyEditorialDist } from './verify-editorial-seo.js';
import { tourCards, tourSocialImagePath } from './tours-page.js';

const STAGING_DIR_RE = /^\.dist-(?:staging|backup)-(\d+)-/;

export function expectedDistPaths() {
  const core = [
    '/index.html',
    '/404.html',
    '/_headers',
    '/_redirects',
    '/favicon.ico',
    '/models-dossier.json',
    '/src/atlas-bundle.css',
    ...[dataAtlasPath, ...dataAtlasReportPaths].map(path => `${path}index.html`),
    '/src/data-atlas.css',
    '/src/data-atlas.js',
    '/src/data-atlas-signals.js',
    '/src/data-atlas-observatory.webp',
    ...LOCALES.flatMap(locale => [`${localizePath(searchPath, locale)}index.html`, `/search-index/${locale}.json`]),
    '/src/search-copy.js',
    '/src/search-dialog.css',
    '/src/search-dialog.js',
    '/src/search-page.css',
    '/src/search-page.js',
    '/src/site-search.js',
    `${faqPath}index.html`,
    '/src/faq.css',
    '/src/faq.js',
    '/src/quest-help.css',
    '/src/quest-help.js',
    '/src/quest-help-links.js',
    '/src/quest-catalog.js',
    '/src/quest-catalog.css',
    '/src/quest-art/frontier.webp',
    ...questCatalogPaths,
    ...questRecordDataPaths(),
    '/src/quest-record-links.js',
    '/sitemap-quests.xml',
    ...LOCALES.flatMap(locale => questHelpPaths.map(path => `${localizePath(path, locale)}index.html`)),
    ...questChainPaths.map(path => `${path}index.html`),
    '/src/quest-chains.css',
    '/src/quest-chains.js',
    '/src/guides.css',
    '/src/guides.js',
    '/src/guide-class-chooser.css',
    '/src/guide-class-chooser.js',
    '/src/classes.css',
    '/src/classes.js',
    ...classPaths.map(path => path + 'index.html'),
    ...['classes', ...classes.map(entry => entry.id)].flatMap(id =>
      ['hero', 'medium', 'portrait', 'card'].map(size => classArtPath(id, size))),
    '/src/mop-talent-planner.css',
    '/src/mop-talent-planner.js',
    mopClassArt,
    ...mopTalentGuides.map(guide => mopTalentArt(guide.className)),
    '/src/run-analysis.css',
    '/src/run-analysis.js',
    '/src/run-analysis-data.js',
    '/src/guide-links.js',
    ...[...guideRoutes.keys()].map(path => `${path}index.html`),
    ...[...talentRoutes.keys()].map(path => `${path}index.html`),
    ...talentDataPaths,
    '/src/talent-pages.css',
    '/src/talent-workbench.css',
    '/src/talent-workbench.js',
    '/src/talent-workbench-model.js',
    '/src/talent-workbench-view.js',
    '/src/talent-icon-tiles.js',
    ...[...new Set(Object.values(talentIconTiles).map(([sheet]) => `/src/talent-icons-${sheet}.webp`))],
    '/src/point-talent-rules.js',
    '/src/retail-talent-rules.js',
    ...[...itemPaths, ...itemBrowsePaths(), ...newsPaths, ...expansionReleasePaths].map(path => `${path}index.html`),
    `${itemLootPath}index.html`,
    `${itemComparePath}index.html`,
    '/src/item-gear.js',
    '/src/item-gear.css',
    '/src/item-detail.css',
    '/src/item-model-preview.js',
    '/src/item-compare.js',
    '/src/item-icon-nerubian-cloth-chest.webp',
    '/src/item-loot.js',
    '/src/item-loot.css',
    ...itemLootShards().keys(),
    ...itemSearchNameShards().keys(),
    ...wowAchievementPaths.map(path => `${path}index.html`),
    '/src/wow-achievements-hero.webp',
    '/src/wow-achievements.css',
    '/src/wow-achievements.js',
    '/src/items.css',
    '/src/atlas-news.css',
    '/src/atlas-news.js',
    ...newsImagePaths,
    '/src/expansion-pages.css',
    `${triviaPath}index.html`,
    '/src/trivia.css',
    '/src/trivia.js',
    '/src/trivia-crest.webp',
    '/src/audio-tours/art/dark-portal.webp',
    '/src/lore-eversong.webp',
    '/src/audio-tours/art/ragnaros.webp',
    '/src/audio-tours/art/jaina-proudmoore.webp',
    '/src/audio-tours/art/varian-wrynn.webp',
    '/src/lore-karesh.webp',
    '/src/trivia-effects.js',
    '/src/trivia-table.webp',
    '/src/trivia-wordmark.webp',
    '/src/trivia-game.js',
    '/src/trivia-questions-bosses.js',
    '/src/trivia-questions-lore.js',
    '/src/trivia-questions-places.js',
    '/src/gathering/catalog.json',
    '/src/gathering/icons-atlas.json',
    '/src/gathering/icons-atlas.webp',
    '/src/gathering/forever.json',
    '/src/gathering/classic.json',
    '/src/gathering/tbc-wrath.json',
    '/src/gathering/retail.json',
    '/src/gathering/pois-forever.json',
    '/src/gathering/pois-classic.json',
    '/src/gathering/pois-tbc-wrath.json',
    '/src/gathering/pois-retail.json',
    '/src/gathering/quests-forever.json',
    '/src/gathering/quests-classic.json',
    '/src/gathering/quests-tbc-wrath.json',
    '/src/gathering/quests-retail.json',
    ...siteDiscovery.keys(),
    ...LOCALES.flatMap(locale => [
      ...galleryPagePaths().map(path => `${localizePath(path, locale)}index.html`),
      localizePath(galleryCataloguePath, locale),
    ]),
    `${instanceDirectoryPath}index.html`,
    '/src/instance-directory.js',
    '/src/instance-directory.css',
    ...getArtworkGalleryCatalog().map(item => item.src),
    '/src/gallery-page.js',
    '/src/gallery.css',
    ...LOCALES.flatMap(locale => archivePaths.map(path => `${localizePath(path, locale)}index.html`)),
    '/src/archives.css',
    '/src/archives-browse.css',
    '/src/archives-detail.css',
    '/src/archives-editorial.js',
    '/src/archives-cover.webp',
    '/src/archives-library-800.webp',
    '/src/archive-work-thumbnail.js',
    '/src/archives-machinima-order.js',
    '/src/archives-machinima-classic.js',
    '/src/archives-machinima-modern.js',
    '/src/archives-page.js',
    '/src/archives-catalog.js',
    '/src/archives-works.js',
    '/src/archive-submit.js',
    '/src/archive-submit.css',
    '/src/archives-shelf.css',
    ...LOCALES.flatMap(locale => loreVideos.map(video => `${videoWatchPath(video.id, locale)}index.html`)),
  ];

  const socialAtlasAndSections = [
    homeSocialImagePath,
    ...sectionSocialCards.map(section => section.path),
    ...[...socialCards()].map(([path]) => path),
  ];
  const socialLibrary = libraryCards.map(book => libraryCardPath(book));
  const socialTours = tourCards.map(tour => tourSocialImagePath(tour));

  const tourPages = [
    `${toursPath}index.html`,
    ...audioTours.map(tour => `${tourPath(tour.id)}index.html`),
  ];

  const tourArtSet = new Set();
  for (const tour of audioTours) {
    const backdrop = tourFallbackArt[tour.id]?.src;
    if (backdrop && backdrop.startsWith('/')) tourArtSet.add(backdrop);
    const cutout = presentationForTour(tour.id)?.cutout;
    if (cutout && cutout.startsWith('/')) tourArtSet.add(cutout);
  }
  const tourArt = [...tourArtSet];

  return {
    core,
    socialAtlasAndSections,
    socialLibrary,
    socialTours,
    tourPages,
    tourArt,
  };
}

function classifyMissing(path) {
  if (path.startsWith('/social/tours/')) return '/social/tours/*';
  if (path.startsWith('/social/library/')) return '/social/library/*';
  if (path.startsWith('/social/')) return '/social/*';
  if (path.startsWith('/tours/')) return '/tours/*';
  if (path.startsWith('/src/audio-tours/')) return '/src/audio-tours/*';
  return 'core';
}

export async function verifyDist(distDir) {
  const baseUrl = distDir instanceof URL ? distDir : pathToFileURL(distDir.endsWith('/') ? distDir : `${distDir}/`);
  const groups = expectedDistPaths();
  const allPaths = [...new Set([
    ...groups.core,
    ...groups.socialAtlasAndSections,
    ...groups.socialLibrary,
    ...groups.socialTours,
    ...groups.tourPages,
    ...groups.tourArt,
  ])];

  const missing = [];
  const empty = [];
  let index = 0;
  const concurrency = 64;

  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (index < allPaths.length) {
      const rel = allPaths[index++];
      const fileUrl = new URL(rel.slice(1), baseUrl);
      try {
        const info = await stat(fileUrl);
        if (!info.isFile()) missing.push(rel);
        else if (info.size <= 0) empty.push(rel);
      } catch {
        missing.push(rel);
      }
    }
  }));

  if (missing.length || empty.length) {
    const byGroup = {};
    for (const p of [...missing, ...empty]) {
      const bucket = classifyMissing(p);
      byGroup[bucket] = (byGroup[bucket] || 0) + 1;
    }
    const breakdown = Object.entries(byGroup)
      .map(([bucket, count]) => `${bucket}: ${count}`)
      .join(', ');
    const sample = [...missing.map(p => `missing ${p}`), ...empty.map(p => `empty ${p}`)].slice(0, 12);
    const err = new Error(
      `Incomplete dist build (${missing.length} missing, ${empty.length} empty across ${breakdown}).\n` +
      `Sample:\n  ${sample.join('\n  ')}`
    );
    err.missing = missing;
    err.empty = empty;
    err.byGroup = byGroup;
    throw err;
  }

  return {
    checkedCount: allPaths.length,
    socialCount: groups.socialAtlasAndSections.length + groups.socialLibrary.length + groups.socialTours.length,
    socialAtlasAndSectionsCount: groups.socialAtlasAndSections.length,
    socialLibraryCount: groups.socialLibrary.length,
    socialToursCount: groups.socialTours.length,
    tourPagesCount: groups.tourPages.length,
    tourArtCount: groups.tourArt.length,
  };
}

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

export async function cleanupStaleStagingDirs(parentDir) {
  const parentUrl = parentDir instanceof URL ? parentDir : pathToFileURL(parentDir.endsWith('/') ? parentDir : `${parentDir}/`);
  const entries = await readdir(parentUrl, { withFileTypes: true }).catch(() => []);
  const removed = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const match = STAGING_DIR_RE.exec(entry.name);
    if (!match) continue;
    const pid = Number(match[1]);
    if (pid === process.pid || isProcessAlive(pid)) continue;
    await rm(new URL(`${entry.name}/`, parentUrl), { recursive: true, force: true });
    removed.push(entry.name);
  }
  return removed;
}

export async function atomicPublishDist(stagingDir, targetDir) {
  const stagingPath = stagingDir instanceof URL ? fileURLToPath(stagingDir) : stagingDir;
  const targetPath = targetDir instanceof URL ? fileURLToPath(targetDir) : targetDir;
  const cleanTarget = targetPath.replace(/\/+$/, '');
  const cleanStaging = stagingPath.replace(/\/+$/, '');
  const backupPath = `${cleanTarget.slice(0, cleanTarget.lastIndexOf('/') + 1)}.dist-backup-${process.pid}-${Date.now()}`;

  let hadExisting = false;
  try {
    await stat(cleanTarget);
    hadExisting = true;
  } catch {
    hadExisting = false;
  }

  if (hadExisting) {
    await rename(cleanTarget, backupPath);
  }

  try {
    await rename(cleanStaging, cleanTarget);
  } catch (err) {
    if (hadExisting) {
      await rename(backupPath, cleanTarget).catch(() => {});
    }
    throw err;
  }

  if (hadExisting) {
    await rm(backupPath, { recursive: true, force: true });
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const project = new URL('../', import.meta.url);
  const targetArg = process.argv[2];
  const distDir = targetArg ? pathToFileURL(targetArg.endsWith('/') ? targetArg : `${targetArg}/`) : new URL('dist/', project);
  try {
    const summary = await verifyDist(distDir);
    const origin = process.env.SITE_ORIGIN ? new URL(process.env.SITE_ORIGIN).origin : undefined;
    const editorial = await verifyEditorialDist(distDir, origin);
    console.log(
      `Verified ${fileURLToPath(distDir)}: ${summary.checkedCount} required files present ` +
      `(${summary.socialCount} social cards: ${summary.socialToursCount} tours, ${summary.socialLibraryCount} library, ${summary.socialAtlasAndSectionsCount} atlas/section; ` +
      `${summary.tourPagesCount} tour pages; ${summary.tourArtCount} tour art assets).` +
      ` Verified search and social metadata for ${editorial.pageCount} editorial pages and ${editorial.localImageCount} local preview images.`
    );
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
