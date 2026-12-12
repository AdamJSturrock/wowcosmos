import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { dataAtlasPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';

const pageTitle = 'Azeroth by the Numbers';
const pageDescription = 'Explore World of Warcraft through its quests, raids, city population estimates, expansion history, and the maps that tie them together.';
const heroImage = '/src/data-atlas-observatory.webp';
const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const groups = [
  { id: 'history', title: 'Expansions and patches', icon: 'timer', description: 'Revisit the quests, instances, and events that shaped each era.' },
  { id: 'geography', title: 'Maps and travel', icon: 'compass-needle', description: 'Find quest zones, transport routes, and places that changed.' },
  { id: 'census', title: 'Atlas catalog', icon: 'layers', description: 'See which quest, NPC, and loot records the atlas covers.' },
  { id: 'population', title: 'City lore and estimates', icon: 'crown', description: 'Explore what happened to Azeroth’s cities and how large they might be.' },
  { id: 'signals', title: 'Data lab', icon: 'gyroscope', description: 'Bring your own data and explore it in your browser.' },
];

const featuredReportIds = ['shattering-of-the-barrens', 'barrens-quest-records', 'how-wow-grew', 'transit-journeys'];
const reportPathById = new Map(featuredReportIds.map(id => [id, `${dataAtlasPath}reports/${id}/`]));

export const dataAtlasReportPaths = [...reportPathById.values()];

function number(value) {
  return formatter.format(value);
}

function reportLink(report) {
  return escape(reportPathById.get(report.id) || `#${report.id}`);
}

function renderFeature(report, description, icon, variant) {
  if (!report) return '';
  return `<a class="data-atlas-feature data-atlas-feature-${variant}" href="${reportLink(report)}">
    <span class="data-atlas-feature-icon">${brandIcon(icon, { size: 29 })}</span>
    <span class="data-atlas-feature-copy">
      <strong>${escape(report.title)}</strong>
      <span class="data-atlas-feature-description">${escape(description)}</span>
    </span>
    <span class="data-atlas-arrow" aria-hidden="true">↗</span>
  </a>`;
}

function renderIndex(availableGroups) {
  return `<nav class="data-atlas-index" id="reports" aria-label="Report directory">
    <h2>Explore the reports</h2>
    <ul>${availableGroups.map(group => `<li>
      <a href="${group.id === 'signals' ? '#data-lab' : `#data-atlas-${group.id}`}">
        ${brandIcon(group.icon, { size: 20 })}
        <span>${escape(group.title)}</span>
        <span class="data-atlas-arrow" aria-hidden="true">↘</span>
      </a>
    </li>`).join('')}</ul>
  </nav>`;
}

function chartMarks(rows, chart, contextKey) {
  return rows.flatMap((row, index) => {
    const label = row[chart.labelKey];
    const hasRange = Boolean(chart.lowKey && chart.highKey);
    const value = row[chart.valueKey];
    const low = hasRange ? row[chart.lowKey] : value;
    const high = hasRange ? row[chart.highKey] : value;
    if (!label || (chart.splitKey && !Number.isFinite(row[chart.splitKey])) || !Number.isFinite(low) || !Number.isFinite(high) || low > high) return [];
    return [{ index, label, low, high, context: row[contextKey], href: row.href, split: row[chart.splitKey] }];
  });
}

function renderChart({ chart, rows, id, filter }) {
  if (!chart) return '';
  const contextKey = chart.contextKey ?? (filter?.key === chart.labelKey ? undefined : filter?.key);
  const marks = chartMarks(rows, chart, contextKey);
  if (!marks.length) return '';
  const limit = chart.limit ?? 9;
  const scopedMarks = filter?.defaultValue == null
    ? marks
    : marks.filter(mark => rows[mark.index][filter.key] === filter.defaultValue);
  const visibleMarks = scopedMarks.slice(0, limit);
  const scaleMarks = chart.fixedScale ? marks : scopedMarks;
  const hasRange = Boolean(chart.lowKey && chart.highKey);
  const minimum = Math.min(0, ...scaleMarks.map(mark => mark.low));
  const maximum = Math.max(0, ...scaleMarks.map(mark => mark.high));
  const distance = maximum - minimum || 1;
  const position = value => 100 * (value - minimum) / distance;
  const unit = chart.unit ? ` (${escape(chart.unit)})` : '';
  const caption = chart.title || (hasRange ? 'Estimated ranges' : 'At a glance');

  const config = [
    ['label-key', chart.labelKey], ['value-key', chart.valueKey], ['low-key', chart.lowKey],
    ['high-key', chart.highKey], ['context-key', contextKey], ['limit', limit],
    ['split-key', chart.splitKey], ['fixed-scale', chart.fixedScale],
  ].filter(([, value]) => value != null).map(([key, value]) => ` data-atlas-chart-${key}="${escape(value)}"`).join('');

  return `<figure class="data-atlas-chart${hasRange ? ' data-atlas-chart-range' : ''}" data-atlas-chart${config} aria-labelledby="${escape(id)}-chart-title"${chart.legend ? ` aria-describedby="${escape(id)}-chart-legend"` : ''}>
    <figcaption id="${escape(id)}-chart-title">
      <strong>${escape(caption)}${unit}</strong>
      <span class="data-atlas-chart-scope" data-atlas-chart-scope${filter?.defaultValue ? '' : ' hidden'}>${escape(filter?.defaultValue ?? '')}</span>
      <span data-atlas-chart-count${scopedMarks.length > visibleMarks.length ? '' : ' hidden'}>Showing ${number(visibleMarks.length)} of ${number(scopedMarks.length)}</span>
    </figcaption>
    ${marks.length > limit ? `<button class="data-atlas-action data-atlas-chart-toggle" type="button" aria-expanded="false" aria-controls="${escape(id)}-chart-list" data-atlas-chart-toggle hidden>Show all</button>` : ''}
    ${chart.legend ? `<div class="data-atlas-chart-legend" id="${escape(id)}-chart-legend">${chart.legend.map(label =>
      `<span>${escape(label)}</span>`
    ).join('')}</div>` : ''}
    <div class="data-atlas-chart-scale" aria-hidden="true"><span data-atlas-chart-min>${number(minimum)}</span><span data-atlas-chart-max>${number(maximum)}</span></div>
    <ul id="${escape(id)}-chart-list" data-atlas-chart-list>${visibleMarks.map(mark => {
      const start = hasRange ? mark.low : Math.min(mark.low, 0);
      const end = hasRange ? mark.high : Math.max(mark.high, 0);
      const values = Number.isFinite(mark.split) ? `${number(mark.split)} + ${number(mark.high - mark.split)}`
        : hasRange && mark.low !== mark.high ? `${number(mark.low)}–${number(mark.high)}` : number(mark.high);
      const splitStyle = Number.isFinite(mark.split) && mark.high > 0 ? `--chart-split:${100 * mark.split / mark.high}%;` : '';
      return `<li class="data-atlas-mark" data-atlas-chart-row="${mark.index}">
        <span class="data-atlas-mark-name">${safeLink(mark.href) ? `<a class="data-atlas-mark-link" href="${escape(mark.href)}">${escape(mark.label)}</a>` : escape(mark.label)}${mark.context == null ? '' : `<small class="data-atlas-mark-context">${escape(mark.context)}</small>`}</span>
        <span class="data-atlas-mark-value">${values}</span>
        <span class="data-atlas-track" aria-hidden="true" style="--chart-zero:${position(0)}%"><span style="${splitStyle}--chart-start:${position(start)}%;--chart-width:${position(end) - position(start)}%"></span></span>
      </li>`;
    }).join('')}</ul>
  </figure>`;
}

function safeLink(href) {
  return typeof href === 'string' && /^\/(?!\/)[^\\\x00-\x20]*$/.test(href);
}

function renderRow(report, row, index) {
  const filterValue = report.filter ? row[report.filter.key] : null;
  return `<tr data-atlas-row="${index}"${filterValue == null ? '' : ` data-atlas-filter-value="${escape(filterValue)}"`}>
    ${report.columns.map((column, columnIndex) => {
      const value = row[column.key];
      let content = value == null ? '<span aria-label="Unavailable">—</span>' : escape(typeof value === 'number' ? number(value) : value);
      if (!columnIndex && value != null && safeLink(row.href)) content = `<a href="${escape(row.href)}">${content}<span class="data-atlas-arrow" aria-hidden="true">↗</span></a>`;
      const attributes = `${column.numeric ? ' class="data-atlas-number"' : ''}${value == null ? '' : ` data-atlas-value="${escape(value)}"`}`;
      return columnIndex === 0
        ? `<th scope="row" class="data-atlas-record-name"${value == null ? '' : ` data-atlas-value="${escape(value)}"`}>${content}</th>`
        : `<td${attributes}>${content}</td>`;
    }).join('')}
  </tr>`;
}

function renderFilter(report) {
  if (!report.filter) return '';
  const values = [...new Set(report.rows.map(row => row[report.filter.key]).filter(value => value != null && value !== ''))].map(String);
  const options = report.filter.options
    ? report.filter.options.filter(value => values.includes(value))
    : values.sort((left, right) => left.localeCompare(right, 'en'));
  if (!options.length) return '';
  return `<label data-atlas-filter-control hidden>${escape(report.filter.label)}
    <select data-atlas-filter><option value="">All</option>${options.map(option => `<option value="${escape(option)}"${option === report.filter.defaultValue ? ' selected' : ''}>${escape(option)}</option>`).join('')}</select>
  </label>`;
}

function renderBarrensComparison(report) {
  if (report.id !== 'shattering-of-the-barrens') return '';
  const locations = [
    { id: 'the-barrens', title: 'The Barrens', era: 'Classic preview', image: 'classic--kalimdor--the-barrens' },
    { id: 'northern-barrens', title: 'Northern Barrens', era: 'Current preview', image: 'retail--kalimdor--northern-barrens' },
    { id: 'southern-barrens', title: 'Southern Barrens', era: 'Current preview', image: 'retail--kalimdor--southern-barrens' },
  ];
  return `<div class="data-atlas-comparison-frame" data-atlas-comparison>
    <fieldset class="data-atlas-compare-controls" data-atlas-compare-controls hidden>
      <legend>Controls for all three previews</legend>
      <label>Zoom <input type="range" min="100" max="225" step="5" value="100" data-atlas-compare-zoom></label>
      <label>Horizontal pan <input type="range" min="-100" max="100" value="0" data-atlas-compare-x disabled></label>
      <label>Vertical pan <input type="range" min="-100" max="100" value="0" data-atlas-compare-y disabled></label>
    </fieldset>
    <div class="data-atlas-comparison" aria-label="The Barrens before and after">
    ${locations.map(location => {
      const href = report.rows.find(row => safeLink(row.href) && row.href.endsWith(`/${location.id}`))?.href;
      const content = `<span class="data-atlas-comparison-image"><img src="/social/${location.image}.png" width="1200" height="630" alt="" loading="lazy" decoding="async"></span>
        <span class="data-atlas-comparison-caption">
          <strong>${location.title}</strong><span>${location.era}</span>
        </span>`;
      return href ? `<a href="${escape(href)}" aria-label="Open ${location.title} era map">${content}</a>` : `<div>${content}</div>`;
    }).join('')}
    </div>
  </div>`;
}

function renderRelated(related) {
  if (!related?.links.length) return '';
  const title = escape(related.title);
  const links = `<ul>${related.links.filter(link => safeLink(link.href)).map(link =>
    `<li><a href="${escape(link.href)}">${escape(link.label)}</a></li>`
  ).join('')}</ul>`;
  if (related.links.length > 8) {
    return `<details class="data-atlas-related"><summary>${title}</summary>${links}</details>`;
  }
  return `<div class="data-atlas-related"><h4>${title}</h4>${links}</div>`;
}

function renderReport(report, dedicated = false) {
  const id = escape(report.id);
  const chart = renderChart(report);
  const total = number(report.rows.length);
  return `<section class="data-atlas-report" id="${id}" aria-labelledby="${id}-title" data-atlas-report${dedicated ? ' data-atlas-report-detail' : ''}>
    <header class="data-atlas-report-header">
      <div>${dedicated ? '' : `<h3 id="${id}-title">${escape(report.title)}</h3><p>${escape(report.description)}</p>`}
        ${report.coverage ? `<p class="data-atlas-coverage">${escape(report.coverage)}</p>` : ''}
      </div>
      <div class="data-atlas-report-actions">
        <button class="data-atlas-action" type="button" data-atlas-share hidden>Copy link</button>
      </div>
    </header>
    ${renderBarrensComparison(report)}
    ${chart}
    ${renderRelated(report.related)}
    <div class="data-atlas-controls">
      ${report.rows.length ? `<label data-atlas-search-control hidden>Search rows <input type="search" data-atlas-search maxlength="120" autocomplete="off"></label>${renderFilter(report)}
      <button class="data-atlas-action" type="button" data-atlas-download hidden>Download CSV</button>` : ''}
    </div>
    <p class="data-atlas-results" data-atlas-results role="status"></p>
    <p class="data-atlas-empty" data-atlas-empty${report.rows.length ? ' hidden' : ''}>${report.rows.length ? 'No matching records.' : 'No records available for this report.'}</p>
    ${report.rows.length ? `<details class="data-atlas-records"${!chart || report.rows.length <= 5 ? ' open' : ''}>
      <summary>Records <span data-atlas-record-count>${total}</span></summary>
      ${report.columns.length > 3 ? '<p class="data-atlas-table-hint">Scroll across to see all columns.</p>' : ''}
      <div class="data-atlas-table-region" tabindex="0" role="region" aria-label="${escape(report.title)} records">
        <table data-atlas-table aria-label="${escape(report.title)} records">
          <thead><tr>${report.columns.map(column => `<th scope="col" data-atlas-key="${escape(column.key)}"${column.numeric ? ' class="data-atlas-number" data-atlas-numeric' : ''}>${escape(column.label)}</th>`).join('')}</tr></thead>
          <tbody>${report.rows.map((row, index) => renderRow(report, row, index)).join('')}</tbody>
        </table>
      </div>
    </details>` : ''}
    ${report.method ? `<details class="data-atlas-method"${dedicated || report.group === 'population' ? ' open' : ''}>
      <summary>Coverage and method</summary><p>${escape(report.method)}</p>
    </details>` : ''}
    <button class="data-atlas-correction" type="button" data-open-report-issue data-correction-entity="report-${id}">Copy correction details</button>
  </section>`;
}

function renderLab() {
  return `<section class="data-atlas-report data-atlas-lab" id="data-lab" aria-labelledby="data-lab-title">
    <header class="data-atlas-report-header"><div>
      <h3 id="data-lab-title">Explore your own data</h3>
      <p>Use your own snapshots to study auction listings, crafting costs, raid progression, or atlas visits. Your data stays in this browser.</p>
    </div></header>
    <noscript><p>Enable JavaScript to open a data file.</p></noscript>
    <div data-atlas-signals></div>
  </section>`;
}

function renderReportPreview(report, path) {
  const id = escape(report.id);
  return `<section class="data-atlas-report data-atlas-report-preview" id="${id}" aria-labelledby="${id}-title">
    <header class="data-atlas-report-header">
      <div>
        <h3 id="${id}-title">${escape(report.title)}</h3>
        <p>${escape(report.description)}</p>
        ${report.coverage ? `<p class="data-atlas-coverage">${escape(report.coverage)}</p>` : ''}
      </div>
      <div class="data-atlas-report-actions">
        <a class="data-atlas-action" href="${escape(path)}" data-atlas-full-report>Open full report <span aria-hidden="true">→</span></a>
      </div>
    </header>
  </section>`;
}

function renderGroup(group, reports) {
  return `<section class="data-atlas-group" id="data-atlas-${group.id}" aria-labelledby="data-atlas-${group.id}-title">
    <header class="data-atlas-group-header">
      <span class="data-atlas-group-icon">${brandIcon(group.icon, { size: 24 })}</span>
      <div><h2 id="data-atlas-${group.id}-title">${escape(group.title)}</h2><p>${escape(group.description)}</p></div>
    </header>
    <div class="data-atlas-group-body">
      ${reports.map(report => {
        const path = reportPathById.get(report.id);
        return path ? renderReportPreview(report, path) : renderReport(report);
      }).join('\n')}
      ${group.id === 'signals' ? renderLab() : ''}
    </div>
  </section>`;
}

function renderTransitPlanner(network) {
  return `<section class="data-atlas-transit data-atlas-report" aria-labelledby="transit-planner-title" data-transit-planner>
    <h2 id="transit-planner-title">Plan your route</h2>
    <p>Find the fewest boardings in the atlas network. Check in-game access, fares, and schedules before you set out.</p>
    <form hidden>
      <label>Edition <select name="edition"><option value="retail">Retail</option><option value="forever">WoW: Forever</option></select></label>
      <label>Faction <select name="faction"><option value="alliance">Alliance</option><option value="horde">Horde</option><option value="neutral">Neutral services</option></select></label>
      <label>From <select name="from"></select></label>
      <label>To <select name="to"></select></label>
    </form>
    <p data-transit-status role="status" hidden></p>
    <ol class="data-atlas-transit-legs" data-transit-legs hidden></ol>
    <noscript><p>Turn on JavaScript to plan a route, or see the example journeys below.</p></noscript>
    <script type="application/json" data-transit-network>${JSON.stringify(network).replaceAll('<', '\\u003c')}</script>
  </section>`;
}

function renderDataAtlasReportPage(origin, report, path) {
  const canonical = new URL(path, origin).href;
  return renderCataloguePage({
    page: pageTitle,
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin,
      path,
      title: `${report.title} · ${pageTitle}`,
      description: report.description,
      image: pageSocialCard(dataAtlasPath),
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: pageTitle, path: dataAtlasPath }, { name: report.title, path }],
      schema: [{ '@type': 'WebPage', '@id': canonical + '#webpage', name: report.title, description: report.description, url: canonical, inLanguage: 'en' }],
    }),
    assets: '<link rel="stylesheet" href="/src/data-atlas.css"><script type="module" src="/src/data-atlas.js"></script>',
    body: `<article class="data-atlas">
      <div class="data-atlas-width data-atlas-content data-atlas-detail">
        <nav aria-label="Breadcrumb"><a href="${dataAtlasPath}">${pageTitle}</a></nav>
        <header class="data-atlas-detail-header">
          <h1 id="${escape(report.id)}-title">${escape(report.title)}</h1>
          <p>${escape(report.description)}</p>
        </header>
        ${report.network ? renderTransitPlanner(report.network) : ''}
        ${renderReport(report, true)}
      </div>
    </article>`,
  });
}

export function renderDataAtlasPage(origin, reports, path = dataAtlasPath) {
  if (path !== dataAtlasPath) {
    const report = reports.find(({ id }) => reportPathById.get(id) === path);
    return report ? renderDataAtlasReportPage(origin, report, path) : null;
  }
  const canonical = new URL(dataAtlasPath, origin).href;
  const availableGroups = groups.filter(group => group.id === 'signals' || reports.some(report => report.group === group.id));
  const quests = reports.find(report => report.id === 'quests-by-expansion');
  const instances = reports.find(report => report.id === 'how-wow-grew');
  const barrens = reports.find(report => report.id === 'shattering-of-the-barrens');
  return renderCataloguePage({
    page: pageTitle,
    basePath: dataAtlasPath,
    localized: false,
    head: renderEditorialHead({
      origin,
      path: dataAtlasPath,
      title: `${pageTitle} · World of Warcraft Data Atlas`,
      description: pageDescription,
      image: pageSocialCard(dataAtlasPath),
      schemaName: pageTitle,
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: pageTitle, path: dataAtlasPath }],
      keywords: ['World of Warcraft data atlas', 'Azeroth population estimates', 'WoW quest and raid counts', 'Warcraft expansion history'],
      schema: [{
        '@type': 'CollectionPage',
        '@id': canonical + '#webpage',
        name: pageTitle,
        url: canonical,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: reports.map(({ id, title }, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: title,
            url: new URL(reportPathById.get(id) || ('#' + id), canonical).href,
          })),
        },
      }],
    }),
    assets: `<link rel="stylesheet" href="/src/data-atlas.css">
      <script type="module" src="/src/data-atlas.js"></script>`,
    body: `<div class="data-atlas">
      <header class="data-atlas-hero">
        <img class="data-atlas-hero-art" src="${heroImage}" width="1536" height="1024" alt="" decoding="async" fetchpriority="high">
        <div class="data-atlas-width data-atlas-hero-copy">
          <nav class="data-atlas-kicker" aria-label="Breadcrumb">
            <a href="/">Home</a> <span aria-hidden="true">›</span> <span aria-current="page">Data Atlas</span>
          </nav>
          <h1>Azeroth <span>by the Numbers</span></h1>
          <p>Count the quests, trace the cities, and see what each expansion changed.</p>
          <div class="data-atlas-hero-actions">
            <a class="data-atlas-primary" href="#reports">Explore the reports <span aria-hidden="true">↓</span></a>
            <a class="data-atlas-secondary" href="/atlas/">Open the world atlas <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </header>
      <div class="data-atlas-width data-atlas-content">
        ${quests || instances || barrens ? `<div class="data-atlas-features" aria-label="Featured reports">
          ${renderFeature(quests, 'Revisit quests introduced from Classic through Midnight.', 'scroll', 'quests')}
          ${renderFeature(barrens, 'Follow the old Barrens into the Northern and Southern Barrens.', 'compass-needle', 'barrens')}
          ${renderFeature(instances, 'See how the mix changed from Classic to Midnight.', 'timer', 'instances')}
        </div>` : ''}
        ${renderIndex(availableGroups)}
        ${availableGroups.map(group => renderGroup(group, reports.filter(report => report.group === group.id))).join('\n')}
      </div>
    </div>`,
  });
}
