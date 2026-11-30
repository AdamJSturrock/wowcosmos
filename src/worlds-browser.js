const compact = '(max-width: 689px)';

export const worldsBrowseGroups = [
  ['azeroth', 'Azeroth and its sky', '#92bfdc'],
  ['worlds', 'Worlds beyond Azeroth', '#e0bd86'],
  ['elements', 'Elemental planes', '#e5a678'],
  ['life', 'Life and the Emerald Dream', '#95cba6'],
  ['death', 'Death and the Shadowlands', '#acb8e1'],
  ['nether', 'Twisting Nether', '#b9c787'],
  ['void', 'Void and its echoes', '#c3a1ed'],
  ['titans', 'Titans and the Pantheon', '#dfc790'],
  ['sightings', 'Distant sightings', '#a0afcd'],
];

export function addWorldsBrowser(scene, onViewChange) {
  const screen = matchMedia(compact);
  const picker = document.createElement('div');
  picker.className = 'worlds-view-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Worlds view');
  picker.innerHTML = `<button type="button" data-view="browse">Browse</button>
    <button type="button" data-view="map">Map</button>`;
  const viewButtons = [...picker.querySelectorAll('button')];

  const browser = document.createElement('section');
  browser.className = 'worlds-browser';
  browser.setAttribute('aria-labelledby', 'worlds-browser-title');
  browser.innerHTML = `<header class="worlds-browser-heading"><h2 id="worlds-browser-title" tabindex="-1">Great Dark Beyond</h2></header>
    <div class="worlds-browser-groups"></div>
    <div class="worlds-browser-tools" aria-label="Atlases and sky events"></div>`;

  const title = browser.querySelector('h2');
  const sections = browser.querySelector('.worlds-browser-groups');
  const tools = browser.querySelector('.worlds-browser-tools');
  let mode = 'browse';
  let cinematic = false;
  let rendered;
  let data;
  let groups = [];
  let rows = [];
  function makeButton(name, select) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.addEventListener('click', () => {
      button.focus({ preventScroll: true });
      select(button);
    });
    return button;
  }

  function render() {
    if (!data || data.key === rendered) return;
    rendered = data.key;
    const openGroups = new Set(groups.filter(({ section }) => section.open).map(({ group }) => group));
    rows = [];
    groups = [];
    sections.replaceChildren();
    for (const [group, name, color] of worldsBrowseGroups) {
      const entries = data.entries.filter(entry => entry.group === group);
      if (!entries.length) continue;
      const section = document.createElement('details');
      section.style.setProperty('--realm-accent', color);
      section.open = openGroups.has(group);
      const heading = document.createElement('summary');
      heading.textContent = name;
      const list = document.createElement('ul');
      for (const { id, name: label, subtitle, select } of entries) {
        const item = document.createElement('li');
        const button = makeButton(label, select);
        button.dataset.browseObject = id;
        if (subtitle) {
          const sub = document.createElement('small');
          sub.textContent = subtitle;
          button.append(sub);
        }
        item.append(button);
        list.append(item);
        rows.push(button);
      }
      section.append(heading, list);
      sections.append(section);
      groups.push({ group, section });
    }
    tools.replaceChildren(...data.tools.map(({ name, select, dialog }) => {
      const button = makeButton(name, select);
      if (dialog) button.setAttribute('aria-haspopup', 'dialog');
      return button;
    }));
    tools.hidden = !data.tools.length;
  }

  function sync() {
    const enabled = screen.matches && !cinematic;
    const browsing = enabled && mode === 'browse';
    picker.hidden = !enabled;
    browser.hidden = !browsing;
    for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === mode));
    if (browsing) render();
    const changed = browsing !== scene.hasAttribute('data-browsing');
    scene.toggleAttribute('data-browsing', browsing);
    scene.tabIndex = browsing ? -1 : 0;
    if (changed) onViewChange();
  }

  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      mode = button.dataset.view;
      sync();
    });
  }
  screen.addEventListener('change', sync);
  picker.hidden = browser.hidden = true;
  scene.append(picker, browser);
  return {
    refresh(next, touring) {
      data = next;
      cinematic = touring;
      sync();
    },
    reveal(id, fallback) {
      if (browser.hidden) return fallback;
      const button = rows.find(button => button.dataset.browseObject === id);
      if (!button) return title;
      button.closest('details').open = true;
      return button;
    },
    showMap() {
      mode = 'map';
      sync();
    },
    get active() { return !browser.hidden; },
  };
}
