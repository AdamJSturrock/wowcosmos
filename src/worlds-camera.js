import { sharedTerrainLinks } from './distant-world-placements.js';

const depths = {
  azeroth: 0, sun: -.53, draenor: -.37, 'emerald-dream': .22, shadowlands: .26,
  outland: -.36, argus: -.54, mardum: -.57, deepholm: .31, firelands: .12, 'throne-of-the-tides': .13,
  skywall: .20, skyhold: -.14, 'turalyons-hammer': -.14, helheim: .26, sargeras: -.40,
  'white-lady': .20, 'blue-child': .16, uluu: -.54, azmerloth: -.38,
};

// Volumetric 3D depths for the Exploded Great Dark Beyond view: spreads realms,
// moons, cosmic powers, and distant worlds across foreground and deep-space shells
// while keeping each planet's moons, local suns, Pantheon arc, and linked worlds
// coherently grouped in 3D space.
const explodedDepths = {
  // Core Azeroth system
  azeroth: 0,
  'white-lady': .22,
  'blue-child': -.18,
  sun: -.52,
  skyhold: -.18,
  'caverns-of-time': .16,
  azmerloth: -.36,
  'turalyons-hammer': -.32,

  // Elemental planes & cosmic echoes around Azeroth
  'emerald-dream': .30,
  firelands: .24,
  'throne-of-the-tides': -.26,
  deepholm: .34,
  skywall: -.30,
  shadowlands: .38,
  helheim: .26,

  // Draenor system (planet, moons, red sun, comet, and Shadowmoon omens stay grouped)
  draenor: .44,
  'pale-lady': .50,
  'draenor-small-moon': .38,
  'draenor-sun': .34,
  'draenor-comet': .48,
  'shadowmoon-omens': .30,

  // Titan Pantheon & Order arc
  'seat-of-the-pantheon': .38,
  amanthul: .46,
  eonar: .50,
  norgannon: .42,
  khazgoroth: .34,
  golganneth: .38,
  aggramar: .44,
  elunaria: .36,
  fanlindeskor: .28,

  // Twisting Nether & Outland system (Outland and its three sky moons stay grouped)
  outland: -.56,
  'outland-body-0': -.61,
  'outland-body-1': -.51,
  'outland-body-2': -.64,
  'twisting-nether': -.60,
  'dreadscar-rift': -.42,
  'netherlight-temple': -.38,
  niskara: -.66,
  mardum: -.48,
  xandros: -.52,
  'harasamid-sector': -.50,
  'xarodi-sector': -.54,

  // Argus & Legion campaign system (Argus, its sun, and invasion worlds stay grouped)
  argus: -.72,
  'argus-sun': -.76,
  sargeras: -.68,
  nihilam: -.64,
  nathreza: -.58,
  'invasion-aurinor': -.60,
  'shattered-grove': -.58,
  'invasion-bonich': -.50,
  'invasion-cengar': -.74,
  'invasion-naigtal': -.68,
  'invasion-sangua': -.76,
  'invasion-val': -.52,
  'chills-reach': -.50,
  tarratus: -.64,
  'tarratus-sun': -.68,
  xoroth: -.62,
  rancora: -.66,
  xerrath: -.58,

  // Void sector (true 3D coordinates when exploded)
  karesh: -.60,
  predacea: -.72,
  'telogrus-rift': -.54,
  'unnamed-corrupted-world': -.66,
  fyzandi: -.46,
  karkora: -.54,
  frachtorn: -.62,
  anshuul: -.44,
  anxoth: -.68,
  anzuq: -.74,

  uluu: -.54,
};

function hashDepth(id) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unit = (hash >>> 0) / 0xffffffff;
  // Distribute ungrouped distant worlds across foreground (+0.56) and deep background (-0.82) shells,
  // avoiding a flat plane around Azeroth (z = 0).
  const raw = -0.82 + unit * 1.38;
  return Math.abs(raw) < 0.14 ? (raw < 0 ? -0.18 : 0.18) : raw;
}

export function worldDepthFor(id, explode = 0) {
  const flatZ = depths[id] ?? -.54;
  if (!explode) return flatZ;
  const volumetricZ = explodedDepths[id] ?? hashDepth(id);
  return flatZ + (volumetricZ - flatZ) * explode;
}

const baseDistance = 1.75;
export function worldCameraDistance(explode = 0) {
  return baseDistance + 0.95 * explode;
}

const voidWorlds = ['karesh', 'predacea', 'telogrus-rift'];
const skyGroups = [
  { ids: voidWorlds, depth: -.61, explodedDepth: -.62 },
];
const connectedWorlds = { 'telogrus-rift': 'karesh', azmerloth: 'caverns-of-time' };

// Projected artwork shares a stacking context below the map controls.
export function worldDepthIndex(depth) {
  return Math.round(depth * 10000);
}

export function projectWorldLayout(layout, { yaw, pitch, zoom, panX, panY, explode = 0 }, aspect) {
  const [originX, originY] = layout.azeroth;
  const sy = Math.sin(yaw), cy = Math.cos(yaw);
  const sp = Math.sin(pitch), cp = Math.cos(pitch);
  const distance = worldCameraDistance(explode);
  const minPlane = explode ? .45 : .30;
  const project = ([left, top, diameter], z) => {
    const home = distance / (distance - z);
    const x = (left - originX) * aspect / home;
    const y = (top - originY) / home;
    const turnX = x * cy + z * sy;
    const turnZ = z * cy - x * sy;
    const turnY = y * cp - turnZ * sp;
    const depth = turnZ * cp + y * sp;
    const perspective = distance / Math.max(minPlane, distance - depth) * zoom;
    return [originX + turnX * perspective / aspect + panX, originY + turnY * perspective + panY,
      diameter * perspective / home, depth];
  };
  const projected = Object.fromEntries(Object.entries(layout).map(([id, placement]) =>
    [id, project(placement, worldDepthFor(id, explode))]));
  // In flat star-chart view, keep the Void local formation facing the viewer.
  // As Exploded 3D Cosmos blends in, release them into true 3D coordinates so they
  // orbit and layer naturally instead of staying locked as a flat 2D billboard.
  if (explode < 1) {
    for (const group of skyGroups) {
      const members = group.ids.filter(id => layout[id]);
      if (members.length < 2) continue;
      const centerX = members.reduce((sum, id) => sum + layout[id][0], 0) / members.length;
      const centerY = members.reduce((sum, id) => sum + layout[id][1], 0) / members.length;
      const groupDepth = group.depth + ((group.explodedDepth ?? group.depth) - group.depth) * explode;
      const [x, y, size, depth] = project([centerX, centerY, 1], groupDepth);
      const scale = Math.max(.72 * zoom, Math.min(1.3 * zoom, size));
      for (const id of members) {
        const [left, top, diameter] = layout[id];
        const flatPos = [x + (left - centerX) * scale, y + (top - centerY) * scale, diameter * scale, depth];
        if (!explode) projected[id] = flatPos;
        else projected[id] = projected[id].map((value, index) => flatPos[index] + (value - flatPos[index]) * explode);
      }
    }
  }
  return projected;
}

const connectionEffects = {
  'emerald-dream': ['122,236,157', .15, 1],
  shadowlands: ['151,222,255', .16, .82],
  skywall: ['215,237,255', .16, 1.85],
  'throne-of-the-tides': ['58,195,221', .20, 1.36, 'ripples'],
  firelands: ['255,126,43', .18, 2.5, 'embers'],
  deepholm: ['226,173,98', .11, .58, 'crystals'],
};
const mistTextures = new Map();

function mistTexture(rgb) {
  if (mistTextures.has(rgb)) return mistTextures.get(rgb);
  const texture = document.createElement('canvas');
  const size = 64;
  texture.width = texture.height = size;
  const context = texture.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, `rgba(${rgb},.42)`);
  gradient.addColorStop(.27, `rgba(${rgb},.30)`);
  gradient.addColorStop(.63, `rgba(${rgb},.09)`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  mistTextures.set(rgb, texture);
  return texture;
}

export function drawWorldConnections(context, width, height, layout, available, time, pantheon, showRiftRoutes, comparison, clipDepth = Infinity) {
  context.clearRect(0, 0, width, height);
  const visible = id => Boolean(layout[id]) && !(layout[id][3] > clipDepth);
  const point = id => [layout[id][0] * width, layout[id][1] * height];
  const azeroth = visible('azeroth') ? point('azeroth') : null;
  if (voidWorlds.every(id => available.has(id) && visible(id))) {
    const [kx, ky] = point('karesh'), [px, py] = point('predacea'), [tx, ty] = point('telogrus-rift');
    const x = (kx + px + tx) / 3, y = (ky + py + ty) / 3;
    const radius = Math.hypot(tx - px, ky - py) * .96;
    const shadow = context.createRadialGradient(x, y, 0, x, y, radius);
    shadow.addColorStop(0, '#6825b935');
    shadow.addColorStop(1, '#6825b900');
    context.fillStyle = shadow;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  const dottedLink = (endpoints, color, bend, glow) => {
    if (!endpoints.every(visible)) return;
    const [from, to] = endpoints.map(point);
    context.save();
    context.beginPath();
    context.moveTo(...from);
    context.quadraticCurveTo((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + bend, ...to);
    context.setLineDash([2, 7]);
    context.lineCap = 'round';
    context.lineWidth = 2;
    if (glow) {
      context.shadowColor = glow;
      context.shadowBlur = 7;
    }
    context.strokeStyle = color;
    context.stroke();
    context.restore();
  };
  if (available.has('draenor') && available.has('outland') && visible('draenor') && visible('outland')) {
    dottedLink(['draenor', 'outland'], '#dfc293ac', -height * .14);
  }
  if (comparison) dottedLink(comparison, '#b8d9ff', Math.min(width * .06, 48), '#79afff');
  if (available.has('dreadscar-rift') && available.has('argus') && visible('dreadscar-rift') && visible('xerrath')) {
    dottedLink(['dreadscar-rift', 'xerrath'], '#e1bc83b8', Math.min(width * .085, height * .14));
  }
  if (available.has('azmerloth') && available.has('caverns-of-time') && visible('azmerloth') && visible('caverns-of-time')) {
    const from = point('caverns-of-time');
    const to = point('azmerloth');
    const bend = -Math.min(width * .038, height * .055, 28);
    const shimmer = 0.5 + 0.5 * Math.sin(time / 900);
    const gradient = context.createLinearGradient(from[0], from[1], to[0], to[1]);
    gradient.addColorStop(0, `rgba(236, 198, 124, ${(0.76 + 0.16 * shimmer).toFixed(2)})`);
    gradient.addColorStop(0.52, `rgba(116, 238, 210, ${(0.82 + 0.14 * (1 - shimmer)).toFixed(2)})`);
    gradient.addColorStop(1, `rgba(76, 232, 198, ${(0.84 + 0.14 * shimmer).toFixed(2)})`);
    context.save();
    context.beginPath();
    context.moveTo(...from);
    context.quadraticCurveTo((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + bend, ...to);
    context.setLineDash([2.5, 6]);
    context.lineDashOffset = -(time / 120) % 8.5;
    context.lineCap = 'round';
    context.lineWidth = 2.1;
    context.shadowColor = '#5ce8cc';
    context.shadowBlur = 8;
    context.strokeStyle = gradient;
    context.stroke();
    context.restore();
  }
  for (const { id, invasion } of sharedTerrainLinks) {
    if (available.has('shadowlands') && available.has(invasion) && visible(id) && visible(invasion)) {
      dottedLink([invasion, id], '#a6d4eddd', Math.min(width * .018, height * .023, 14));
    }
  }
  for (const id of available) {
    if (['azeroth', 'karesh', 'predacea', 'azmerloth'].includes(id) || !visible(id)) continue;
    const invasion = id.startsWith('invasion-');
    const hasVoidstormPortal = available.has('predacea') && ['invasion-naigtal', 'invasion-val'].includes(id);
    if (invasion && !showRiftRoutes && !hasVoidstormPortal) continue;
    const relatedWorld = connectedWorlds[id];
    const startId = invasion ? (showRiftRoutes ? 'argus' : 'predacea') : relatedWorld;
    const start = startId ? (available.has(startId) && visible(startId) ? point(startId) : null) : azeroth;
    if (!start) continue;
    const end = point(id);
    const dx = end[0] - start[0], dy = end[1] - start[1];
    const effect = connectionEffects[id];
    const span = Math.hypot(dx, dy) || 1;
    context.save();
    if (effect) {
      const [rgb, breadth, speed, detail] = effect;
      const mist = mistTexture(rgb);
      const reach = Math.min(37, span * breadth);
      for (let stream = 0; stream < 4; stream++) {
        for (let step = 0; step < 25; step++) {
          const t = (step + ((time * speed / (710 + stream * 105)) % 1)) / 25;
          const taper = Math.sin(t * Math.PI);
          const phase = stream * 1.89 + t * (6.3 + stream * 1.45) - time * speed / (1800 + stream * 490);
          const drift = reach * taper * (.29 + Math.sin(phase) * .56);
          const x = start[0] + dx * t - dy / span * drift;
          const y = start[1] + dy * t + dx / span * drift;
          const radius = reach * (.40 + stream * .14) * (.74 + taper * .40 + Math.cos(phase *.8) * .18);
          context.globalAlpha = taper * (.24 + .17 * Math.cos(phase + stream));
          context.drawImage(mist, x - radius, y - radius, radius * 2, radius * 2);
          if (!detail || stream !== 0 || step % 3) continue;
          context.globalAlpha = taper * (.36 + .24 * Math.cos(phase * 3));
          context.fillStyle = context.strokeStyle = `rgb(${rgb})`;
          context.beginPath();
          if (detail === 'ripples') {
            context.ellipse(x, y, 4 + taper * 3, 1.4 + taper, Math.atan2(dy, dx), .08, Math.PI * 1.8);
            context.stroke();
          } else if (detail === 'crystals') {
            context.moveTo(x, y - 3);
            context.lineTo(x + 1.7, y);
            context.lineTo(x, y + 3);
            context.lineTo(x - 1.7, y);
            context.fill();
          } else {
            context.arc(x, y - taper * 6, 1 + .8 * taper, 0, Math.PI * 2);
            context.fill();
          }
        }
      }
    } else {
      context.strokeStyle = invasion ? showRiftRoutes ? '#a8c4856a' : '#b98dfb65' : '#91a7b53a';
      context.setLineDash([2, 8]);
      context.beginPath();
      context.moveTo(...start);
      context.quadraticCurveTo(start[0] + dx / 2, start[1] + dy / 2 - Math.min(46, span * .12), ...end);
      context.stroke();
    }
    context.restore();
  }
  if (available.has('argus') && pantheon.every(visible)) {
    const chart = pantheon.map(point);
    context.save();
    context.strokeStyle = '#eed39a4d';
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(...chart[0]);
    for (let i = 1; i < chart.length - 1; i++) {
      const [x, y] = chart[i];
      const [nextX, nextY] = chart[i + 1];
      context.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    }
    context.lineTo(...chart.at(-1));
    context.stroke();
    context.restore();
  }

}
