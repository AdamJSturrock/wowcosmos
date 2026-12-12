import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { itemPath, items } from '../src/items-data.js';
import { itemLootPath, itemsPath, modelsEmbedPath, modelsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

export { itemsPath };

const itemsByPath = new Map(items.map(item => [itemPath(item), item]));
export const itemPaths = [itemsPath, ...itemsByPath.keys()];

const indexName = 'World of Warcraft Items & Mounts';
const indexDescription = 'Find where to get Warcraft gear, mounts and legendary items. Follow the route on the atlas and inspect featured models in 3D.';

function links(entries) {
  return entries.map(([label, url]) => `<li><a href="${escape(url)}">${escape(label)}</a></li>`).join('');
}

function renderIndex() {
  return `<section class="items-explorer library-content" aria-labelledby="items-title">
    <header class="items-hero">
      <h1 id="items-title">Items &amp; mounts</h1>
      <p>${escape(indexDescription)}</p>
      <div class="item-actions">
        <a class="item-secondary-button" href="${escape(itemLootPath)}">Look up Retail encounter loot by item ID</a>
      </div>
    </header>
    <ul class="items-grid" aria-label="Item guides">
      ${items.map((item) => `<li class="item-card">
        <span class="item-edition">${escape(item.editionLabel)} · ${escape(item.kind)}</span>
        <h2><a href="${escape(itemPath(item))}">${escape(item.name)}</a></h2>
        <p>${brandIcon('pin', { size: 17 })} ${escape(item.location)}</p>
        <p>${escape(item.summary)}</p>
      </li>`).join('')}
    </ul>
  </section>`;
}

function renderWaypoints({ waypoints, waypointMap }) {
  if (!waypoints) return '';
  return `<section class="item-details-block" aria-labelledby="item-waypoints">
    <h2 id="item-waypoints">Spawn waypoints</h2>
    <p>Use these approximate Storm Peaks coordinates as starting points for your search.</p>
    <ul class="item-waypoints">
      ${waypoints.map(([label, x, y]) => `<li><span>${escape(label)}</span><code>/way #${waypointMap} ${x} ${y} ${escape(label.replace('’', "'"))}</code></li>`).join('')}
    </ul>
  </section>`;
}

function renderEncounter({ title, description, modelSlug }) {
  const model = encodeURIComponent(modelSlug);
  return `<section class="item-details-block item-encounter" aria-labelledby="item-encounter">
    <h2 id="item-encounter">${escape(title)}</h2>
    <p>${escape(description)}</p>
    <iframe title="${escape(title)} in 3D" src="${modelsEmbedPath}?model=${model}&amp;controls=minimal" loading="lazy" allowfullscreen></iframe>
    <p><a href="${modelsPath}${model}/">Open ${escape(title)} in the 3D Model Viewer</a></p>
  </section>`;
}

function renderDetail(item) {
  const [mapLabel, mapUrl] = item.map;
  return `<article class="items-explorer library-content" aria-labelledby="item-title">
    <a class="library-back" href="${itemsPath}"><span aria-hidden="true">←</span> Items &amp; mounts</a>
    <header class="items-hero item-hero">
      <p class="item-edition">${escape(item.editionLabel)} · ${escape(item.kind)}</p>
      <h1 id="item-title">${escape(item.name)}</h1>
      <p>${escape(item.summary)}</p>
      <div class="item-actions">
        <a class="library-button" href="${escape(mapUrl)}">${brandIcon('pin', { size: 18 })}${escape(mapLabel)}</a>
        ${item.modelSlug ? `<a class="item-secondary-button" href="${modelsPath}${escape(item.modelSlug)}/">${brandIcon('cube', { size: 18 })} View item model in 3D</a>`
    : item.encounter ? `<a class="item-secondary-button" href="#item-encounter">${brandIcon('cube', { size: 18 })} Inspect the encounter in 3D</a>` : ''}
      </div>
    </header>
    <div class="item-guide">
      <section class="item-details-block" aria-labelledby="item-how">
        <h2 id="item-how">How to get it</h2>
        <ol>${item.steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol>
      </section>
      ${renderWaypoints(item)}
      ${item.encounter ? renderEncounter(item.encounter) : ''}
      <nav class="item-details-block" aria-labelledby="item-nearby">
        <h2 id="item-nearby">Explore the route</h2>
        <ul>${links(item.related)}</ul>
      </nav>
    </div>
  </article>`;
}

function structuredData(item, url, origin) {
  const absolute = path => new URL(path, origin).href;
  const crumbs = [
    { name: 'WoWCosmos', item: absolute('/') },
    { name: 'Items & mounts', item: absolute(itemsPath) },
    ...(item ? [{ name: item.name, item: url }] : []),
  ];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': item ? 'WebPage' : 'CollectionPage',
        name: item ? item.name : indexName,
        description: item ? item.summary : indexDescription,
        url,
        breadcrumb: { '@id': `${url}#breadcrumbs` },
        ...(!item && {
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: items.map((record, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: record.name,
              url: absolute(itemPath(record)),
            })),
          },
        }),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumbs`,
        itemListElement: crumbs.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          ...crumb,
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
  const visual = item?.modelSlug || item?.encounter?.modelSlug;
  const image = new URL(visual ? `/og/model/${visual}.jpg` : '/social/home.png', origin).href;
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
      <meta name="twitter:card" content="summary_large_image">
      <script type="application/ld+json">${JSON.stringify(structuredData(item, url, origin)).replaceAll('<', '\\u003c')}</script>`,
    assets: '<link rel="stylesheet" href="/src/items.css">',
    body: item ? renderDetail(item) : renderIndex(),
  });
}
