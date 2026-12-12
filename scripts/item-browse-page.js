import { escape } from '../src/cartography.js';
import { itemAppearanceDescription, itemModelPath, renderItemIcon } from '../src/item-appearance.js';
import { itemGuideForId } from '../src/items-data.js';
import { itemBrowsePath, itemBrowsePagePath, itemBrowsePageSize, itemRecordPath, itemsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { itemBrowsePreview } from './item-browse-preview.js';
import { itemLootNames } from './item-loot-page.js';
import { renderItemSearchForm } from './item-search-form.js';

const formatCount = new Intl.NumberFormat('en');

let catalogue;
function getCatalogue() {
  if (catalogue) return catalogue;
  const names = itemLootNames();
  const pagination = Array.from({ length: Math.ceil(names.length / itemBrowsePageSize) }, (_, index) => itemBrowsePagePath(index * itemBrowsePageSize));
  const letterLinks = new Map();
  const counts = new Map();
  for (const [, name] of names) counts.set(name, (counts.get(name) || 0) + 1);
  const rows = names.map(([id, name, gearType, level, , appearance], index) => {
    const initial = name[0]?.normalize('NFD')[0].toUpperCase();
    const letter = /^[A-Z]$/.test(initial) ? initial : '0–9 & symbols';
    const anchor = `item-${id}`;
    if (!letterLinks.has(letter)) letterLinks.set(letter, `${itemBrowsePagePath(index)}#${anchor}`);
    const [icon, quality, type, itemModel] = appearance ?? [];
    const guideModel = itemGuideForId(id, 'retail')?.modelSlug;
    return { id, name, anchor, icon, quality, type: type || gearType, level, model: guideModel || itemModel,
      duplicate: counts.get(name) > 1 };
  });
  catalogue = { pagination, letterLinks, rows };
  return catalogue;
}

export function itemBrowsePaths() {
  return getCatalogue().pagination;
}

export function renderItemBrowsePage(path, origin) {
  const { pagination, letterLinks, rows } = getCatalogue();
  const index = pagination.indexOf(path);
  if (index < 0) return undefined;
  const page = index + 1;
  const start = index * itemBrowsePageSize;
  const currentRows = rows.slice(start, start + itemBrowsePageSize);
  const title = index === 0 ? 'Retail Item Catalogue' : `Retail Item Catalogue, Page ${page}`;
  const description = index === 0
    ? 'Browse Retail World of Warcraft items and find their dungeon and raid drops, encounter maps, and acquisition guides.'
    : `Page ${page} of the Retail item catalogue. Find drops, encounter maps, and acquisition guides for these World of Warcraft items.`;
  const previous = pagination[index - 1];
  const next = pagination[index + 1];
  const pager = `<nav class="item-browse-pager" aria-label="Item catalogue pages">
    ${previous ? `<a href="${previous}" rel="prev">← Previous</a>` : ''}
    <span>Page ${page} of ${pagination.length}</span>
    ${next ? `<a href="${next}" rel="next">Next →</a>` : ''}
  </nav>`;
  const letterNavigation = `<nav class="item-browse-letters" aria-label="Browse item names by first letter">
    ${[...letterLinks].map(([letter, href]) => `<a href="${href}">${escape(letter)}</a>`).join('')}
  </nav>`;
  return renderCataloguePage({
    page: 'Items',
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title: `${title} · WoWCosmos`, schemaName: title, description,
      image: itemBrowsePreview, pageType: 'CollectionPage',
      keywords: ['Retail WoW items', 'World of Warcraft loot', 'Dungeon and raid drops'],
      breadcrumbs: [
        { name: 'WoWCosmos', path: '/' },
        { name: 'Items & mounts', path: itemsPath },
        ...(index ? [{ name: 'Retail Item Catalogue', path: itemBrowsePath }] : []),
        { name: title, path },
      ],
    }),
    assets: '<link rel="stylesheet" href="/src/items.css"><link rel="stylesheet" href="/src/item-loot.css"><link rel="stylesheet" href="/src/item-appearance.css">',
    body: `<section class="item-loot items-explorer library-content" aria-labelledby="item-browse-title">
      <nav class="items-breadcrumbs" aria-label="Breadcrumb"><ol>
        <li><a href="/">WoWCosmos</a></li>
        <li><a href="${itemsPath}">Items &amp; mounts</a></li>
        <li><span aria-current="page">Retail item catalogue</span></li>
      </ol></nav>
      <header class="item-loot-header">
        <h1 id="item-browse-title">Retail item catalogue</h1>
        <p>${formatCount.format(rows.length)} Retail encounter items and selected quest, mount, and gear rewards.</p>
        ${renderItemSearchForm()}
      </header>
      <div class="item-browse-index">${letterNavigation}</div>
      <details class="item-browse-jump">
        <summary>Jump to letter</summary>
        ${letterNavigation}
      </details>
      ${pager}
      <ul class="item-browse-list" aria-label="Items by name">
        ${currentRows.map(({ id, name, anchor, icon, quality, type, level, model, duplicate }) => {
          const metadata = itemAppearanceDescription(type, quality, level);
          return `<li id="${anchor}" class="item-quality-${quality ?? 1}">
            <a class="item-browse-entry" href="${itemRecordPath(id)}">
              ${renderItemIcon(icon, { placeholder: true })}
              <span class="item-browse-identity">
                <strong>${escape(name)}</strong>
                ${metadata || duplicate ? `<small>${escape([metadata, duplicate ? `#${id}` : ''].filter(Boolean).join(' · '))}</small>` : ''}
              </span>
            </a>
            ${model ? `<a class="item-browse-model" href="${itemModelPath(model)}" aria-label="${escape(`View ${name} in 3D`)}">3D</a>` : ''}
          </li>`;
        }).join('')}
      </ul>
      ${pager}
    </section>`,
  });
}
