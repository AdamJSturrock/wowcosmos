import { getLocale, tr } from './i18n.js';
import { isMurlocMode, murlocize, subscribeMurlocMode } from './murloc-mode.js';

const aurinorFragment = new URL('./aurinor-fragment.webp', import.meta.url).href;

const invasionCharts = [
  ['aurinor', 'Aurinor', 9100, 'Floating islands', 'Pit Lord Vilemus'],
  ['bonich', 'Bonich', 9180, 'Misty forest', 'Mistress Alluradel'],
  ['cengar', "Cen'gar", 9126, 'Volcanic terrain', 'Matron Folnuna'],
  ['naigtal', 'Naigtal', 9102, 'Fungal marsh', 'Inquisitor Meto'],
  ['sangua', 'Sangua', 9128, 'Blood pools and bone fields', 'Sotanathor'],
  ['val', 'Val', 9127, 'Icy ridges', 'Occularus'],
];

export const legionInvasionCharts = invasionCharts.map(([key, name, area, terrain, encounter]) => ({
  id: `invasion-${key}`,
  name, terrain,
  subtitle: `Legion Invasion Point · ${terrain}`,
  description: key === 'aurinor'
    ? 'The floating shell of Aurinor rises above sheer cliffs. Pit Lord Vilemus appears here during a Greater Invasion.'
    : `${terrain}. Legion forces reached this world through portals on Argus. ${encounter} appears in the Greater Invasion Point encounter here. Globe preview: Illustrative surface · Based on zone art and lore.`,
  world: `invasion-${key}`,
  projection: 'plane',
  standaloneChart: true,
  invasionPoint: true,
  source: 'https://news.blizzard.com/en-gb/article/20979710/patch-7-3-preview-invasion-points',
  chartSize: [1009, 673],
  art: `https://wow.zamimg.com/images/wow/maps/enus/original/${area}.jpg`,
  image: key === 'aurinor' ? aurinorFragment : new URL(`./invasion-${key}.webp`, import.meta.url).href,
}));

export function attachInvasionSurface(button, id) {
  const surface = document.createElement('i');
  surface.className = 'invasion-orb';
  surface.dataset.surface = id;
  surface.setAttribute('aria-hidden', 'true');
  if (id === 'invasion-aurinor') {
    // Frame the native cliff silhouette and its opening inside the existing hit target.
    surface.style.background = `url("${aurinorFragment}") 50% 0% / 123% auto no-repeat`;
    surface.style.transform = 'scale(1.27)';
  }
  button.classList.add('has-invasion-surface');
  button.prepend(surface);
}

export function createLegionInvasionPicker(element) {
  const localize = text => {
    const out = tr(text, getLocale());
    return isMurlocMode() ? murlocize(out) : out;
  };
  const picker = document.createElement('details');
  picker.className = 'legion-invasions';
  picker.hidden = true;
  const summary = document.createElement('summary');
  summary.textContent = localize('Invasion Points');
  const list = document.createElement('ul');
  const buttons = [];
  for (const chart of legionInvasionCharts) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.id = chart.id;
    button.dataset.action = 'region';
    button.textContent = localize(chart.name);
    item.append(button);
    list.append(item);
    buttons.push([button, chart.name]);
  }
  const refreshLabels = () => {
    summary.textContent = localize('Invasion Points');
    for (const [button, name] of buttons) button.textContent = localize(name);
  };
  subscribeMurlocMode(refreshLabels);
  picker.append(summary, list);
  picker.addEventListener('pointerdown', event => event.stopPropagation());
  picker.addEventListener('keydown', event => event.stopPropagation());
  picker.addEventListener('click', event => {
    if (!event.target.closest('button')) return;
    picker.open = false;
    summary.focus({ preventScroll: true });
  });
  element.append(picker);
  let previous;
  return (active, selected) => {
    const current = active ? selected : undefined;
    if (current === previous) return;
    previous = current;
    picker.hidden = !active;
    picker.open = false;
    for (const button of list.querySelectorAll('button')) {
      if (button.dataset.id === selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  };
}
