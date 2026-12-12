import {
  archiveCollectionById, archiveExhibitById, archivePaths, archivesPath, archiveSubmitPath, archiveWorkById,
} from '../src/archives-catalog.js';
import { renderArchiveSubmitPage } from './archive-submit-page.js';
import {
  renderArchiveCollectionPage, renderArchiveExhibitPage, renderArchivesPage, renderArchiveWorkPage,
} from './archives-page.js';

const publishedPaths = new Set(archivePaths);

export function renderArchiveRoute(path, origin, locale) {
  if (!publishedPaths.has(path)) return null;
  if (path === archivesPath) return renderArchivesPage(origin, locale);
  if (path === archiveSubmitPath) return renderArchiveSubmitPage(origin, locale);

  const [, section, id] = /^\/archives\/(?:(collections|exhibits)\/)?([a-z0-9-]+)\/$/.exec(path);
  if (section === 'collections') return renderArchiveCollectionPage(archiveCollectionById.get(id), origin, locale);
  if (section === 'exhibits') return renderArchiveExhibitPage(archiveExhibitById.get(id), origin, locale);
  return renderArchiveWorkPage(archiveWorkById.get(id), origin, locale);
}
