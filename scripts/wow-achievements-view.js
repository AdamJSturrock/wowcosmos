import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { wowAchievementsPath as indexPath } from '../src/library-paths.js';

export const achievementHero = '/src/wow-achievements-hero.webp';
export const achievementAssets = '<link rel="stylesheet" href="/src/wow-achievements.css">';
export const achievementInteractiveAssets = `${achievementAssets}<script type="module" src="/src/wow-achievements.js"></script>`;

const categoryMarks = {
  exploration: 'compass-needle',
  quests: 'flag',
  'dungeons-raids': 'shield',
  collections: 'crown',
  reputation: 'star',
};

const arrow = '<span class="wa-arrow" aria-hidden="true">→</span>';
const chevron = '<span class="wa-chevron" aria-hidden="true"></span>';
const searchLabel = 'Search achievements';

function breadcrumbs(category, record) {
  const crumbs = [
    { label: 'Home', url: '/' },
    { label: 'WoW Achievements', url: indexPath },
    ...(category ? [{ label: category.name, url: category.url }] : []),
    ...(record ? [{ label: record.name }] : []),
  ];
  return `<nav class="wa-crumbs" aria-label="Breadcrumb"><ol>${crumbs.map(({ label, url }, i) =>
    i === crumbs.length - 1
      ? `<li><span aria-current="page">${escape(label)}</span></li>`
      : `<li><a href="${escape(url)}">${escape(label)}</a>${chevron}</li>`).join('')}</ol></nav>`;
}

function categoryMark(categoryId, size = 19) {
  return brandIcon(categoryMarks[categoryId] || 'trophy', { size });
}

function recordImage(record, { size = 52, eager = false } = {}) {
  const image = record.gameIcon || record.icon;
  return `<span class="wa-seal">${image
    ? `<img src="${escape(image)}" alt="" width="${size}" height="${size}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`
    : categoryMark(record.categoryId, Math.round(size * 0.48))}</span>`;
}

function heroImage() {
  return `<img class="wa-hero-art" src="${achievementHero}" width="1536" height="1024" alt="" fetchpriority="high">`;
}

function countLabel(count) {
  return `${count} ${count === 1 ? 'achievement' : 'achievements'}`;
}

function pointsLabel(points) {
  return `${points} ${points === 1 ? 'point' : 'points'}`;
}

function searchableText(record, category) {
  return [
    record.name,
    record.id,
    record.description,
    record.reward,
    record.expansion,
    record.location,
    category?.name,
    ...(record.objectives || []).map(objective => typeof objective === 'string' ? objective : objective.text),
  ].filter(Boolean).join(' ');
}

function renderRow(record, category, eager) {
  return `<li class="wa-row" data-wa-record data-wa-search="${escape(searchableText(record, category))}" data-wa-id="${escape(record.id)}" data-wa-points="${record.points}">
    <a href="${escape(record.url)}">
      ${recordImage(record, { eager })}
      <span class="wa-row-copy">
        <strong>${escape(record.name)}</strong>
        <small>${escape(category?.name || 'Achievement')}</small>
      </span>
      <span class="wa-points">${pointsLabel(record.points)}</span>
      ${chevron}
    </a>
  </li>`;
}

function renderFeature(record, category) {
  const backdrop = record.icon || record.gameIcon || achievementHero;
  return `<li><a class="wa-feature" href="${escape(record.url)}">
    <img src="${escape(backdrop)}" alt="" loading="lazy" decoding="async">
    <span class="wa-feature-copy">
      ${category ? `<span class="wa-feature-meta">${escape(category.name)}</span>` : ''}
      <strong>${escape(record.name)}</strong>
    </span>
    ${arrow}
  </a></li>`;
}

function renderSearch(path) {
  return `<form class="wa-search" action="${escape(path)}" role="search" aria-label="${searchLabel}" data-wa-search-panel hidden>
    <label class="wa-sr" for="wa-search">${searchLabel}</label>
    ${brandIcon('search', { size: 20 })}
    <input id="wa-search" type="search" name="q" placeholder="Name, objective, reward or ID" maxlength="100" autocomplete="off" aria-controls="wa-results" data-wa-query>
    <button type="button" data-wa-clear hidden aria-label="Clear search"><span aria-hidden="true">×</span></button>
  </form>`;
}

export function renderAchievementIndex({ records, categories, featured = [], category, path = category?.url || indexPath }) {
  const categoriesById = new Map(categories.map(entry => [entry.id, entry]));
  const currentRecords = records.filter(record => !category || record.categoryId === category.id);
  const ordered = currentRecords.toSorted((a, b) => a.name.localeCompare(b.name, 'en'));
  const picks = featured.filter(record => !category || record.categoryId === category.id).slice(0, 3);
  const title = category ? `${category.name} achievements` : 'WoW Achievements';

  return `<div class="wa wa-index" data-wa-directory>
    <header class="wa-hero">
      ${heroImage()}
      <div class="wa-width wa-hero-inner">
        ${breadcrumbs(category)}
        <p class="wa-edition">${brandIcon('trophy', { size: 17 })} Retail World of Warcraft</p>
        <h1>${escape(title)}</h1>
        <p class="wa-lead">${escape(category?.description || 'Browse selected achievements for objectives, points and rewards, then open key locations in the Atlas.')}</p>
        ${renderSearch(path)}
      </div>
    </header>
    <div class="wa-width wa-directory">
      <nav class="wa-categories" aria-label="Achievement categories">
        <ul>
          <li><a data-wa-category href="${indexPath}"${category ? '' : ' aria-current="page"'}>${brandIcon('layers', { size: 17 })} All guides</a></li>
          ${categories.map(entry => `<li><a data-wa-category href="${escape(entry.url)}"${entry.id === category?.id ? ' aria-current="page"' : ''}>${categoryMark(entry.id, 17)} ${escape(entry.name)}</a></li>`).join('')}
        </ul>
      </nav>
      <div class="wa-directory-layout">
        <section aria-labelledby="wa-directory-title">
          <div class="wa-toolbar">
            <div>
              <h2 id="wa-directory-title">Achievement guides</h2>
              <p class="wa-count" role="status" data-wa-count>${countLabel(ordered.length)}</p>
            </div>
            <div class="wa-sort" data-wa-sort-panel hidden>
              <label for="wa-sort">Sort by</label>
              <select id="wa-sort" aria-controls="wa-results" data-wa-sort>
                <option value="name">Name A–Z</option>
                <option value="points">Most points</option>
              </select>
            </div>
          </div>
          <ul class="wa-rows" id="wa-results" aria-label="Achievements" data-wa-results>${ordered.map((record, i) =>
    renderRow(record, categoriesById.get(record.categoryId), i < 6)).join('')}</ul>
          <div class="wa-empty" data-wa-empty hidden>
            ${brandIcon('search', { size: 24 })}
            <h3>No achievements found</h3>
            <p>Try another name, objective, reward or achievement ID.</p>
            <button class="wa-action" type="button" data-wa-clear-results>Clear search</button>
            ${category ? `<a class="wa-text-link" data-wa-category href="${indexPath}">Search all guides ${arrow}</a>` : ''}
          </div>
        </section>
        ${picks.length ? `<aside class="wa-picks" aria-labelledby="wa-picks-title">
          <h2 id="wa-picks-title">${brandIcon('sparkle', { size: 19 })} Featured guides</h2>
          <ul class="wa-features">${picks.map(record => renderFeature(record, categoriesById.get(record.categoryId))).join('')}</ul>
        </aside>` : ''}
      </div>
    </div>
  </div>`;
}

function renderJumpLinks(record) {
  const items = [
    ['#objectives', 'Objectives', record.objectives?.length],
    ['#how-to-earn', 'Walkthrough', record.walkthrough?.length || record.guide?.length],
    ['#farming-route', record.route?.title, record.route?.rows.length],
    ['#maps-and-links', 'Maps & links', record.links?.length],
  ].filter(([, , visible]) => visible);
  if (!items.length) return '';
  return `<nav class="wa-jumps" aria-label="On this page"><ul>${items.map(([href, label]) =>
    `<li><a href="${href}">${escape(label)}</a></li>`).join('')}</ul></nav>`;
}

function renderObjectives(record) {
  if (!record.objectives?.length) return '';
  const items = record.objectives.map(objective => {
    const { text, url } = typeof objective === 'string' ? { text: objective } : objective;
    return `<li>${brandIcon('bullseye', { size: 18 })}${url
      ? `<a href="${escape(url)}">${escape(text)} ${arrow}</a>`
      : `<span>${escape(text)}</span>`}
      <label class="wa-objective-toggle" hidden>
        <input type="checkbox" data-wa-objective="${escape(text)}">
        <span class="wa-sr">Mark ${escape(text)} complete</span>
      </label>
    </li>`;
  });
  return `<section class="wa-panel" id="objectives" aria-labelledby="wa-objectives-title" data-wa-checklist="${record.id}">
    <h2 id="wa-objectives-title">Objectives</h2>
    <div class="wa-objective-progress" data-wa-progress hidden>
      <p data-wa-progress-status role="status"></p>
      <button class="wa-copy" type="button" data-wa-reset-progress hidden>Reset checklist</button>
    </div>
    <ul class="wa-objectives">${items.join('')}</ul>
  </section>`;
}

function renderRequirements(requirements) {
  if (!requirements?.length) return '';
  return `<dl class="wa-requirements" aria-label="Before you start">
    ${requirements.map(({ label, value }) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}
  </dl>`;
}

function renderLinkList(links) {
  return `<ul class="wa-links">${links.map(({ url, label }) => `<li><a href="${escape(url)}">${brandIcon(/\bmap\b/i.test(label) ? 'pin' : 'compass-needle', { size: 20 })}<span>${escape(label)}</span>${arrow}</a></li>`).join('')}</ul>`;
}

function renderWaypoints({ waypoints, title }) {
  if (!waypoints?.length) return '';
  const maps = new Map();
  waypoints.forEach(({ command }, index) => {
    const match = /^\/way\s+#(\d+)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)(?:\s|$)/.exec(command);
    if (!match) return;
    const [, mapId, x, y] = match;
    if (!maps.has(mapId)) maps.set(mapId, []);
    maps.get(mapId).push({ x, y, number: index + 1 });
  });
  const pins = [...maps.values()].toSorted((a, b) => b.length - a.length)[0] ?? [];
  return `<div class="wa-waypoints" data-wa-waypoints>
    <div class="wa-waypoint-bar">
      <h4>TomTom waypoints</h4>
      <button class="wa-copy" type="button" data-wa-copy hidden aria-label="Copy waypoints for ${escape(title)}">${brandIcon('copy', { size: 16 })} Copy /way list</button>
    </div>
    <p class="wa-copy-status" role="status" data-wa-copy-status></p>
    <details${waypoints.length <= 4 ? ' open' : ''}>
      <summary>${waypoints.length} ${waypoints.length === 1 ? 'waypoint' : 'waypoints'}</summary>
      <p class="wa-waypoint-help">Paste the list into TomTom with <kbd>/ttpaste</kbd>.</p>
      ${pins.length > 1 ? `<figure class="wa-waypoint-map" aria-hidden="true">
        ${maps.size > 1 ? '<figcaption>Primary map layer</figcaption>' : ''}
        <div class="wa-coordinate-plot">${pins.map(({ x, y, number }) =>
    `<span style="--x:${Number(x)}%;--y:${Number(y)}%">${number}</span>`).join('')}</div>
      </figure>` : ''}
      <ol>${waypoints.map((point, index) => `<li><span class="wa-coordinate-number">${index + 1}</span><span>${escape(point.label)}</span><code>${escape(point.command)}</code></li>`).join('')}</ol>
    </details>
  </div>`;
}

function renderGuide(record) {
  const { guide = [], walkthrough = [] } = record;
  if (!guide.length && !walkthrough.length) return '';
  return `<section class="wa-panel wa-guide" id="how-to-earn" aria-labelledby="wa-guide-title">
    <h2 id="wa-guide-title">How to earn it</h2>
    ${guide.map(paragraph => `<p class="wa-guide-intro">${escape(paragraph)}</p>`).join('')}
    ${walkthrough.map(section => `<section class="wa-walkthrough" id="${section.id}" aria-labelledby="${section.id}-title">
      <h3 id="${section.id}-title">${escape(section.title)}</h3>
      ${section.objective && section.objective !== section.title ? `<p class="wa-walkthrough-objective">${escape(section.objective)}</p>` : ''}
      <ol>${section.steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol>
      ${section.tip ? `<p class="wa-walkthrough-tip">${brandIcon('bullseye', { size: 17 })}<span>${escape(section.tip)}</span></p>` : ''}
      ${section.links?.length ? renderLinkList(section.links) : ''}
      ${renderWaypoints(section)}
    </section>`).join('')}
  </section>`;
}

function renderRoute(route) {
  if (!route?.rows.length) return '';
  const [name, source, notes] = route.columns;
  return `<section class="wa-panel" id="farming-route" aria-labelledby="wa-route-title">
    <h2 id="wa-route-title">${escape(route.title)}</h2>
    <table class="wa-route" aria-labelledby="wa-route-title" role="table">
      <thead role="rowgroup"><tr role="row">${route.columns.map(label => `<th scope="col" role="columnheader">${escape(label)}</th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${route.rows.map(row => `<tr id="${row.id}" role="row">
        <th scope="row" role="rowheader"><span class="wa-route-key" aria-hidden="true">${escape(name)}</span>${escape(row.name)}</th>
        <td role="cell"><span class="wa-route-key" aria-hidden="true">${escape(source)}</span>${escape(row.source)}
          ${row.link ? `<a href="${escape(row.link.url)}">${escape(row.link.label)} ${arrow}</a>` : ''}</td>
        <td role="cell"><span class="wa-route-key" aria-hidden="true">${escape(notes)}</span>${escape(row.notes)}</td>
      </tr>`).join('')}</tbody>
    </table>
  </section>`;
}

function renderLinks(record) {
  if (!record.links?.length) return '';
  return `<section class="wa-panel" id="maps-and-links" aria-labelledby="wa-links-title">
    <h2 id="wa-links-title">Maps &amp; links</h2>
    ${renderLinkList(record.links)}
  </section>`;
}

function renderDetails(record, category) {
  const facts = [
    ['Category', `<a href="${escape(category.url)}">${escape(category.name)} ${arrow}</a>`],
    ['Introduced in', escape(record.expansion)],
    ['Location', escape(record.location)],
    ['Availability', escape(record.availability)],
    ['Achievement ID', escape(record.id)],
  ].filter(([, value]) => value);
  return `<section class="wa-panel wa-details" aria-labelledby="wa-details-title">
    <h2 id="wa-details-title">Achievement details</h2>
    <dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
  </section>`;
}

function renderRelated(related, parents) {
  const parentIds = new Set(parents.map(entry => entry.id));
  const other = related.filter(entry => !parentIds.has(entry.id));
  if (!parents.length && !other.length) return '';
  return `<aside class="wa-related">
    ${parents.length ? `<h2>Counts toward</h2><ul class="wa-features">${parents.map(entry => renderFeature(entry)).join('')}</ul>` : ''}
    ${other.length ? `<h2>Related achievements</h2><ul class="wa-features">${other.map(entry => renderFeature(entry)).join('')}</ul>` : ''}
  </aside>`;
}

export function renderAchievementDetail({ record, category, related = [], parents = [] }) {
  const points = record.points;
  return `<article class="wa wa-detail" aria-labelledby="wa-detail-title">
    <header class="wa-hero wa-detail-hero">
      ${heroImage()}
      <div class="wa-width wa-hero-inner">
        ${breadcrumbs(category, record)}
        <div class="wa-detail-lead">
          <div class="wa-detail-title">
            ${recordImage(record, { size: 82, eager: true })}
            <div>
              <p class="wa-edition">Retail World of Warcraft</p>
              <h1 id="wa-detail-title">${escape(record.name)}</h1>
              <p class="wa-lead">${escape(record.description)}</p>
            </div>
          </div>
          <dl class="wa-earnings">
            <div class="wa-earnings-points"><dt>${points === 1 ? 'Achievement point' : 'Achievement points'}</dt><dd>${points}</dd></div>
            ${record.reward ? `<div class="wa-earnings-reward"><dt>Reward</dt><dd>${escape(record.reward)}</dd></div>` : ''}
          </dl>
        </div>
      </div>
    </header>
    <div class="wa-width wa-detail-body">
      ${renderJumpLinks(record)}
      ${renderRequirements(record.requirements)}
      <div class="wa-detail-grid">
        <div class="wa-detail-content">
          ${renderObjectives(record)}
          ${renderGuide(record)}
          ${renderRoute(record.route)}
          ${renderLinks(record)}
        </div>
        <div class="wa-detail-aside">
          ${renderDetails(record, category)}
          ${renderRelated(related, parents)}
        </div>
      </div>
      <a class="wa-back" href="${indexPath}"><span aria-hidden="true">←</span> Browse all achievement guides</a>
    </div>
  </article>`;
}
