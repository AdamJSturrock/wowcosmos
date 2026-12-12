import { archiveKindIcon, archiveText, kindLabel, originLabel } from './archives-copy.js';
import { archiveWorkThumbnail } from './archive-work-thumbnail.js';
import { brandIcon } from './brand-icons.js';
import { escape } from './cartography.js';
import { getLocale, localizePath } from './i18n.js';

const lastShelfRequest = new WeakMap();
let catalogPromise;

export function atlasArchiveShelf(catalog, placeId, { edition, expansion, locale = getLocale() } = {}) {
  const works = catalog.archiveWorksForPlace(placeId, { edition, expansion, limit: 3 });
  if (!works.length) return '';
  const title = archiveText('Azeroth Archives', locale);
  const items = works.map(work => {
    const icon = archiveKindIcon(work.kind);
    const thumbnail = work.kind === 'machinima' && archiveWorkThumbnail(work);
    const details = [originLabel(work.origin, locale), kindLabel(work.kind, locale)].filter(Boolean).join(' · ');
    return `<li>
      <a class="atlas-archive-shelf-work" href="${escape(catalog.archiveDestinationPath(work, locale))}">
        ${thumbnail ? `<img class="atlas-archive-shelf-thumbnail" src="${escape(thumbnail)}" alt="" loading="lazy" decoding="async" width="64" height="36">` : `<span class="atlas-archive-shelf-icon" aria-hidden="true">${brandIcon(icon, { size: 18 })}</span>`}
        <span class="atlas-archive-shelf-copy">
          <strong>${escape(archiveText(work.title, locale))}</strong>
          ${details ? `<span>${escape(details)}</span>` : ''}
        </span>
        <span class="atlas-archive-shelf-arrow" aria-hidden="true">›</span>
      </a>
    </li>`;
  }).join('');
  return `<section class="atlas-archive-shelf" aria-label="${escape(title)}">
    <h3><a href="${escape(localizePath(catalog.archivesPath, locale))}">${escape(title)} <span aria-hidden="true">›</span></a></h3>
    <ul role="list">${items}</ul>
  </section>`;
}

export async function renderAtlasArchiveShelf(container, placeId, { edition, expansion, locale = getLocale() } = {}) {
  if (!container) return;
  const key = JSON.stringify([placeId, edition, expansion, locale]);
  if (lastShelfRequest.get(container)?.key === key) return;
  const request = { key };
  lastShelfRequest.set(container, request);
  container.replaceChildren();
  container.hidden = true;
  try {
    catalogPromise ||= import('./archives-catalog.js');
    const catalog = await catalogPromise;
    if (lastShelfRequest.get(container) !== request) return;
    const html = atlasArchiveShelf(catalog, placeId, { edition, expansion, locale });
    if (!html) return;
    container.innerHTML = html;
    container.hidden = false;
  } catch {
    catalogPromise = undefined;
    if (lastShelfRequest.get(container) === request) lastShelfRequest.delete(container);
  }
}
