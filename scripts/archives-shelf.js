import { brandIcon } from '../src/brand-icons.js';
import { archiveCollectionPath, archiveDestinationPath, archiveWorksForCollection } from '../src/archives-catalog.js';
import { archiveWorkThumbnail } from '../src/archive-work-thumbnail.js';
import { archiveKindIcon, archiveText, kindLabel } from '../src/archives-copy.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, tr } from '../src/i18n.js';

const shelves = {
  machinima: {
    title: 'Machinima & fan films',
    description: 'Raid trailers, comedy and stories made by Warcraft players.',
    action: 'Browse the Machinima library',
    lead: ['black-temple-2020', 'warsong-gulch-experience', 'ulduar-2026'],
  },
  comics: {
    title: 'Digital comics',
    description: 'Read Warcraft issues online and find the places and characters behind each story.',
    action: 'Browse digital comics',
    lead: ['three-sisters', 'twilight-of-suramar', 'singularity'],
  },
  community: {
    title: 'Made by the community',
    description: 'Explore the films, art, and stories that players have made in and around Azeroth.',
    action: 'Browse community works',
    lead: ['dark-legacy-comics', 'the-remarkable-life-of-ibelin', 'student-art-contest-2025'],
  },
};

function digitalComic(work) {
  return work.destinations.some(({ type }) => type === 'read' || type === 'watch');
}

function featuredWorks(works, leads) {
  const picked = leads.map(id => works.find(work => work.id === id)).filter(Boolean);
  if (picked.length === 3) return picked;
  const groups = new Set(picked.map(work => work.series || work.credit || work.id));
  const distinctWorks = works.filter(work => {
    const group = work.series || work.credit || work.id;
    if (groups.has(group)) return false;
    groups.add(group);
    return true;
  });
  return [...new Set([...picked, ...distinctWorks, ...works])].slice(0, 3);
}

function renderShelfWork(work, locale) {
  const issue = work.issue == null ? '' : `${archiveText('Issue', locale)} ${work.issue}`;
  const seconds = work.durationSeconds;
  const runtime = seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : '';
  const context = work.series ? tr(work.series, locale) : work.credit || kindLabel(work.kind, locale);
  const detail = [context, issue, runtime].filter(Boolean).join(' · ');
  const image = archiveWorkThumbnail(work);
  const visual = image
    ? `<img src="${escape(image)}" alt="" loading="lazy" decoding="async" width="320" height="180">`
    : brandIcon(archiveKindIcon(work.kind), { size: 20 });
  return `<li>
    <a class="archives-shelf-work" href="${escape(archiveDestinationPath(work, locale))}">
      <span class="archives-shelf-art" aria-hidden="true">${visual}</span>
      <span class="archives-shelf-work-copy">
        <strong>${escape(archiveText(work.title, locale))}</strong>
        ${detail ? `<small>${escape(detail)}</small>` : ''}
      </span>
      <span class="archives-shelf-arrow" aria-hidden="true">↗</span>
    </a>
  </li>`;
}

export function renderArchivesShelf(id, locale = DEFAULT_LOCALE) {
  const shelf = shelves[id];
  const collection = archiveWorksForCollection(id);
  const works = id === 'comics' ? collection.filter(digitalComic) : collection;
  if (!works.length) return '';

  return `<section class="archives-shelf archives-shelf--${id}" id="archives-${id}" aria-labelledby="archives-${id}-title">
    <div class="archives-shelf-intro">
      <h2 id="archives-${id}-title">${escape(tr(shelf.title, locale))}</h2>
      <p>${escape(tr(shelf.description, locale))}</p>
      <a class="archives-shelf-link" href="${escape(archiveCollectionPath(id, locale))}">
        ${escape(tr(shelf.action, locale))} <span aria-hidden="true">→</span>
      </a>
    </div>
    <ul class="archives-shelf-works">${featuredWorks(works, shelf.lead).map(work => renderShelfWork(work, locale)).join('')}</ul>
  </section>`;
}
