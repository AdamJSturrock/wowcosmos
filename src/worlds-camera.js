import { sharedTerrainLinks } from './distant-world-placements.js';

const depths = {
  azeroth: 0, sun: -.53, draenor: -.37, 'emerald-dream': .22, shadowlands: .26,
  outland: -.36, argus: -.54, mardum: -.57, deepholm: .31, firelands: .12, 'throne-of-the-tides': .13,
  skywall: .20, skyhold: -.14, 'turalyons-hammer': -.14, helheim: .26, sargeras: -.40,
  'white-lady': .20, 'blue-child': .16, uluu: -.54, azmerloth: -.38,
};

// Volumetric 3D depths for the Exploded Great Dark Beyond view: spreads realms,
// moons, cosmic powers, and distant worlds across foreground and deep-space shells
// so rotating the camera reveals a full 360° galaxy instead of a flat plane.
const explodedDepths = {
  azeroth: 0,
  'white-lady': .32,
  'blue-child': -.26,
  sun: -.64,
  'emerald-dream': .48,
  firelands: .42,
  'throne-of-the-tides': -.36,
  deepholm: .62,
  skywall: -.42,
  shadowlands: .58,
  helheim: -.48,
  skyhold: -.24,
  'turalyons-hammer': .34,
  draenor: .44,
  outland: -.62,
  argus: -.82,
  mardum: .66,
  niskara: -.68,
  'dreadscar-rift': .52,
  'netherlight-temple': -.34,
  'caverns-of-time': .28,
  'twisting-nether': -.56,
  sargeras: -.74,
  uluu: -.54,
  azmerloth: -.46,
};

function hashDepth(id) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unit = (hash >>> 0) / 0xffffffff;
  // Distribute across foreground (+0.72) and deep background (-0.92) shells,
  // avoiding a flat plane around Azeroth (z = 0).
  const raw = -0.92 + unit * 1.64;
  return Math.abs(raw) < 0.14 ? (raw < 0 ? -0.18 : 0.18) : raw;
}

export function worldDepthFor(id, explode = 0) {
  const flatZ = depths[id] ?? -.54;
  if (!explode) return flatZ;
  const volumetricZ = explodedDepths[id] ?? hashDepth(id);
  return flatZ + (volumetricZ - flatZ) * explode;
}

const baseDistance = 1.75;
const voidWorlds = ['karesh', 'predacea', 'telogrus-rift'];
const skyGroups = [
  { ids: voidWorlds, depth: -.61, explodedDepth: -.78 },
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
  const distance = baseDistance + 0.45 * explode;
  const minPlane = explode ? .42 : .30;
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
  // Keep each local chart facing the viewer as its center orbits through the wider atlas.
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
      projected[id] = [x + (left - centerX) * scale, y + (top - centerY) * scale, diameter * scale, depth];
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

export function drawWorldConnections(context, width, height, layout, available, time, pantheon, showRiftRoutes, comparison) {
  context.clearRect(0, 0, width, height);
  const point = id => [layout[id][0] * width, layout[id][1] * height];
  const azeroth = point('azeroth');
  if (voidWorlds.every(id => available.has(id))) {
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
  if (available.has('draenor') && available.has('outland') && layout.draenor && layout.outland) {
    dottedLink(['draenor', 'outland'], '#dfc293ac', -height * .14);
  }
  if (comparison) dottedLink(comparison, '#b8d9ff', Math.min(width * .06, 48), '#79afff');
  if (available.has('dreadscar-rift') && available.has('argus') && layout['dreadscar-rift'] && layout.xerrath) {
    dottedLink(['dreadscar-rift', 'xerrath'], '#e1bc83b8', Math.min(width * .085, height * .14));
  }
  if (available.has('azmerloth') && available.has('caverns-of-time') && layout.azmerloth && layout['caverns-of-time']) {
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
    if (available.has('shadowlands') && available.has(invasion) && layout[id] && layout[invasion]) {
      dottedLink([invasion, id], '#a6d4eddd', Math.min(width * .018, height * .023, 14));
    }
  }
  for (const id of available) {
    if (['azeroth', 'karesh', 'predacea', 'azmerloth'].includes(id) || !layout[id]) continue;
    const invasion = id.startsWith('invasion-');
    const hasVoidstormPortal = available.has('predacea') && ['invasion-naigtal', 'invasion-val'].includes(id);
    if (invasion && !showRiftRoutes && !hasVoidstormPortal) continue;
    const relatedWorld = connectedWorlds[id];
    const start = invasion ? point(showRiftRoutes ? 'argus' : 'predacea') :
      relatedWorld ? available.has(relatedWorld) && point(relatedWorld) : azeroth;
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
  if (available.has('argus')) {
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
