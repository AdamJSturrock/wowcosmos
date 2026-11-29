// The associations follow the cosmology plate in Warcraft Chronicle, Volume I.
const forces = [
  ['Light', 'Holy', 'Naaru', '#f1d186'],
  ['Life', 'Nature', 'Wild Gods · Emerald Dream', '#8ed9a1'],
  ['Disorder', 'Fel', 'Burning Legion', '#aad16d'],
  ['Order', 'Arcane', 'Titans', '#91bafa'],
  ['Death', 'Necromantic', 'Undead · Shadowlands', '#a1bed0'],
  ['Shadow', 'Void', 'Old Gods · Void Lords', '#c4a4ea'],
];

const routes = [
  ['azeroth', 'Azeroth'], ['outland', 'Outland'], ['draenor', 'Alternate Draenor'],
  ['argus', 'Argus'], ['predacea', 'Voidstorm · Predacea'],
  ['emerald-dream', 'Emerald Dream'], ['shadowlands', 'Shadowlands'], ['skywall', 'Zephras Isle · Skywall'],
];

export function addCosmicRelations(element, selectWorld) {
  const launcher = document.createElement('button');
  launcher.className = 'worlds-cosmology-launch';
  launcher.type = 'button';
  launcher.textContent = 'Cosmic forces';
  launcher.setAttribute('aria-haspopup', 'dialog');
  const dialog = document.createElement('dialog');
  dialog.className = 'worlds-cosmology';
  dialog.setAttribute('aria-labelledby', 'cosmology-title');
  dialog.innerHTML = `
    <header><div><h2 id="cosmology-title">Cosmic forces</h2>
      <p>Magic, beings, and realms in the cosmology of <i>Warcraft Chronicle</i>.</p></div>
      <form method="dialog"><button autofocus aria-label="Return to worlds">×</button></form></header>
    <section class="cosmology-wheel" aria-label="Forces and their associations">
      ${forces.map(([force, magic, denizens, color]) => `<section class="cosmology-force" data-force="${force.toLowerCase()}" style="--force-color:${color}">
        <h3>${force}</h3><p>${magic}</p><small>${denizens}</small>
      </section>`).join('')}
      <section class="cosmology-reality"><h3>Reality</h3><p>The Great Dark Beyond</p></section>
    </section>
    <section class="cosmology-elements"><h3>Elements</h3><p>Fire · Air · Earth · Water · Spirit · Decay</p></section>
    <section class="cosmology-destinations"><h3>Explore worlds and realms</h3>
      <div>${routes.map(([id, label]) => `<button type="button" data-destination="${id}">${label}</button>`).join('')}</div>
    </section>
    <footer><a href="https://images.darkhorse.com/darkhorse/newsletter/2016blasts/WoWChronicleSample.pdf" target="_blank" rel="noopener">Chronicle Volume I · Cosmology plate ↗</a></footer>`;
  launcher.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', event => {
    const route = event.target.closest('[data-destination]');
    if (route) {
      dialog.close();
      selectWorld(route.dataset.destination);
    }
  });
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
  element.append(launcher, dialog);
  return available => {
    for (const button of dialog.querySelectorAll('[data-destination]')) button.hidden = !available.has(button.dataset.destination);
  };
}
