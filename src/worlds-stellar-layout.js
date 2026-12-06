import { distantWorldCatalog } from './distant-world-catalog.js';
import { distantWorldPlacements, sharedTerrainLinks } from './distant-world-placements.js';
import { hasDistantWorldSurface, loadDistantWorldPreviewSurface, paintDistantWorld } from './distant-world-preview.js';
import { drawMoon } from './moon-surface.js';
import { worldDepthIndex } from './worlds-camera.js';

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
  const nearbyTerrain = sharedTerrainLinks.filter(({ invasion }) => worldLayout[invasion])
    .map(({ id, invasion, desktop, compact }) => [id, near(invasion, ...(narrow ? compact : desktop), narrow ? .043 : .036)]);
  return {
    'turalyons-hammer': narrow ? [.641, .208, .18] : [.561, .115, .17],
    'shadowmoon-omens': narrow ? [.335, .266, .11] : [.325, .142, .11],
    'draenor-sun': near('draenor', narrow ? -.064 : -.057, narrow ? -.061 : .028, suns[0].size),
    'argus-sun': near('argus', narrow ? .065 : .077, narrow ? .032 : .080, suns[1].size),
    ...Object.fromEntries(distantWorldPlacements.map(({ id, desktop, compact }) => [id, narrow ? compact : desktop])),
    ...Object.fromEntries(nearbyTerrain),
    'tarratus-sun': narrow ? [.939, .737, suns[2].size] : [.970, .755, suns[2].size],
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
  button.setAttribute('aria-label', name);
  const label = document.createElement('span');
  label.className = 'stellar-caption';
  label.textContent = name;
  button.append(artwork, label);
  button.addEventListener('click', () => action(button));
  return button;
}

export function addStellarLayout(element, { openRecord, openWorld }) {
  const hammer = stellarButton('turalyons-hammer', 'Turalyon’s Hammer', hammerArtwork(),
    button => openRecord('turalyons-hammer', button));
  hammer.title = 'Turalyon’s Hammer · Illustrative constellation';
  const stars = suns.map(({ id, name, world, record }) => {
    const artwork = document.createElement('span');
    artwork.className = 'stellar-sun';
    artwork.setAttribute('aria-hidden', 'true');
    return { id, world, node: stellarButton(id, name, artwork, button => openRecord(record, button)) };
  });

  const rotatingWorlds = [];
  const distantWorlds = distantWorldPlacements.map(({ id, gate, small }, index) => {
    const entry = distantWorldCatalog.find(world => world.id === id);
    const artwork = document.createElement('canvas');
    const isPantheonSeat = id === 'seat-of-the-pantheon';
    const spherical = hasDistantWorldSurface(entry);
    artwork.width = artwork.height = isPantheonSeat ? 512 : spherical ? 96 : 156;
    artwork.setAttribute('aria-hidden', 'true');
    const node = stellarButton(id, entry.name, artwork, button => openWorld(id, button));
    const shared = sharedTerrainLinks.find(link => link.id === id);
    node.title = shared ? `${entry.name} · Same map as ${shared.name}` : entry.name;
    node.classList.add('stellar-distant-world');
    node.toggleAttribute('data-small-sighting', Boolean(small && !shared));
    node.toggleAttribute('data-planar-stellar', !spherical);
    if (spherical) {
      const record = {
        id,
        node,
        canvas: artwork,
        surface: null,
        spin: ((index % 2 ? 1 : -1) * (0.000055 + (index % 5) * 0.000014)),
        phase: (index * 1.17) % (Math.PI * 2),
        lastPaint: -Infinity,
        lastYaw: NaN,
        lastPitch: NaN,
      };
      rotatingWorlds.push(record);
      loadDistantWorldPreviewSurface(entry).then(surface => {
        if (!surface) return;
        record.surface = surface;
        drawMoon(artwork, surface, { yaw: record.phase, pitch: 0.06, zoom: .91 });
      }).catch(() => {});
    } else {
      paintDistantWorld(artwork, entry, { detail: isPantheonSeat });
    }
    return { id, node, world: gate };
  });

  const group = document.createElement('section');
  group.className = 'stellar-anchor stellar-omens';
  group.setAttribute('aria-label', 'Shadowmoon stars and omens');
  const omensTitle = document.createElement('button');
  omensTitle.type = 'button';
  omensTitle.className = 'stellar-omens-title';
  omensTitle.textContent = 'Shadowmoon omens';
  omensTitle.setAttribute('aria-label', 'Read Draenor’s Shadowmoon omens');
  omensTitle.addEventListener('click', () => openRecord('shadowmoon-star-lore', omensTitle));
  const row = document.createElement('div');
  row.className = 'stellar-omen-row';
  for (const [id, name, color, record] of omens) {
    const omen = document.createElement('button');
    omen.type = 'button';
    omen.className = 'stellar-omen';
    omen.dataset.omen = id;
    omen.title = name;
    omen.setAttribute('aria-label', name);
    omen.style.setProperty('--omen-color', color);
    omen.addEventListener('click', () => openRecord(record, omen));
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
  let paintCursor = 0;
  function positionStellarLayout(positions, unit, available, retail, cinematic, clipDepth = Infinity) {
    for (const { id, node, world } of markers) {
      const [x, y, size, depth] = positions[id];
      const nearEdge = x < .02 || x > .985 || y < .03 || y > .975;
      node.hidden = !retail || Boolean(world && !available.has(world)) || (!cinematic && nearEdge) || depth > clipDepth;
      if (node.hidden) continue;
      node.toggleAttribute('data-east-edge', x > .87);
      node.toggleAttribute('data-west-edge', x < .13);
      node.style.zIndex = String(worldDepthIndex(depth));
      node.style.setProperty('--stellar-x', `${x * 100}%`);
      node.style.setProperty('--stellar-y', `${y * 100}%`);
      node.style.setProperty('--stellar-size', `${Math.round(size * unit)}px`);
    }
  }
  positionStellarLayout.paint = function paintSphericalDistantWorlds(time, yaw = 0, pitch = 0, directions, force = false) {
    const total = rotatingWorlds.length;
    if (!total) return;
    const budget = force ? total : 6;
    let painted = 0;
    for (let step = 0; step < total && painted < budget; step++) {
      const index = force ? step : (paintCursor + step) % total;
      const item = rotatingWorlds[index];
      if (!item.surface || item.node.hidden) continue;
      const cameraChanged = Math.abs(yaw - item.lastYaw) > .012 || Math.abs(pitch - item.lastPitch) > .012;
      if (!force && !cameraChanged && time - item.lastPaint < 180) continue;
      const worldYaw = item.phase + yaw * .7 + time * item.spin;
      const worldPitch = Math.max(-1.15, Math.min(1.15, .06 - pitch * .45));
      drawMoon(item.canvas, item.surface, { yaw: worldYaw, pitch: worldPitch, zoom: .91 }, directions?.get(item.id));
      item.lastPaint = time;
      item.lastYaw = yaw;
      item.lastPitch = pitch;
      painted++;
    }
    if (!force) paintCursor = (paintCursor + budget) % total;
  };
  return positionStellarLayout;
}

export function paintStellarFocus(canvas, trigger) {
  const context = canvas.getContext('2d');
  const size = canvas.width;
  const art = trigger?.querySelector('canvas');
  if (art) {
    const height = size * art.height / art.width;
    context.drawImage(art, 0, (size - height) / 2, size, height);
    return;
  }
  const omenGroup = trigger?.closest('.stellar-omens');
  const lit = omenGroup ? [...omenGroup.querySelectorAll('.stellar-omen')] : [trigger];
  for (const [index, item] of lit.entries()) {
    const style = item instanceof Element ? getComputedStyle(item) : null;
    const x = lit.length === 1 ? size / 2 : size * (.16 + index * .17);
    const y = size * (lit.length === 1 ? .5 : .37 + .075 * ((index - 2) ** 2));
    const radius = size * (lit.length === 1 ? .20 : .046);
    const color = (style?.getPropertyValue('--omen-color') || style?.getPropertyValue('--star-body') || '').trim() || '#ffd995';
    const glow = context.createRadialGradient(x, y, 0, x, y, radius * 1.9);
    glow.addColorStop(0, '#fff5d6');
    glow.addColorStop(.48, color);
    glow.addColorStop(1, color + '00');
    context.fillStyle = glow;
    context.fillRect(x - radius * 2, y - radius * 2, radius * 4, radius * 4);
  }
}
