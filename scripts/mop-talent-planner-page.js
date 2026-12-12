import { escape } from '../src/cartography.js';

function renderTier({ level, theme, talents }) {
  return `<fieldset class="mop-talent-tier" data-talent-tier="${level}">
    <legend>Level ${level} <span class="mop-talent-theme">${escape(theme)}</span></legend>
    <div class="mop-talent-row-actions" data-talent-interactive hidden>
      <span data-talent-tier-note></span>
      <button type="button" data-talent-clear aria-label="Clear level ${level} choice">Clear choice</button>
    </div>
    <div class="mop-talent-options">
      ${talents.map(({ id, name, use }) => `<label class="mop-talent-option">
        <input type="radio" name="talent-tier-${level}" value="${escape(id)}" aria-labelledby="talent-${escape(id)}-name" aria-describedby="talent-${escape(id)}-use" data-talent-interactive hidden>
        <span class="mop-talent-option-name" id="talent-${escape(id)}-name">${escape(name)}</span>
        <span class="mop-talent-option-use" id="talent-${escape(id)}-use">${escape(use)}</span>
      </label>`).join('')}
    </div>
  </fieldset>`;
}

export const mopTalentLevelCap = 90;

export function talentPlannerId(className) {
  return `${className.toLowerCase()}-talent-planner`;
}

export function renderMopTalentPlanner({ className, tiers }) {
  const id = talentPlannerId(className);
  const rogue = className === 'Rogue';
  return `<section class="mop-talent-planner" id="${id}" aria-labelledby="${id}-heading" data-talent-planner data-level-param="${rogue ? 'rogue-level' : 'level'}" data-selection-param="${rogue ? 'rogue-talents' : 'talents'}">
    <h2 id="${id}-heading">Plan your ${escape(className)} talents</h2>
    <p>Choose one talent per unlocked row. Copy the build link to share your character level and selections.</p>
    <div class="mop-talent-controls" data-talent-interactive hidden>
      <label class="mop-talent-level">Character level
        <select data-talent-level>
          ${Array.from({ length: mopTalentLevelCap }, (_, index) => {
            const level = index + 1;
            return `<option value="${level}"${level === mopTalentLevelCap ? ' selected' : ''}>${level}</option>`;
          }).join('')}
        </select>
      </label>
      <button type="button" data-talent-share>Copy build link</button>
      <button type="button" data-talent-reset>Reset planner</button>
      <p class="mop-talent-status" data-talent-status role="status" aria-atomic="true"></p>
    </div>
    <label class="mop-talent-share-link" data-talent-share-fallback hidden>Copy this build link
      <input type="text" data-talent-share-url readonly>
    </label>
    <div class="mop-talent-tiers">
      ${tiers.map(renderTier).join('')}
    </div>
  </section>`;
}
