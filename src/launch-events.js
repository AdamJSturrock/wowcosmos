import { escape } from './cartography.js';
import { sampleSmoothRoute, sliceJourneyCurve } from './character-journey.js';
import { activeInstanceChart } from './instances.js';
import {
  ALL_TIMELINE_EVENTS,
  LAUNCH_EVENTS,
  LAUNCH_EVENT_BY_ID,
  PATCH_EVENTS,
  anyLaunchEventById,
  eventPatchSlug,
  launchEventForExpansion,
  resolveTimelineEvent,
} from './launch-events-data.js';
import { chartPoint, localZoneChart, regionChart, retailVortex, targetPath, worldChart } from './map-projection.js';
import { subdividePath, visiblePath } from './sphere.js';
import { isDornSurface, isSirenIsleSurface } from './retail-dorn-surface.js';
import { isZaralekSurface } from './dragon-isles-layout.js';

export {
  ALL_TIMELINE_EVENTS,
  LAUNCH_EVENTS,
  LAUNCH_EVENT_BY_ID,
  PATCH_EVENTS,
  anyLaunchEventById,
  eventPatchSlug,
  launchEventForExpansion,
  resolveTimelineEvent,
};

const ZONE_ALIASES = {
  'northern-barrens': ['the-barrens', 'southern-barrens'],
  'southern-barrens': ['the-barrens', 'northern-barrens'],
  'the-barrens': ['northern-barrens', 'southern-barrens'],
  'the-cape-of-stranglethorn': ['stranglethorn-vale', 'northern-stranglethorn'],
  'northern-stranglethorn': ['stranglethorn-vale', 'the-cape-of-stranglethorn'],
  'stranglethorn-vale': ['the-cape-of-stranglethorn', 'northern-stranglethorn'],
  'silithus-before-the-wound': ['silithus'],
  'teldrassil-before-the-burning': ['teldrassil'],
  'dalaran-broken-isles': ['broken-shore', 'azsuna'],
};

// Fallback region anchors inside an existing continent chart when a Retail zone does not exist in Classic.
const CLASSIC_ZONE_CONTINENT_FALLBACKS = {
  'mount-hyjal': { region: 'kalimdor', regionAnchor: [0.556, 0.285] },
  'twilight-highlands': { region: 'eastern-kingdoms', regionAnchor: [0.59, 0.51] },
  'eversong-woods': { region: 'eastern-kingdoms', regionAnchor: [0.57, 0.085] },
  'isle-of-queldanas': { region: 'eastern-kingdoms', regionAnchor: [0.56, 0.03] },
};

// World-chart fallback anchors when previewing expansion continents on the Classic catalog.
const REGION_WORLD_FALLBACKS = {
  northrend: [0.499, 0.15],
  pandaria: [0.481, 0.819],
  'broken-isles': [0.587, 0.415],
  'dragon-isles': [0.765, 0.226],
  'khaz-algar': [0.301, 0.847],
  quelthalas: [0.909, 0.343],
  'the-maelstrom': [0.4, 0.474],
  kalimdor: [0.181, 0.56],
  'eastern-kingdoms': [0.881, 0.57],
};

// Zone-level world-chart fallbacks for non-Classic continents so multi-zone routes still separate cleanly in Classic.
const ZONE_WORLD_FALLBACKS = {
  dragonblight: [0.495, 0.185],
  'borean-tundra': [0.425, 0.205],
  'howling-fjord': [0.565, 0.235],
  'crystalsong-forest': [0.502, 0.148],
  icecrown: [0.472, 0.112],
  'the-jade-forest': [0.525, 0.815],
  'dalaran-broken-isles': [0.580, 0.445],
  'broken-shore': [0.592, 0.456],
  'the-waking-shores': [0.754, 0.168],
  thaldraszus: [0.775, 0.194],
  'isle-of-dorn': [0.324, 0.800],
  'eversong-woods': [0.892, 0.355],
  'isle-of-queldanas': [0.891, 0.312],
};

function clamp(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function smoothstep(edge0, edge1, x) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutSine(t) {
  const x = clamp(t, 0, 1);
  return 0.5 - 0.5 * Math.cos(Math.PI * x);
}

function lerpPt(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/**
 * Resolve a launch-event location descriptor to a 2D Azeroth chart point `[x, y]`
 * across both `editions.retail` and `editions.classic`.
 *
 * @param {object} catalog - Catalog from `editions.retail` or `editions.classic`
 * @param {object|number[]} loc - `{ region, zone, zoneUv, regionAnchor, worldAnchor }` or `[x, y]`
 * @returns {number[]|null}
 */
function pathContains(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
  }
  return inside;
}

/** Surface islands drawn on their own chart rectangle (Isle of Dorn, Siren Isle, Zaralek Cavern). */
function isSurfaceIslandZone(region, zone) {
  return isDornSurface(region, zone) || isSirenIsleSurface(region, zone) || isZaralekSurface(region, zone);
}

/**
 * Keep an event point inside the zone's real drawn shape. If an authored `zoneUv` (or anchor) lands
 * outside the zone the atlas actually paints, fall back to the zone's own interior anchor so VFX and
 * highlights always sit on the correct piece of the map.
 */
function snapIntoZone(catalog, region, zone, point) {
  const target = catalog?.targets?.get?.(region.id)?.find(entry => entry.zone.id === zone.id);
  if (!target?.paths?.length || !target.anchor) return point;
  if (target.paths.some(path => pathContains(path, point[0], point[1]))) return point;
  return chartPoint(regionChart(region), target.anchor[0], target.anchor[1]);
}

export function resolveEventLocation(catalog, loc) {
  if (!loc) return null;
  if (Array.isArray(loc) && loc.length >= 2) {
    const x = Number(loc[0]);
    const y = Number(loc[1]);
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
  }
  if (typeof loc !== 'object') return null;

  if (Array.isArray(loc.worldAnchor) && loc.worldAnchor.length >= 2 && !loc.region && !loc.zone) {
    return chartPoint(worldChart, loc.worldAnchor[0], loc.worldAnchor[1]);
  }

  if (loc.zone === 'the-maelstrom' || (loc.region === 'the-maelstrom' && !loc.zone)) {
    return [...retailVortex];
  }

  if (catalog?.zoneById && catalog?.regionById) {
    let zone = loc.zone ? catalog.zoneById.get(loc.zone) : null;
    if (!zone && loc.zone && ZONE_ALIASES[loc.zone]) {
      for (const alias of ZONE_ALIASES[loc.zone]) {
        const candidate = catalog.zoneById.get(alias);
        if (candidate) {
          zone = candidate;
          break;
        }
      }
    }

    const region = zone
      ? catalog.regionById.get(zone.region)
      : (loc.region ? catalog.regionById.get(loc.region) : null);

    if (zone && region) {
      if (isSurfaceIslandZone(region, zone)) {
        const uv = loc.zoneUv || [0.5, 0.5];
        return chartPoint(localZoneChart(region, zone), uv[0], uv[1]);
      }
      if (loc.zoneUv && zone.bounds && zone.kind !== 'capital') {
        const point = chartPoint(localZoneChart(region, zone), loc.zoneUv[0], loc.zoneUv[1]);
        return snapIntoZone(catalog, region, zone, point);
      }
      if (zone.anchor) {
        return chartPoint(regionChart(region), zone.anchor[0], zone.anchor[1]);
      }
      if (zone.bounds) {
        const uv = loc.zoneUv || [0.5, 0.5];
        return chartPoint(localZoneChart(region, zone), uv[0], uv[1]);
      }
    }

    if (region) {
      if (loc.regionAnchor) {
        return chartPoint(regionChart(region), loc.regionAnchor[0], loc.regionAnchor[1]);
      }
      if (loc.zone && CLASSIC_ZONE_CONTINENT_FALLBACKS[loc.zone]?.region === region.id) {
        const fb = CLASSIC_ZONE_CONTINENT_FALLBACKS[loc.zone].regionAnchor;
        return chartPoint(regionChart(region), fb[0], fb[1]);
      }
      if (region.anchor) {
        return chartPoint(worldChart, region.anchor[0], region.anchor[1]);
      }
    }

    // Cross-edition continent fallback (e.g. Mount Hyjal or Twilight Highlands on Classic catalog).
    if (loc.zone && CLASSIC_ZONE_CONTINENT_FALLBACKS[loc.zone]) {
      const fb = CLASSIC_ZONE_CONTINENT_FALLBACKS[loc.zone];
      const fbRegion = catalog.regionById.get(fb.region);
      if (fbRegion) {
        return chartPoint(regionChart(fbRegion), fb.regionAnchor[0], fb.regionAnchor[1]);
      }
    }
  }

  if (Array.isArray(loc.fallbackWorldAnchor) && loc.fallbackWorldAnchor.length >= 2) {
    return chartPoint(worldChart, loc.fallbackWorldAnchor[0], loc.fallbackWorldAnchor[1]);
  }
  if (loc.zone && ZONE_WORLD_FALLBACKS[loc.zone]) {
    return chartPoint(worldChart, ...ZONE_WORLD_FALLBACKS[loc.zone]);
  }
  if (loc.region && REGION_WORLD_FALLBACKS[loc.region]) {
    return chartPoint(worldChart, ...REGION_WORLD_FALLBACKS[loc.region]);
  }
  if (Array.isArray(loc.worldAnchor) && loc.worldAnchor.length >= 2) {
    return chartPoint(worldChart, loc.worldAnchor[0], loc.worldAnchor[1]);
  }
  return null;
}

/**
 * Sample a smooth quadratic arc lift between two chart points.
 */
function buildEventArc(fromPoint, toPoint, curveLift = null) {
  const [x1, y1] = fromPoint;
  const [x2, y2] = toPoint;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return [fromPoint, toPoint];

  const lift = curveLift ?? Math.min(dist * 0.22, 74);
  const cx = (x1 + x2) / 2 + (dy / dist) * lift;
  const cy = (y1 + y2) / 2 - (dx / dist) * lift;
  const steps = Math.max(12, Math.min(40, Math.round(dist / 12)));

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

function buildRoutePoints(catalog, route) {
  const fromPt = resolveEventLocation(catalog, route.from);
  const toPt = resolveEventLocation(catalog, route.to);
  if (!fromPt || !toPt) return [];
  const mids = (route.waypoints || [])
    .map(wp => resolveEventLocation(catalog, wp))
    .filter(Boolean);
  if (!mids.length) return buildEventArc(fromPt, toPt, route.curveLift ?? null);
  return sampleSmoothRoute([fromPt, ...mids, toPt]);
}

function evalCatmullSegment(p0, p1, p2, p3, s) {
  const knotDelta = (a, b) => Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const t0 = 0;
  const t1 = t0 + knotDelta(p0, p1);
  const t2 = t1 + knotDelta(p1, p2);
  const t3 = t2 + knotDelta(p2, p3);
  const t = t1 + (t2 - t1) * clamp(s, 0, 1);
  const a1 = lerpPt(p0, p1, (t - t0) / (t1 - t0));
  const a2 = lerpPt(p1, p2, (t - t1) / (t2 - t1));
  const a3 = lerpPt(p2, p3, (t - t2) / (t3 - t2));
  const b1 = lerpPt(a1, a2, (t - t0) / (t2 - t0));
  const b2 = lerpPt(a2, a3, (t - t1) / (t3 - t1));
  return lerpPt(b1, b2, (t - t1) / (t2 - t1));
}

function evaluateMonumentTrack(catalog, monument, u) {
  const raw = (monument.waypoints || [])
    .map((wp, idx, arr) => {
      const pt = resolveEventLocation(catalog, wp);
      if (!pt) return null;
      const t = typeof wp.t === 'number' ? wp.t : (arr.length > 1 ? idx / (arr.length - 1) : 0);
      return { pt, t };
    })
    .filter(Boolean);

  if (!raw.length) return null;
  if (raw.length === 1) {
    return {
      site: raw[0].pt,
      trailPoints: [],
      headingYaw: monument.placement?.yaw ?? 0,
      moving: false,
    };
  }

  // Ensure monotonic timestamps
  raw.sort((a, b) => a.t - b.t);

  // Helper to get neighbor distinct point for smooth tangent reflection
  const prevDistinct = idx => {
    for (let j = idx - 1; j >= 0; j--) {
      if (Math.hypot(raw[j].pt[0] - raw[idx].pt[0], raw[j].pt[1] - raw[idx].pt[1]) > 1) return raw[j].pt;
    }
    const next = raw[Math.min(raw.length - 1, idx + 1)].pt;
    return [2 * raw[idx].pt[0] - next[0], 2 * raw[idx].pt[1] - next[1]];
  };
  const nextDistinct = idx => {
    for (let j = idx + 1; j < raw.length; j++) {
      if (Math.hypot(raw[j].pt[0] - raw[idx].pt[0], raw[j].pt[1] - raw[idx].pt[1]) > 1) return raw[j].pt;
    }
    const prev = raw[Math.max(0, idx - 1)].pt;
    return [2 * raw[idx].pt[0] - prev[0], 2 * raw[idx].pt[1] - prev[1]];
  };

  let segIdx = 0;
  for (let i = 0; i < raw.length - 1; i++) {
    if (u >= raw[i].t && u <= raw[i + 1].t) {
      segIdx = i;
      break;
    }
    if (u > raw[i + 1].t) segIdx = i;
  }

  const trailPoints = [];
  const pushTrail = pt => {
    const prev = trailPoints.at(-1);
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 0.75) {
      trailPoints.push(pt);
    }
  };

  // Accumulate completed moving segments into the trail
  for (let i = 0; i < segIdx; i++) {
    const p1 = raw[i].pt;
    const p2 = raw[i + 1].pt;
    const dist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    if (dist <= 1) continue;
    const p0 = prevDistinct(i);
    const p3 = nextDistinct(i + 1);
    const steps = Math.max(6, Math.min(20, Math.round(dist / 14)));
    for (let s = 0; s <= steps; s++) {
      pushTrail(evalCatmullSegment(p0, p1, p2, p3, s / steps));
    }
  }

  const startWp = raw[segIdx];
  const endWp = raw[segIdx + 1];
  const segDist = Math.hypot(endWp.pt[0] - startWp.pt[0], endWp.pt[1] - startWp.pt[1]);
  const span = Math.max(1e-4, endWp.t - startWp.t);
  const localLin = clamp((u - startWp.t) / span, 0, 1);

  if (segDist <= 1) {
    return {
      site: startWp.pt,
      trailPoints,
      headingYaw: monument.placement?.yaw ?? 0,
      moving: false,
    };
  }

  const p0 = prevDistinct(segIdx);
  const p1 = startWp.pt;
  const p2 = endWp.pt;
  const p3 = nextDistinct(segIdx + 1);
  const eased = easeInOutSine(localLin);
  const site = evalCatmullSegment(p0, p1, p2, p3, eased);

  // Append active partial trail
  const activeSteps = Math.max(4, Math.min(20, Math.round((segDist * eased) / 12)));
  for (let s = 0; s <= activeSteps; s++) {
    pushTrail(evalCatmullSegment(p0, p1, p2, p3, (eased * s) / activeSteps));
  }

  // Compute tangent heading along travel direction
  const eps = 0.02;
  const ahead = evalCatmullSegment(p0, p1, p2, p3, Math.min(1, eased + eps));
  const behind = evalCatmullSegment(p0, p1, p2, p3, Math.max(0, eased - eps));
  const dx = ahead[0] - behind[0];
  const dy = ahead[1] - behind[1];
  const headingYaw = Math.hypot(dx, dy) > 1e-3
    ? Math.atan2(dx, -dy)
    : (monument.placement?.yaw ?? 0);

  return {
    site,
    trailPoints,
    headingYaw,
    headingAhead: ahead,
    headingBehind: behind,
    moving: true,
  };
}

/**
 * Evaluate a launch event at normalized progress `0..1` for a given catalog.
 *
 * @param {object} event - Entry from `LAUNCH_EVENTS`
 * @param {object} catalog - Active map catalog (`editions.retail` or `editions.classic`)
 * @param {number} progress - Normalized progress in `[0, 1]`
 * @param {number} nowMs - Current animation timestamp in ms
 */
export function evaluateLaunchEvent(event, catalog, progress, nowMs = 0) {
  const p = clamp(progress, 0, 1);
  if (!event) {
    return {
      event: null,
      progress: p,
      phase: null,
      phaseIndex: -1,
      zones: [],
      routes: [],
      movingMonuments: [],
      ambientTint: null,
    };
  }

  const phases = Array.isArray(event.phases) ? event.phases : [];
  let phaseIndex = 0;
  for (let i = 0; i < phases.length; i++) {
    const ph = phases[i];
    if (p >= ph.tStart && (p < ph.tEnd || (i === phases.length - 1 && p <= ph.tEnd))) {
      phaseIndex = i;
      break;
    }
    if (p >= ph.tEnd) phaseIndex = i;
  }
  const phase = phases[phaseIndex] || null;

  // Gentle pulse phase with >= 2.4s period (well below WCAG 2.3.1 3Hz flash limit)
  const pulseWave = 0.5 + 0.5 * Math.sin((nowMs / 2400) * Math.PI * 2);

  // 1. Evaluate active hotspot zones
  const zones = [];
  for (let i = 0; i < (event.zones || []).length; i++) {
    const z = event.zones[i];
    if (p < z.tStart || p > z.tEnd) continue;
    const point = resolveEventLocation(catalog, z);
    if (!point) continue;
    const span = Math.max(1e-4, z.tEnd - z.tStart);
    const fadeWin = Math.min(0.06, span * 0.25);
    const fadeIn = z.tStart <= 0 ? 1 : smoothstep(z.tStart, z.tStart + fadeWin, p);
    const fadeOut = z.tEnd >= 1 ? 1 : 1 - smoothstep(z.tEnd - fadeWin, z.tEnd, p);
    const intensity = clamp(Math.min(fadeIn, fadeOut), 0, 1);
    zones.push({
      ...z,
      hotspotIndex: i,
      point,
      intensity,
      pulse: pulseWave,
      color: z.color || event.accent,
    });
  }

  // 2. Evaluate active animated routes
  const routes = [];
  for (const r of event.routes || []) {
    const visEnd = r.tVisibleEnd ?? 1;
    if (p < r.tStart || p > visEnd) continue;
    const fullPoints = buildRoutePoints(catalog, r);
    if (fullPoints.length < 2) continue;
    const ratio = clamp((p - r.tStart) / Math.max(1e-4, r.tEnd - r.tStart), 0, 1);
    const { points, tip } = sliceJourneyCurve(fullPoints, ratio);
    const fadeIn = smoothstep(r.tStart, r.tStart + 0.04, p);
    const fadeOut = visEnd >= 1 ? 1 : 1 - smoothstep(visEnd - 0.06, visEnd, p);
    const fade = clamp(Math.min(fadeIn, fadeOut), 0, 1);
    routes.push({
      ...r,
      color: r.color || event.accent,
      ratio,
      fade,
      fullPoints,
      points,
      tip,
    });
  }

  // 3. Evaluate active 3D monuments (stationary pulsing or animated along waypoints)
  const movingMonuments = [];
  for (const m of event.movingMonuments || []) {
    if (p < m.tStart || p > m.tEnd) continue;
    const u = clamp((p - m.tStart) / Math.max(1e-4, m.tEnd - m.tStart), 0, 1);
    const track = evaluateMonumentTrack(catalog, m, u);
    if (!track) continue;

    const fadeWin = Math.min(0.05, (m.tEnd - m.tStart) * 0.2);
    const fadeIn = m.tStart <= 0 ? 1 : smoothstep(m.tStart, m.tStart + fadeWin, p);
    const fadeOut = m.tEnd >= 1 ? 1 : 1 - smoothstep(m.tEnd - fadeWin, m.tEnd, p);
    const visibilityScale = clamp(Math.min(fadeIn, fadeOut), 0.15, 1);

    const basePlacement = m.placement || {};
    const useHeadingYaw = track.moving && (m.showcaseId === 'deathwing-cataclysm' || m.showcaseId === 'horde-zeppelin');
    const placement = {
      ...basePlacement,
      yaw: useHeadingYaw ? track.headingYaw : (basePlacement.yaw ?? 0),
      // Real travel direction (chart points ahead of / behind the monument) so the renderer can face
      // the model along its projected path on the globe instead of in raw chart space.
      headingAhead: useHeadingYaw ? track.headingAhead : null,
      headingBehind: useHeadingYaw ? track.headingBehind : null,
      focusScale: (basePlacement.focusScale ?? 1) * (0.88 + 0.12 * visibilityScale),
    };

    movingMonuments.push({
      id: m.id,
      showcaseId: m.showcaseId,
      name: m.name,
      floating: Boolean(m.floating),
      variant: m.variant || 'default',
      emissiveTint: m.emissiveTint || null,
      placement,
      site: track.site,
      headingYaw: track.headingYaw,
      moving: track.moving,
      trailPoints: track.trailPoints,
      trailColor: m.trailColor || event.accent,
      progress: u,
    });
  }

  const ambientTint = {
    color: phase?.tint || event.accent,
    opacity: phase?.tintOpacity ?? 0.12,
  };

  return {
    event,
    progress: p,
    phase,
    phaseIndex,
    zones,
    routes,
    movingMonuments,
    ambientTint,
  };
}

function resolveStateLaunchEvent(state) {
  const le = state?.launchEvent;
  if (!le) return null;
  if (le.event) return le.event;
  if (le.eventId) return anyLaunchEventById(le.eventId) || launchEventForExpansion(le.eventId);
  return null;
}

/**
 * Return active 3D monuments for the current launch event formatted identically to
 * `active3DLandmarksForState()` so `world-landmark-gl.js` can render them directly on the globe.
 */
export function launchEvent3DMonuments(state, catalog, scale = 1, nowMs = 0) {
  const event = resolveStateLaunchEvent(state);
  if (!event) return [];
  if (state.layoutEditing || state.city || activeInstanceChart(state)) return [];
  const activeCatalog = catalog || state.catalog;
  if (!activeCatalog) return [];
  const selectedRegion = activeCatalog.regionById?.get(state.region);
  const currentWorld = selectedRegion?.world || 'azeroth';
  if (currentWorld !== 'azeroth') return [];

  const evaluated = evaluateLaunchEvent(
    event,
    activeCatalog,
    state.launchEvent.progress ?? 0,
    nowMs,
  );
  // scale is accepted for signature parity with active3DLandmarksForState; zoomDamp handles scale in WebGL pass.
  void scale;
  return evaluated.movingMonuments;
}

/**
 * Crisp thematic vector glyphs centered at (0, 0) for hotspot nodes on the SVG overlay.
 */
function hotspotGlyphSvg(kind) {
  switch (kind) {
    case 'fel':
      // Fel spire / demonic rift sigil
      return '<path class="le-glyph-fill" d="M0 -8.5 L4.5 -1.5 L8 0 L3 3 L4.5 8.5 L0 4.8 L-4.5 8.5 L-3 3 L-8 0 L-4.5 -1.5 Z"/>' +
        '<circle class="le-glyph-core" r="2.3"/>';
    case 'plague':
      // Bio-plague trefoil cauldron
      return '<circle class="le-glyph-fill" cx="0" cy="-3.6" r="3"/>' +
        '<circle class="le-glyph-fill" cx="-3.3" cy="2.6" r="3"/>' +
        '<circle class="le-glyph-fill" cx="3.3" cy="2.6" r="3"/>' +
        '<circle class="le-glyph-core" r="1.8"/>';
    case 'scourge':
      // Floating ziggurat / necropolis diamond
      return '<path class="le-glyph-fill" d="M0 -9 L6.8 0.5 L0 8.2 L-6.8 0.5 Z"/>' +
        '<path class="le-glyph-core" d="M0 -4.8 L2.6 0.6 L0 4.4 L-2.6 0.6 Z"/>';
    case 'elemental':
    case 'primal-storm':
      // Swirling elemental tempest
      return '<path class="le-glyph-fill" d="M0 -8.5 C5.2 -7 7.5 -2.2 5.4 2.2 C3.8 5.5 0.5 7.4 -3.2 7.2 C0.4 4.8 1.8 2.2 1.2 -0.8 C-1.4 -0.4 -3.8 1.2 -5.8 3.6 C-7.4 -0.4 -5.4 -6.8 0 -8.5 Z"/>' +
        '<circle class="le-glyph-core" r="2.2"/>';
    case 'cataclysm':
    case 'inferno':
      // Jagged magma fissure / flame burst
      return '<path class="le-glyph-fill" d="M0 -9.2 L3.4 -2.8 L7.8 -4.2 L4.6 2.2 L6.6 7.8 L0 4.8 L-6.6 7.8 L-4.6 2.2 L-7.8 -4.2 L-3.4 -2.8 Z"/>' +
        '<circle class="le-glyph-core" r="2.4"/>';
    case 'arcane-blast':
    case 'arcane':
      // Kirin Tor / arcane starburst
      return '<path class="le-glyph-fill" d="M0 -9.2 L2.4 -2.4 L9.2 0 L2.4 2.4 L0 9.2 L-2.4 2.4 L-9.2 0 L-2.4 -2.4 Z"/>' +
        '<circle class="le-glyph-core" r="2.5"/>';
    case 'iron-horde':
      // Spiked Iron Horde gear-crest
      return '<path class="le-glyph-fill" d="M-2.2 -8.4 H2.2 L3 -5.4 L6.4 -6.4 L8.4 -2.2 L5.4 -1.4 L5.4 1.4 L8.4 2.2 L6.4 6.4 L3 5.4 L2.2 8.4 H-2.2 L-3 5.4 L-6.4 6.4 L-8.4 2.2 L-5.4 1.4 L-5.4 -1.4 L-8.4 -2.2 L-6.4 -6.4 L-3 -5.4 Z"/>' +
        '<circle class="le-glyph-core" r="2.8"/>';
    case 'veil-rift':
    case 'void-rift':
    case 'void-storm':
    case 'void-ambush':
      // Fractured sky / Void vortex eye
      return '<path class="le-glyph-fill" d="M-8.5 0 Q0 -8.2 8.5 0 Q0 8.2 -8.5 0 Z"/>' +
        '<path class="le-glyph-core" d="M0 -4.8 L2.2 0 L0 4.8 L-2.2 0 Z"/>';
    case 'radiant':
    case 'beacon':
      // Radiant golden sun / Tyrhold beacon
      return '<path class="le-glyph-fill" d="M0 -9.5 L2 -3 L8.5 -3 L3.2 1 L5.2 7.8 L0 3.8 L-5.2 7.8 L-3.2 1 L-8.5 -3 L-2 -3 Z"/>' +
        '<circle class="le-glyph-core" r="2.4"/>';
    case 'swarm':
    case 'breach':
      // Qiraji scarab crest
      return '<path class="le-glyph-fill" d="M0 -8.4 L5.6 -3.8 L6.8 3.2 L0 8.4 L-6.8 3.2 L-5.6 -3.8 Z"/>' +
        '<path class="le-glyph-core" d="M0 -5.2 V5.4 M-3.8 -1 L3.8 -1" stroke="currentColor" stroke-width="1.3"/>';
    case 'blight':
      // Forsaken blight cloud
      return '<circle class="le-glyph-fill" cx="-2.8" cy="1.2" r="4"/>' +
        '<circle class="le-glyph-fill" cx="2.8" cy="1.2" r="4"/>' +
        '<circle class="le-glyph-fill" cx="0" cy="-2.6" r="4.2"/>' +
        '<circle class="le-glyph-core" r="2.1"/>';
    case 'battle':
    case 'march':
      // Crossed vanguard blades
      return '<path class="le-glyph-fill" d="M-6.8 -6.8 L-4 -6.8 L0 -2.4 L4 -6.8 L6.8 -6.8 L2.4 0 L6.8 6.8 L4 6.8 L0 2.4 L-4 6.8 L-6.8 6.8 L-2.4 0 Z"/>';
    default:
      // Rally / discovery diamond banner
      return '<path class="le-glyph-fill" d="M0 -7.5 L6.5 0 L0 7.5 L-6.5 0 Z"/>' +
        '<circle class="le-glyph-core" r="2.2"/>';
  }
}

function projectVisible(project, point, width, height, margin = 44) {
  const [x, y, depth] = project(point[0], point[1]);
  if (depth <= 0.14) return null;
  if (x < -margin || x > width + margin || y < -margin || y > height + margin) return null;
  return [x, y, depth];
}

function formatTagSvg(label, x, y, width) {
  if (!label || !String(label).trim()) return '';
  const text = escape(label);
  const approxW = Math.max(76, Math.min(280, Math.round(label.length * 5.8 + 18)));
  const half = approxW / 2;
  let dx = 0;
  if (x - half < 8) dx = 8 - (x - half);
  else if (x + half > width - 8) dx = (width - 8) - (x + half);
  const dy = y < 44 ? 22 : -22;
  return `<g class="le-tag" transform="translate(${dx.toFixed(1)},${dy.toFixed(1)})" aria-hidden="true">` +
    `<rect x="${(-half).toFixed(1)}" y="-9.5" width="${approxW}" height="19" rx="9.5"/>` +
    `<text y="3.5" text-anchor="middle">${text}</text>` +
    '</g>';
}

/**
 * Render the active Launch Event SVG map layer (explorable-zone territory highlights,
 * animated routes, monument flight trails, and pulsing thematic hotspot markers) on Azeroth.
 */
export function launchEventOverlay(state, project, width, height, nowMs = 0, coastClips = null) {
  const event = resolveStateLaunchEvent(state);
  if (!event || !state.catalog || !project) return '';
  if (state.layoutEditing || state.city || activeInstanceChart(state)) return '';

  const selectedRegion = state.catalog.regionById?.get(state.region);
  const currentWorld = selectedRegion?.world || 'azeroth';
  if (currentWorld !== 'azeroth') return '';
  if (selectedRegion?.diagram || selectedRegion?.standaloneChart) return '';

  const progress = state.launchEvent.progress ?? 0;
  const evaluated = evaluateLaunchEvent(event, state.catalog, progress, nowMs);

  // 0. Explorable-zone polygon boundaries clipped to real coastlines so players see exact affected zones
  const zoneTerritories = [];
  if (state.catalog.targets) {
    const seenZones = new Set();
    for (const zone of evaluated.zones) {
      if (!zone.zone || zone.intensity <= 0.04) continue;
      let targetZone = state.catalog.zoneById?.get(zone.zone) || null;
      if (!targetZone && ZONE_ALIASES[zone.zone]) {
        for (const alias of ZONE_ALIASES[zone.zone]) {
          const candidate = state.catalog.zoneById?.get(alias);
          if (candidate) {
            targetZone = candidate;
            break;
          }
        }
      }
      if (!targetZone || seenZones.has(targetZone.id)) continue;
      const regionTargets = state.catalog.targets.get(targetZone.region);
      const target = regionTargets?.find(t => t.zone?.id === targetZone.id);
      const paths = target?.paths?.length ? target.paths : target?.detailPaths;
      if (!paths?.length) continue;
      const d = targetPath(paths, project);
      if (!d) continue;
      seenZones.add(targetZone.id);
      const clip = coastClips?.get?.(targetZone.region);
      const clipAttr = clip ? ` clip-path="url(#${clip.id})"` : '';
      const color = escape(zone.color || event.accent);
      const kind = escape(zone.kind || 'fel');
      zoneTerritories.push(
        `<g class="le-zone-territory le-zone-territory--${kind}" data-zone="${escape(targetZone.id)}" style="--le-color:${color};opacity:${zone.intensity.toFixed(3)}" aria-hidden="true">` +
        `<path class="le-zone-fill" d="${d}"${clipAttr}/>` +
        `<path class="le-zone-border" d="${d}"${clipAttr}/>` +
        '</g>',
      );
    }
  }
  const territoryMarkup = zoneTerritories.join('');

  // 1. Monument flight trails
  const trailMarkup = evaluated.movingMonuments.map(mon => {
    if (!mon.trailPoints || mon.trailPoints.length < 2) return '';
    const d = visiblePath(subdividePath(mon.trailPoints), project);
    if (!d.includes('L')) return '';
    const color = escape(mon.trailColor || event.accent);
    return `<g class="le-monument-trail" data-monument="${escape(mon.id)}" style="--le-color:${color}">` +
      `<path class="le-trail-glow" d="${d}"/>` +
      `<path class="le-trail-core" d="${d}"/>` +
      '</g>';
  }).join('');

  // 2. Animated SVG route paths + tip markers
  const routeMarkup = evaluated.routes.map(route => {
    if (!route.points || route.points.length < 2) return '';
    const d = visiblePath(subdividePath(route.points), project);
    if (!d.includes('L')) return '';
    const color = escape(route.color || event.accent);
    const styleKind = escape(route.style || 'assault');
    let tipMarkup = '';
    if (route.tip && route.ratio > 0.01 && route.ratio < 0.995) {
      const tipProj = projectVisible(project, route.tip, width, height, 30);
      if (tipProj) {
        tipMarkup = `<g class="le-route-tip" transform="translate(${tipProj[0].toFixed(1)},${tipProj[1].toFixed(1)})" aria-hidden="true">` +
          '<circle class="le-tip-halo" r="9.5"/>' +
          '<circle class="le-tip-core" r="3.8"/>' +
          '</g>';
      }
    }
    return `<g class="le-route le-route--${styleKind}" data-route="${escape(route.id)}" style="--le-color:${color};opacity:${route.fade.toFixed(3)}">` +
      `<path class="le-route-glow" d="${d}"/>` +
      `<path class="le-route-stroke" d="${d}"/>` +
      `${tipMarkup}</g>`;
  }).join('');

  // 3. Refined thematic hotspot nodes (far-side culled at depth > 0.14; non-primary tags reveal cleanly on hover/focus)
  const hotspotMarkup = evaluated.zones.map(zone => {
    const proj = projectVisible(project, zone.point, width, height);
    if (!proj) return '';
    const [sx, sy] = proj;
    const kind = escape(zone.kind || 'rally');
    const color = escape(zone.color || event.accent);
    const label = zone.label || event.title;
    const pinnedTag = Boolean(zone.primary);
    const aria = escape(`${label} — ${event.title}`);
    return `<g class="map-target le-hotspot le-hotspot--${kind}${pinnedTag ? ' is-primary' : ''}" ` +
      `data-action="launch-hotspot" data-event="${escape(event.id)}" data-hotspot-idx="${zone.hotspotIndex}" ` +
      `data-region="${escape(zone.region || '')}" data-zone="${escape(zone.zone || '')}" ` +
      `data-showcase="${escape(zone.showcaseId || '')}" ` +
      `role="button" tabindex="0" aria-label="${aria}" ` +
      `transform="translate(${sx.toFixed(1)},${sy.toFixed(1)})" ` +
      `style="--le-color:${color};opacity:${zone.intensity.toFixed(3)}">` +
      `<title>${aria}</title>` +
      '<circle class="le-pulse-ring" r="11"/>' +
      '<circle class="le-pulse-ring le-pulse-ring--delay" r="11"/>' +
      '<circle class="le-hotspot-plate" r="6.8"/>' +
      `<g class="le-glyph" transform="scale(0.68)">${hotspotGlyphSvg(zone.kind)}</g>` +
      `${formatTagSvg(label, sx, sy, width)}` +
      '</g>';
  }).join('');

  return `<g class="launch-event-layer" data-event="${escape(event.id)}" style="--le-accent:${escape(event.accent)}">` +
    `${territoryMarkup}${trailMarkup}${routeMarkup}${hotspotMarkup}</g>`;
}

function prefersReducedMotion() {
  try {
    return Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

function defaultNow() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

/**
 * Create the interactive Launch Event Replay Bar controller.
 * Controls playback, scrubbing, phase stepping, Auto-Camera, quick 3D/Zone actions, and Escape-to-close.
 */
export function createLaunchEventController({
  container = null,
  onChange = null,
  onFocusCamera = null,
  onOpen3D = null,
  onNavigate = null,
  onShare = null,
  onClose = null,
  now = defaultNow,
  requestFrame = null,
  cancelFrame = null,
} = {}) {
  const raf = requestFrame || (cb => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(cb) : setTimeout(() => cb(now()), 16)));
  const caf = cancelFrame || (id => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id)));

  let event = null;
  let progress = 0;
  let playing = false;
  let autoCamera = true;
  let phaseIndex = 0;
  let lastFocusedPhaseIndex = -1;
  let frameId = null;
  let lastTickMs = 0;
  let destroyed = false;
  let shareTimer = null;
  let lastShareMessage = '';

  // Build DOM only if a container element is provided
  let barEl = null;
  let badgeEl = null;
  let yearEl = null;
  let titleEl = null;
  let subtitleEl = null;
  let phaseLabelEl = null;
  let captionEl = null;
  let actionsEl = null;
  let playBtn = null;
  let scrubberEl = null;
  let pctEl = null;
  let phasesEl = null;
  let shareBtn = null;
  let shareStatusEl = null;
  let cameraBtn = null;
  let closeBtn = null;

  function clearShareFeedback() {
    if (shareTimer) {
      clearTimeout(shareTimer);
      shareTimer = null;
    }
    shareBtn?.removeAttribute('data-copied');
    shareBtn?.removeAttribute('data-failed');
    if (shareStatusEl) shareStatusEl.textContent = '';
  }

  function reportShare(ok) {
    if (!shareBtn) return;
    clearShareFeedback();
    let message = ok ? 'Link copied' : 'Copy failed';
    if (message === lastShareMessage) message += '\u00A0';
    lastShareMessage = message;
    shareBtn.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (shareStatusEl) {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          if (shareStatusEl && !destroyed) shareStatusEl.textContent = message;
        });
      } else {
        shareStatusEl.textContent = message;
      }
    }
    shareTimer = setTimeout(() => {
      shareTimer = null;
      shareBtn?.removeAttribute('data-copied');
      shareBtn?.removeAttribute('data-failed');
      if (shareStatusEl) shareStatusEl.textContent = '';
    }, 2200);
  }

  function resolvePhaseForProgress(ev, t) {
    const phases = ev?.phases || [];
    if (!phases.length) return { phase: null, index: -1 };
    let idx = 0;
    for (let i = 0; i < phases.length; i++) {
      const ph = phases[i];
      if (t >= ph.tStart && (t < ph.tEnd || (i === phases.length - 1 && t <= ph.tEnd))) {
        idx = i;
        break;
      }
      if (t >= ph.tEnd) idx = i;
    }
    return { phase: phases[idx], index: idx };
  }

  function getState() {
    const { phase, index } = resolvePhaseForProgress(event, progress);
    return {
      active: Boolean(event),
      event,
      eventId: event?.id || null,
      progress,
      playing,
      autoCamera,
      phaseIndex: index,
      phase,
    };
  }

  function emitChange() {
    if (typeof onChange === 'function') {
      onChange(getState());
    }
  }

  function maybeFocusCamera(force = false) {
    if (!event || !autoCamera || typeof onFocusCamera !== 'function') return;
    const { phase, index } = resolvePhaseForProgress(event, progress);
    if (!force && index === lastFocusedPhaseIndex) return;
    lastFocusedPhaseIndex = index;
    if (phase?.cameraFocus) {
      onFocusCamera({
        event,
        phase,
        phaseIndex: index,
        focus: phase.cameraFocus,
      });
    }
  }

  function syncScrubberUi() {
    if (!scrubberEl || !event) return;
    const rawVal = String(Math.round(progress * 1000));
    scrubberEl.value = rawVal;
    // Sync CSS custom properties on every update for cross-browser filled track (WebKit + typed attr() fallback).
    scrubberEl.style.setProperty('--attr-min', scrubberEl.min || '0');
    scrubberEl.style.setProperty('--attr-max', scrubberEl.max || '1000');
    scrubberEl.style.setProperty('--control-value', rawVal);

    const { phase, index } = resolvePhaseForProgress(event, progress);
    const pct = Math.round(progress * 100);
    const total = event.phases?.length || 1;
    const valueText = phase
      ? `Phase ${index + 1} of ${total}: ${phase.title} (${pct}%)`
      : `${event.title} (${pct}%)`;
    scrubberEl.setAttribute('aria-valuetext', valueText);
    if (pctEl) pctEl.textContent = `${pct}%`;
  }

  function syncPlayButtonUi() {
    if (!playBtn) return;
    const label = playing ? 'Pause' : 'Play';
    playBtn.textContent = playing ? '❚❚ Pause' : '▶ Play';
    playBtn.setAttribute('aria-label', label);
    playBtn.setAttribute('title', label);
    // Per WCAG 2.2.2 & modern-web-guidance `motion`: when label switches between "Pause" and "Play", NEVER set aria-pressed.
    playBtn.removeAttribute('aria-pressed');
  }

  function syncQuickActions(phase) {
    if (!actionsEl || !event) return;
    const pills = [];
    if (phase?.featuredShowcase?.id) {
      pills.push(
        `<button type="button" class="le-action-pill le-action-pill--3d" data-le-action="inspect-3d" data-showcase="${escape(phase.featuredShowcase.id)}">` +
        `✦ ${escape(phase.featuredShowcase.label || 'Inspect 3D')}</button>`,
      );
    }
    if (phase?.jumpTarget) {
      const jt = phase.jumpTarget;
      pills.push(
        `<button type="button" class="le-action-pill" data-le-action="jump-zone" data-region="${escape(jt.region || '')}" data-zone="${escape(jt.zone || '')}">` +
        `⌖ Jump to ${escape(jt.label || jt.zone || jt.region || 'Zone')}</button>`,
      );
    }
    actionsEl.innerHTML = pills.join('');
    actionsEl.hidden = pills.length === 0;
  }

  function syncPhaseUi() {
    if (!barEl || !event) return;
    const { phase, index } = resolvePhaseForProgress(event, progress);
    phaseIndex = index;
    const total = event.phases?.length || 1;
    if (phaseLabelEl) {
      phaseLabelEl.textContent = phase ? `Phase ${index + 1} of ${total} · ${phase.title}` : '';
    }
    if (captionEl) {
      captionEl.textContent = phase?.caption || event.subtitle || '';
    }
    syncQuickActions(phase);

    if (phasesEl) {
      const buttons = phasesEl.querySelectorAll('.le-phase-btn');
      for (const btn of buttons) {
        const idx = Number(btn.getAttribute('data-phase-idx'));
        if (idx === index) {
          btn.setAttribute('aria-current', 'step');
          btn.classList.add('is-active');
        } else {
          btn.removeAttribute('aria-current');
          btn.classList.remove('is-active');
        }
      }
    }
  }

  function renderEventMeta() {
    if (!barEl) return;
    if (!event) {
      barEl.hidden = true;
      barEl.removeAttribute('data-event');
      return;
    }
    barEl.hidden = false;
    barEl.setAttribute('data-event', event.id);
    barEl.style.setProperty('--le-accent', event.accent || '#e7bd75');
    if (badgeEl) {
      badgeEl.textContent = `Patch ${event.patch}`;
      badgeEl.style.setProperty('--le-logo', `url("/src/patch-logo-${String(event.patch).replace(/\./g, '-')}.webp")`);
    }
    if (barEl && typeof Image === 'function') {
      const evId = event.id;
      const patchSrc = `/src/patch-logo-${String(event.patch).replace(/\./g, '-')}.webp`;
      const eraSrc = `/src/era-logo-${event.expansionId}.webp`;
      const apply = src => {
        if (barEl.getAttribute('data-event') !== evId) return;
        badgeEl?.style.setProperty('--le-logo', `url("${src}")`);
        barEl.setAttribute('data-has-logo', '');
      };
      barEl.removeAttribute('data-has-logo');
      const tryLoad = (src, onFail) => {
        const probe = new Image();
        probe.onload = () => apply(src);
        probe.onerror = onFail;
        probe.src = src;
      };
      tryLoad(patchSrc, () => tryLoad(eraSrc, () => {}));
    }
    if (yearEl) yearEl.textContent = String(event.year);
    if (titleEl) titleEl.textContent = event.title;
    if (subtitleEl) subtitleEl.textContent = event.subtitle;
    if (cameraBtn) cameraBtn.setAttribute('aria-pressed', String(autoCamera));

    if (phasesEl) {
      phasesEl.innerHTML = (event.phases || []).map((ph, idx) => (
        `<button type="button" class="le-phase-btn" data-phase-idx="${idx}">` +
        `<span class="le-phase-num">Phase ${idx + 1}</span>` +
        `<span class="le-phase-name">${escape(ph.title)}</span>` +
        '</button>'
      )).join('');
    }
    syncPhaseUi();
    syncScrubberUi();
    syncPlayButtonUi();
  }

  function stopLoop() {
    if (frameId !== null) {
      caf(frameId);
      frameId = null;
    }
  }

  function tick(ts) {
    if (destroyed || !playing || !event) {
      frameId = null;
      return;
    }
    const currentMs = typeof ts === 'number' && Number.isFinite(ts) ? ts : now();
    const dtSec = lastTickMs > 0 ? Math.min(0.25, Math.max(0, (currentMs - lastTickMs) / 1000)) : 0;
    lastTickMs = currentMs;

    const durationSec = Math.max(8, Number(event.durationSec) || 28);
    const nextProgress = clamp(progress + dtSec / durationSec, 0, 1);
    const prevPhase = phaseIndex;
    progress = nextProgress;

    const { index: nextPhaseIdx } = resolvePhaseForProgress(event, progress);
    if (nextPhaseIdx !== prevPhase) {
      syncPhaseUi();
      maybeFocusCamera(false);
    }
    syncScrubberUi();

    if (progress >= 1) {
      playing = false;
      syncPlayButtonUi();
      emitChange();
      frameId = null;
      return;
    }

    emitChange();
    frameId = raf(tick);
  }

  function play() {
    if (!event || destroyed) return;
    if (progress >= 1) progress = 0;
    if (playing) return;
    playing = true;
    lastTickMs = now();
    syncPlayButtonUi();
    emitChange();
    frameId = raf(tick);
  }

  function pause() {
    if (!playing) return;
    playing = false;
    stopLoop();
    syncPlayButtonUi();
    emitChange();
  }

  function setProgress(t, opts = {}) {
    if (!event) return;
    const prevPhase = phaseIndex;
    progress = clamp(t, 0, 1);
    const { index: nextPhaseIdx } = resolvePhaseForProgress(event, progress);
    if (nextPhaseIdx !== prevPhase) {
      syncPhaseUi();
      if (opts.focusCamera !== false) maybeFocusCamera(false);
    }
    syncScrubberUi();
    if (!opts.silent) emitChange();
  }

  function seekPhase(idx, opts = {}) {
    if (!event?.phases?.length) return;
    const clampedIdx = clamp(Math.floor(idx), 0, event.phases.length - 1);
    const targetPhase = event.phases[clampedIdx];
    const targetT = clampedIdx === 0
      ? targetPhase.tStart
      : Math.min(1, targetPhase.tStart + 0.004);
    progress = targetT;
    syncPhaseUi();
    syncScrubberUi();
    if (opts.focusCamera !== false) maybeFocusCamera(true);
    if (!opts.silent) emitChange();
  }

  function open(eventId, opts = {}) {
    const resolved = typeof eventId === 'string'
      ? (anyLaunchEventById(eventId) || launchEventForExpansion(eventId))
      : eventId;
    if (!resolved) return null;

    stopLoop();
    clearShareFeedback();
    event = resolved;
    progress = clamp(opts.progress ?? 0, 0, 1);
    if (typeof opts.autoCamera === 'boolean') autoCamera = opts.autoCamera;
    lastFocusedPhaseIndex = -1;
    playing = false;

    renderEventMeta();
    if (opts.focusCamera !== false) maybeFocusCamera(true);

    const shouldAutoplay = typeof opts.autoplay === 'boolean'
      ? opts.autoplay
      : !prefersReducedMotion();

    if (shouldAutoplay) {
      play();
    } else {
      syncPlayButtonUi();
      emitChange();
    }
    return getState();
  }

  function close(opts = {}) {
    if (!event) return;
    stopLoop();
    clearShareFeedback();
    const closedEvent = event;
    event = null;
    playing = false;
    progress = 0;
    phaseIndex = -1;
    lastFocusedPhaseIndex = -1;
    renderEventMeta();
    emitChange();
    if (!opts.silent && typeof onClose === 'function') {
      onClose(closedEvent);
    }
  }

  function isActive() {
    return Boolean(event);
  }

  const onKeyDown = e => {
    if (e.key === 'Escape' && event) {
      close();
    }
  };

  if (container && typeof container.ownerDocument?.createElement === 'function') {
    const doc = container.ownerDocument;
    barEl = doc.createElement('section');
    barEl.className = 'launch-event-bar';
    barEl.setAttribute('role', 'region');
    barEl.setAttribute('aria-label', 'Expansion Launch Event Replay');
    barEl.hidden = true;
    barEl.innerHTML = `
      <div class="le-bar-head">
        <div class="le-bar-title-group">
          <span class="le-patch-badge"></span>
          <span class="le-year-badge"></span>
          <div class="le-titles">
            <h2 class="le-title"></h2>
            <p class="le-subtitle"></p>
          </div>
        </div>
        <div class="le-head-controls">
          <span class="le-share-wrap">
            <button type="button" class="le-share-btn" title="Copy shareable link to this patch event">
              <span class="le-share-icon" aria-hidden="true"></span>
              <span>Share</span>
            </button>
            <span class="le-share-status" role="status"></span>
          </span>
          <button type="button" class="le-camera-btn" aria-pressed="true" title="Automatically pan the globe to follow each event phase">
            Auto-Camera
          </button>
          <button type="button" class="le-close-btn" aria-label="Close launch event replay" title="Close (Esc)">×</button>
        </div>
      </div>
      <div class="le-phase-summary">
        <div class="le-phase-copy">
          <strong class="le-phase-label"></strong>
          <p class="le-caption"></p>
        </div>
        <div class="le-quick-actions" hidden></div>
      </div>
      <div class="le-transport">
        <button type="button" class="le-play-btn" aria-label="Play">▶ Play</button>
        <label for="le-scrubber-input" class="le-sr-only">Event timeline progress</label>
        <input type="range" id="le-scrubber-input" class="le-scrubber" min="0" max="1000" step="1" value="0" aria-label="Event timeline progress" aria-valuetext="0%" />
        <span class="le-pct" aria-hidden="true">0%</span>
      </div>
      <div class="le-phases" role="group" aria-label="Event phases"></div>
    `;
    container.appendChild(barEl);

    badgeEl = barEl.querySelector('.le-patch-badge');
    yearEl = barEl.querySelector('.le-year-badge');
    titleEl = barEl.querySelector('.le-title');
    subtitleEl = barEl.querySelector('.le-subtitle');
    phaseLabelEl = barEl.querySelector('.le-phase-label');
    captionEl = barEl.querySelector('.le-caption');
    actionsEl = barEl.querySelector('.le-quick-actions');
    playBtn = barEl.querySelector('.le-play-btn');
    scrubberEl = barEl.querySelector('.le-scrubber');
    pctEl = barEl.querySelector('.le-pct');
    phasesEl = barEl.querySelector('.le-phases');
    shareBtn = barEl.querySelector('.le-share-btn');
    shareStatusEl = barEl.querySelector('.le-share-status');
    cameraBtn = barEl.querySelector('.le-camera-btn');
    closeBtn = barEl.querySelector('.le-close-btn');

    playBtn?.addEventListener('click', () => {
      if (playing) pause();
      else play();
    });

    scrubberEl?.addEventListener('input', () => {
      const next = clamp(Number(scrubberEl.value) / 1000, 0, 1);
      setProgress(next);
    });

    phasesEl?.addEventListener('click', e => {
      const btn = e.target?.closest?.('.le-phase-btn');
      if (!btn) return;
      seekPhase(Number(btn.getAttribute('data-phase-idx')));
    });

    actionsEl?.addEventListener('click', e => {
      const btn = e.target?.closest?.('[data-le-action]');
      if (!btn || !event) return;
      const action = btn.getAttribute('data-le-action');
      if (action === 'inspect-3d' && typeof onOpen3D === 'function') {
        onOpen3D(btn.getAttribute('data-showcase'), event);
      } else if (action === 'jump-zone' && typeof onNavigate === 'function') {
        onNavigate({
          region: btn.getAttribute('data-region') || null,
          zone: btn.getAttribute('data-zone') || null,
          event,
        });
      }
    });

    shareBtn?.addEventListener('click', async () => {
      if (!event) return;
      try {
        if (typeof onShare === 'function') {
          const ok = await onShare(event);
          reportShare(ok !== false);
          return;
        }
        const url = typeof location !== 'undefined' ? location.href : '';
        if (!url || !navigator?.clipboard?.writeText) {
          reportShare(false);
          return;
        }
        await navigator.clipboard.writeText(url);
        reportShare(true);
      } catch {
        reportShare(false);
      }
    });

    cameraBtn?.addEventListener('click', () => {
      autoCamera = !autoCamera;
      cameraBtn.setAttribute('aria-pressed', String(autoCamera));
      if (autoCamera) maybeFocusCamera(true);
      emitChange();
    });

    closeBtn?.addEventListener('click', () => close());

    doc.addEventListener?.('keydown', onKeyDown);
  }

  function destroy() {
    destroyed = true;
    stopLoop();
    clearShareFeedback();
    if (barEl) {
      barEl.ownerDocument?.removeEventListener?.('keydown', onKeyDown);
      barEl.remove?.();
      barEl = null;
    }
    event = null;
    playing = false;
  }

  return {
    open,
    close,
    setProgress,
    play,
    pause,
    seekPhase,
    getState,
    isActive,
    destroy,
  };
}
