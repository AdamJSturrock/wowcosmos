import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { compareGearPath, renderGearTooltip } from '../src/item-gear.js';
import itemGear from './item-gear-data.js';
import { itemPath, items } from '../src/items-data.js';
import { itemComparePath, itemLootPath, itemsPath, modelsEmbedPath, modelsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

export { itemsPath };

const itemsByPath = new Map(items.map(item => [itemPath(item), item]));
const itemsBySlug = new Map(items.map(item => [item.slug, item]));
export const itemPaths = [itemsPath, ...itemsByPath.keys()];

const indexName = 'World of Warcraft Items & Mounts';
const indexDescription = 'Look up Retail dungeon and raid loot by name or item ID. Find out how to get iconic WoW mounts and gear, with maps and 3D models.';
const featured = itemsBySlug.get('invincibles-reins');

const icon = (name, size = 16) => brandIcon(name, { size });
const arrow = '<span aria-hidden="true">→</span>';
const art = item => `/src/item-art-${item.slug}.webp`;
const artAlt = item => item.encounter ? `One of the Fangs of the Queen, the encounter that drops ${item.name}` : `3D render of ${item.name}`;
const modelPath = item => `${modelsPath}${item.modelSlug || item.encounter.modelSlug}/`;

function picture(item, { priority = false, decorative = false } = {}) {
  return `<img src="${art(item)}" alt="${decorative ? '' : escape(artAlt(item))}" width="900" height="650"${priority ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

function breadcrumbs(item) {
  return [
    ['WoWCosmos', '/'],
    ['Items & mounts', itemsPath],
    ...(item ? [[item.name, itemPath(item)]] : []),
  ];
}

function renderBreadcrumbs(item) {
  return `<nav class="items-breadcrumbs" aria-label="Breadcrumb"><ol>${breadcrumbs(item).map(([name, path], i, all) =>
    `<li${i === all.length - 1 && item ? ' class="items-current-guide"' : ''}>${i === all.length - 1
      ? `<span aria-current="page">${escape(name)}</span>`
      : `<a href="${escape(path)}">${escape(name)}</a>`}</li>`).join('')}</ol></nav>`;
}

function renderCard(item, { compact = false } = {}) {
  return `<li class="items-card" data-item-category="${item.category}" data-item-art="${item.slug}">
    <div class="items-card-art item-art">
      ${picture(item, { decorative: !item.encounter })}
      <span class="items-card-tag">${escape(item.acquisition)}</span>
      ${item.encounter ? `<span class="items-art-caption">${escape(item.encounter.title)}</span>` : ''}
    </div>
    <div class="items-card-copy">
      <h3><a class="items-card-title" href="${escape(itemPath(item))}">${escape(item.name)}${arrow}</a></h3>
      <p><span><strong>${escape(item.source)}</strong><br>${escape(item.location)}</span></p>
      ${compact ? '' : `<div class="items-card-links">
        <a href="${escape(item.map[1])}" aria-label="${escape(item.map[0])}">${icon('pin', 15)} Map</a>
        <a href="${escape(modelPath(item))}" aria-label="${escape(`View ${item.encounter?.title || item.name} in 3D`)}">${icon('cube', 16)} ${item.encounter ? '3D encounter' : '3D model'}</a>
      </div>`}
    </div>
  </li>`;
}

function renderIndex() {
  return `<section class="items-explorer library-content" aria-labelledby="items-title">
    ${renderBreadcrumbs()}
    <header class="items-hero items-index-hero" data-item-art="${featured.slug}">
      <div class="items-hero-copy">
        <h1 id="items-title">Items <span>&amp; Mounts</span></h1>
        <p>Find who drops your gear and how to get the mounts you’re missing.</p>
        <form class="items-search" action="${itemLootPath}" method="get" role="search" aria-label="Search items and Retail loot">
          <label for="items-search-query">Search items and Retail loot</label>
          <div class="items-search-controls">
            ${icon('search', 21)}
            <input id="items-search-query" name="q" type="search" placeholder="Item name or ID" maxlength="100" required>
            <button class="library-button" type="submit">Search ${arrow}</button>
          </div>
        </form>
        <a class="items-hero-jump" href="#item-guides">Browse item guides <span aria-hidden="true">↓</span></a>
      </div>
      <a class="items-feature item-art" href="${itemPath(featured)}">
        ${picture(featured, { priority: true, decorative: true })}
        <span class="items-feature-link"><strong>${escape(featured.name)}</strong><span>Icecrown Citadel</span>${arrow}</span>
      </a>
    </header>
    <section class="items-catalogue" id="item-guides" aria-labelledby="item-guides-title">
      <div class="items-section-head">
        <div>
          <h2 id="item-guides-title">Acquisition guides</h2>
        </div>
        <div class="items-filters" role="group" aria-label="Filter acquisition guides" hidden>
          <button type="button" data-item-filter="all" aria-pressed="true">All guides</button>
          <button type="button" data-item-filter="mounts" aria-pressed="false">Mounts</button>
          <button type="button" data-item-filter="gear" aria-pressed="false">Gear</button>
        </div>
      </div>
      <p class="items-visually-hidden" data-items-status role="status"></p>
      <ul class="items-grid" data-items-grid>
        ${items.map(item => renderCard(item)).join('')}
      </ul>
    </section>
    <nav class="items-more" aria-label="More ways to find loot">
      <a href="${itemLootPath}">${icon('search', 21)}<span><strong>Retail loot lookup</strong><span>Find dungeon and raid drops</span></span>${arrow}</a>
      <a href="${itemComparePath}">${icon('sword', 21)}<span><strong>Compare gear</strong><span>See stats and equipment swaps</span></span>${arrow}</a>
      <a href="/atlas/">${icon('globe', 21)}<span><strong>World atlas</strong><span>Explore zones, dungeons, and raids</span></span>${arrow}</a>
      <a href="${modelsPath}">${icon('cube', 21)}<span><strong>3D Model Viewer</strong><span>Inspect mounts, weapons, and bosses</span></span>${arrow}</a>
    </nav>
  </section>`;
}

function renderWaypoints({ waypoints, waypointMap }) {
  if (!waypoints) return '';
  return `<section class="item-details-block" id="item-waypoints" aria-labelledby="item-waypoints-title">
    <h2 id="item-waypoints-title">Spawn waypoints</h2>
    <p>Paste a waypoint into in-game chat with TomTom enabled to mark a search starting point.</p>
    <ul class="item-waypoints">
      ${waypoints.map(([label, x, y]) => `<li><span>${escape(label)}</span><code>/way #${waypointMap} ${x} ${y} ${escape(label.replace('’', "'"))}</code></li>`).join('')}
    </ul>
  </section>`;
}

function renderEncounter({ title, description, modelSlug }) {
  const model = encodeURIComponent(modelSlug);
  return `<section class="item-details-block item-encounter" id="item-encounter" aria-labelledby="item-encounter-title">
    <h2 id="item-encounter-title">${escape(title)} in 3D</h2>
    <p>${escape(description)}</p>
    <iframe title="${escape(title)} in 3D" src="${modelsEmbedPath}?model=${model}&amp;controls=minimal" loading="lazy" allowfullscreen></iframe>
    <p><a href="${modelsPath}${model}/">Open the full 3D Model Viewer ${arrow}</a></p>
  </section>`;
}

function renderDetail(item) {
  const gear = itemGear[item.id];
  const [mapLabel, mapUrl] = item.map;
  const links = [...item.related, ['Open item in loot lookup', `${itemLootPath}?id=${item.id}`]];
  if (item.slug === 'arachnofrost-vest') {
    links.unshift(['Compare with Shadowed Orator’s Tunic', compareGearPath(item.id, 221095)]);
  }
  const sections = [
    ['How to get it', 'item-how'],
    ...(item.waypoints ? [['Waypoints', 'item-waypoints']] : []),
    ...(item.encounter ? [['3D encounter', 'item-encounter']] : []),
    ['Maps & links', 'item-route'],
    ['More guides', 'item-related'],
  ];
  return `<article class="items-explorer library-content" aria-labelledby="item-title">
    ${renderBreadcrumbs(item)}
    <header class="items-hero item-hero${gear ? ' item-gear-hero' : ''}" data-item-art="${item.slug}">
      <div class="items-hero-copy">
        <p class="item-edition">${escape(item.kind)} <span aria-hidden="true">·</span> ${escape(item.editionLabel)}</p>
        <h1 id="item-title">${escape(item.name)}</h1>
        ${gear ? `<p class="item-gear-source"><strong>${escape(item.source)}</strong> <span aria-hidden="true">·</span> ${escape(item.location)}</p>` : ''}
        <p>${escape(gear ? 'Cloth chest armor with Critical Strike and Haste.' : item.summary)}</p>
        <div class="item-actions">
          ${gear ? `<a class="library-button" href="${escape(compareGearPath(item.id))}">Compare gear ${arrow}</a>` : ''}
          <a class="${gear ? 'item-secondary-button' : 'library-button'}" href="${escape(mapUrl)}">${icon('pin', 18)} Open map</a>
          <a class="item-secondary-button" href="${item.encounter ? '#item-encounter' : escape(modelPath(item))}">${icon('cube', 18)} ${item.encounter ? 'Inspect encounter' : 'View in 3D'}</a>
        </div>
      </div>
      ${gear ? renderGearTooltip(item.name, gear, { showName: false }) : `<figure class="item-detail-art item-art">
        ${picture(item, { priority: true })}
        ${item.encounter ? `<figcaption class="items-art-caption">${escape(item.encounter.title)}</figcaption>` : ''}
      </figure>`}
    </header>
    <nav class="item-contents" aria-label="On this page">
      ${sections.map(([label, section]) => `<a href="#${section}">${escape(label)}</a>`).join('')}
    </nav>
    <div class="item-guide">
      <div class="item-guide-main">
        <section class="item-details-block" id="item-how" aria-labelledby="item-how-title">
          <h2 id="item-how-title">How to get it</h2>
          <ol class="item-steps" role="list">${item.steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol>
        </section>
        ${renderWaypoints(item)}
        ${gear && item.encounter ? `<figure class="item-detail-art item-art item-encounter-art" data-item-art="${item.slug}">
          ${picture(item)}<figcaption class="items-art-caption">${escape(item.encounter.title)}</figcaption>
        </figure>` : ''}
        ${item.encounter ? renderEncounter(item.encounter) : ''}
      </div>
      <aside class="item-guide-side" aria-label="Item details and routes">
        <section class="item-details-block item-facts" aria-labelledby="item-facts-title">
          <h2 id="item-facts-title">At a glance</h2>
          <dl>
            <div><dt>Source</dt><dd>${escape(item.source)}</dd></div>
            <div><dt>Location</dt><dd>${escape(item.location)}</dd></div>
            <div><dt>Key detail</dt><dd>${escape(item.requirement)}</dd></div>
            <div><dt>Item ID</dt><dd>${item.id}</dd></div>
          </dl>
        </section>
        <nav class="item-details-block item-route" id="item-route" aria-labelledby="item-route-title">
          <h2 id="item-route-title">Maps &amp; links</h2>
          <ul>${[[mapLabel, mapUrl], ...links].map(([label, path]) => `<li><a href="${escape(path)}">${escape(label)}${arrow}</a></li>`).join('')}</ul>
        </nav>
      </aside>
    </div>
    <section class="items-catalogue" id="item-related" aria-labelledby="item-related-title">
      <div class="items-section-head items-related-head">
        <h2 id="item-related-title">More item guides</h2>
        <a href="${itemsPath}#item-guides">All guides ${arrow}</a>
      </div>
      <ul class="items-grid items-related-grid">${item.relatedGuides.map(slug => renderCard(itemsBySlug.get(slug), { compact: true })).join('')}</ul>
    </section>
  </article>`;
}

function structuredData(item, url, origin) {
  const absolute = path => new URL(path, origin).href;
  const visual = item || featured;
  const imageId = `${url}#primaryimage`;
  const entityId = `${url}${item ? '#item' : '#guides'}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': item ? 'ItemPage' : 'CollectionPage',
        '@id': `${url}#webpage`,
        name: item ? item.name : indexName,
        description: item ? item.summary : indexDescription,
        url,
        inLanguage: 'en',
        breadcrumb: { '@id': `${url}#breadcrumbs` },
        primaryImageOfPage: { '@id': imageId },
        mainEntity: { '@id': entityId },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumbs`,
        itemListElement: breadcrumbs(item).map(([name, path], index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name,
          item: absolute(path),
        })),
      },
      {
        '@type': 'ImageObject',
        '@id': imageId,
        contentUrl: absolute(art(visual)),
        caption: artAlt(visual),
        width: 900,
        height: 650,
      },
      item ? {
        '@type': 'Thing',
        '@id': entityId,
        name: item.name,
        description: item.summary,
        identifier: String(item.id),
        ...(!item.encounter && { image: { '@id': imageId } }),
      } : {
        '@type': 'ItemList',
        '@id': entityId,
        name: 'Acquisition guides',
        numberOfItems: items.length,
        itemListElement: items.map((record, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: { '@type': 'ItemPage', '@id': absolute(itemPath(record)), name: record.name },
        })),
      },
    ],
  };
}

export function renderItemsPage(path, origin) {
  const item = itemsByPath.get(path);
  if (!item && path !== itemsPath) return undefined;
  const url = new URL(path, origin).href;
  const title = item ? `How to get ${item.name} in WoW · WoWCosmos` : `${indexName} · WoWCosmos`;
  const description = item ? item.summary : indexDescription;
  const visual = item || featured;
  const image = new URL(`/src/item-share-${visual.slug}.webp`, origin).href;
  return renderCataloguePage({
    page: 'Items',
    basePath: path,
    localized: false,
    head: `
      <title>${escape(title)}</title>
      <meta name="description" content="${escape(description)}">
      <link rel="canonical" href="${escape(url)}">
      <meta property="og:type" content="website">
      <meta property="og:site_name" content="WoWCosmos">
      <meta property="og:title" content="${escape(title)}">
      <meta property="og:description" content="${escape(description)}">
      <meta property="og:url" content="${escape(url)}">
      <meta property="og:image" content="${escape(image)}">
      <meta property="og:image:type" content="image/webp">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
      <meta property="og:image:alt" content="${escape(artAlt(visual))}">
      <meta name="twitter:card" content="summary_large_image">
      <meta name="twitter:image" content="${escape(image)}">
      <meta name="twitter:image:alt" content="${escape(artAlt(visual))}">
      <script type="application/ld+json">${JSON.stringify(structuredData(item, url, origin)).replaceAll('<', '\\u003c')}</script>`,
    assets: '<link rel="stylesheet" href="/src/items.css">' +
      (itemGear[item?.id] ? '<link rel="stylesheet" href="/src/item-gear.css">' : '') +
      (item ? '' : '<script type="module" src="/src/items.js"></script>'),
    body: item ? renderDetail(item) : renderIndex(),
  });
}
