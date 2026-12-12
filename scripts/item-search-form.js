import { brandIcon } from '../src/brand-icons.js';
import { itemLootPath } from '../src/library-paths.js';

export function renderItemSearchForm() {
  return `<form class="items-search" action="${itemLootPath}" method="get" role="search" aria-label="Search Retail items">
    <label for="loot-item-id">Search Retail items</label>
    <div class="items-search-controls">
      ${brandIcon('search', { size: 21 })}
      <input id="loot-item-id" name="q" type="search" placeholder="Item name or ID" maxlength="100" required>
      <button class="library-button" type="submit">Search <span aria-hidden="true">→</span></button>
    </div>
  </form>`;
}
