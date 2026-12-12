import { escape } from '../src/cartography.js';
import { parseLootItemId, itemLootDataPath } from '../src/item-loot.js';
import { compareGearPath, renderGearTooltip } from '../src/item-gear.js';
import { itemPageForId } from '../src/items-data.js';
import { itemBrowsePath, itemRecordPath, itemRecordRoot, itemsPath, modelsEmbedPath, modelsPath } from '../src/library-paths.js';
import { renderCataloguePage } from '../scripts/catalogue-page.js';
import { renderItemSearchForm } from '../scripts/item-search-form.js';

const contentType = 'text/html; charset=utf-8';

function renderSource([instance, encounter, floor, map, model]) {
  const slug = encodeURIComponent(model);
  return `<li>
    <h3>${escape(encounter)}</h3>
    <p>${escape(instance)}${floor ? ` · ${escape(floor)}` : ''}</p>
    <div class="item-loot-links">
      ${map ? `<a href="${escape(map)}">Open ${escape(instance)} map</a>` : ''}
      ${model ? `<a href="${modelsPath}${slug}/">Open model viewer</a>` : ''}
    </div>
    ${model ? `<details>
      <summary>Inspect ${escape(encounter)} in 3D</summary>
      <iframe title="${escape(encounter)} in 3D" src="${modelsEmbedPath}?model=${slug}&amp;controls=minimal" loading="lazy" allowfullscreen></iframe>
    </details>` : ''}
  </li>`;
}

function renderBreadcrumbs(name) {
  return `<nav class="items-breadcrumbs" aria-label="Breadcrumb"><ol>
    <li><a href="/">WoWCosmos</a></li>
    <li><a href="${itemsPath}">Items &amp; mounts</a></li>
    <li><a href="${itemBrowsePath}">Catalogue</a></li>
    <li><span aria-current="page">${escape(name)}</span></li>
  </ol></nav>`;
}

function renderRecord(id, name, sources, gear, origin) {
  const path = itemRecordPath(id);
  const canonical = new URL(path, origin).href;
  const guide = itemPageForId(id, 'retail');
  const stats = renderGearTooltip(name, gear, { showName: false });
  const actions = [
    guide ? '<a class="library-button" href="' + escape(guide) + '">Read the acquisition guide</a>' : '',
    stats ? '<a class="library-button" href="' + escape(compareGearPath(id)) + '">Compare gear</a>' : '',
  ].filter(Boolean);
  let description = `${name}, item ${id} in Retail World of Warcraft.`;
  if (sources.length === 1) description = `${name} drops from ${sources[0][1]} in ${sources[0][0]} in Retail World of Warcraft.`;
  if (sources.length > 1) description = `Find encounter drops and maps for ${name} in Retail World of Warcraft.`;
  const title = `${name} · Retail item ${id} · WoWCosmos`;
  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemPage',
    url: canonical,
    name,
    description,
    inLanguage: 'en',
    mainEntity: { '@type': 'Thing', name, identifier: String(id) },
  }).replaceAll('<', '\\u003c');

  return renderCataloguePage({
    page: 'Items',
    basePath: path,
    localized: false,
    head: `<title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}">
    <link rel="canonical" href="${escape(canonical)}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="WoWCosmos">
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:url" content="${escape(canonical)}">
    <script type="application/ld+json">${schema}</script>`,
    assets: '<link rel="stylesheet" href="/src/items.css"><link rel="stylesheet" href="/src/item-loot.css">' +
      (stats ? '<link rel="stylesheet" href="/src/item-gear.css">' : ''),
    body: `<article class="item-loot items-explorer library-content" aria-labelledby="item-record-title">
      ${renderBreadcrumbs(name)}
      <header class="item-loot-header">
        <p class="item-edition">Retail · Item ${id}</p>
        <h1 id="item-record-title">${escape(name)}</h1>
        ${stats}
        ${actions.length ? `<div class="gear-summary-links">${actions.join('')}</div>` : ''}
      </header>
      <section class="item-loot-sources" aria-labelledby="item-record-drops">
        <h2 id="item-record-drops">Where it drops</h2>
        ${sources.length ? `<ul class="item-loot-list">${sources.map(renderSource).join('')}</ul>
        <p class="item-loot-note">Loot can vary by difficulty and patch.</p>` : '<p>No dungeon or raid drop is listed for this item.</p>'}
      </section>
      <a class="items-hero-jump" href="${itemBrowsePath}">Browse all items <span aria-hidden="true">→</span></a>
    </article>`,
  });
}

function itemError(status, method) {
  const title = status === 404 ? 'Item not found' : 'Item catalogue unavailable';
  const html = renderCataloguePage({
    page: 'Items',
    localized: false,
    head: `<title>${title} · WoWCosmos</title>`,
    assets: '<link rel="stylesheet" href="/src/items.css"><link rel="stylesheet" href="/src/item-loot.css">',
    body: `<section class="item-loot items-explorer library-content">
      ${renderBreadcrumbs(title)}
      <header class="item-loot-header">
        <h1>${title}</h1>
        ${renderItemSearchForm()}
        <a class="items-hero-jump" href="${itemBrowsePath}">Browse all items <span aria-hidden="true">→</span></a>
      </header>
    </section>`,
  });
  return new Response(method === 'HEAD' ? null : html, { status, headers: { 'Content-Type': contentType, 'Cache-Control': 'no-store' } });
}

export async function handleItemRecord(url, method, origin, loadShard) {
  if (method !== 'GET' && method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const match = /^([1-9][0-9]{0,9})\/?$/.exec(url.pathname.slice(itemRecordRoot.length));
  const id = match && parseLootItemId(match[1]);
  if (!id) return itemError(404, method);
  if (url.pathname !== itemRecordPath(id)) {
    const canonical = new URL(itemRecordPath(id), url);
    canonical.search = url.search;
    return Response.redirect(canonical, 301);
  }
  let shard;
  try {
    shard = await loadShard(itemLootDataPath(id));
    if (!shard?.items || !Array.isArray(shard.encounters)) throw new Error('Item shard unavailable');
  } catch {
    return itemError(503, method);
  }
  const item = shard.items[id];
  if (!item) return itemError(404, method);
  const [name, sources, gear] = item;
  const html = method === 'HEAD' ? null : renderRecord(id, name, sources.map(index => shard.encounters[index]), gear, origin);
  return new Response(html, { headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=3600' } });
}
