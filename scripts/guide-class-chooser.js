import { escape } from '../src/cartography.js';

const roles = {
  tank: 'Tank',
  healer: 'Healer',
  damage: 'Damage',
};

const coreClasses = [
  ['Druid', ['tank', 'healer', 'damage'], 'Change forms to bear-tank, heal with nature spells, fight as a cat, or deal spell damage.'],
  ['Hunter', ['damage'], 'Fight with ranged weapons, train a combat pet, and control pulls with traps.'],
  ['Mage', ['damage'], 'Deal ranged spell damage and use slows, roots, and Polymorph to control enemies.'],
  ['Paladin', ['tank', 'healer', 'damage'], 'Protect allies with a shield, heal with Holy magic, or fight in melee.'],
  ['Priest', ['healer', 'damage'], 'Shield and heal allies or deal ranged spell damage as Shadow.'],
  ['Rogue', ['damage'], 'Use stealth to pick your opening, then build combo points for finishing moves.'],
  ['Shaman', ['healer', 'damage'], 'Heal with Restoration, deal ranged damage with Elemental, or fight in melee with Enhancement.'],
  ['Warlock', ['damage'], 'Summon demons, spread curses, and deal damage with spells.'],
  ['Warrior', ['tank', 'damage'], 'Lead from the front as a shield tank or use rage to deal melee damage.'],
];

const deathKnight = ['Death Knight', ['tank', 'damage'], 'Use runes to deal melee damage or play Blood and heal yourself through heavy hits.'];
const monk = ['Monk', ['tank', 'healer', 'damage'], 'Tank as Brewmaster, heal as Mistweaver, or fight in melee as Windwalker.'];

const editionClasses = {
  retail: [
    ...coreClasses,
    deathKnight,
    monk,
    ['Demon Hunter', ['tank', 'damage'], 'Play Vengeance to tank, Havoc for melee damage, or Devourer for Void attacks at range.'],
    ['Evoker', ['healer', 'damage'], 'Heal as Preservation, deal spell damage as Devastation, or strengthen allies as Augmentation.'],
  ],
  forever: coreClasses,
  'tbc-classic': coreClasses,
  'mop-classic': [...coreClasses, deathKnight, monk],
};

export function renderGuideClassChooser(editionId, guides = []) {
  if (!Object.hasOwn(editionClasses, editionId)) return '';

  const classes = editionClasses[editionId].toSorted(([a], [b]) => a.localeCompare(b, 'en'));
  const listId = `class-roles-${editionId}`;

  return `<section class="guide-class-chooser" aria-labelledby="${listId}-heading" data-guide-class-chooser>
    <h2 id="${listId}-heading">Classes and their roles</h2>
    <div class="guide-class-controls" data-guide-class-controls hidden>
      <label class="guide-class-filter">Group role
        <select data-guide-class-filter aria-controls="${listId}">
          <option value="">All roles</option>
          ${Object.entries(roles).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}
        </select>
      </label>
      <span role="status" data-guide-class-status></span>
    </div>
    <ul class="guide-class-list" id="${listId}" role="list">
      ${classes.map(([name, classRoles, description]) => `<li class="guide-class-card" data-guide-class-roles="${classRoles.join(' ')}">
        <h3>${name}</h3>
        <p class="guide-class-roles">${classRoles.map(role => roles[role]).join(' · ')}</p>
        <p>${description}</p>
        ${guides.filter(guide => guide.className === name)
          .map(guide => `<a class="guide-class-resource" href="${escape(guide.path)}">${escape(guide.topic)}</a>`).join('')}
      </li>`).join('')}
    </ul>
  </section>`;
}
