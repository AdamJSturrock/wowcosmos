import { distantWorldCatalog } from './distant-world-catalog.js';
import { distantWorldPlacements } from './distant-world-placements.js';
import { paintDistantWorld } from './distant-world-preview.js';

export function addDistantWorlds(element, onSelect) {
  const dialog = document.createElement('dialog');
  dialog.className = 'worlds-observatory-dialog distant-worlds';
  dialog.setAttribute('aria-labelledby', 'distant-worlds-title');
  dialog.innerHTML = `<header><h2 id="distant-worlds-title">Distant Worlds</h2>
    <form method="dialog"><button aria-label="Close Distant Worlds" autofocus>×</button></form></header>
    <label class="distant-world-search">Find a world <input type="search" autocomplete="off"></label>
    <ul class="distant-world-index"></ul><p class="distant-world-empty" hidden>No matching worlds.</p>
    <section class="distant-world-detail" hidden></section>`;
  const index = dialog.querySelector('ul');
  const search = dialog.querySelector('input');
  const empty = dialog.querySelector('.distant-world-empty');
  const detail = dialog.querySelector('.distant-world-detail');
  let available = new Set();
  let selected;
  let previous;

  function showIndex() {
    detail.hidden = true;
    search.parentElement.hidden = index.hidden = false;
    empty.hidden = [...index.children].some(item => !item.hidden);
    (previous || search).focus();
  }

  function addDetail(entry) {
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = 'All worlds';
    back.addEventListener('click', showIndex);
    const heading = document.createElement('h3');
    heading.textContent = entry.name;
    const realm = document.createElement('p');
    realm.className = 'distant-world-realm';
    realm.textContent = `${entry.kind} · ${entry.realm}`;
    const visual = document.createElement('canvas');
    visual.width = visual.height = 280;
    visual.setAttribute('aria-hidden', 'true');
    paintDistantWorld(visual, entry);
    const description = document.createElement('p');
    description.textContent = entry.description;
    const surface = document.createElement('p');
    surface.className = 'distant-world-surface';
    surface.textContent = entry.surface.notes;
    const references = document.createElement('div');
    references.className = 'distant-world-references';
    for (const [label, href] of [entry.source, ...(entry.references || [])]) {
      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = label;
      references.append(link);
    }
    detail.replaceChildren(back, heading, realm, visual, description, surface);
    const placement = distantWorldPlacements.find(world => world.id === entry.id);
    if (placement) {
      const caption = document.createElement('p');
      caption.className = 'distant-world-surface';
      caption.textContent = placement.note;
      detail.append(caption);
    }
    detail.append(references);
    const map = entry.mapId || entry.id;
    if (available.has(map)) {
      const explore = document.createElement('button');
      explore.type = 'button';
      explore.textContent = 'Explore map';
      explore.addEventListener('click', () => {
        dialog.close();
        onSelect(map);
      });
      detail.append(explore);
    }
    search.parentElement.hidden = index.hidden = empty.hidden = true;
    detail.hidden = false;
    back.focus();
  }

  const cards = distantWorldCatalog.map(entry => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 156;
    canvas.setAttribute('aria-hidden', 'true');
    const name = document.createElement('strong');
    name.textContent = entry.name;
    const kind = document.createElement('small');
    kind.textContent = entry.kind;
    button.append(canvas, name, kind);
    button.addEventListener('click', () => {
      previous = button;
      selected = entry;
      addDetail(entry);
    });
    item.append(button);
    index.append(item);
    return { item, entry, canvas };
  });

  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase().replace(/[’']/g, '');
    for (const { item, entry } of cards) {
      item.hidden = !`${entry.name} ${entry.kind} ${entry.realm}`.toLowerCase().replace(/[’']/g, '').includes(query);
    }
    empty.hidden = cards.some(({ item }) => !item.hidden);
  });

  const launcher = document.createElement('button');
  launcher.className = 'worlds-observatory';
  launcher.type = 'button';
  launcher.textContent = 'Distant worlds';
  launcher.setAttribute('aria-haspopup', 'dialog');
  function open(id) {
    if (!dialog.open) dialog.showModal();
    for (const { canvas, entry } of cards) paintDistantWorld(canvas, entry);
    previous = null;
    selected = distantWorldCatalog.find(entry => entry.id === id);
    if (selected) addDetail(selected);
    else showIndex();
  }
  launcher.addEventListener('click', () => open());
  element.append(dialog);
  return {
    launcher, open,
    refresh(destinations, retail) {
      available = destinations;
      launcher.hidden = !retail;
      if (dialog.open && selected && !detail.hidden) addDetail(selected);
    },
  };
}
