import { escape } from '../src/cartography.js';
import { expansionById } from '../src/expansion-timeline.js';
import { guideLinkForAtlas } from '../src/guide-links.js';
import { instanceAliasFor, instanceById } from '../src/instances.js';
import journal from '../src/instance-journal-data.js';
import { guidesPath } from '../src/library-paths.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';

export const instanceDirectoryPath = `${guidesPath}instances/`;
const title = 'WoW Dungeon & Raid Maps';
const description = 'Find dungeon and raid maps by expansion, open encounter rosters, and jump to available journals and guides.';
const art = '/src/instances/lower-blackrock-spire-guide-art.webp';
const breadcrumbs = [
  { name: 'WoWCosmos', path: '/' },
  { name: 'Guides', path: guidesPath },
  { name: 'Dungeon & raid maps', path: instanceDirectoryPath },
];

function instanceDirectory() {
  const cardsByInstance = new Map();
  for (const entry of canonicalSocialEntries()) {
    const instance = instanceById.get(entry.instanceId);
    if (!instance || instanceAliasFor(entry.placeId) || cardsByInstance.has(instance.id)) continue;
    const era = expansionById.get(instance.expansion);
    if (!era) continue;
    const path = socialPath(entry);
    const maps = instance.floors.filter(floor => floor.image).length;
    const hasJournal = instance.journalId != null && instance.bosses.some(boss =>
      journal.entries[`${instance.journalId}:${boss.id}`]?.some(group => group.length > 0));
    cardsByInstance.set(instance.id, {
      name: entry.title,
      path,
      kind: instance.kind,
      era,
      maps,
      hasJournal,
      guide: guideLinkForAtlas(path),
    });
  }
  return [...cardsByInstance.values()].sort((left, right) =>
    left.name.localeCompare(right.name, 'en') || left.era.year - right.era.year);
}

function renderInstanceCard(card) {
  const kind = card.kind === 'raid' ? 'Raid' : 'Dungeon';
  const resources = [
    card.maps ? `${card.maps} floor ${card.maps === 1 ? 'map' : 'maps'}` : '',
    card.hasJournal ? 'Retail journal entries' : '',
  ].filter(Boolean).join(' · ');
  return `<li class="instance-directory-card" data-instance-card data-kind="${card.kind}" data-era="${escape(card.era.id)}">
    <p class="instance-directory-card-era"><span>${kind}</span> · ${escape(card.era.name)}</p>
    <h2><a href="${escape(card.path)}" data-instance-name>${escape(card.name)}</a></h2>
    ${resources ? `<p class="instance-directory-card-resources">${escape(resources)}</p>` : ''}
    ${card.guide ? `<a class="instance-directory-card-guide" href="${escape(card.guide.href)}">${escape(card.guide.label)} <span aria-hidden="true">→</span></a>` : ''}
  </li>`;
}

export function renderInstanceDirectoryPage(origin) {
  const cards = instanceDirectory();
  const eras = [...new Map(cards.map(({ era }) => [era.id, era])).values()]
    .sort((left, right) => left.year - right.year);
  return renderCataloguePage({
    page: 'Guides',
    basePath: instanceDirectoryPath,
    localized: false,
    assets: '<link rel="stylesheet" href="/src/instance-directory.css"><script type="module" src="/src/instance-directory.js"></script>',
    head: renderEditorialHead({
      origin,
      path: instanceDirectoryPath,
      title: `${title} · WoWCosmos`,
      schemaName: title,
      description,
      pageType: 'CollectionPage',
      image: { path: art, alt: 'Illustrated approach to Lower Blackrock Spire' },
      breadcrumbs,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: cards.length,
        itemListElement: cards.map(({ name, path }, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name,
          url: new URL(path, origin).href,
        })),
      },
    }),
    body: `<div class="instance-directory">
      <header class="instance-directory-hero">
        <div class="instance-directory-wrap instance-directory-intro">
          <nav aria-label="Breadcrumb">
            <a href="/">WoWCosmos</a><a href="${guidesPath}">Guides</a><span aria-current="page">Dungeon &amp; raid maps</span>
          </nav>
          <h1>${escape(title)}</h1>
          <p>${escape(description)}</p>
        </div>
        <img src="${art}" alt="" width="1280" height="720" fetchpriority="high">
      </header>
      <div class="instance-directory-wrap instance-directory-content">
        <form data-instance-filters role="search" aria-label="Find a dungeon or raid" hidden>
          <label class="instance-directory-search">Instance name
            <input type="search" name="q" maxlength="100" placeholder="Try Black Temple or Deadmines" aria-controls="instance-directory-results">
          </label>
          <label>Type
            <select name="kind" aria-controls="instance-directory-results">
              <option value="">Dungeons and raids</option><option value="dungeon">Dungeons</option><option value="raid">Raids</option>
            </select>
          </label>
          <label>Original expansion
            <select name="era" aria-controls="instance-directory-results">
              <option value="">All expansions</option>
              ${eras.map(era => `<option value="${escape(era.id)}">${escape(era.name)}</option>`).join('')}
            </select>
          </label>
        </form>
        <p class="instance-directory-count" data-instance-count role="status">${cards.length} instances</p>
        <ul class="instance-directory-grid" id="instance-directory-results">${cards.map(renderInstanceCard).join('')}</ul>
        <p class="instance-directory-empty" data-instance-empty hidden>No maps match these filters. <button type="button" data-instance-clear>Clear filters</button></p>
      </div>
    </div>`,
  });
}
