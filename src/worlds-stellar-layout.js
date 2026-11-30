import { distantWorldCatalog } from './distant-world-catalog.js';
import { paintDistantWorld } from './distant-world-preview.js';

const suns = [
  { id: 'draenor-sun', name: 'Draenor’s red sun', world: 'draenor', record: 'draenor-sun', size: .044 },
  { id: 'argus-sun', name: 'Argus’ early sun', world: 'argus', record: 'argus-sun', size: .037 },
  { id: 'nathreza-sun', name: 'Nathreza’s green sun', world: 'argus', record: 'nathreza-sun', size: .026 },
  { id: 'tarratus-sun', name: 'Tarratus’ sun', world: 'argus', record: 'tarratus-sun', size: .029 },
];

const omens = [
  ['blazing', 'Blazing star', '#ffc179', 'shadowmoon-star-lore'],
  ['chill', 'Chill star', '#a3e6ff', 'shadowmoon-star-lore'],
  ['destroyer', 'Destroyer’s star', '#d0a2ff', 'shadowmoon-star-lore'],
  ['battle', 'Battle star', '#ff9a9a', 'shadowmoon-star-lore'],
  ['emissary', 'Sign of the emissary', '#fff0a5', 'shadowmoon-alignments'],
];

export function stellarLayout(worldLayout, narrow) {
  const near = (world, dx, dy, size) => [worldLayout[world][0] + dx, worldLayout[world][1] + dy, size];
  return {
    'turalyons-hammer': narrow ? [.487, .204, .21] : [.534, .110, .20],
    'shadowmoon-omens': narrow ? [.447, .322, .11] : [.534, .236, .11],
    fyzandi: narrow ? [.451, .620, .116] : [.499, .631, .098],
    'draenor-sun': near('draenor', narrow ? -.071 : -.070, narrow ? -.006 : .019, suns[0].size),
    'argus-sun': near('argus', narrow ? .044 : .056, narrow ? .054 : .025, suns[1].size),
    'nathreza-sun': near('nathreza', narrow ? .025 : .033, narrow ? -.024 : -.051, suns[2].size),
    'tarratus-record': narrow ? [.823, .723, .045] : [.876, .762, .045],
    'tarratus-sun': narrow ? [.878, .659, suns[3].size] : [.929, .712, suns[3].size],
  };
}

function hammerArtwork() {
  const canvas = document.createElement('canvas');
  canvas.width = 216;
  canvas.height = 120;
  canvas.setAttribute('aria-hidden', 'true');
  const ink = canvas.getContext('2d');
  const points = [[44, 29], [56, 12], [105, 22], [151, 36], [164, 57], [146, 69],
    [111, 56], [92, 86], [81, 108], [65, 100], [76, 78], [92, 50], [56, 45]];
  ink.strokeStyle = '#eac47c9c';
  ink.lineWidth = 1.4;
  ink.beginPath();
  for (const [x, y] of points) ink.lineTo(x, y);
  ink.closePath();
  ink.stroke();
  ink.beginPath();
  ink.moveTo(56, 45);
  ink.lineTo(56, 12);
  ink.moveTo(146, 69);
  ink.lineTo(151, 36);
  ink.moveTo(92, 50);
  ink.lineTo(111, 56);
  ink.stroke();
  for (const [index, [x, y]] of points.entries()) {
    const radius = index === 1 || index === 4 || index === 8 ? 3.1 : 2.1;
    ink.shadowColor = '#ffcd70';
    ink.shadowBlur = 13;
    ink.fillStyle = '#fff2c9';
    ink.beginPath();
    ink.arc(x, y, radius, 0, Math.PI * 2);
    ink.fill();
  }
  return canvas;
}

function stellarButton(id, name, artwork, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'stellar-anchor stellar-marker';
  button.dataset.stellar = id;
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', name);
  const label = document.createElement('span');
  label.className = 'stellar-caption';
  label.textContent = name;
  button.append(artwork, label);
  button.addEventListener('click', action);
  return button;
}

export function addStellarLayout(element, { openRecord, openLight, openWorld }) {
  const hammer = stellarButton('turalyons-hammer', 'Turalyon’s Hammer', hammerArtwork(),
    () => openRecord('turalyons-hammer'));
  hammer.title = 'Turalyon’s Hammer · Illustrative constellation';
  const stars = suns.map(({ id, name, world, record }) => {
    const artwork = document.createElement('span');
    artwork.className = 'stellar-sun';
    artwork.setAttribute('aria-hidden', 'true');
    return { id, world, node: stellarButton(id, name, artwork, () => openRecord(record)) };
  });

  const fyzandiArt = document.createElement('canvas');
  fyzandiArt.width = fyzandiArt.height = 156;
  fyzandiArt.setAttribute('aria-hidden', 'true');
  paintDistantWorld(fyzandiArt, distantWorldCatalog.find(entry => entry.id === 'fyzandi'));
  const fyzandi = stellarButton('fyzandi', 'Fyzandi', fyzandiArt, () => openWorld('fyzandi'));
  fyzandi.title = 'Fyzandi · Scarred by an Old God';

  const tarratusArt = document.createElement('span');
  tarratusArt.className = 'stellar-world-record';
  tarratusArt.setAttribute('aria-hidden', 'true');
  const tarratus = stellarButton('tarratus-record', 'Tarratus', tarratusArt, () => openWorld('tarratus'));
  tarratus.title = 'Tarratus · Illustrative location';

  const group = document.createElement('section');
  group.className = 'stellar-anchor stellar-omens';
  group.setAttribute('aria-label', 'Shadowmoon stars and omens');
  const light = document.createElement('button');
  light.type = 'button';
  light.className = 'stellar-light';
  light.textContent = 'Light · Shadowmoon omens';
  light.setAttribute('aria-haspopup', 'dialog');
  light.setAttribute('aria-label', 'Explore the Light and Shadowmoon sky lore');
  light.addEventListener('click', openLight);
  const row = document.createElement('div');
  row.className = 'stellar-omen-row';
  for (const [id, name, color, record] of omens) {
    const omen = document.createElement('button');
    omen.type = 'button';
    omen.className = 'stellar-omen';
    omen.dataset.omen = id;
    omen.title = name;
    omen.setAttribute('aria-label', name);
    omen.setAttribute('aria-haspopup', 'dialog');
    omen.style.setProperty('--omen-color', color);
    omen.addEventListener('click', () => openRecord(record));
    row.append(omen);
  }
  group.append(light, row);

  const markers = [
    { id: 'turalyons-hammer', node: hammer },
    { id: 'shadowmoon-omens', node: group, world: 'draenor' },
    ...stars,
    { id: 'fyzandi', node: fyzandi, world: 'azeroth' },
    { id: 'tarratus-record', node: tarratus, world: 'argus' },
  ];
  for (const { node } of markers) {
    node.hidden = true;
    element.append(node);
  }
  return function positionStellarLayout(positions, unit, available, retail) {
    for (const { id, node, world } of markers) {
      const [x, y, size] = positions[id];
      node.hidden = !retail || Boolean(world && !available.has(world)) || x < .02 || x > .985 || y < .03 || y > .975;
      if (node.hidden) continue;
      node.style.setProperty('--stellar-x', `${x * 100}%`);
      node.style.setProperty('--stellar-y', `${y * 100}%`);
      node.style.setProperty('--stellar-size', `${Math.round(size * unit)}px`);
    }
  };
}
