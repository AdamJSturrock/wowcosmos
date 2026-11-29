// Positions group the Pantheon by story. They are illustrative sky coordinates.
const chronicle = ['World of Warcraft Chronicle, Volume I', 'https://images.darkhorse.com/darkhorse/newsletter/2016blasts/WoWChronicleSample.pdf'];
const antorus = ['Blizzard’s Antorus raid preview', 'https://news.blizzard.com/en-gb/article/21245598/antorus-the-burning-throne-now-live-updated-1-2'];
const lore = ['Blizzard’s Titan lore', 'https://news.blizzard.com/en-us/article/23973116/the-lore-of-the-titans'];
const titans = [
  ['amanthul', 'Aman’Thul', 'Time', 'Aman’Thul leads the Pantheon. Concentric golden bands evoke the flow of time under his watch.', lore],
  ['eonar', 'Eonar', 'Life', 'The Lifebinder sheltered on Elunaria after Sargeras struck down her physical form. Green tendrils evoke the life she protects.', antorus],
  ['norgannon', 'Norgannon', 'Arcane magic', 'Norgannon is the Pantheon’s keeper of arcane knowledge. The intersecting violet lines evoke an arcane inscription.', lore],
  ['khazgoroth', 'Khaz’goroth', 'The forge', 'Khaz’goroth is the Pantheon’s smith. Seams of molten ore trace the heat of his forge across this impression.', lore],
  ['golganneth', 'Golganneth', 'Storms', 'The call of Golganneth’s horn summons a storm. Pale bands sweep across a deep blue surface like squalls at sea.', lore],
  ['aggramar', 'Aggramar', 'The Avenger', 'Aggramar once served as the Pantheon’s Avenger. A bright blade cuts across this ember-red impression in tribute to his sword, Taeshalach.', antorus],
  ['sargeras', 'Sargeras', 'The Burning Legion', 'Once the Pantheon’s champion, Sargeras turned against his kin and led the Burning Legion. Fel fire marks his place beside the Legion’s stronghold on Argus.', antorus],
];

export const pantheon = titans.slice(0, -1).map(([id]) => id);

export function titanLayout(compact) {
  const [x, y, width, height] = compact ? [.213, .642, .158, .191] : [.210, .622, .158, .208];
  const layout = Object.fromEntries(pantheon.map((id, index) => {
    const angle = -1.12 + index * .545;
    return [id, [x - Math.cos(angle) * width, y + Math.sin(angle) * height, compact ? .050 : .052]];
  }));
  layout.sargeras = compact ? [.759, .097, .057] : [.845, .080, .053];
  return layout;
}

export function addTitanAtlas(element) {
  const dialog = document.createElement('dialog');
  dialog.className = 'titan-lore';
  dialog.setAttribute('aria-labelledby', 'titan-lore-name');
  dialog.innerHTML = `<form method="dialog"><button aria-label="Close Titan lore" autofocus>×</button></form>
    <div class="titan-portrait" aria-hidden="true"><i class="titan-orb"></i></div>
    <small>Symbolic world-soul impression</small><h2 id="titan-lore-name"></h2><p></p>
    <small class="titan-surface-note">Illustrative surface · Based on zone art and lore</small>
    <footer><a></a><a></a></footer>`;
  element.append(dialog);
  const close = () => { if (dialog.open) dialog.close(); };
  window.addEventListener('hashchange', close);
  const bodies = titans.map(([id, name, trait, description, source]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.titan = id;
    button.className = 'worlds-body titan-body';
    button.setAttribute('aria-label', name + ' · ' + trait + ' · symbolic world-soul impression');
    button.setAttribute('aria-haspopup', 'dialog');
    button.title = name + ' · ' + trait;
    const orb = document.createElement('i');
    orb.className = 'titan-orb';
    const label = document.createElement('span');
    label.className = 'titan-label';
    label.textContent = name;
    button.append(orb, label);
    button.addEventListener('click', () => {
      dialog.dataset.titan = id;
      dialog.querySelector('h2').textContent = name;
      dialog.querySelector('p').textContent = description;
      dialog.querySelectorAll('a').forEach((link, index) => {
        const [title, url] = [chronicle, source][index];
        link.textContent = title;
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      });
      dialog.showModal();
    });
    element.append(button);
    return { id, button };
  });
  return { bodies, close };
}
