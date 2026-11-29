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

export const titanDesktop = {
  amanthul: [.075,.52,.058], eonar: [.15,.54,.052], norgannon: [.075,.635,.050],
  khazgoroth: [.155,.66,.053], golganneth: [.085,.75,.053], aggramar: [.22,.76,.056],
  sargeras: [.71,.095,.065],
};
export const titanCompact = {
  amanthul: [.075,.52,.051], eonar: [.245,.49,.050], norgannon: [.07,.64,.050],
  khazgoroth: [.27,.69,.051], golganneth: [.075,.755,.05], aggramar: [.225,.80,.052],
  sargeras: [.685,.075,.065],
};

export function addTitanAtlas(element) {
  const dialog = document.createElement('dialog');
  dialog.className = 'titan-lore';
  dialog.setAttribute('aria-labelledby', 'titan-lore-name');
  dialog.innerHTML = `<form method="dialog"><button aria-label="Close Titan lore" autofocus>×</button></form>
    <div class="titan-portrait" aria-hidden="true"><i class="titan-orb"></i></div>
    <small>Symbolic world-soul impression</small><h2 id="titan-lore-name"></h2><p></p>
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
