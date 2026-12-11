import { getLocale, tr } from './i18n.js';

const compact = '(max-width: 780px)';

const browserUi = {
  fr: {
    'Elemental planes': 'Plans élémentaires',
    'Life and the Emerald Dream': 'La Vie et le Rêve d’émeraude',
    'Death and the Shadowlands': 'La Mort et l’Ombreterre',
    'Void and its echoes': 'Le Vide et ses échos',
    'Titans and the Pantheon': 'Les Titans et le Panthéon',
    'Distant sightings': 'Observations lointaines',
    'Atlases and sky events': 'Atlas et événements célestes',
  },
  es: {
    'Elemental planes': 'Planos elementales',
    'Life and the Emerald Dream': 'La Vida y el Sueño Esmeralda',
    'Death and the Shadowlands': 'La Muerte y las Tierras Sombrías',
    'Void and its echoes': 'El Vacío y sus ecos',
    'Titans and the Pantheon': 'Los Titanes y el Panteón',
    'Distant sightings': 'Avistamientos lejanos',
    'Atlases and sky events': 'Atlas y eventos del cielo',
  },
  de: {
    'Elemental planes': 'Elementarebenen',
    'Life and the Emerald Dream': 'Leben und der Smaragdgrüne Traum',
    'Death and the Shadowlands': 'Tod und die Schattenlande',
    'Void and its echoes': 'Die Leere und ihre Echos',
    'Titans and the Pantheon': 'Titanen und das Pantheon',
    'Distant sightings': 'Ferne Sichtungen',
    'Atlases and sky events': 'Atlanten und Himmelsereignisse',
  },
  it: {
    'Elemental planes': 'Piani elementali',
    'Life and the Emerald Dream': 'La Vita e il Sogno di Smeraldo',
    'Death and the Shadowlands': 'La Morte e le Terretetre',
    'Void and its echoes': 'Il Vuoto e i suoi echi',
    'Titans and the Pantheon': 'Titani e il Pantheon',
    'Distant sightings': 'Avvistamenti lontani',
    'Atlases and sky events': 'Atlanti ed eventi celesti',
  },
};

function label(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return browserUi[locale]?.[text] || text;
}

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
  const picker = scene.parentElement.querySelector('.worlds-view-picker');
  const viewButtons = [...picker.querySelectorAll('button')];

  const browser = document.createElement('section');
  browser.className = 'worlds-browser';
  browser.setAttribute('aria-labelledby', 'worlds-browser-title');
  browser.innerHTML = `<header class="worlds-browser-heading"><h2 id="worlds-browser-title" tabindex="-1">${label('Great Dark Beyond')}</h2></header>
    <div class="worlds-browser-groups"></div>
    <div class="worlds-browser-tools" aria-label="${label('Atlases and sky events')}"></div>`;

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
    button.textContent = label(name);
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
    const focused = document.activeElement;
    const restoreFocus = browser.contains(focused);
    const focusedRow = focused?.dataset.browseObject;
    const focusedGroup = groups.find(({ section }) => section.querySelector('summary') === focused)?.group;
    const focusedTool = [...tools.children].indexOf(focused);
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
      heading.textContent = label(name);
      const list = document.createElement('ul');
      for (const { id, name: itemLabel, subtitle, select } of entries) {
        const item = document.createElement('li');
        const button = makeButton(itemLabel, select);
        button.dataset.browseObject = id;
        if (subtitle) {
          const sub = document.createElement('small');
          sub.textContent = label(subtitle);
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
    if (restoreFocus) {
      const target = rows.find(button => button.dataset.browseObject === focusedRow)
        || groups.find(({ group }) => group === focusedGroup)?.section.querySelector('summary')
        || tools.children[focusedTool]
        || title;
      if (target.dataset.browseObject) target.closest('details').open = true;
      target.focus({ preventScroll: true });
    }
  }

  function sync() {
    const enabled = screen.matches && !cinematic;
    const browsing = enabled && mode === 'browse';
    const focused = document.activeElement;
    const lostFocus = (!enabled && picker.contains(focused)) || (!browsing && browser.contains(focused));
    picker.hidden = !enabled;
    browser.hidden = !browsing;
    for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === mode));
    if (browsing) render();
    const changed = browsing !== scene.hasAttribute('data-browsing');
    scene.toggleAttribute('data-browsing', browsing);
    scene.tabIndex = browsing ? -1 : 0;
    if (lostFocus) scene.focus({ preventScroll: true });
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
  scene.append(browser);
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
