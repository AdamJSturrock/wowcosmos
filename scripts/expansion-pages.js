import { talentEditionsForExpansion } from './talent-catalogue.js';
import { escape } from '../src/cartography.js';
import { booksById } from './library-catalog.js';
import { bookPath, dataAtlasPath, expansionsPath, guidesPath, newsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { expansionReleases } from './expansion-release-data.js';
import { taleboundStory } from './talebound-news.js';

const directoryTitle = 'World of Warcraft expansions and patches';
const directoryDescription = 'Explore World of Warcraft expansion launches and major patches. See what each update added, then open its zones, characters, dungeons and raids in the atlas.';
const catalogueArt = '/src/home-hero-cosmos.webp';
const tourArtIds = new Set([
  'classic', 'burning-crusade', 'wrath', 'cataclysm', 'mists', 'warlords',
  'legion', 'battle-for-azeroth', 'shadowlands', 'dragonflight', 'the-war-within', 'midnight',
]);
const releaseDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const countFormat = new Intl.NumberFormat('en-GB');

function pathFor(expansion, patch = null) {
  return expansionsPath + expansion.id + '/' + (patch ? patch.id + '/' : '');
}

const releaseByPath = new Map(expansionReleases.flatMap(expansion => [
  [pathFor(expansion), { expansion }],
  ...expansion.patches.map(patch => [pathFor(expansion, patch), { expansion, patch }]),
]));

export const expansionReleasePaths = [expansionsPath, ...releaseByPath.keys()];

function artFor(expansion) {
  if (tourArtIds.has(expansion.id)) return `/src/audio-tours/titles/expansion-${expansion.id}.webp`;
  if (expansion.id === 'forever') return '/src/home-card-forever.webp';
  return catalogueArt;
}

function when(release) {
  const date = release.date && new Date(release.date + 'T00:00:00Z');
  if (!date || !Number.isFinite(date.valueOf())) return escape(release.year);
  return `<time datetime="${escape(release.date)}">${releaseDateFormat.format(date)}</time>`;
}

function patchName(patch) {
  return `Patch ${patch.version} · ${patch.name}`;
}

function releaseKind(expansion, patch) {
  if (patch) return 'Content update';
  return expansion.edition ? 'Game launch' : 'Expansion launch';
}

function renderBreadcrumbs(crumbs) {
  return `<nav class="release-breadcrumbs" aria-label="Breadcrumb">
    <ol>${crumbs.map(({ name, path }, index) => `<li>${index === crumbs.length - 1
    ? `<span aria-current="page">${escape(name)}</span>`
    : `<a href="${escape(path)}">${escape(name)}</a>`}</li>`).join('')}</ol>
  </nav>`;
}

function renderActions({ atlasHref, replayHref, tasks = [] }) {
  if (!atlasHref && !replayHref && !tasks.length) return '';
  return `<div class="release-actions">
    ${tasks.map(([label, href], index) => `<a class="${index ? 'release-replay' : 'library-button'}" href="${escape(href)}">${escape(label)}</a>`).join('')}
    ${atlasHref ? `<a class="${tasks.length ? 'release-replay' : 'library-button'}" href="${escape(atlasHref)}">Open in the atlas</a>` : ''}
    ${replayHref ? `<a class="release-replay" href="${escape(replayHref)}">Watch the atlas replay <span aria-hidden="true">↗</span></a>` : ''}
  </div>`;
}

function renderDirectory() {
  const launches = [...expansionReleases].reverse();
  return `<div class="release-pages">
    <header class="release-hero release-hero--directory">
      <img class="release-hero-art" src="${catalogueArt}" width="1920" height="1080" alt="">
      <div class="release-width release-hero-inner">
        <h1>${directoryTitle}</h1>
        <p class="release-lead">${directoryDescription}</p>
        <div class="release-actions">
          <a class="library-button" href="#expansion-timeline">Browse releases <span aria-hidden="true">↓</span></a>
          <a class="release-replay" href="${newsPath}">Latest Warcraft news <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </header>
    <div class="release-width release-body">
      <section class="release-directory-section" id="expansion-timeline" aria-labelledby="release-timeline-title">
        <div class="release-timeline-heading">
          <h2 id="release-timeline-title">Launch timeline</h2>
          <span>Newest first</span>
        </div>
        <ul class="release-directory">
        ${launches.map(expansion => {
    const url = pathFor(expansion);
    const patches = expansion.patches.length;
    return `<li class="release-card">
          <img src="${artFor(expansion)}" width="1280" height="720" loading="lazy" decoding="async" alt="">
          <div class="release-card-copy">
            <p class="release-meta">${when(expansion)} <span aria-hidden="true">·</span> ${releaseKind(expansion)}</p>
            <h3><a href="${escape(url)}">${escape(expansion.name)}</a></h3>
            <p>${escape(expansion.summary)}</p>
            ${patches ? `<a class="release-secondary-link" href="${escape(url)}#patches">${patches} ${patches === 1 ? 'patch' : 'patches'} <span aria-hidden="true">→</span></a>` : ''}
          </div>
        </li>`;
  }).join('')}
        </ul>
      </section>
      <nav class="release-pager" aria-label="More Warcraft history">
        <ul>
          <li><a href="${dataAtlasPath}"><span>Quests, encounters and maps</span><strong>Azeroth by the Numbers</strong></a></li>
          <li><a href="${guidesPath}"><span>What to play</span><strong>World of Warcraft Guides</strong></a></li>
        </ul>
      </nav>
    </div>
  </div>`;
}

function renderStats(stats, preview = false) {
  const counts = stats?.filter(({ value, label }) => label && (
    (Number.isInteger(value) && value >= 0) || (typeof value === 'string' && value.trim())
  ));
  if (!counts?.length) return '';
  const terms = counts.map(({ label, value }) => {
    const count = typeof value === 'number' ? countFormat.format(value) : value;
    return `<div><dt>${escape(label)}</dt><dd>${escape(count)}</dd></div>`;
  }).join('');
  if (preview) return `<dl class="release-patch-stats">${terms}</dl>`;
  return `<section class="release-section" id="content-added" aria-labelledby="release-stats-title">
    <h2 id="release-stats-title">Content added</h2>
    <dl class="release-stats">${terms}</dl>
    <p class="release-stat-note">Counts cover the additions confirmed for this release.</p>
  </section>`;
}

function renderHighlights(highlights, patch) {
  if (!highlights?.length) return '';
  return `<section class="release-section" id="highlights" aria-labelledby="release-highlights-title">
    <h2 id="release-highlights-title">${patch ? 'What changed' : 'Launch highlights'}</h2>
    <ul class="release-highlights">${highlights.map(highlight => `<li>${escape(highlight)}</li>`).join('')}</ul>
  </section>`;
}

function renderDestinations({ locations, characters, instances, bookId }) {
  const book = booksById.get(bookId);
  const groups = [
    ['Zones and landmarks', locations],
    ['Characters', characters],
    ['Dungeons and raids', instances],
    ['Related reading', book && [{ label: book.title, href: bookPath(book.id) }]],
  ].filter(([, entries]) => entries?.length);
  if (!groups.length) return '';
  return `<section class="release-section" id="release-explore" aria-labelledby="release-explore-title">
    <h2 id="release-explore-title">Explore this release</h2>
    <div class="release-destinations">
      ${groups.map(([title, entries]) => `<div class="release-destination">
        <h3>${title}</h3>
        <ul>${entries.map(({ label, href }) => `<li><a href="${escape(href)}">${escape(label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>
      </div>`).join('')}
    </div>
  </section>`;
}

function renderPatchHistory(expansion) {
  if (!expansion.patches.length) return '';
  return `<section class="release-section" id="patches" aria-labelledby="release-patches-title">
    <h2 id="release-patches-title">Patch history</h2>
    <ol class="release-patches">
      ${expansion.patches.map(patch => `<li>
        <div class="release-patch-copy">
          <p class="release-meta">${when(patch)}</p>
          <h3><a href="${escape(pathFor(expansion, patch))}">${escape(patchName(patch))}</a></h3>
          <p>${escape(patch.summary)}</p>
        </div>
        ${renderStats(patch.stats, true)}
      </li>`).join('')}
    </ol>
  </section>`;
}

function renderRelated(expansion, patch) {
  if (!patch) {
    const index = expansionReleases.indexOf(expansion);
    return renderPager([
      ['Previous launch', expansionReleases[index - 1]],
      ['Next launch', expansionReleases[index + 1]],
    ]);
  }
  const index = expansion.patches.indexOf(patch);
  return renderPager([
    ['Previous patch', expansion, expansion.patches[index - 1]],
    ['Next patch', expansion, expansion.patches[index + 1]],
  ].filter(([, , neighbor]) => neighbor), pathFor(expansion) + '#patches');
}

function renderPager(neighbors, overviewPath) {
  const entries = neighbors.filter(([, expansion]) => expansion);
  if (!entries.length && !overviewPath) return '';
  return `<nav class="release-pager" aria-label="Related releases">
    ${overviewPath ? `<a class="release-secondary-link" href="${escape(overviewPath)}">All patches for this release <span aria-hidden="true">→</span></a>` : ''}
    ${entries.length ? `<ul>${entries.map(([direction, expansion, patch]) => `<li><a href="${escape(pathFor(expansion, patch))}">
      <span>${escape(direction)}</span>
      <strong>${escape(patch ? patchName(patch) : expansion.name)}</strong>
    </a></li>`).join('')}</ul>` : ''}
  </nav>`;
}

function renderLorewalking() {
  const meetingPlaces = [
    ['Stormwind City', '/midnight/eastern-kingdoms/elwynn-forest/stormwind-city/'],
    ['Orgrimmar', '/midnight/kalimdor/durotar/orgrimmar/'],
    ['Silvermoon City', '/midnight/quelthalas/eversong-woods/silvermoon-city/'],
  ];
  return `<section class="release-section" id="lorewalking" aria-labelledby="release-lorewalking-title">
    <h2 id="release-lorewalking-title">Start a Lorewalk</h2>
    <p>At level 10 or above, find Apprentice Lorewalker Li Li Stormstout in one of these cities and choose Jaina, Thrall, Titans, or Tyr. Finish your current story before switching to keep your progress.</p>
    <ul class="release-lorewalk-cities">${meetingPlaces.map(([label, href]) =>
      `<li><a class="release-secondary-link" href="${href}">${label} map <span aria-hidden="true">→</span></a></li>`
    ).join('')}</ul>
  </section>`;
}

function renderDetail({ expansion, patch, heading, crumbs, imagePath }) {
  const release = patch ?? expansion;
  const atlasHref = release.atlasHref || release.locations?.[0]?.href || release.instances?.[0]?.href;
  const worldcore = expansion.id === 'midnight' && patch?.version === '12.1.7';
  const tasks = worldcore ? [
    ['Start Talebound', taleboundStory.path + '#start-a-tale'],
    ['Claim Talebound rewards', taleboundStory.path + '#traveling-raven'],
    ['Follow Lorewalking', '#lorewalking'],
  ] : [];
  const stats = renderStats(release.stats);
  const highlights = renderHighlights(release.highlights, patch);
  const destinations = renderDestinations(release);
  const history = patch ? '' : renderPatchHistory(expansion);
  const jumps = [
    [stats, 'content-added', 'Content added'],
    [highlights, 'highlights', patch ? 'What changed' : 'Launch highlights'],
    [destinations, 'release-explore', 'Explore this release'],
    [history, 'patches', 'Patch history'],
    [worldcore, 'lorewalking', 'Lorewalking'],
  ].filter(([section]) => section);
  return `<article class="release-pages" aria-labelledby="release-title">
    <header class="release-hero">
      <img class="release-hero-art" src="${escape(imagePath)}" width="1280" height="720" alt="">
      <div class="release-width release-hero-inner">
        ${renderBreadcrumbs(crumbs)}
        <p class="release-meta">${releaseKind(expansion, patch)} <span aria-hidden="true">·</span> ${when(release)}</p>
        <h1 id="release-title">${escape(heading)}</h1>
        <p class="release-lead">${escape(release.summary)}</p>
        ${renderActions({ atlasHref, replayHref: release.replayHref, tasks })}
      </div>
    </header>
    <div class="release-width release-body">
      ${jumps.length > 1 ? `<nav class="release-jumps" aria-label="On this page">
        ${jumps.map(([, id, label]) => `<a href="#${id}">${label}</a>`).join('')}
      </nav>` : ''}
      ${stats}
      ${highlights}
      ${worldcore ? renderLorewalking() : ''}
      ${destinations}
      ${history}
      ${talentEditionsForExpansion(expansion.id, patch?.version).map(edition =>
        `<a class="release-secondary-link" href="${escape(edition.path)}">${escape(edition.title)} talent calculator <span aria-hidden="true">→</span></a>`
      ).join('')}
      ${renderRelated(expansion, patch)}
    </div>
  </article>`;
}

export function renderExpansionReleasePage(path, origin) {
  const isIndex = path === expansionsPath;
  const { expansion, patch } = releaseByPath.get(path) ?? {};
  if (!isIndex && !expansion) return null;

  const heading = patch ? patchName(patch) : expansion?.name ?? directoryTitle;
  const title = patch ? `${expansion.name} ${heading}` : expansion ? `${heading} launch and patch history` : heading;
  const description = patch?.metaDescription ?? expansion?.metaDescription ?? directoryDescription;
  const canonical = new URL(path, origin).href;
  const imagePath = expansion?.id === 'the-war-within' && patch?.version === '11.2'
    ? '/src/lore-karesh.webp'
    : expansion ? artFor(expansion) : catalogueArt;
  const image = new URL(imagePath, origin).href;
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Expansions and patches', path: expansionsPath },
  ];
  if (expansion) crumbs.push({ name: expansion.name, path: pathFor(expansion) });
  if (patch) crumbs.push({ name: `Patch ${patch.version}`, path });

  const keywords = patch ? [expansion.name, 'Patch ' + patch.version, patch.name]
    : expansion ? [expansion.name, 'WoW expansion release date', 'WoW patch history']
    : ['World of Warcraft expansions', 'WoW patch history', 'World of Warcraft release dates'];
  const linkedData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': patch ? 'WebPage' : 'CollectionPage',
        '@id': canonical,
        name: title,
        url: canonical,
        description,
        inLanguage: 'en',
        keywords: keywords.join(', '),
        image,
        breadcrumb: { '@id': canonical + '#breadcrumb' },
        isPartOf: expansion ? { '@id': new URL(patch ? pathFor(expansion) : expansionsPath, origin).href } : undefined,
        hasPart: patch ? undefined : (isIndex ? expansionReleases.map(entry => ({
          '@type': 'CollectionPage',
          name: entry.name,
          url: new URL(pathFor(entry), origin).href,
        })) : expansion.patches.map(entry => ({
          '@type': 'WebPage',
          name: patchName(entry),
          url: new URL(pathFor(expansion, entry), origin).href,
        }))),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': canonical + '#breadcrumb',
        itemListElement: crumbs.map(({ name, path: crumbPath }, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name,
          item: new URL(crumbPath, origin).href,
        })),
      },
    ],
  };

  return renderCataloguePage({
    page: 'WoW Expansions',
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title: title + ' · WoWCosmos', socialTitle: title, description,
      image: pageSocialCard(path), keywords, schema: linkedData,
    }),
    assets: '<link rel="stylesheet" href="/src/expansion-pages.css">',
    body: isIndex ? renderDirectory() : renderDetail({ expansion, patch, heading, crumbs, imagePath }),
  });
}
