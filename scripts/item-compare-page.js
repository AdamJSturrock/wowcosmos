import { escape } from '../src/cartography.js';
import { compareGearPath, gearPrimaryOptions } from '../src/item-gear.js';
import { itemComparePath, itemLootPath, itemsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { itemLootNames } from './item-loot-page.js';
import { pageSocialCard } from './page-social-cards.js';

const formatCount = new Intl.NumberFormat('en');

export function renderItemComparePage(origin) {
  const coverage = itemLootNames().filter(([, , type]) => type).length;
  const field = (key, title) => `<div>
    <label for="gear-compare-${key}">${title}</label>
    <input class="gear-compare-input" id="gear-compare-${key}" name="${key}" type="search" placeholder="Name, ID or item link"
      maxlength="512" autocomplete="off" aria-describedby="gear-status-${key}">
    <p class="gear-field-status" id="gear-status-${key}" data-compare-status="${key}" role="status"></p>
    <ul class="gear-suggestions" data-suggestions="${key}" aria-label="Matches for ${title.toLowerCase()}"></ul>
  </div>`;
  return renderCataloguePage({
    page: 'Items',
    basePath: itemComparePath,
    localized: false,
    head: renderEditorialHead({
      origin, path: itemComparePath,
      title: 'Compare World of Warcraft gear · WoWCosmos',
      schemaName: 'Compare gear',
      description: 'Compare Retail WoW armor, item levels and stat changes side by side. Find where each item drops.',
      noindex: true,
      image: pageSocialCard(itemComparePath),
      keywords: ['WoW gear comparison', 'Retail armor stats', 'World of Warcraft item levels'],
      breadcrumbs: [
        { name: 'WoWCosmos', path: '/' },
        { name: 'Items & mounts', path: itemsPath },
        { name: 'Compare gear', path: itemComparePath },
      ],
    }),
    assets: `<link rel="stylesheet" href="/src/items.css">
      <link rel="stylesheet" href="/src/item-gear.css">
      <script type="module" src="/src/item-compare.js"></script>`,
    body: `<section class="items-explorer library-content gear-compare" data-gear-compare aria-labelledby="gear-compare-title">
      <nav class="items-breadcrumbs" aria-label="Breadcrumb"><ol>
        <li><a href="/">WoWCosmos</a></li><li><a href="${itemsPath}">Items &amp; mounts</a></li>
        <li><span aria-current="page">Compare gear</span></li>
      </ol></nav>
      <header class="gear-compare-header">
        <h1 id="gear-compare-title">Compare gear</h1>
        <p>See which base stats you gain or lose when you swap Retail armor. Base stats are available for ${formatCount.format(coverage)} items.</p>
        <p class="gear-note">Try comparing <a href="${escape(compareGearPath(221176, 221095))}">Arachnofrost Vest and Shadowed Orator’s Tunic</a>.</p>
      </header>
      <form class="gear-compare-form" method="get" action="${itemComparePath}">
        ${field('a', 'First item')}${field('b', 'Second item')}
        <div>
          <label for="gear-compare-stat">Your primary stat</label>
          <select class="gear-compare-input" id="gear-compare-stat" name="stat">
            <option value="">All</option>
            ${Object.entries(gearPrimaryOptions).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}
          </select>
        </div>
        <button class="library-button" type="submit">Compare <span aria-hidden="true">→</span></button>
      </form>
      <p role="status" data-compare-error></p>
      <div data-compare-results></div>
      <noscript><p>Enable JavaScript to compare gear.</p></noscript>
      <p class="gear-note"><a href="${itemLootPath}">Search dungeon and raid loot</a> for more items to compare.</p>
    </section>`,
  });
}
