import { archiveDestinationPath, archiveExhibits, archiveExhibitPath, archiveWorks } from '../src/archives-catalog.js';
import { archiveText } from '../src/archives-copy.js';
import { escape } from '../src/cartography.js';
import { tr } from '../src/i18n.js';

const worksByDestination = new Map(archiveWorks.flatMap(work => [
  [archiveDestinationPath(work), work],
  ...(work.feature ? work.episodes : []).map(chapter => [chapter.url, work]),
]));

export function archiveContextForPath(path) {
  const work = worksByDestination.get(path);
  if (!work) return {};
  const exhibit = archiveExhibits.find(item => item.steps.some(step => step.workId === work.id));
  return { work, exhibit };
}

export function renderArchiveExhibitLink(exhibit, locale) {
  if (!exhibit) return '';
  return `<a class="library-path-pill" href="${escape(archiveExhibitPath(exhibit.id, locale))}">
    <span>${escape(archiveText('Azeroth Archives', locale))} · <strong>${escape(tr(exhibit.title, locale))}</strong></span>
    <span aria-hidden="true">→</span>
  </a>`;
}
