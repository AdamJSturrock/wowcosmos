import { escape } from './cartography.js';
import { chartPoint, localZoneChart, regionChart, retailVortex, worldChart } from './map-projection.js';
import { subdividePath, visiblePath } from './sphere.js';

// Lore-accurate landmark pins inside each zone (canonical WoW map u,v in [0..1]).
// Keyed by `${tourId}/${stopId}` so each stop lands on the exact historical site
// (e.g. Arthas's burned fleet at The Forgotten Shore in southeastern Dragonblight).
export const characterStopLandmarks = {
  // Arthas Menethil
  'arthas-menethil/tirisfal-golden-heir': { zoneId: 'tirisfal-glades', uv: [0.61, 0.68], landmark: 'Capital City of Lordaeron' },
  'arthas-menethil/andorhal-cursed-grain': { zoneId: 'western-plaguelands', uv: [0.42, 0.67], landmark: 'Andorhal' },
  'arthas-menethil/stratholme-culling': { zoneId: 'eastern-plaguelands', uv: [0.28, 0.14], landmark: 'Stratholme' },
  'arthas-menethil/howling-fjord-landfall': { zoneId: 'dragonblight', uv: [0.82, 0.73], landmark: 'The Forgotten Shore' },
  'arthas-menethil/dragonblight-frostmourne': { zoneId: 'dragonblight', uv: [0.73, 0.24], landmark: 'Frostmourne Cavern' },
  'arthas-menethil/undercity-patricide': { zoneId: 'tirisfal-glades', uv: [0.61, 0.69], landmark: 'Throne Room of Lordaeron' },
  'arthas-menethil/quelthalas-dead-scar': { zoneId: 'isle-of-queldanas', uv: [0.48, 0.44], landmark: 'The Sunwell' },
  'arthas-menethil/dalaran-sandcastle': { zoneId: 'hillsbrad-foothills', uv: [0.29, 0.35], landmark: 'Dalaran Crater' },
  'arthas-menethil/icecrown-ascension': { zoneId: 'icecrown', uv: [0.53, 0.85], landmark: 'The Frozen Throne' },
  'arthas-menethil/maw-final-echo': { zoneId: 'the-maw', uv: [0.46, 0.5], landmark: 'The Maw' },

  // The Bronzebeards
  'bronzebeard-legacy/ironforge-mountain-hearth': { zoneId: 'dun-morogh', uv: [0.59, 0.36], landmark: 'Ironforge' },
  'bronzebeard-legacy/war-of-three-hammers': { zoneId: 'burning-steppes', uv: [0.25, 0.36], landmark: 'Blackrock Mountain' },
  'bronzebeard-legacy/wildhammer-skies': { zoneId: 'the-hinterlands', uv: [0.14, 0.45], landmark: 'Aerie Peak' },
  'bronzebeard-legacy/storm-peaks-muradin': { zoneId: 'the-storm-peaks', uv: [0.42, 0.28], landmark: 'Ulduar' },
  'bronzebeard-legacy/ironforge-diamond-king': { zoneId: 'dun-morogh', uv: [0.59, 0.38], landmark: 'Old Ironforge' },
  'bronzebeard-legacy/silithus-speaker-of-azeroth': { zoneId: 'silithus', uv: [0.43, 0.45], landmark: 'Chamber of Heart' },
  'bronzebeard-legacy/isle-of-dorn-expedition': { zoneId: 'isle-of-dorn', uv: [0.48, 0.44], landmark: 'Dornogal' },
  'bronzebeard-legacy/ringing-deeps-awakening': { zoneId: 'the-ringing-deeps', uv: [0.48, 0.35], landmark: 'The Coreway' },

  // Sylvanas Windrunner
  'sylvanas-windrunner/eversong-ranger-general': { zoneId: 'eversong-woods', uv: [0.48, 0.55], landmark: 'Windrunner Spire' },
  'sylvanas-windrunner/undercity-forsaken-birth': { zoneId: 'tirisfal-glades', uv: [0.61, 0.69], landmark: 'Undercity' },
  'sylvanas-windrunner/gilneas-dark-lady': { zoneId: 'ruins-of-gilneas', uv: [0.57, 0.42], landmark: 'Gilneas City' },
  'sylvanas-windrunner/broken-shore-warchief': { zoneId: 'broken-shore', uv: [0.55, 0.5], landmark: 'Broken Shore' },
  'sylvanas-windrunner/teldrassil-burning': { zoneId: 'teldrassil', uv: [0.56, 0.6], landmark: 'Teldrassil' },
  'sylvanas-windrunner/icecrown-shattered-sky': { zoneId: 'icecrown', uv: [0.53, 0.85], landmark: 'Icecrown Citadel' },
  'sylvanas-windrunner/oribos-soul-restored': { zoneId: 'oribos', uv: [0.5, 0.5], landmark: 'Oribos' },
  'sylvanas-windrunner/maw-penance': { zoneId: 'the-maw', uv: [0.46, 0.5], landmark: 'The Maw' },

  // Thrall: Son of Frostwolf
  'thrall-son-of-frostwolf/frostfire-frostwolf-blood': { zoneId: 'frostfire-ridge', uv: [0.25, 0.58], landmark: 'Wor’gol' },
  'thrall-son-of-frostwolf/hillsbrad-durnholde': { zoneId: 'hillsbrad-foothills', uv: [0.73, 0.56], landmark: 'Durnholde Keep' },
  'thrall-son-of-frostwolf/orgrimmar-new-horde': { zoneId: 'orgrimmar', uv: [0.5, 0.5], landmark: 'Orgrimmar' },
  'thrall-son-of-frostwolf/hyjal-mortal-alliance': { zoneId: 'mount-hyjal', uv: [0.62, 0.24], landmark: 'Nordrassil' },
  'thrall-son-of-frostwolf/maelstrom-world-shaman': { zoneId: 'the-maelstrom', landmark: 'The Maelstrom' },
  'thrall-son-of-frostwolf/nagrand-garrosh-reckoning': { zoneId: 'nagrand-draenor', uv: [0.73, 0.27], landmark: 'Stones of Prophecy' },
  'thrall-son-of-frostwolf/oribos-exile-returns': { zoneId: 'oribos', uv: [0.5, 0.5], landmark: 'Oribos' },
  'thrall-son-of-frostwolf/khaz-algar-radiant-song': { zoneId: 'isle-of-dorn', uv: [0.48, 0.44], landmark: 'Isle of Dorn' },

  // Anduin Wrynn
  'anduin-wrynn/stormwind-boy-king': { zoneId: 'stormwind-city', uv: [0.5, 0.5], landmark: 'Stormwind Keep' },
  'anduin-wrynn/pandaria-divine-bell': { zoneId: 'vale-of-eternal-blossoms', uv: [0.65, 0.45], landmark: 'Vale of Eternal Blossoms' },
  'anduin-wrynn/broken-shore-shalamayne': { zoneId: 'broken-shore', uv: [0.56, 0.5], landmark: 'Broken Shore' },
  'anduin-wrynn/lordaeron-siege': { zoneId: 'tirisfal-glades', uv: [0.61, 0.68], landmark: 'Ruins of Lordaeron' },
  'anduin-wrynn/kul-tiras-fleet': { zoneId: 'tiragarde-sound', uv: [0.71, 0.23], landmark: 'Boralus Harbor' },
  'anduin-wrynn/maw-domination': { zoneId: 'the-maw', uv: [0.46, 0.5], landmark: 'The Maw' },
  'anduin-wrynn/hallowfall-light-rekindled': { zoneId: 'hallowfall', uv: [0.43, 0.54], landmark: 'Mereldar' },

  // Illidan Stormrage
  'illidan-stormrage/well-of-eternity-sacrifice': { zoneId: 'the-maelstrom', landmark: 'Well of Eternity' },
  'illidan-stormrage/hyjal-barrows-imprisonment': { zoneId: 'mount-hyjal', uv: [0.62, 0.24], landmark: 'Mount Hyjal' },
  'illidan-stormrage/felwood-skull-of-guldan': { zoneId: 'felwood', uv: [0.5, 0.58], landmark: 'Felwood' },
  'illidan-stormrage/black-temple-outland': { zoneId: 'shadowmoon-valley', uv: [0.71, 0.46], landmark: 'Black Temple' },
  'illidan-stormrage/azsuna-vault-of-wardens': { zoneId: 'azsuna', uv: [0.48, 0.74], landmark: 'Vault of the Wardens' },
  'illidan-stormrage/mardum-fel-hammer': { zoneId: 'mardum', uv: [0.5, 0.5], landmark: 'Mardum' },
  'illidan-stormrage/argus-seat-of-pantheon': { zoneId: 'antoran-wastes', uv: [0.55, 0.62], landmark: 'Antorus' },
};

export function resolveStopWorldPoint(catalog, tourId, stop) {
  const override = characterStopLandmarks[`${tourId}/${stop.id}`];
  const targetId = override?.zoneId || stop.placeId;
  const zone = catalog.zoneById.get(targetId);
  const region = zone ? catalog.regionById.get(zone.region) : catalog.regionById.get(targetId);
  if (!region) return null;
  const world = region.world || 'azeroth';
  const landmark = override?.landmark || stop.placeName;

  if (targetId === 'the-maelstrom') {
    return { world, regionId: region.id, point: retailVortex, landmark };
  }

  if (zone) {
    if (override?.uv && zone.bounds && zone.kind !== 'capital') {
      const frame = localZoneChart(region, zone);
      return { world, regionId: region.id, point: chartPoint(frame, ...override.uv), landmark };
    }
    if (zone.anchor) {
      const frame = regionChart(region);
      return { world, regionId: region.id, point: chartPoint(frame, ...zone.anchor), landmark };
    }
    const frame = localZoneChart(region, zone);
    return { world, regionId: region.id, point: chartPoint(frame, ...(override?.uv || [0.5, 0.5])), landmark };
  }

  if (region.anchor) {
    return { world, regionId: region.id, point: chartPoint(worldChart, ...region.anchor), landmark };
  }
  const frame = regionChart(region);
  return { world, regionId: region.id, point: chartPoint(frame, ...(override?.uv || [0.5, 0.5])), landmark };
}

export function buildJourneyCurve(fromPoint, toPoint) {
  const [x1, y1] = fromPoint;
  const [x2, y2] = toPoint;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return [fromPoint, toPoint];

  // Sweeping Warcraft campaign arc: bows southward on east->west sea voyages
  // and bows on the opposite side for return legs so out-and-back routes stay legible.
  const bulge = Math.min(dist * 0.24, 92);
  const cx = (x1 + x2) / 2 + (dy / dist) * bulge;
  const cy = (y1 + y2) / 2 - (dx / dist) * bulge;
  const steps = Math.max(12, Math.min(44, Math.round(dist / 12)));

  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    points.push([
      inv * inv * x1 + 2 * inv * t * cx + t * t * x2,
      inv * inv * y1 + 2 * inv * t * cy + t * t * y2,
    ]);
  }
  return points;
}

export function sliceJourneyCurve(points, progress) {
  if (!Array.isArray(points) || points.length < 2) return { points: points || [], tip: points?.[0] || null };
  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped >= 1) return { points, tip: points.at(-1) };
  if (clamped <= 0) return { points: [points[0]], tip: points[0] };

  const distances = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    distances.push(total);
  }
  if (total <= 0) return { points: [points[0]], tip: points[0] };

  const target = total * clamped;
  const sliced = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (distances[i] >= target) {
      const segLen = distances[i] - distances[i - 1];
      const frac = segLen > 0 ? (target - distances[i - 1]) / segLen : 1;
      const tip = [
        points[i - 1][0] + (points[i][0] - points[i - 1][0]) * frac,
        points[i - 1][1] + (points[i][1] - points[i - 1][1]) * frac,
      ];
      sliced.push(tip);
      return { points: sliced, tip };
    }
    sliced.push(points[i]);
  }
  return { points, tip: points.at(-1) };
}

export function characterJourneyData(catalog, tour, stopIndex = 0, currentWorld = 'azeroth') {
  if (!tour || tour.category !== 'character-saga') return null;
  const resolved = [];
  tour.stops.forEach((stop, index) => {
    const loc = resolveStopWorldPoint(catalog, tour.id, stop);
    if (!loc || loc.world !== currentWorld) return;
    resolved.push({
      index,
      stop,
      point: loc.point,
      landmark: loc.landmark,
      regionId: loc.regionId,
      kind: index === stopIndex
        ? 'current'
        : index === 0
          ? 'origin'
          : index < stopIndex
            ? 'visited'
            : 'upcoming',
    });
  });

  const legs = [];
  for (let i = 0; i < resolved.length - 1; i++) {
    const from = resolved[i];
    const to = resolved[i + 1];
    const state = to.index === stopIndex
      ? 'active'
      : to.index < stopIndex
        ? 'traveled'
        : 'upcoming';
    legs.push({
      from,
      to,
      state,
      offworldJump: to.index > from.index + 1,
      points: buildJourneyCurve(from.point, to.point),
    });
  }

  return { tour, stopIndex, nodes: resolved, legs };
}

function showPoint(project, point, width, height) {
  const [x, y, depth] = project(...point);
  return depth > 0.08 && x >= -40 && x <= width + 40 && y >= -40 && y <= height + 40
    ? [x.toFixed(1), y.toFixed(1)]
    : null;
}

function ringSymbol(kind) {
  if (kind === 'origin') {
    return '<circle class="journey-ring-rim" r="12.5"/>' +
      '<circle class="journey-ring-outer" r="10"/>' +
      '<circle class="journey-ring-recess" r="6.2"/>' +
      '<circle class="journey-ring-core" r="3.4"/>';
  }
  if (kind === 'visited') {
    return '<circle class="journey-ring-rim" r="9.8"/>' +
      '<circle class="journey-ring-outer" r="7.6"/>' +
      '<circle class="journey-ring-recess" r="4.4"/>' +
      '<circle class="journey-ring-core" r="2.3"/>';
  }
  return '<circle class="journey-ring-rim" r="7.8"/>' +
    '<circle class="journey-ring-outer" r="5.8"/>' +
    '<circle class="journey-ring-core" r="2.1"/>';
}

function crossSymbol() {
  return '<circle class="journey-x-pulse" r="19"/>' +
    '<path class="journey-x-rim" d="M-11 -11L11 11M11 -11L-11 11"/>' +
    '<path class="journey-x-body" d="M-11 -11L11 11M11 -11L-11 11"/>' +
    '<path class="journey-x-gleam" d="M-10 -10L10 10M10 -10L-10 10"/>';
}

export function characterJourneyOverlay(state, project, width, height) {
  const active = state.audioTour;
  if (!active?.tour || active.tour.category !== 'character-saga') return '';
  const currentWorld = state.catalog.regionById.get(state.region)?.world || 'azeroth';
  const journey = characterJourneyData(state.catalog, active.tour, active.stopIndex, currentWorld);
  if (!journey || !journey.nodes.length) return '';

  const progress = typeof active.journeyProgress === 'number'
    ? Math.max(0, Math.min(1, active.journeyProgress))
    : 1;
  const traveling = progress < 0.98;
  let travelerHead = '';

  const legPaths = journey.legs.map(leg => {
    if (leg.state === 'active' && traveling) {
      const fullD = visiblePath(subdividePath(leg.points), project);
      const { points: drawn, tip } = sliceJourneyCurve(leg.points, progress);
      const drawnD = drawn.length >= 2 ? visiblePath(subdividePath(drawn), project) : '';
      const tipPt = tip ? showPoint(project, tip, width, height) : null;
      if (tipPt) {
        travelerHead = `<g class="journey-traveler-head" transform="translate(${tipPt.join(',')})" aria-hidden="true">` +
          '<circle class="journey-head-halo" r="14"/>' +
          '<circle class="journey-head-rim" r="7.5"/>' +
          '<circle class="journey-head-core" r="4.6"/>' +
          '</g>';
      }
      const preview = fullD.includes('L')
        ? `<g class="journey-leg is-upcoming is-preview${leg.offworldJump ? ' is-offworld-jump' : ''}">` +
          `<path class="journey-path-rim" d="${fullD}"/>` +
          `<path class="journey-path-dots" d="${fullD}"/>` +
          '</g>'
        : '';
      const activeDrawn = drawnD.includes('L')
        ? `<g class="journey-leg is-active is-drawing${leg.offworldJump ? ' is-offworld-jump' : ''}">` +
          `<path class="journey-path-rim" d="${drawnD}"/>` +
          `<path class="journey-path-dots" d="${drawnD}"/>` +
          `<path class="journey-path-gleam" d="${drawnD}"/>` +
          '</g>'
        : '';
      return preview + activeDrawn;
    }

    const d = visiblePath(subdividePath(leg.points), project);
    if (!d.includes('L')) return '';
    const classes = [
      'journey-leg',
      `is-${leg.state}`,
      leg.offworldJump ? 'is-offworld-jump' : '',
    ].filter(Boolean).join(' ');
    return `<g class="${classes}">` +
      `<path class="journey-path-rim" d="${d}"/>` +
      `<path class="journey-path-dots" d="${d}"/>` +
      `<path class="journey-path-gleam" d="${d}"/>` +
      '</g>';
  }).join('');

  // Render non-current markers first so the chunky crimson X always sits on top.
  const ordered = [
    ...journey.nodes.filter(n => n.kind !== 'current'),
    ...journey.nodes.filter(n => n.kind === 'current'),
  ];

  const markers = ordered.map(node => {
    const pt = showPoint(project, node.point, width, height);
    if (!pt) return '';
    const chapter = node.index + 1;
    const labelText = `Chapter ${chapter}: ${node.stop.title} (${node.landmark})`;
    const isPendingDestination = node.kind === 'current' && progress < 0.94;
    const symbol = isPendingDestination
      ? ringSymbol('upcoming')
      : node.kind === 'current'
        ? crossSymbol()
        : ringSymbol(node.kind);
    const badgeY = node.kind === 'current' && !isPendingDestination ? 23 : node.kind === 'origin' ? 21 : 18;
    const badge = `<g class="journey-chapter-badge" transform="translate(0,${badgeY})">` +
      `<rect x="-9.5" y="-7.5" width="19" height="15" rx="7.5"/>` +
      `<text y="3.5" text-anchor="middle">${chapter}</text>` +
      '</g>';
    return `<g class="map-target journey-stop is-${isPendingDestination ? 'destination-pending' : node.kind}" data-action="tour-stop" data-id="${node.index}" ` +
      `transform="translate(${pt.join(',')})" role="button" tabindex="0" aria-label="${escape(labelText)}">` +
      `<title>${escape(labelText)}</title>${symbol}${badge}</g>`;
  }).join('');

  return `<g class="character-journey-layer" data-tour="${escape(active.tour.id)}">${legPaths}${markers}${travelerHead}</g>`;
}
