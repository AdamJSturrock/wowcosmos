import { escape } from '../src/cartography.js';
import { normalizeLootName, parseLootItemId, itemLootDataPath } from '../src/item-loot.js';
import { compareGearPath, renderGearTooltip } from '../src/item-gear.js';
import { itemGuideForId, itemPath } from '../src/items-data.js';
import { itemBrowsePagePath, itemBrowsePath, itemLootPath, itemRecordPath, itemRecordRoot, itemsPath, modelsEmbedPath, modelsPath } from '../src/library-paths.js';
import { renderCataloguePage } from '../scripts/catalogue-page.js';
import { renderEditorialHead } from '../scripts/editorial-seo.js';
import { itemBrowsePreview } from '../scripts/item-browse-preview.js';
import { renderItemSearchForm } from '../scripts/item-search-form.js';

const contentType = 'text/html; charset=utf-8';

function renderModelPreview(slug, label, summary) {
  return `<details class="item-model-preview">
    <summary>${escape(summary)}</summary>
    <iframe title="${escape(label)} in 3D" src="${modelsEmbedPath}?model=${encodeURIComponent(slug)}&amp;controls=minimal" loading="lazy" allowfullscreen></iframe>
  </details>`;
}

function renderSource(id, name, [instance, encounter, floor, map, model, loot = []]) {
  const otherLoot = loot.filter(([otherId, otherName]) => otherId !== id && normalizeLootName(otherName) !== normalizeLootName(name)).slice(0, 6);
  return `<li>
    <h3>${escape(encounter)}</h3>
    <p>${escape(instance)}${floor ? ` · ${escape(floor)}` : ''}</p>
    <div class="item-loot-links">
      ${map ? `<a href="${escape(map)}">Open ${escape(instance)} map</a>` : ''}
      ${model ? `<a href="${modelsPath}${encodeURIComponent(model)}/">Open encounter in Model Viewer</a>` : ''}
    </div>
    ${model ? renderModelPreview(model, encounter, `Preview ${encounter} in 3D`) : ''}
    ${otherLoot.length ? `<details class="item-other-loot">
      <summary>More loot from this encounter</summary>
      <ul>${otherLoot.map(([otherId, otherName]) => `<li><a href="${itemRecordPath(otherId)}">${escape(otherName)}</a></li>`).join('')}</ul>
    </details>` : ''}
  </li>`;
}

function renderSameName(name, itemIds) {
  if (!itemIds.length) return '';
  const query = new URLSearchParams({ q: name });
  return `<section class="item-record-section" aria-labelledby="item-same-name-title">
    <h2 id="item-same-name-title">Other items with this name</h2>
    <ul class="item-related-links">${itemIds.slice(0, 8).map(id => `<li><a href="${itemRecordPath(id)}">Item ${id}</a></li>`).join('')}</ul>
    ${itemIds.length > 8 ? `<a href="${itemLootPath}?${escape(query.toString())}">Search by this name</a>` : ''}
  </section>`;
}

function renderItemNavigation(id, { position, previous, next }) {
  const browse = Number.isInteger(position) ? `${itemBrowsePagePath(position)}#item-${id}` : itemBrowsePath;
  return `<nav class="item-record-nav" aria-label="Item catalogue navigation">
    ${previous ? `<a href="${itemRecordPath(previous[0])}" rel="prev"><span>← Previous item</span>${escape(previous[1])}</a>` : ''}
    <a href="${browse}">View in catalogue</a>
    ${next ? `<a href="${itemRecordPath(next[0])}" rel="next"><span>Next item →</span>${escape(next[1])}</a>` : ''}
  </nav>`;
}

function renderBreadcrumbs(name) {
  return `<nav class="items-breadcrumbs" aria-label="Breadcrumb"><ol>
    <li><a href="/">WoWCosmos</a></li>
    <li><a href="${itemsPath}">Items &amp; mounts</a></li>
    <li><a href="${itemBrowsePath}">Catalogue</a></li>
    <li><span aria-current="page">${escape(name)}</span></li>
  </ol></nav>`;
}

function renderRecord(id, name, sources, gear, details, origin) {
  const path = itemRecordPath(id);
  const guide = itemGuideForId(id, 'retail');
  const stats = renderGearTooltip(name, gear, { showName: false });
  const model = guide?.modelSlug;
  const modelLabel = guide?.category === 'mounts' ? 'Mount' : 'Item';
  const locationCount = new Set(sources.map(([instance]) => instance)).size;
  const actions = [
    guide ? `<a class="library-button" href="${escape(itemPath(guide))}">Read the acquisition guide</a>` : '',
    stats ? `<a class="library-button" href="${escape(compareGearPath(id))}">Compare gear</a>` : '',
    model ? `<a class="library-button" href="#item-model">${modelLabel} in 3D</a>` : '',
  ].filter(Boolean);
  let description = guide?.summary || `${name}, item ${id} in Retail World of Warcraft.`;
  if (sources.length === 1) description = `${name} drops from ${sources[0][1]} in ${sources[0][0]} in Retail World of Warcraft.`;
  if (sources.length > 1) description = `Find encounter drops and maps for ${name} in Retail World of Warcraft.`;
  const title = `${name} · Retail item ${id} · WoWCosmos`;

  return renderCataloguePage({
    page: 'Items',
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title, description, schemaName: name, pageType: 'ItemPage',
      image: guide ? {
        path: `/src/item-share-${guide.slug}.webp`, alt: guide.encounter?.title ?? name,
        type: 'image/webp', width: 1200, height: 630,
      } : itemBrowsePreview,
      keywords: [name, String(id), 'World of Warcraft Retail loot'],
      breadcrumbs: [
        { name: 'WoWCosmos', path: '/' },
        { name: 'Items & mounts', path: itemsPath },
        { name: 'Catalogue', path: itemBrowsePath },
        { name, path },
      ],
      mainEntity: { '@type': 'Thing', name, identifier: String(id) },
    }),
    assets: '<link rel="stylesheet" href="/src/items.css"><link rel="stylesheet" href="/src/item-loot.css">' +
      (stats ? '<link rel="stylesheet" href="/src/item-gear.css">' : ''),
    body: `<article class="item-loot items-explorer library-content" aria-labelledby="item-record-title">
      ${renderBreadcrumbs(name)}
      <header class="item-loot-header item-record-header">
        <div>
          <p class="item-edition">Retail${guide?.kind ? ` · ${escape(guide.kind)}` : ''}</p>
          <h1 id="item-record-title">${escape(name)}</h1>
          <dl class="item-record-facts">
            <div><dt>Item ID</dt><dd>${id}</dd></div>
            ${locationCount ? `<div><dt>Drop locations</dt><dd>${locationCount}</dd></div>` : ''}
          </dl>
          ${guide ? `<p>${escape(guide.summary)}</p>` : ''}
          ${actions.length ? `<div class="item-record-actions">${actions.join('')}</div>` : ''}
        </div>
        ${stats}
      </header>
      ${model ? `<section class="item-record-section item-record-model" id="item-model" aria-labelledby="item-model-title">
        <h2 id="item-model-title">${modelLabel} model</h2>
        <a href="${modelsPath}${encodeURIComponent(model)}/">Open ${modelLabel.toLowerCase()} in Model Viewer</a>
        ${renderModelPreview(model, name, `Preview ${modelLabel.toLowerCase()} in 3D`)}
      </section>` : ''}
      ${sources.length ? `<section class="item-record-section" aria-labelledby="item-record-drops">
        <h2 id="item-record-drops">Where it drops</h2>
        <ul class="item-loot-list">${sources.map(source => renderSource(id, name, source)).join('')}</ul>
        <p class="item-loot-note">Loot can vary by difficulty and patch.</p>
      </section>` : guide ? '' : '<p class="item-record-section">Drop locations are unavailable for this item.</p>'}
      ${renderSameName(name, details.sameName ?? [])}
      ${renderItemNavigation(id, details)}
      ${renderItemSearchForm()}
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
  const [name, sources, gear, details = {}] = item;
  const html = method === 'HEAD' ? null : renderRecord(id, name, sources.map(index => shard.encounters[index]), gear, details, origin);
  return new Response(html, { headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=3600' } });
}
