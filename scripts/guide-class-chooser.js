import { escape } from '../src/cartography.js';
import { guideClassProfiles } from './guide-class-profiles.js';
import { classPath, guideClassAnchor } from '../src/library-paths.js';

const roles = { tank: 'Tank', healer: 'Healer', damage: 'Damage' };
const ranges = { melee: 'Melee', ranged: 'Ranged', 'mid-range': 'Mid-range', flexible: 'Flexible' };
const notes = {
  forever: 'Talents can draw from multiple trees. Bear and cat share Feral Combat.',
  'tbc-classic': 'Talents can draw from multiple trees. Bear and cat share Feral Combat.',
};

function makeId(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
}

function roleBadge(role) {
  return `<span class="guide-class-role" data-role="${role}">${roles[role]}</span>`;
}

function renderProfile(profile) {
  const { name, role, range, play, practice, id } = profile;
  return `<li class="guide-class-spec" data-guide-spec="${id}" data-role="${role}" data-range="${range}">
    <div class="guide-class-spec-title">
      <h4>${escape(name)}</h4><div>${roleBadge(role)}<span class="guide-class-range">${ranges[range]}</span></div>
    </div>
    <p data-guide-spec-play>${escape(play)}</p>
    <p class="guide-class-practice"><strong>Try in game</strong> <span data-guide-spec-practice>${escape(practice)}</span></p>
  </li>`;
}

function renderCompare(classes, id) {
  const options = classes.map(({ name, specs }) => `<optgroup label="${escape(name)}">${specs.map(spec =>
    `<option value="${spec.id}">${escape(`${spec.name} · ${name}`)}</option>`).join('')}</optgroup>`).join('');
  return `<details class="guide-class-compare" data-guide-class-compare hidden>
    <summary>Compare two playstyles</summary>
    <div class="guide-class-compare-inputs">
      <label>First choice <select data-guide-compare-select aria-controls="${id}-compare"><option value="">Choose a specialization</option>${options}</select></label>
      <label>Second choice <select data-guide-compare-select aria-controls="${id}-compare"><option value="">Choose a specialization</option>${options}</select></label>
    </div>
    <p class="guide-class-status" data-guide-compare-status role="status"></p>
    <div class="guide-class-compare-result" id="${id}-compare" data-guide-compare-result></div>
  </details>`;
}

export function renderGuideClassChooser(editionId, guides) {
  if (!Object.hasOwn(guideClassProfiles, editionId)) return '';

  const classes = Object.entries(guideClassProfiles[editionId])
    .toSorted(([left], [right]) => left.localeCompare(right, 'en'))
    .map(([className, [color, specs]]) => ({
      name: className,
      color,
      specs: specs.map(([name, role, range, play, practice]) => ({
        name, role, range, play, practice, id: makeId(`${className}-${name}`),
      })),
    }));
  const listId = `class-roles-${editionId}`;

  return `<section class="guide-class-chooser" id="class-finder" aria-labelledby="${listId}-heading" data-guide-class-chooser>
    <div class="guide-class-intro">
      <h2 id="${listId}-heading">Find your class</h2>
      <p>Open a class to see how each specialization plays and what to try in game.${notes[editionId] ? ` ${notes[editionId]}` : ''}</p>
    </div>
    <div class="guide-class-controls" data-guide-class-controls hidden role="search" aria-label="Find a class or specialization">
      <label class="guide-class-filter">Class or specialization
        <input data-guide-class-query type="search" placeholder="Try Feral or Death Knight" autocomplete="off" aria-controls="${listId}">
      </label>
      <label class="guide-class-filter">Role
        <select data-guide-class-filter aria-controls="${listId}">
          <option value="">All roles</option>
          ${Object.entries(roles).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}
        </select>
      </label>
      <label class="guide-class-filter">Combat range
        <select data-guide-class-range aria-controls="${listId}">
          <option value="">Any range</option>
          ${Object.entries(ranges).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}
        </select>
      </label>
    </div>
    ${renderCompare(classes, listId)}
    <p class="guide-class-status" role="status" data-guide-class-status hidden></p>
    <button class="guide-class-clear" type="button" data-guide-class-clear hidden>Clear filters</button>
    <ul class="guide-class-list" id="${listId}" role="list">
      ${classes.map(({ name, color, specs }) => {
        const classRoles = Object.keys(roles).filter(role => specs.some(spec => spec.role === role));
        return `<li class="guide-class-card" id="${guideClassAnchor(makeId(name), editionId)}" style="--class-accent:${color}" data-guide-class-roles="${classRoles.join(' ')}">
          <details>
            <summary>
              <span class="guide-class-name">${escape(name)}</span>
              <span class="guide-class-roles">${classRoles.map(roleBadge).join('')}</span>
            </summary>
            <a class="guide-class-deep-link" href="${classPath(makeId(name))}#play-${editionId}">Explore the ${escape(name)} class <span aria-hidden="true">→</span></a>
            <ul class="guide-class-spec-list" role="list">${specs.map(renderProfile).join('')}</ul>
            ${guides.filter(guide => guide.className === name).map(guide => `<a class="guide-class-deep-link" href="${escape(guide.path)}">${escape(guide.topic)} <span aria-hidden="true">→</span></a>`).join('')}
          </details>
        </li>`;
      }).join('')}
    </ul>
  </section>`;
}
