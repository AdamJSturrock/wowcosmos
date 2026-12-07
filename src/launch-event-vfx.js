import { evaluateLaunchEvent, resolveEventLocation } from './launch-events.js';
import { chartPoint, localZoneChart, regionChart } from './map-projection.js';
import { textureBounds } from './sphere.js';

/**
 * Maximum simultaneous GPU-rendered invasion/corruption/scorch VFX sites on the Azeroth globe.
 * Matches the compile-time WebGL1 constant `MAX_LAUNCH_VFX` in `src/sphere-surface.js`.
 */
export const MAX_LAUNCH_VFX = 8;

/**
 * Procedural WebGL1 shader style IDs rendered directly onto the 3D Azeroth globe surface.
 * Each style has bespoke terrain charring/corruption, active spreading fronts, fissures/flames,
 * billowing volumetric smoke/miasma plumes with subsurface underglow, and drifting sparks/spores.
 */
export const VFX_STYLES = Object.freeze({
  FEL: 0,      // Burning Legion fel fire — charred obsidian-green crust, roaring emerald-lime flames, toxic smoke & fel sparks
  PLAGUE: 1,   // Scourge plague & Forsaken blight — blighted dead earth, necrotic green-teal fissures & swirling plague miasma
  MAGMA: 2,    // Cataclysm / Warlords / Teldrassil inferno — scorched ash crust, molten magma cracks, orange flames & pyrocumulus smoke
  ARCANE: 3,   // Theramore Mana Bomb — blinding violet-magenta shockwave ring, arcane ley-crater & crystalline shimmer
  VOID: 4,     // Midnight Voidstorm / Twilight — consuming cosmic indigo corruption, electric magenta-violet tendrils & shadow mist
  STORM: 5,    // Dragonflight Primal Storms — cyclonic swirling storm vortex, lightning-charged ridges & dark storm wall
  RADIANT: 6,  // The War Within Radiant Echoes & Classic AQ — warm golden crystalline pulses & desert/worldsoul heat veins
  FROST: 7,    // Shadowlands Shattered Sky / Icecrown — glacial cerulean veil-rift, frost fissures & cold domination mist
});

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

const WASH_RGB_BY_EVENT = {
  'launch-classic-aq': [0.95, 0.72, 0.28],
  'launch-burning-crusade': [0.22, 0.94, 0.42],
  'launch-wrath': [0.30, 0.88, 0.58],
  'launch-cataclysm': [1.00, 0.36, 0.10],
  'launch-mists': [0.74, 0.44, 1.00],
  'launch-warlords': [1.00, 0.28, 0.10],
  'launch-legion': [0.24, 1.00, 0.38],
  'launch-battle-for-azeroth': [0.98, 0.38, 0.14],
  'launch-shadowlands': [0.42, 0.82, 1.00],
  'launch-dragonflight': [0.95, 0.72, 0.28],
  'launch-the-war-within': [0.98, 0.80, 0.36],
  'launch-midnight': [0.68, 0.38, 1.00],
};

function clamp(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function hashSeed(text) {
  let h = 2166136261;
  const str = String(text || '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Map a launch event zone descriptor and event ID to one of the 8 AAA procedural VFX styles.
 */
export function styleForZoneKind(kind, eventId = '') {
  const k = String(kind || '').toLowerCase();
  const ev = String(eventId || '').toLowerCase();
  if (k === 'fel') return VFX_STYLES.FEL;
  if (k === 'plague' || k === 'scourge' || k === 'blight') return VFX_STYLES.PLAGUE;
  if (k === 'mana-bomb') return VFX_STYLES.ARCANE;
  if (k === 'void') return VFX_STYLES.VOID;
  if (k === 'echo') return VFX_STYLES.RADIANT;
  if (k === 'portal') {
    if (ev === 'launch-warlords') return VFX_STYLES.MAGMA;
    if (ev === 'launch-shadowlands') return VFX_STYLES.FROST;
    if (ev === 'launch-midnight') return VFX_STYLES.VOID;
    return VFX_STYLES.FEL;
  }
  if (k === 'elemental') {
    if (ev === 'launch-dragonflight') return VFX_STYLES.STORM;
    return VFX_STYLES.MAGMA;
  }
  if (k === 'battlefront') {
    if (ev === 'launch-classic-aq') return VFX_STYLES.RADIANT;
    if (ev === 'launch-shadowlands') return VFX_STYLES.FROST;
    if (ev === 'launch-legion' || ev === 'launch-burning-crusade') return VFX_STYLES.FEL;
    return VFX_STYLES.MAGMA;
  }
  if (ev === 'launch-legion' || ev === 'launch-burning-crusade') return VFX_STYLES.FEL;
  if (ev === 'launch-wrath') return VFX_STYLES.PLAGUE;
  if (ev === 'launch-midnight') return VFX_STYLES.VOID;
  if (ev === 'launch-dragonflight') return VFX_STYLES.STORM;
  if (ev === 'launch-the-war-within') return VFX_STYLES.RADIANT;
  if (ev === 'launch-shadowlands') return VFX_STYLES.FROST;
  return VFX_STYLES.MAGMA;
}

/**
 * Resolve a zone's actual UV footprint `[u, v, rx, ry]` on the Azeroth texture bounds so that
 * GPU scorch/fire/plague/void fronts spread cleanly across the real explorable zone geometry.
 */
export function resolveZoneVfxFootprint(catalog, zoneDesc, resolvedChartPoint) {
  const [left, top, spanW, spanH] = textureBounds;
  let zone = null;
  let region = null;
  if (catalog?.zoneById && catalog?.regionById && zoneDesc?.zone) {
    zone = catalog.zoneById.get(zoneDesc.zone) || null;
    if (!zone && ZONE_ALIASES[zoneDesc.zone]) {
      for (const alias of ZONE_ALIASES[zoneDesc.zone]) {
        const candidate = catalog.zoneById.get(alias);
        if (candidate) {
          zone = candidate;
          break;
        }
      }
    }
    if (zone) region = catalog.regionById.get(zone.region) || null;
  }

  let cx = resolvedChartPoint?.[0];
  let cy = resolvedChartPoint?.[1];
  let rx = 0.0145;
  let ry = 0.0205;

  if (zone && region && zone.bounds) {
    const frame = localZoneChart(region, zone);
    const uv = Array.isArray(zoneDesc.zoneUv) ? zoneDesc.zoneUv : [0.5, 0.5];
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) {
      [cx, cy] = chartPoint(frame, uv[0], uv[1]);
    }
    // Map radii cleanly to each explorable zone's core (proportional to Teldrassil's 0.33/0.43 ratio)
    // so adjacent zones never bleed together into an oversized muddy blob.
    rx = clamp((frame[2] * 0.36) / spanW, 0.0065, 0.022);
    ry = clamp((frame[3] * 0.42) / spanH, 0.0085, 0.029);
  } else if (region && catalog?.regionById) {
    const rect = regionChart(region);
    rx = clamp((rect[2] * 0.085) / spanW, 0.0075, 0.019);
    ry = clamp((rect[3] * 0.095) / spanH, 0.0095, 0.024);
  }

  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;

  const u = (cx - left) / spanW;
  const v = (cy - top) / spanH;
  return {
    u,
    v,
    rx,
    ry,
    resolvedZoneId: zone?.id || zoneDesc?.zone || null,
    resolvedRegionId: region?.id || zoneDesc?.region || null,
  };
}

/**
 * Compute up to `MAX_LAUNCH_VFX` active GPU surface VFX sites for a Launch Event at `progress ∈ [0, 1]`.
 * Includes:
 * - Zone-mapped invasion/corruption/fire/plague/void/storm footprints whose `spread` organically
 *   creeps outward from the epicentre as `progress` advances through each zone's window.
 * - Dynamic scorching wakes behind flying destructive monuments (e.g. Deathwing tearing across
 *   Eastern Kingdoms & Kalimdor in Cataclysm 4.0 leaves blazing magma-scarred earth behind him!).
 */
export function computeLaunchEventVfxSites(catalog, event, progress, nowMs = 0) {
  if (!catalog || !event) return [];
  const t = clamp(progress, 0, 1);
  const evalState = evaluateLaunchEvent(event, catalog, t, nowMs);
  const candidates = [];

  for (let i = 0; i < evalState.zones.length; i++) {
    const z = evalState.zones[i];
    if (!z.point || z.intensity <= 0.01) continue;
    const footprint = resolveZoneVfxFootprint(catalog, z, z.point);
    if (!footprint) continue;

    // Organic spread ramps quickly from the epicentre (0.22 -> 1.0) across the first 55% of the zone's active window
    // so viewers immediately see fire/fel/plague visibly erupting and creeping outward across the explorable terrain.
    const span = Math.max(0.05, (z.tEnd ?? 1) - (z.tStart ?? 0));
    const localT = clamp((t - (z.tStart ?? 0)) / span, 0, 1);
    const spreadRamp = clamp(localT / 0.52, 0, 1);
    const smoothSpread = spreadRamp * spreadRamp * (3 - 2 * spreadRamp);
    const style = styleForZoneKind(z.kind, event.id);

    // Special dramatic scaling for marquee cataclysmic moments (Mana Bomb shockwave, Teldrassil blaze, Dark Portal rift, Voidstorm).
    let radiusBoost = 1.0;
    if (z.kind === 'mana-bomb') radiusBoost = 1.38;
    else if (z.kind === 'void' && event.id === 'launch-midnight') radiusBoost = 1.26;
    else if (z.zone === 'teldrassil' && event.id === 'launch-battle-for-azeroth') radiusBoost = 1.32;
    else if (z.kind === 'portal') radiusBoost = 1.16;

    // Higher priority for newly erupting / peak zones so all marquee fronts get GPU slots when >8 overlap.
    const priority = z.intensity * (0.75 + 0.35 * (1 - localT * 0.4)) + (z.kind === 'mana-bomb' || z.kind === 'portal' ? 0.25 : 0);

    candidates.push({
      u: footprint.u,
      v: footprint.v,
      rx: footprint.rx * radiusBoost,
      ry: footprint.ry * radiusBoost,
      spread: 0.22 + 0.78 * smoothSpread,
      intensity: clamp(z.intensity, 0, 1),
      style,
      seed: hashSeed(`${event.id}:${z.zone || z.label}:${i}`),
      zoneId: footprint.resolvedZoneId,
      regionId: footprint.resolvedRegionId,
      kind: z.kind,
      label: z.label,
      priority,
    });
  }

  // Dynamic living scorch trail right behind Deathwing during Cataclysm's Shattering flight!
  for (let i = 0; i < evalState.movingMonuments.length; i++) {
    const mon = evalState.movingMonuments[i];
    if (!mon?.trailPoints?.length) continue;
    const isDeathwing = mon.id === 'deathwing-cataclysm' || mon.showcaseId === 'deathwing-cataclysm';
    const isNaxx = mon.id === 'naxxramas';
    const isDalaranTww = mon.id === 'dalaran' && event.id === 'launch-the-war-within';
    if (!isDeathwing && !isNaxx && !isDalaranTww) continue;

    const [left, top, spanW, spanH] = textureBounds;
    const trail = mon.trailPoints;
    if (isDeathwing) {
      // Interpolate at fixed distances along the wake so pockets glide through the
      // trail samples. The nearest pocket is hottest and the older smoke spreads out.
      const pocketDistances = [14, 28, 46];
      const headIndex = trail.length - 1;
      let walked = 0;
      let cursor = headIndex;
      for (let r = 0; r < pocketDistances.length; r++) {
        const distance = pocketDistances[r];
        let aheadPt;
        let behindPt;
        let length;
        while (cursor > 0) {
          aheadPt = cursor === headIndex ? mon.site : trail[cursor];
          behindPt = trail[cursor - 1];
          length = Math.hypot(aheadPt[0] - behindPt[0], aheadPt[1] - behindPt[1]);
          if (walked + length >= distance && length > 0) break;
          walked += length;
          cursor -= 1;
        }
        if (cursor === 0) break;
        const fraction = (distance - walked) / length;
        const x = aheadPt[0] + (behindPt[0] - aheadPt[0]) * fraction;
        const y = aheadPt[1] + (behindPt[1] - aheadPt[1]) * fraction;
        const rx = 0.0085 + r * 0.003;
        const ry = 0.0115 + r * 0.004;
        const du = (aheadPt[0] - behindPt[0]) / spanW;
        const dv = (aheadPt[1] - behindPt[1]) / spanH;
        // Wind blows opposite to travel; expressed in the shader's elliptical site space.
        const wx = -du / rx;
        const wy = -dv / ry;
        const wl = Math.hypot(wx, wy);
        candidates.push({
          u: (x - left) / spanW,
          v: (y - top) / spanH,
          rx,
          ry,
          spread: 0.48 + r * 0.26,
          intensity: 0.92 - r * 0.18,
          style: VFX_STYLES.MAGMA,
          seed: 0.17 + r * 0.29,
          wind: wl > 1e-6 ? [wx / wl, wy / wl] : null,
          zoneId: null,
          regionId: null,
          kind: 'deathwing-wake',
          label: 'Deathwing’s Scorched Wake',
          priority: 1.35 - r * 0.08,
        });
      }
    } else if (isNaxx && mon.site) {
      // Eerie necrotic shadow & frost-plague aura trailing beneath the moving Dread Citadel.
      candidates.push({
        u: (mon.site[0] - left) / spanW,
        v: (mon.site[1] - top) / spanH,
        rx: 0.014,
        ry: 0.0185,
        spread: 0.82,
        intensity: 0.88,
        style: VFX_STYLES.PLAGUE,
        seed: 0.63,
        zoneId: null,
        regionId: null,
        kind: 'necropolis-wake',
        label: 'Shadow of Naxxramas',
        priority: 1.25,
      });
    } else if (isDalaranTww && mon.site && t >= 0.82) {
      // Arcane-Void shatter flare as Xal'atath tears Dalaran apart above the Isle of Dorn.
      const burst = clamp((t - 0.82) / 0.14, 0, 1);
      candidates.push({
        u: (mon.site[0] - left) / spanW,
        v: (mon.site[1] - top) / spanH,
        rx: 0.018 * (0.7 + 0.5 * burst),
        ry: 0.024 * (0.7 + 0.5 * burst),
        spread: 0.35 + 0.65 * burst,
        intensity: 0.95,
        style: VFX_STYLES.VOID,
        seed: 0.88,
        zoneId: 'isle-of-dorn',
        regionId: 'khaz-algar',
        kind: 'dalaran-shatter',
        label: 'Shattering of Dalaran',
        priority: 1.4,
      });
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates.slice(0, MAX_LAUNCH_VFX);
}

/**
 * Pack evaluated VFX sites into flat WebGL1-ready Float32Array uniform buffers.
 */
export function packLaunchEventVfxUniforms(sites, timeSec = 0, event = null) {
  const pos = new Float32Array(MAX_LAUNCH_VFX * 4);
  const meta = new Float32Array(MAX_LAUNCH_VFX * 4);
  const wind = new Float32Array(MAX_LAUNCH_VFX * 2);
  const count = Math.min(MAX_LAUNCH_VFX, Array.isArray(sites) ? sites.length : 0);

  for (let i = 0; i < count; i++) {
    const s = sites[i];
    const o = i * 4;
    pos[o] = s.u;
    pos[o + 1] = s.v;
    pos[o + 2] = Math.max(0.002, s.rx);
    pos[o + 3] = Math.max(0.002, s.ry);
    meta[o] = clamp(s.spread, 0.05, 1);
    meta[o + 1] = clamp(s.intensity, 0, 1);
    meta[o + 2] = clamp(Math.round(s.style ?? 0), 0, 7);
    meta[o + 3] = clamp(s.seed ?? 0.5, 0, 1);
    if (Array.isArray(s.wind)) {
      wind[i * 2] = s.wind[0];
      wind[i * 2 + 1] = s.wind[1];
    }
  }

  const wash = (event?.id && WASH_RGB_BY_EVENT[event.id]) || [0.95, 0.72, 0.32];
  const global = new Float32Array([
    Number.isFinite(timeSec) ? timeSec : 0,
    count,
    count > 0 ? 1 : 0,
  ]);
  const washColor = new Float32Array(wash);

  return { count, pos, meta, wind, global, washColor };
}

/**
 * Convenience helper for `globe.js`: resolve GPU VFX payload directly from Atlas `state`.
 */
export function activeLaunchEventVfx(state, nowMs = 0) {
  const ev = state?.launchEvent?.event;
  if (!ev || !state?.catalog) return null;
  const progress = clamp(state.launchEvent.progress ?? 0, 0, 1);
  const sites = computeLaunchEventVfxSites(state.catalog, ev, progress, nowMs);
  if (!sites.length) return null;
  const timeSec = (Number.isFinite(nowMs) ? (nowMs % 3600000) / 1000 : 0);
  return {
    sites,
    ...packLaunchEventVfxUniforms(sites, timeSec, ev),
  };
}
