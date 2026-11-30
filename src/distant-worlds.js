import { distantWorldCatalog } from './distant-world-catalog.js';
import { paintDistantWorld } from './distant-world-preview.js';

export function addDistantWorlds(element, onSelect) {
  const dialog = document.createElement('dialog');
  dialog.className = 'worlds-observatory-dialog distant-worlds';
  dialog.setAttribute('aria-labelledby', 'distant-worlds-title');
  dialog.innerHTML = `<header><h2 id="distant-worlds-title">Distant Worlds</h2>
    <form method="dialog"><button aria-label="Close Distant Worlds" autofocus>×</button></form></header>
    <label class="distant-world-search">Find a world <input type="search" autocomplete="off"></label>
    <ul class="distant-world-index"></ul><p class="distant-world-empty" hidden>No matching worlds.</p>`;
  const index = dialog.querySelector('ul');
  const search = dialog.querySelector('input');
  const empty = dialog.querySelector('.distant-world-empty');
  let opener;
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
      dialog.close();
      onSelect(entry.id, opener);
    });
    item.append(button);
    index.append(item);
    return { item, entry, canvas };
  });

  const searchWords = text => text.toLowerCase().replace(/[’']/g, '').trim().split(/\s+/).filter(Boolean);
  search.addEventListener('input', () => {
    const query = searchWords(search.value);
    for (const { item, entry } of cards) {
      const target = searchWords([entry.name, entry.kind, entry.realm, entry.description, entry.source[0]].join(' ')).join(' ');
      item.hidden = !query.every(word => target.includes(word));
    }
    empty.hidden = cards.some(({ item }) => !item.hidden);
  });

  const launcher = document.createElement('button');
  launcher.className = 'worlds-observatory';
  launcher.type = 'button';
  launcher.textContent = 'Distant worlds';
  launcher.setAttribute('aria-haspopup', 'dialog');
  function open(trigger = launcher) {
    opener = trigger;
    dialog.showModal();
    for (const { canvas, entry } of cards) paintDistantWorld(canvas, entry);
    search.focus();
  }
  launcher.addEventListener('click', () => open());
  element.append(dialog);
  return { launcher, open, refresh(retail) { launcher.hidden = !retail; } };
}
