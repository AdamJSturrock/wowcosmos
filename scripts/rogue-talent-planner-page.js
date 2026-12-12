import { escape } from '../src/cartography.js';
import { rogueLevelCap, rogueTalentTiers } from '../src/rogue-talent-data.js';

function renderTier({ level, theme, talents }) {
  return `<fieldset class="rogue-talent-tier" data-rogue-tier="${level}">
    <legend>Level ${level} <span class="rogue-talent-theme">${escape(theme)}</span></legend>
    <div class="rogue-talent-row-actions" data-rogue-interactive hidden>
      <span data-rogue-tier-note></span>
      <button type="button" data-rogue-clear aria-label="Clear level ${level} choice">Clear choice</button>
    </div>
    <div class="rogue-talent-options">
      ${talents.map(({ id, name, use }) => `<label class="rogue-talent-option">
        <input type="radio" name="rogue-tier-${level}" value="${escape(id)}" aria-labelledby="rogue-${escape(id)}-name" aria-describedby="rogue-${escape(id)}-use" data-rogue-interactive hidden>
        <span class="rogue-talent-option-name" id="rogue-${escape(id)}-name">${escape(name)}</span>
        <span class="rogue-talent-option-use" id="rogue-${escape(id)}-use">${escape(use)}</span>
      </label>`).join('')}
    </div>
  </fieldset>`;
}

export function renderRogueTalentPlanner() {
  return `<section class="rogue-talent-planner" id="rogue-talent-planner" aria-labelledby="rogue-talent-planner-heading" data-rogue-talent-planner>
    <h2 id="rogue-talent-planner-heading">Plan your Rogue talents</h2>
    <p>Choose one talent per row for Assassination, Combat or Subtlety. Each row opens at the level shown.</p>
    <div class="rogue-talent-controls" data-rogue-interactive hidden>
      <label class="rogue-talent-level">Character level
        <select data-rogue-level>
          ${Array.from({ length: rogueLevelCap }, (_, index) => {
            const level = index + 1;
            return `<option value="${level}"${level === rogueLevelCap ? ' selected' : ''}>${level}</option>`;
          }).join('')}
        </select>
      </label>
      <button type="button" data-rogue-share>Copy build link</button>
      <button type="button" data-rogue-reset>Reset planner</button>
      <p class="rogue-talent-status" data-rogue-status role="status" aria-atomic="true"></p>
    </div>
    <label class="rogue-talent-share-link" data-rogue-share-fallback hidden>Copy this build link
      <input type="text" data-rogue-share-url readonly>
    </label>
    <div class="rogue-talent-tiers">
      ${rogueTalentTiers.map(renderTier).join('')}
    </div>
  </section>`;
}
