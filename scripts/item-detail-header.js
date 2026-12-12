import { escape } from '../src/cartography.js';
import { renderGearIdentity, renderGearTooltip } from '../src/item-gear.js';
import { renderItemIcon, renderItemModelLink } from '../src/item-appearance.js';

export function itemArtPath(item) {
  return `/src/item-art-${item.slug}.webp`;
}

export function renderItemGearHeader({ name, titleId, gear, icon, source, location, actions }) {
  return `<header class="item-detail-header item-gear-header">
    ${renderGearIdentity(name, gear, titleId, icon)}
    ${renderGearTooltip(name, gear, { showIdentity: false })}
    <div class="item-gear-footer">
      ${source ? `<p class="item-header-source"><strong>${escape(source)}</strong>${location ? ` <span aria-hidden="true">·</span> ${escape(location)}` : ''}</p>` : ''}
      ${actions ? `<div class="item-actions">${actions}</div>` : ''}
    </div>
  </header>`;
}

export function renderItemModelHeader(item, { titleId, secondaryAction, icon }) {
  return `<header class="item-detail-header item-model-hero" data-item-art="${item.slug}">
    <div class="item-model-heading">
      ${renderItemIcon(icon)}
      <p class="item-edition">${escape(item.kind)} <span aria-hidden="true">·</span> ${escape(item.editionLabel)}</p>
      <h1 id="${titleId}">${escape(item.name)}</h1>
      <p class="item-header-source"><strong>${escape(item.source)}</strong> <span aria-hidden="true">·</span> ${escape(item.location)}</p>
      <p class="item-model-requirement">${escape(item.requirement)}</p>
    </div>
    <figure id="item-model" class="item-model-hero-art">
      <img src="${itemArtPath(item)}" alt="${escape(`3D render of ${item.name}`)}" width="900" height="650" fetchpriority="high" decoding="async">
    </figure>
    <div class="item-actions">
      ${renderItemModelLink(item.modelSlug, item.name, { curated: true })}
      ${secondaryAction}
    </div>
  </header>`;
}
