import { escape } from '../src/cartography.js';
import { mopClassIconOrder, mopSpellIconOrder } from './guides/mop-talent-icon-order.js';

const levelCap = 90;
export const mopClassKey = name => name.toLowerCase().replaceAll(' ', '-');
export const talentPlannerId = name => `${mopClassKey(name)}-talent-planner`;
export const mopTalentArt = name => `/src/mop-talents-${mopClassKey(name)}.webp`;
export const mopClassArt = '/src/mop-talent-classes.webp';

function renderClassIcon(className) {
  const iconIndex = mopClassIconOrder.indexOf(mopClassKey(className));
  return `<span class="mop-class-icon" style="--icon-x:${100 * iconIndex / (mopClassIconOrder.length - 1)}%" aria-hidden="true"></span>`;
}

export function renderTalentClassLinks(guides, currentClass) {
  return `<ul class="mop-class-grid">${guides.map(({ className, talentPlanner, path }) => `<li>
    <a class="mop-class-card" data-talent-class="${escape(mopClassKey(className))}" href="${escape(path)}"${className === currentClass ? ' aria-current="page"' : ''}>
      ${renderClassIcon(className)}
      <span><strong>${escape(className)}</strong><small>${escape(talentPlanner.specials.join(' · '))}</small></span>
    </a>
  </li>`).join('')}</ul>`;
}

function renderTier({ level, theme, talents }, order) {
  return `<fieldset class="mop-talent-tier" data-talent-tier="${level}">
    <legend><span class="mop-talent-level-mark">Level ${level}</span> <span class="mop-talent-theme">${escape(theme)}</span></legend>
    <div class="mop-talent-row-actions" data-talent-interactive hidden>
      <span data-talent-tier-note></span>
      <button type="button" data-talent-clear aria-label="Clear level ${level} choice">Clear choice</button>
    </div>
    <div class="mop-talent-options">
      ${talents.map(({ id, name, use }) => {
        const index = order.indexOf(id);
        const position = `--icon-x:${(index % 3) * 50}%;--icon-y:${Math.floor(index / 3) * 20}%`;
        return `<label class="mop-talent-option">
          <input type="radio" name="talent-tier-${level}" value="${escape(id)}" aria-labelledby="talent-${escape(id)}-name" aria-describedby="talent-${escape(id)}-use" data-talent-interactive hidden>
          <span class="mop-spell-icon" style="${position}" aria-hidden="true"></span>
          <strong class="mop-talent-option-name" id="talent-${escape(id)}-name">${escape(name)}</strong>
          <span class="mop-talent-option-use" id="talent-${escape(id)}-use">${escape(use)}</span>
        </label>`;
      }).join('')}
    </div>
  </fieldset>`;
}

export function renderMopTalentPlanner({ className, specials, tiers, startLevel = 1 }, classGuides) {
  const id = talentPlannerId(className);
  const rogue = className === 'Rogue';
  const classKey = mopClassKey(className);
  const order = mopSpellIconOrder[classKey];

  return `<section class="mop-talent-planner" id="${id}" aria-labelledby="${id}-heading" data-talent-planner data-talent-class="${escape(classKey)}" data-level-param="${rogue ? 'rogue-level' : 'level'}" data-selection-param="${rogue ? 'rogue-talents' : 'talents'}" style="--spell-sheet:url('${mopTalentArt(className)}')">
    <div class="mop-talent-header">
      ${renderClassIcon(className)}
      <div><h2 id="${id}-heading">${escape(className)} talents</h2><p>${escape(specials.join(' · '))}</p></div>
    </div>
    <details class="mop-talent-switch">
      <summary>Switch class</summary>
      <nav aria-label="Mists Classic talent planners">${renderTalentClassLinks(classGuides, className)}</nav>
    </details>
    <p class="mop-talent-intro">Choose one talent per unlocked row. Copy the build link to share your level and choices.</p>
    <div class="mop-talent-controls" data-talent-interactive hidden>
      <label class="mop-talent-level">Character level
        <select data-talent-level>
          ${Array.from({ length: levelCap - startLevel + 1 }, (_, index) => {
            const level = startLevel + index;
            return `<option value="${level}"${level === levelCap ? ' selected' : ''}>${level}</option>`;
          }).join('')}
        </select>
      </label>
      <div class="mop-talent-build-actions">
        <button class="mop-copy-build" type="button" data-talent-share>Copy build link</button>
        <button type="button" data-talent-reset>Reset</button>
      </div>
      <p class="mop-talent-status" data-talent-status role="status" aria-atomic="true"></p>
    </div>
    <label class="mop-talent-share-link" data-talent-share-fallback hidden>Copy this build link
      <input type="text" data-talent-share-url readonly>
    </label>
    <div class="mop-talent-tiers">
      ${tiers.map(tier => renderTier(tier, order)).join('')}
    </div>
  </section>`;
}
