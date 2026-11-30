import { distantWorldCatalog } from './distant-world-catalog.js';
import { distantWorldPlacements } from './distant-world-placements.js';
import { paintDistantWorld } from './distant-world-preview.js';

const suns = [
  { id: 'draenor-sun', name: 'Draenor’s red sun', world: 'draenor', record: 'draenor-sun', size: .044 },
  { id: 'argus-sun', name: 'Argus’ early sun', world: 'argus', record: 'argus-sun', size: .037 },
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
    'turalyons-hammer': narrow ? [.487, .204, .21] : [.555, .110, .20],
    'shadowmoon-omens': narrow ? [.323, .239, .11] : [.337, .112, .11],
    fyzandi: narrow ? [.451, .620, .116] : [.499, .631, .098],
    'draenor-sun': near('draenor', narrow ? -.071 : -.070, narrow ? -.006 : .019, suns[0].size),
    'argus-sun': near('argus', narrow ? .044 : .056, narrow ? .054 : .025, suns[1].size),
    ...Object.fromEntries(distantWorldPlacements.map(({ id, desktop, compact }) => [id, narrow ? compact : desktop])),
    'tarratus-sun': narrow ? [.923, .723, suns[2].size] : [.970, .755, suns[2].size],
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

export function addStellarLayout(element, { openRecord, openWorld }) {
  const hammer = stellarButton('turalyons-hammer', 'Turalyon’s Hammer', hammerArtwork(),
    () => openRecord('turalyons-hammer'));
  hammer.title = 'Turalyon’s Hammer · Illustrative constellation';
  const stars = suns.map(({ id, name, world, record }) => {
    const artwork = document.createElement('span');
    artwork.className = 'stellar-sun';
    artwork.setAttribute('aria-hidden', 'true');
    return { id, world, node: stellarButton(id, name, artwork, () => openRecord(record)) };
  });

  const distantWorlds = [{ id: 'fyzandi', gate: 'azeroth' }, ...distantWorldPlacements].map(({ id, gate }) => {
    const entry = distantWorldCatalog.find(world => world.id === id);
    const artwork = document.createElement('canvas');
    artwork.width = artwork.height = 156;
    artwork.setAttribute('aria-hidden', 'true');
    paintDistantWorld(artwork, entry);
    const node = stellarButton(id, entry.name, artwork, () => openWorld(id));
    node.title = entry.name;
    if (id !== 'fyzandi') node.classList.add('stellar-distant-world');
    return { id, node, world: gate };
  });

  const group = document.createElement('section');
  group.className = 'stellar-anchor stellar-omens';
  group.setAttribute('aria-label', 'Shadowmoon stars and omens');
  const omensTitle = document.createElement('button');
  omensTitle.type = 'button';
  omensTitle.className = 'stellar-omens-title';
  omensTitle.textContent = 'Shadowmoon omens';
  omensTitle.setAttribute('aria-haspopup', 'dialog');
  omensTitle.setAttribute('aria-label', 'Read Draenor’s Shadowmoon omens');
  omensTitle.addEventListener('click', () => openRecord('shadowmoon-star-lore'));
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
  group.append(omensTitle, row);

  const markers = [
    { id: 'turalyons-hammer', node: hammer },
    { id: 'shadowmoon-omens', node: group, world: 'draenor' },
    ...stars,
    ...distantWorlds,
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
