import { brandIcon } from './brand-icons.js';
import { escape } from './cartography.js';
import { modelsEmbedPath, modelsPath } from './library-paths.js';

const qualityNames = ['Poor', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Artifact', 'Heirloom'];
const sheetColumns = 16;

export function itemQualityName(quality) {
  return qualityNames[quality] || '';
}

export function itemIconStyle(icon) {
  if (!Number.isSafeInteger(icon) || icon < 1) return '';
  const index = icon - 1;
  const sheet = Math.floor(index / (sheetColumns ** 2));
  const column = index % sheetColumns;
  const row = Math.floor(index / sheetColumns) % sheetColumns;
  return `background-image:url(/src/item-icons-${sheet}.webp);background-position:${column * 100 / (sheetColumns - 1)}% ${row * 100 / (sheetColumns - 1)}%`;
}

export function renderItemIcon(icon, { placeholder = false } = {}) {
  const style = itemIconStyle(icon);
  if (!style && !placeholder) return '';
  return `<span class="item-icon" aria-hidden="true"${style ? ` style="${style}"` : ''}>${style ? '' : brandIcon('cube', { size: 16 })}</span>`;
}

export function itemModelPath(model) {
  return `${modelsPath}?model=${encodeURIComponent(model)}`;
}

export function renderItemModelLink(model, name, { curated = false } = {}) {
  const encoded = encodeURIComponent(model);
  const href = curated ? `${modelsPath}${encoded}/` : itemModelPath(model);
  return `<a class="library-button" href="${href}" data-item-model-link
    data-item-model-src="${modelsEmbedPath}?model=${encoded}&amp;controls=minimal" data-item-model-name="${escape(name)}">
    ${brandIcon('cube', { size: 18 })} View in 3D
  </a>`;
}

export function itemAppearanceDescription(type, quality, level) {
  return [type, itemQualityName(quality), level > 0 ? `Item Level ${level}` : ''].filter(Boolean).join(' · ');
}
