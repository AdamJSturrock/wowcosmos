// Live Browser 3D World of Warcraft CASC Streaming Explorer (Street View + Noclip Engine).
// Streams authentic Blizzard CASC WDT/ADT/WMO/M2/BLP2 assets via `/api/casc/:fid`:
//   - Immediate 5x5 terrain horizon (2,666 x 2,666 yards: inner 3x3 full 129x129 GPU multi-layer
//     MCAL splat terrain + water, outer 5x5 33x33 distant mountain ring with WDT mapTextures)
//   - Seamless LOD upgrade/downgrade as you walk or fly across tile boundaries
//   - Distance-prioritized streaming with retry/backoff so nearby textures, buildings, and trees
//     never starve behind distant cities
//   - Dynamic proximity streaming of WMOs (up to 950 yd, with interior & progressive group loading
//     as you walk closer) and M2 doodads/trees (up to 460 yd, shared GPU geometry/material pools)
//   - Google Street View click-to-walk ground disc, WASD floor-clamped walking, & Free Fly (Noclip)

import * as CascParser from './streetview-casc-parser.js';
import * as WorldCoords from './streetview-world-coords.js';
import { createWowSkyboxController } from './streetview-skybox.js';
import { computeRavensViewTarget } from './streetview-instances.js';

const {
  ATMOSPHERE_PRESETS,
  CASC_WORLD_REGIONS,
  inferAtmosphereForPoint,
} = WorldCoords;

const VALID_TIME_MODES = new Set(['day', 'sunset', 'night', 'dawn']);
const VALID_WEATHER_MODES = new Set(['auto', 'clear', 'snow', 'rain', 'embers', 'arcane']);
const WEATHER_MODE_CODES = { clear: 0, snow: 1, rain: 2, embers: 3, arcane: 4 };

function resolveBiomeWeather(atmoKey, zoneId = '') {
  if (typeof WorldCoords.inferWeatherForBiome === 'function') {
    const resolved = WorldCoords.inferWeatherForBiome(atmoKey, zoneId);
    if (resolved && VALID_WEATHER_MODES.has(resolved) && resolved !== 'auto') {
      return resolved;
    }
  }
  const key = String(atmoKey || '').toLowerCase();
  const z = String(zoneId || '').toLowerCase();
  if (
    key === 'northrend'
    || key === 'icecrown'
    || key === 'winter'
    || z.includes('dun-morogh')
    || z.includes('winterspring')
    || z.includes('storm-peaks')
    || z.includes('icecrown')
    || z.includes('frostfire')
    || z.includes('azure-span')
  ) {
    return 'snow';
  }
  if (
    key === 'volcanic'
    || key === 'fel'
    || z.includes('burning-steppes')
    || z.includes('searing-gorge')
    || z.includes('blackrock')
    || z.includes('hellfire')
    || z.includes('molten')
  ) {
    return 'embers';
  }
  if (
    key === 'suramar'
    || key === 'void'
    || key === 'outland'
    || z.includes('dalaran')
    || z.includes('suramar')
    || z.includes('netherstorm')
    || z.includes('ardenweald')
    || z.includes('karesh')
    || z.includes('voidstorm')
  ) {
    return 'arcane';
  }
  if (
    key === 'maritime'
    || key === 'tirisfal'
    || key === 'tropical'
    || z.includes('stranglethorn')
    || z.includes('feralas')
    || z.includes('swamp')
    || z.includes('marsh')
    || z.includes('drustvar')
    || z.includes('stormsong')
    || z.includes('zangarmarsh')
  ) {
    return 'rain';
  }
  return 'clear';
}

function resolveTimeOfDayAtmosphere(baseAtmo, timeOfDay = 'day') {
  const base = baseAtmo || ATMOSPHERE_PRESETS.elwynn;
  const mode = VALID_TIME_MODES.has(timeOfDay) ? timeOfDay : 'day';
  if (typeof WorldCoords.applyTimeOfDayToAtmosphere === 'function') {
    const res = WorldCoords.applyTimeOfDayToAtmosphere(base, mode);
    if (res) return res;
  }
  if (mode === 'day') return { ...base };
  if (mode === 'sunset') {
    return {
      ...base,
      skyZenith: '#28234a',
      skyMid: '#a84a3c',
      skyHorizon: '#f5a65b',
      fogColor: '#d98a5f',
      sunDir: [0.82, 0.16, -0.55],
      sunColor: '#ffad5e',
      ambientSky: '#c77a6e',
      ambientGround: '#4a3228',
      cloudTint: '#ffbe82',
      cloudDensity: Math.min(0.75, (base.cloudDensity ?? 0.42) + 0.08),
      stars: 0.15,
    };
  }
  if (mode === 'night') {
    return {
      ...base,
      skyZenith: '#070b1a',
      skyMid: '#12203d',
      skyHorizon: '#1f3354',
      fogColor: '#16243d',
      sunDir: [-0.45, 0.58, -0.68],
      sunColor: '#b8d4ff',
      ambientSky: '#2f4978',
      ambientGround: '#1a2433',
      waterDeep: '#071424',
      waterShallow: '#14314f',
      cloudTint: '#364d75',
      cloudDensity: Math.max(0.18, (base.cloudDensity ?? 0.42) * 0.72),
      stars: 1.0,
    };
  }
  // dawn
  return {
    ...base,
    skyZenith: '#222b59',
    skyMid: '#7c5d8a',
    skyHorizon: '#f2b89b',
    fogColor: '#d4a69c',
    sunDir: [-0.80, 0.18, -0.57],
    sunColor: '#ffd1a6',
    ambientSky: '#9f8eb8',
    ambientGround: '#473a3b',
    cloudTint: '#ffcfb8',
    cloudDensity: base.cloudDensity ?? 0.42,
    stars: 0.2,
  };
}

function toThreeColor(THREE, val, fallback = '#ffffff') {
  if (val && val.isColor) return val.clone();
  return new THREE.Color(val || fallback);
}

function setUniformColor(uniform, val) {
  if (!uniform?.value || val == null) return;
  if (val.isColor) uniform.value.copy(val);
  else uniform.value.set(val);
}

// Subtle ambient & interior bounce floors for dark/moody biomes so shadowed stone walls
// and dungeon/cavern interiors keep their dark atmosphere while remaining clearly textured.
const DARK_BIOME_AMBIENT_FLOORS = {
  fel:        { sky: '#6ea35c', ground: '#3e5237', interior: '#5c7550' },
  shadowmoon: { sky: '#6ea35c', ground: '#3e5237', interior: '#5c7550' },
  volcanic:   { sky: '#bf724e', ground: '#59362c', interior: '#91513a' },
  tirisfal:   { sky: '#7c9690', ground: '#4a5951', interior: '#6c7a6e' },
  duskwood:   { sky: '#6a879e', ground: '#3e4d4c', interior: '#7d6856' },
  void:       { sky: '#835ac2', ground: '#422e5c', interior: '#694796' },
};

const darkBiomeFloorColorCache = new Map();
function getDarkBiomeFloorThree(THREE, key) {
  const spec = DARK_BIOME_AMBIENT_FLOORS[key];
  if (!spec || !THREE) return null;
  let cached = darkBiomeFloorColorCache.get(key);
  if (!cached) {
    cached = {
      sky: new THREE.Color(spec.sky),
      ground: new THREE.Color(spec.ground),
      interior: new THREE.Color(spec.interior),
    };
    darkBiomeFloorColorCache.set(key, cached);
  }
  return cached;
}

function applyDarkBiomeAmbientFloor(THREE, uniforms, biomeKey, nightFactor = 0) {
  if (!uniforms || !biomeKey) return;
  const floor = getDarkBiomeFloorThree(THREE, String(biomeKey).toLowerCase());
  if (!floor) return;
  const nf = Number.isFinite(nightFactor) ? clamp(nightFactor, 0, 1) : 0;
  const scale = 1.0 - nf * 0.25;
  if (uniforms.uAmbientSky?.value) {
    const c = uniforms.uAmbientSky.value;
    c.r = Math.max(c.r, floor.sky.r * scale);
    c.g = Math.max(c.g, floor.sky.g * scale);
    c.b = Math.max(c.b, floor.sky.b * scale);
  }
  if (uniforms.uAmbientGround?.value) {
    const c = uniforms.uAmbientGround.value;
    c.r = Math.max(c.r, floor.ground.r * scale);
    c.g = Math.max(c.g, floor.ground.g * scale);
    c.b = Math.max(c.b, floor.ground.b * scale);
  }
  if (uniforms.uInteriorAmbient?.value) {
    const c = uniforms.uInteriorAmbient.value;
    c.r = Math.max(c.r, floor.interior.r);
    c.g = Math.max(c.g, floor.interior.g);
    c.b = Math.max(c.b, floor.interior.b);
  }
}

function toLerpAtmo(THREE, src) {
  const s = src || ATMOSPHERE_PRESETS.elwynn;
  const sd = s.sunDir || [0.5, 0.45, -0.7];
  const len = Math.hypot(sd[0], sd[1], sd[2]) || 1;
  return {
    skyZenith: toThreeColor(THREE, s.skyZenith, '#1a4f9c'),
    skyMid: toThreeColor(THREE, s.skyMid, '#4f91d8'),
    skyHorizon: toThreeColor(THREE, s.skyHorizon, '#d8e9df'),
    fogColor: toThreeColor(THREE, s.fogColor, '#b9d4cd'),
    fogDensity: Number.isFinite(s.fogDensity) ? s.fogDensity : 0.0008,
    sunDir: [sd[0] / len, sd[1] / len, sd[2] / len],
    sunColor: toThreeColor(THREE, s.sunColor, '#fff2cc'),
    ambientSky: toThreeColor(THREE, s.ambientSky, '#7ab4f0'),
    ambientGround: toThreeColor(THREE, s.ambientGround, '#4a5c35'),
    waterDeep: toThreeColor(THREE, s.waterDeep, '#0d364d'),
    waterShallow: toThreeColor(THREE, s.waterShallow, '#287d91'),
    cloudTint: toThreeColor(THREE, s.cloudTint, '#fffcf2'),
    cloudDensity: Number.isFinite(s.cloudDensity) ? s.cloudDensity : 0.42,
    stars: Number.isFinite(s.stars) ? s.stars : 0.0,
  };
}

function cloneLerpAtmo(a) {
  return {
    skyZenith: a.skyZenith.clone(),
    skyMid: a.skyMid.clone(),
    skyHorizon: a.skyHorizon.clone(),
    fogColor: a.fogColor.clone(),
    fogDensity: a.fogDensity,
    sunDir: [a.sunDir[0], a.sunDir[1], a.sunDir[2]],
    sunColor: a.sunColor.clone(),
    ambientSky: a.ambientSky.clone(),
    ambientGround: a.ambientGround.clone(),
    waterDeep: a.waterDeep.clone(),
    waterShallow: a.waterShallow.clone(),
    cloudTint: a.cloudTint.clone(),
    cloudDensity: a.cloudDensity,
    stars: a.stars,
  };
}

function lerpAtmoInto(out, from, to, t) {
  out.skyZenith.lerpColors(from.skyZenith, to.skyZenith, t);
  out.skyMid.lerpColors(from.skyMid, to.skyMid, t);
  out.skyHorizon.lerpColors(from.skyHorizon, to.skyHorizon, t);
  out.fogColor.lerpColors(from.fogColor, to.fogColor, t);
  out.sunColor.lerpColors(from.sunColor, to.sunColor, t);
  out.ambientSky.lerpColors(from.ambientSky, to.ambientSky, t);
  out.ambientGround.lerpColors(from.ambientGround, to.ambientGround, t);
  out.waterDeep.lerpColors(from.waterDeep, to.waterDeep, t);
  out.waterShallow.lerpColors(from.waterShallow, to.waterShallow, t);
  out.cloudTint.lerpColors(from.cloudTint, to.cloudTint, t);

  const sx = from.sunDir[0] + (to.sunDir[0] - from.sunDir[0]) * t;
  const sy = from.sunDir[1] + (to.sunDir[1] - from.sunDir[1]) * t;
  const sz = from.sunDir[2] + (to.sunDir[2] - from.sunDir[2]) * t;
  const slen = Math.hypot(sx, sy, sz) || 1;
  out.sunDir[0] = sx / slen;
  out.sunDir[1] = sy / slen;
  out.sunDir[2] = sz / slen;

  out.fogDensity = from.fogDensity + (to.fogDensity - from.fogDensity) * t;
  out.cloudDensity = from.cloudDensity + (to.cloudDensity - from.cloudDensity) * t;
  out.stars = from.stars + (to.stars - from.stars) * t;
}

const {
  TILE_SIZE,
  worldToTile,
  tileToWorld,
  parseWDT,
  parseADTRoot,
  sampleTileHeight,
  parseADTTex0,
  buildTileAlphaSplatRGBA,
  parseADTObj0,
  parseWMORoot,
  parseWMOGroup,
  parseM2Header,
  buildStaticM2Submeshes,
  decodeBLP2,
  extractBLP2Compressed,
} = CascParser;

function classifyLiquidKind(liquidType) {
  if (typeof CascParser.classifyLiquidType === 'function') {
    return CascParser.classifyLiquidType(liquidType);
  }
  const t = Number(liquidType) || 0;
  if (t === 3 || t === 7 || t === 11 || t === 15 || t === 19) return 'magma';
  if (t === 4 || t === 8 || t === 12 || t === 20) return 'slime';
  if (t === 2 || t === 6 || t === 10 || t === 14) return 'ocean';
  return 'water';
}

const DEG2RAD = Math.PI / 180;
const DEFAULT_EYE_HEIGHT = 5.4;
const WALK_SPEED = 18;
const SPRINT_SPEED = 46;
const FLY_SPEED = 42;
const FLY_BOOST_SPEED = 110;

// Streaming distances (WoW yards)
const WMO_VIEW_DIST = 1380;
const WMO_GROUP_DIST = 960;
const WMO_INTERIOR_DIST = 260;
const WMO_DOODAD_DIST = 240;
const DOODAD_VIEW_DIST = 520;
const MAX_ACTIVE_WMOS = 52;
const MAX_ACTIVE_DOODADS = 3200;
const MAX_LOCAL_LIGHTS = 8;
const FOG_START = 220.0;
const FOG_END = 1650.0;

let threePromise = null;
function loadThree() {
  if (!threePromise) {
    threePromise = import('./vendor/space-3d-engine.min.js');
  }
  return threePromise;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function wrapDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function pointToAabbDist2D(px, py, bw) {
  if (!bw) return 99999;
  const dx = px < bw.minX ? (bw.minX - px) : (px > bw.maxX ? (px - bw.maxX) : 0);
  const dy = py < bw.minY ? (bw.minY - py) : (py > bw.maxY ? (py - bw.maxY) : 0);
  return Math.hypot(dx, dy);
}

/**
 * Dynamic work-stealing async pool: never stalls fast/cached items behind one slow fetch.
 */
async function runAsyncPool(items, concurrency, worker, signal) {
  if (!items.length) return;
  let cursor = 0;
  const count = Math.min(concurrency, items.length);
  const runners = [];
  for (let i = 0; i < count; i++) {
    runners.push((async () => {
      while (cursor < items.length) {
        if (signal?.aborted) return;
        const idx = cursor++;
        await worker(items[idx], idx);
      }
    })());
  }
  await Promise.all(runners);
}

// ---------------------------------------------------------------------------
// Concurrency-Limited CASC Fetcher with Distance Priority & Retry/Backoff
// ---------------------------------------------------------------------------

const CASC_BROWSER_CACHE_NAME = 'wowcosmos-casc-v1';

class CascFetcher {
  constructor({ apiBase = '/api/casc', maxConcurrent = 18, fileProvider = null } = {}) {
    this.apiBase = apiBase;
    this._baseMaxConcurrent = maxConcurrent;
    this.fileProvider = typeof fileProvider === 'function' ? fileProvider : null;
    this.maxConcurrent = this.fileProvider ? Math.max(maxConcurrent, 24) : maxConcurrent;
    this.active = 0;
    this.queue = [];
    this.inflight = new Map();
    this.bytesCache = new Map();
    this.bytesCacheBytes = 0;
    this.maxBytesCacheSize = 48 * 1024 * 1024; // Strict 48 MB LRU byte budget
    this.missingFids = new Set(); // Only true 404s / provider misses, never transient errors
    this.maxBytesEntries = 420;
    this.consecutive429s = 0;
    this.rateLimitedUntil = 0;
    this._browserCachePromise = null;
  }

  get inFlight() {
    return this.active;
  }

  setFileProvider(fn) {
    const next = typeof fn === 'function' ? fn : null;
    if (next === this.fileProvider) return;
    this.fileProvider = next;
    this.maxConcurrent = next ? Math.max(this._baseMaxConcurrent, 24) : this._baseMaxConcurrent;
    this.missingFids.clear();
    this.bytesCache.clear();
    this.bytesCacheBytes = 0;
    this.consecutive429s = 0;
    this.rateLimitedUntil = 0;
  }

  _getBrowserCache() {
    if (this._browserCachePromise !== null) return this._browserCachePromise;
    if (typeof caches === 'undefined' || typeof caches.open !== 'function') {
      this._browserCachePromise = Promise.resolve(null);
      return this._browserCachePromise;
    }
    this._browserCachePromise = caches.open(CASC_BROWSER_CACHE_NAME).catch(() => null);
    return this._browserCachePromise;
  }

  async fetch(fid, { priority = 5, signal = null, cacheBytes = false } = {}) {
    if (!fid || fid <= 0 || this.missingFids.has(fid)) return null;
    if (signal?.aborted) return null;
    if (this.bytesCache.has(fid)) {
      const cached = this.bytesCache.get(fid);
      this.bytesCache.delete(fid);
      this.bytesCache.set(fid, cached);
      return cached;
    }

    let entry = this.inflight.get(fid);
    let isNew = false;
    if (entry && !entry.done && !entry.controller.signal.aborted) {
      if (priority < entry.priority) {
        entry.priority = priority;
      }
      if (cacheBytes) {
        entry.cacheBytes = true;
      }
    } else {
      entry = {
        fid,
        priority,
        cacheBytes: Boolean(cacheBytes),
        controller: new AbortController(),
        waiters: new Set(),
        done: false,
      };
      this.inflight.set(fid, entry);
      this.queue.push(entry);
      isNew = true;
    }

    const waiterPromise = new Promise((resolve) => {
      const waiter = {
        signal,
        onAbort: null,
        settled: false,
        settle: null,
      };
      const settle = (val) => {
        if (waiter.settled) return;
        waiter.settled = true;
        if (signal && waiter.onAbort) {
          signal.removeEventListener('abort', waiter.onAbort);
        }
        entry.waiters.delete(waiter);
        resolve(val);
      };
      waiter.settle = settle;

      if (signal) {
        waiter.onAbort = () => {
          settle(null);
          // Only abort the shared HTTP fetch if ALL waiters have aborted/left!
          if (!entry.done && entry.waiters.size === 0) {
            entry.controller.abort();
            if (this.inflight.get(fid) === entry) {
              this.inflight.delete(fid);
            }
          }
        };
        if (signal.aborted) {
          settle(null);
          if (!entry.done && entry.waiters.size === 0) {
            entry.controller.abort();
            if (this.inflight.get(fid) === entry) {
              this.inflight.delete(fid);
            }
          }
          return;
        }
        signal.addEventListener('abort', waiter.onAbort, { once: true });
      }
      entry.waiters.add(waiter);
    });

    if (isNew) {
      this._pump();
    }
    return waiterPromise;
  }

  _finishEntry(entry, result) {
    if (entry.done) return;
    entry.done = true;
    if (this.inflight.get(entry.fid) === entry) {
      this.inflight.delete(entry.fid);
    }
    if (entry.cacheBytes && result && result.byteLength <= this.maxBytesCacheSize) {
      if (this.bytesCache.has(entry.fid)) {
        const prev = this.bytesCache.get(entry.fid);
        this.bytesCacheBytes = Math.max(0, this.bytesCacheBytes - (prev?.byteLength || 0));
        this.bytesCache.delete(entry.fid);
      }
      while (
        this.bytesCache.size > 0
        && (this.bytesCache.size >= this.maxBytesEntries || this.bytesCacheBytes + result.byteLength > this.maxBytesCacheSize)
      ) {
        const oldestKey = this.bytesCache.keys().next().value;
        const oldestVal = this.bytesCache.get(oldestKey);
        this.bytesCache.delete(oldestKey);
        this.bytesCacheBytes = Math.max(0, this.bytesCacheBytes - (oldestVal?.byteLength || 0));
      }
      this.bytesCache.set(entry.fid, result);
      this.bytesCacheBytes += result.byteLength;
    }
    for (const w of [...entry.waiters]) {
      w.settle(result);
    }
  }

  _pump() {
    while (this.active < this.maxConcurrent && this.queue.length > 0) {
      // Pick highest priority (lowest numeric priority value)
      let bestIdx = 0;
      let bestPrio = this.queue[0].priority;
      for (let i = 1; i < this.queue.length; i++) {
        if (this.queue[i].priority < bestPrio) {
          bestPrio = this.queue[i].priority;
          bestIdx = i;
        }
      }
      const entry = this.queue.splice(bestIdx, 1)[0];
      if (entry.controller.signal.aborted || entry.waiters.size === 0) {
        this._finishEntry(entry, null);
        continue;
      }
      this.active++;
      this._runTask(entry).finally(() => {
        this.active--;
        this._pump();
      });
    }
  }

  async _runTask(entry) {
    const provider = this.fileProvider;
    if (provider) {
      if (entry.controller.signal.aborted || entry.waiters.size === 0) {
        this._finishEntry(entry, null);
        return;
      }
      try {
        const raw = await provider(entry.fid);
        if (entry.controller.signal.aborted || entry.waiters.size === 0) {
          this._finishEntry(entry, null);
          return;
        }
        if (raw && raw.byteLength > 0) {
          const buf = raw instanceof Uint8Array
            ? raw
            : (raw instanceof ArrayBuffer ? new Uint8Array(raw) : new Uint8Array(raw.buffer, raw.byteOffset || 0, raw.byteLength));
          this._finishEntry(entry, buf);
          return;
        }
        this.missingFids.add(entry.fid);
        this._finishEntry(entry, null);
        return;
      } catch {
        this._finishEntry(entry, null);
        return;
      }
    }

    const reqUrl = `${this.apiBase}/${entry.fid}`;
    const browserCache = await this._getBrowserCache();
    if (browserCache) {
      try {
        const hit = await browserCache.match(reqUrl);
        if (hit && hit.ok) {
          const buf = new Uint8Array(await hit.arrayBuffer());
          if (buf.byteLength > 0) {
            this._finishEntry(entry, buf);
            return;
          }
        }
      } catch {
        // Fall through to network fetch
      }
    }

    // Gentle pacing for very low-priority background streaming during upstream 429 bursts
    // without ever dropping requests before fetch() (so edge/local cache hits always succeed).
    if (entry.priority > 1.85 && this.rateLimitedUntil > Date.now()) {
      const waitMs = Math.min(1400, this.rateLimitedUntil - Date.now());
      if (waitMs > 0) {
        await new Promise(r => setTimeout(r, waitMs));
      }
      if (entry.controller.signal.aborted || entry.waiters.size === 0) {
        this._finishEntry(entry, null);
        return;
      }
    }

    const isHighPriorityFetch = entry.priority <= 1.55;
    const maxAttempts = isHighPriorityFetch ? 6 : 4;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (entry.controller.signal.aborted || entry.waiters.size === 0) {
        this._finishEntry(entry, null);
        return;
      }
      try {
        const res = await fetch(reqUrl, {
          signal: entry.controller.signal,
        });
        if (res.ok) {
          this.consecutive429s = 0;
          const buf = new Uint8Array(await res.arrayBuffer());
          if (buf.byteLength > 0) {
            if (browserCache) {
              browserCache.put(reqUrl, new Response(buf, {
                status: 200,
                headers: {
                  'Content-Type': 'application/octet-stream',
                  'Cache-Control': 'public, max-age=2592000, immutable',
                },
              })).catch(() => {});
            }
            this._finishEntry(entry, buf);
            return;
          }
          this._finishEntry(entry, null);
          return;
        }
        if (res.status === 404) {
          this.missingFids.add(entry.fid);
          this._finishEntry(entry, null);
          return;
        }
        if (res.status === 429) {
          this.consecutive429s++;
          const retryAfterRaw = res.headers?.get?.('Retry-After');
          let retryAfterMs = 0;
          if (retryAfterRaw != null && /^\d+(\.\d+)?$/.test(String(retryAfterRaw).trim())) {
            retryAfterMs = Math.round(Number(retryAfterRaw) * 1000);
          }
          if (this.consecutive429s >= 4) {
            this.rateLimitedUntil = Math.max(this.rateLimitedUntil, Date.now() + Math.min(4500, Math.max(1800, retryAfterMs || 3000)));
            this.consecutive429s = 0;
          }
          // Retry HTTP 429 across ALL asset classes (terrain, WMO roots/groups, WMO/M2 BLPs, M2s)
          // with Retry-After / jittered exponential backoff so rooms, ceilings & wall textures never drop!
          if (attempt < maxAttempts - 1) {
            const backoffMs = retryAfterMs > 0
              ? Math.min(4500, Math.max(450, retryAfterMs))
              : Math.min(4200, (isHighPriorityFetch ? 460 : 680) * Math.pow(1.75, attempt));
            await new Promise(r => setTimeout(r, backoffMs + Math.random() * 280));
            continue;
          }
          this._finishEntry(entry, null);
          return;
        }
        // Retry transient 5xx with exponential jittered backoff
        if (attempt < maxAttempts - 1) {
          const baseMs = 260 * Math.pow(2, Math.min(attempt, 3));
          await new Promise(r => setTimeout(r, baseMs + Math.random() * 180));
          continue;
        }
      } catch {
        if (entry.controller.signal.aborted || entry.waiters.size === 0) {
          this._finishEntry(entry, null);
          return;
        }
        if (attempt < maxAttempts - 1) {
          const baseMs = 260 * Math.pow(2, Math.min(attempt, 3));
          await new Promise(r => setTimeout(r, baseMs + Math.random() * 180));
          continue;
        }
      }
    }
    this._finishEntry(entry, null);
  }
}

/**
 * Lightweight 6-plane Gribb-Hartmann camera frustum (works identically whether or not
 * THREE.Frustum is exported by the tree-shaken Three.js vendor bundle).
 */
class CameraFrustum {
  constructor() {
    // 6 planes * 4 floats (nx, ny, nz, d)
    this.planes = new Float32Array(24);
    this.valid = false;
  }

  setFromProjectionMatrix(m) {
    const me = m.elements;
    const p = this.planes;
    const setPlane = (idx, x, y, z, w) => {
      const len = Math.hypot(x, y, z);
      const inv = len > 1e-8 ? (1 / len) : 1;
      p[idx] = x * inv;
      p[idx + 1] = y * inv;
      p[idx + 2] = z * inv;
      p[idx + 3] = w * inv;
    };
    // Left, Right, Bottom, Top, Near, Far (OpenGL/WebGL clip space [-w, +w])
    setPlane(0,  me[3] + me[0], me[7] + me[4], me[11] + me[8],  me[15] + me[12]);
    setPlane(4,  me[3] - me[0], me[7] - me[4], me[11] - me[8],  me[15] - me[12]);
    setPlane(8,  me[3] + me[1], me[7] + me[5], me[11] + me[9],  me[15] + me[13]);
    setPlane(12, me[3] - me[1], me[7] - me[5], me[11] - me[9],  me[15] - me[13]);
    setPlane(16, me[3] + me[2], me[7] + me[6], me[11] + me[10], me[15] + me[14]);
    setPlane(20, me[3] - me[2], me[7] - me[6], me[11] - me[10], me[15] - me[14]);
    this.valid = true;
    return this;
  }

  containsPoint(pt) {
    if (!this.valid) return false;
    const p = this.planes;
    const x = pt.x;
    const y = pt.y;
    const z = pt.z;
    for (let i = 0; i < 24; i += 4) {
      if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < 0) return false;
    }
    return true;
  }

  containsCoords(x, y, z) {
    if (!this.valid) return false;
    const p = this.planes;
    for (let i = 0; i < 24; i += 4) {
      if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < 0) return false;
    }
    return true;
  }

  intersectsBox(box) {
    if (!this.valid) return false;
    const p = this.planes;
    const minX = box.min.x, minY = box.min.y, minZ = box.min.z;
    const maxX = box.max.x, maxY = box.max.y, maxZ = box.max.z;
    for (let i = 0; i < 24; i += 4) {
      const nx = p[i];
      const ny = p[i + 1];
      const nz = p[i + 2];
      const px = nx > 0 ? maxX : minX;
      const py = ny > 0 ? maxY : minY;
      const pz = nz > 0 ? maxZ : minZ;
      if (nx * px + ny * py + nz * pz + p[i + 3] < 0) return false;
    }
    return true;
  }
}

function createCompressedS3tcTexture(THREE, comp, glFormat) {
  if (typeof THREE.CompressedTexture === 'function') {
    return new THREE.CompressedTexture(comp.mipmaps, comp.width, comp.height, glFormat);
  }
  // Vendor Three.js bundle tree-shakes the CompressedTexture export, while WebGLRenderer's
  // uploadTexture() natively uploads any texture with isCompressedTexture = true!
  const tex = new THREE.DataTexture(null, comp.width, comp.height, glFormat);
  tex.isDataTexture = false;
  tex.isCompressedTexture = true;
  tex.image = { width: comp.width, height: comp.height };
  tex.mipmaps = comp.mipmaps;
  tex.flipY = false;
  tex.generateMipmaps = false;
  return tex;
}

// ---------------------------------------------------------------------------
// Shared GLSL Fog Snippet (Crisp Foreground + Smooth Distant Mountain Horizon)
// ---------------------------------------------------------------------------

const GLSL_FOG_FN = `
  float computeHorizonFog(float dist, float fogStart, float fogEnd) {
    float t = clamp((dist - fogStart) / max(1.0, fogEnd - fogStart), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t) * 0.94;
  }
`;

const GLSL_ACES_FN = `
  vec3 acesFilm(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }
`;

const GLSL_LOCAL_LIGHTS_FN = `
  vec3 computeLocalPointLights(vec3 worldPos, vec3 n, float nightFactor, float isInterior) {
    vec3 accum = vec3(0.0);
    float lightScale = 1.0 + nightFactor * 0.85 + isInterior * 0.45;
    for (int i = 0; i < 8; i++) {
      vec4 colRange = uPointLightCol[i];
      float range = colRange.a;
      if (range <= 0.5) continue;
      vec3 toLight = uPointLightPos[i] - worldPos;
      float dist = length(toLight);
      if (dist >= range) continue;
      float atten = clamp(1.0 - dist / range, 0.0, 1.0);
      atten *= atten;
      vec3 lDir = toLight / max(dist, 0.001);
      float wrap = clamp(dot(n, lDir) * 0.5 + 0.5, 0.12, 1.0);
      accum += colRange.rgb * (atten * wrap * lightScale);
    }
    return accum;
  }
`;

// ---------------------------------------------------------------------------
// Shaders: GPU Multi-Layer Terrain Splatting, Outer LOD Terrain, Water, WMO/M2
// ---------------------------------------------------------------------------

function createTerrainSplatMaterial(THREE, {
  alphaMap,
  tex0,
  tex1,
  tex2,
  tex3,
  layerCount,
  atmo,
  pointLightPositions = null,
  pointLightColors = null,
  nightFactor = 0,
}) {
  const sunDir = new THREE.Vector3(...(atmo.sunDir || [0.5, 0.45, -0.7])).normalize();
  return new THREE.ShaderMaterial({
    uniforms: {
      tAlphaMap: { value: alphaMap },
      tTex0: { value: tex0 },
      tTex1: { value: tex1 },
      tTex2: { value: tex2 },
      tTex3: { value: tex3 },
      uLayerCount: { value: layerCount },
      uFade: { value: 1.0 },
      uNightFactor: { value: Number.isFinite(nightFactor) ? nightFactor : 0.0 },
      uPointLightPos: { value: pointLightPositions || new Float32Array(MAX_LOCAL_LIGHTS * 3) },
      uPointLightCol: { value: pointLightColors || new Float32Array(MAX_LOCAL_LIGHTS * 4) },
      uSunDir: { value: sunDir },
      uSunColor: { value: toThreeColor(THREE, atmo.diffuseColor || atmo.sunColor, '#fff2cc') },
      uAmbientSky: { value: toThreeColor(THREE, atmo.ambientSky, '#7ab4f0') },
      uAmbientGround: { value: toThreeColor(THREE, atmo.ambientGround, '#4a5c35') },
      uFogColor: { value: toThreeColor(THREE, atmo.fogColor, '#b9d4cd') },
      uFogStart: { value: Number.isFinite(atmo.fogStart) ? atmo.fogStart : FOG_START },
      uFogEnd: { value: Number.isFinite(atmo.fogEnd) ? atmo.fogEnd : FOG_END },
    },
    vertexShader: `
      attribute vec2 aAlphaUv;
      attribute vec3 aColor;
      varying vec2 vUv;
      varying vec2 vAlphaUv;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying float vDist;
      varying vec3 vWorldDir;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vAlphaUv = aAlphaUv;
        vColor = aColor;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec3 viewDelta = wp.xyz - cameraPosition;
        vWorldDir = viewDelta / max(length(viewDelta), 0.001);
        vec4 mvPos = viewMatrix * wp;
        vDist = length(mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D tAlphaMap;
      uniform sampler2D tTex0;
      uniform sampler2D tTex1;
      uniform sampler2D tTex2;
      uniform sampler2D tTex3;
      uniform float uLayerCount;
      uniform float uFade;
      uniform float uNightFactor;
      uniform vec3 uPointLightPos[8];
      uniform vec4 uPointLightCol[8];
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uAmbientSky;
      uniform vec3 uAmbientGround;
      uniform vec3 uFogColor;
      uniform float uFogStart;
      uniform float uFogEnd;
      varying vec2 vUv;
      varying vec2 vAlphaUv;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying float vDist;
      varying vec3 vWorldDir;
      varying vec3 vWorldPos;
      ${GLSL_FOG_FN}
      ${GLSL_ACES_FN}
      ${GLSL_LOCAL_LIGHTS_FN}

      void main() {
        if (uFade < 0.99 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > uFade) discard;

        vec3 albedo = texture2D(tTex0, vUv).rgb;
        if (uLayerCount > 1.5) {
          vec4 splat = texture2D(tAlphaMap, vAlphaUv);
          albedo = mix(albedo, texture2D(tTex1, vUv).rgb, splat.r);
          if (uLayerCount > 2.5) {
            albedo = mix(albedo, texture2D(tTex2, vUv).rgb, splat.g);
          }
          if (uLayerCount > 3.5) {
            albedo = mix(albedo, texture2D(tTex3, vUv).rgb, splat.b);
          }
        }

        albedo *= mix(vec3(1.0), clamp(vColor, 0.35, 1.45), 0.52);

        // Modern BfA/SL/DF/Cataclysm terrain BLPs (e.g. Kul Tiras wet cobblestone/soil,
        // Firelands obsidian basalt) store dark linear-calibrated albedos (~0.01-0.06 linear)
        // that crush toward black after sRGB->linear + ACES toe; gently lift dark albedos
        // while keeping bright Classic/TBC/Wrath ground textures (>= 0.18 linear) untouched.
        float albedoLuma = dot(albedo, vec3(0.299, 0.587, 0.114));
        float darkLift = mix(1.0, 2.35, 1.0 - smoothstep(0.015, 0.18, albedoLuma));
        albedo *= darkLift;

        vec3 n = normalize(vNormal);
        vec3 sDir = normalize(uSunDir);
        float ndl = max(0.0, (dot(n, sDir) + 0.18) / 1.18);
        vec3 hemiRaw = mix(uAmbientGround, uAmbientSky, n.y * 0.5 + 0.5);
        float hemiLuma = dot(hemiRaw, vec3(0.299, 0.587, 0.114));
        vec3 hemiTint = hemiLuma > 0.005 ? (hemiRaw / hemiLuma) : vec3(1.0);
        float minTerrainAmbient = 0.14 * (1.0 - uNightFactor * 0.30);
        vec3 hemi = max(hemiRaw, hemiTint * (minTerrainAmbient * 0.65) + vec3(minTerrainAmbient * 0.35));
        vec3 localLight = computeLocalPointLights(vWorldPos, n, uNightFactor, 0.0);
        vec3 lit = albedo * (hemi * 0.85 + uSunColor * ndl * 0.92 + localLight);

        float fogFactor = computeHorizonFog(vDist, uFogStart, uFogEnd);
        float sunScatter = pow(max(dot(normalize(vWorldDir), sDir), 0.0), 6.0);
        vec3 aerialFog = mix(uFogColor, uFogColor + uSunColor * 0.22, sunScatter * 0.55);
        vec3 finalCol = mix(lit, aerialFog, fogFactor);
        finalCol = mix(finalCol, acesFilm(finalCol * 1.12), 0.52);
        gl_FragColor = vec4(finalCol, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createOuterTerrainMaterial(THREE, texture, atmo) {
  const sunDir = new THREE.Vector3(...(atmo.sunDir || [0.5, 0.45, -0.7])).normalize();
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uHasMap: { value: texture ? 1.0 : 0.0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: toThreeColor(THREE, atmo.sunColor, '#fff2cc') },
      uAmbientSky: { value: toThreeColor(THREE, atmo.ambientSky, '#7ab4f0') },
      uAmbientGround: { value: toThreeColor(THREE, atmo.ambientGround, '#4a5c35') },
      uFogColor: { value: toThreeColor(THREE, atmo.fogColor, '#b9d4cd') },
      uFogStart: { value: FOG_START },
      uFogEnd: { value: FOG_END },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vDist;
      varying vec3 vWorldDir;
      varying float vWorldY;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldY = wp.y;
        vec3 viewDelta = wp.xyz - cameraPosition;
        vWorldDir = viewDelta / max(length(viewDelta), 0.001);
        vec4 mvPos = viewMatrix * wp;
        vDist = length(mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uAmbientSky;
      uniform vec3 uAmbientGround;
      uniform vec3 uFogColor;
      uniform float uFogStart;
      uniform float uFogEnd;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vDist;
      varying vec3 vWorldDir;
      varying float vWorldY;
      ${GLSL_FOG_FN}
      ${GLSL_ACES_FN}

      void main() {
        vec3 n = normalize(vNormal);
        vec3 albedo;
        if (uHasMap > 0.5) {
          albedo = texture2D(uMap, vUv).rgb;
          float mapLuma = dot(albedo, vec3(0.299, 0.587, 0.114));
          albedo *= mix(1.0, 1.90, 1.0 - smoothstep(0.015, 0.16, mapLuma));
        } else {
          float slope = 1.0 - clamp(n.y, 0.0, 1.0);
          vec3 lowland = uAmbientGround * 1.05;
          vec3 cliffRock = mix(uAmbientGround * 0.72, uAmbientSky * 0.55, 0.35);
          albedo = mix(lowland, cliffRock, smoothstep(0.10, 0.52, slope));
          float snowMask = smoothstep(220.0, 780.0, vWorldY) * smoothstep(0.45, 0.82, n.y);
          vec3 snowTint = mix(uFogColor, vec3(0.90, 0.93, 0.98), 0.65);
          albedo = mix(albedo, snowTint, snowMask * 0.75);
        }
        vec3 sDir = normalize(uSunDir);
        float ndl = max(0.0, (dot(n, sDir) + 0.18) / 1.18);
        vec3 hemi = mix(uAmbientGround, uAmbientSky, n.y * 0.5 + 0.5);
        vec3 lit = albedo * (hemi * 0.82 + uSunColor * ndl * 0.88);
        float fogFactor = computeHorizonFog(vDist, uFogStart * 0.72, uFogEnd * 0.92);
        float sunScatter = pow(max(dot(normalize(vWorldDir), sDir), 0.0), 6.0);
        vec3 aerialFog = mix(uFogColor, uFogColor + uSunColor * 0.22, sunScatter * 0.55);
        vec3 finalCol = mix(lit, aerialFog, fogFactor);
        finalCol = mix(finalCol, acesFilm(finalCol * 1.12), 0.52);
        gl_FragColor = vec4(finalCol, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createWaterMaterial(THREE, atmo) {
  const sunDir = new THREE.Vector3(...(atmo.sunDir || [0.5, 0.45, -0.7])).normalize();
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: toThreeColor(THREE, atmo.sunColor, '#fff2cc') },
      uDeep: { value: toThreeColor(THREE, atmo.waterDeep, '#0d364d') },
      uShallow: { value: toThreeColor(THREE, atmo.waterShallow, '#287d91') },
      uSkyHorizon: { value: toThreeColor(THREE, atmo.skyHorizon, '#d8e9df') },
      uFogColor: { value: toThreeColor(THREE, atmo.fogColor, '#b9d4cd') },
      uFogStart: { value: FOG_START },
      uFogEnd: { value: FOG_END },
    },
    vertexShader: `
      attribute float aLiquidType;
      attribute float aWaterDepth;
      varying vec3 vWorldPos;
      varying float vDist;
      varying float vLiquidType;
      varying float vDepth;
      void main() {
        vLiquidType = aLiquidType;
        vDepth = aWaterDepth;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vDist = length(mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSkyHorizon;
      uniform vec3 uFogColor;
      uniform float uFogStart;
      uniform float uFogEnd;
      varying vec3 vWorldPos;
      varying float vDist;
      varying float vLiquidType;
      varying float vDepth;
      ${GLSL_FOG_FN}
      ${GLSL_ACES_FN}

      void main() {
        float fogFactor = computeHorizonFog(vDist, uFogStart, uFogEnd);

        if (vLiquidType > 2.5) {
          // 3 = Slime: animated bubbling toxic fel-green slime
          vec2 p = vWorldPos.xz * 0.16;
          float s1 = sin(p.x * 2.1 + uTime * 1.15 + sin(p.y * 1.7 - uTime * 0.8));
          float s2 = cos(p.y * 2.4 - uTime * 0.95 + cos(p.x * 1.9 + uTime * 0.7));
          float swirl = 0.5 + 0.5 * sin((s1 + s2) * 1.85);
          float bubble = pow(max(0.0, sin(vWorldPos.x * 0.75 + uTime * 2.2) * cos(vWorldPos.z * 0.72 - uTime * 1.9)), 6.0);
          vec3 darkSlime = vec3(0.055, 0.20, 0.031);
          vec3 brightSlime = vec3(0.408, 0.910, 0.165);
          vec3 col = mix(darkSlime, brightSlime, clamp(swirl * 0.72 + bubble * 0.65, 0.0, 1.0));
          col += vec3(0.28, 0.55, 0.10) * bubble * 0.45;
          col = mix(col, uFogColor, fogFactor);
          col = mix(col, acesFilm(col * 1.08), 0.65);
          gl_FragColor = vec4(col, 0.92);
          #include <colorspace_fragment>
          return;
        }

        if (vLiquidType > 1.5) {
          // 2 = Magma: cooled basalt crust with glowing molten orange-gold veins
          vec2 p = vWorldPos.xz * 0.12;
          float flow1 = sin(p.x * 1.9 + uTime * 0.55 + cos(p.y * 1.6 - uTime * 0.42));
          float flow2 = cos(p.y * 2.3 - uTime * 0.48 + sin(p.x * 2.1 + uTime * 0.36));
          float ridge = 1.0 - abs(flow1 * 0.55 + flow2 * 0.45);
          float crack = smoothstep(0.42, 0.92, ridge);
          float hotCore = smoothstep(0.76, 0.98, ridge);
          float pulse = 0.90 + 0.10 * sin(uTime * 2.1 + p.x + p.y);
          vec3 crust = vec3(0.149, 0.027, 0.012);
          vec3 molten = vec3(1.0, 0.353, 0.055);
          vec3 gold = vec3(1.0, 0.851, 0.322);
          vec3 col = mix(crust, molten, crack) * pulse;
          col = mix(col, gold, hotCore * 0.85);
          col = mix(col, uFogColor, fogFactor * 0.85);
          col = mix(col, acesFilm(col * 1.08), 0.65);
          gl_FragColor = vec4(col, 0.98);
          #include <colorspace_fragment>
          return;
        }

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float depthFactor = clamp(1.0 - exp(-vDepth * 0.16), 0.0, 1.0);
        float shoreFoam = (1.0 - smoothstep(0.0, 2.2, vDepth))
          * (0.45 + 0.35 * sin(vWorldPos.x * 0.8 + vWorldPos.z * 0.7 - uTime * 2.4));

        if (vLiquidType > 0.5) {
          // 1 = Ocean: Beer-Lambert depth-absorbing turquoise shallows -> deep sapphire
          float swell = sin(vWorldPos.x * 0.095 + uTime * 0.85) * cos(vWorldPos.z * 0.085 - uTime * 0.72);
          float rip1 = sin(vWorldPos.x * 0.28 + uTime * 1.35) * cos(vWorldPos.z * 0.25 - uTime * 1.15);
          float rip2 = sin((vWorldPos.x - vWorldPos.z) * 0.42 - uTime * 1.75);
          vec3 n = normalize(vec3((swell * 0.6 + rip1 * 0.45 + rip2 * 0.25) * 0.065, 1.0, (swell * 0.5 - rip1 * 0.45 + rip2 * 0.25) * 0.065));

          vec3 shallowCol = uShallow * 1.12;
          vec3 deepCol = uDeep * 0.82;
          float waveBlend = clamp(depthFactor + (0.09 * swell + 0.05 * rip1) * (1.0 - depthFactor * 0.35), 0.0, 1.0);
          vec3 baseCol = mix(shallowCol, deepCol, waveBlend);

          float fresnel = 0.04 + 0.44 * pow(1.0 - max(dot(viewDir, n), 0.0), 4.5);
          vec3 col = mix(baseCol, uSkyHorizon, fresnel);
          col = mix(col, vec3(0.92, 0.97, 0.99), shoreFoam * 0.55);

          vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
          float spec = pow(max(dot(n, halfVec), 0.0), 96.0);
          col += uSunColor * spec * 1.05;
          col = mix(col, uFogColor, fogFactor);
          col = mix(col, acesFilm(col * 1.10), 0.55);
          float waterAlpha = clamp(mix(0.42, 0.91, depthFactor) + fresnel * 0.25 + shoreFoam * 0.2, 0.38, 0.95);
          gl_FragColor = vec4(col, waterAlpha);
          #include <colorspace_fragment>
          return;
        }

        // 0 = Water: crystal-clear depth-absorbing lake/river water with shore foam
        float w1 = sin(vWorldPos.x * 0.24 + uTime * 1.45) * cos(vWorldPos.z * 0.21 - uTime * 1.15);
        float w2 = sin((vWorldPos.x + vWorldPos.z) * 0.48 - uTime * 2.1);
        vec3 n = normalize(vec3((w1 + w2 * 0.45) * 0.055, 1.0, (w1 - w2 * 0.45) * 0.055));

        vec3 shallowCol = uShallow * 1.12;
        vec3 deepCol = uDeep * 0.82;
        float waveBlend = clamp(depthFactor + 0.10 * w1 * (1.0 - depthFactor * 0.35), 0.0, 1.0);
        vec3 baseCol = mix(shallowCol, deepCol, waveBlend);

        float fresnel = 0.04 + 0.44 * pow(1.0 - max(dot(viewDir, n), 0.0), 4.5);
        vec3 col = mix(baseCol, uSkyHorizon, fresnel);
        col = mix(col, vec3(0.92, 0.97, 0.99), shoreFoam * 0.55);

        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 84.0);
        col += uSunColor * spec * 0.95;

        col = mix(col, uFogColor, fogFactor);
        col = mix(col, acesFilm(col * 1.10), 0.55);
        float waterAlpha = clamp(mix(0.42, 0.91, depthFactor) + fresnel * 0.25 + shoreFoam * 0.2, 0.38, 0.95);
        gl_FragColor = vec4(col, waterAlpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createWowMeshMaterial(THREE, texture, atmo, {
  twoSided = false,
  unlit = false,
  alphaTest = 0,
  transparent = false,
  useVertexColors = false,
  blendMode = 0,
  isFoliage = false,
  isInterior = false,
  minY = 0,
  isTwoLayer = false,
  invertLayerBlend = false,
  emissive = 0,
  uvScroll = [0, 0],
  noFog = false,
  depthWrite = true,
  brightAtNight = false,
  isWindow = false,
  nightFactor = 0,
  sidnColor = null,
  pointLightPositions = null,
  pointLightColors = null,
} = {}) {
  const sunDir = new THREE.Vector3(...(atmo.sunDir || [0.5, 0.45, -0.7])).normalize();
  const isAdditive = blendMode === 3 || blendMode === 4 || blendMode === 7;
  const isAdditiveAlpha = blendMode === 4 || blendMode === 7;
  const isModulate = blendMode === 5 || blendMode === 6;
  const effectiveTransparent = Boolean(transparent || blendMode >= 2);
  const effectiveUnlit = Boolean(unlit || isAdditive);
  const effectiveDepthWrite = Boolean(depthWrite !== false && !effectiveTransparent);

  let blending = THREE.NormalBlending;
  if (isAdditive) {
    blending = THREE.AdditiveBlending;
  } else if (isModulate) {
    // Vendor bundle keeps MultiplyBlending internal (4) without re-exporting the constant name
    blending = THREE.MultiplyBlending ?? 4;
  }

  const defines = {};
  if (useVertexColors) defines.USE_VERTEX_COLOR = 1;
  if (isTwoLayer) defines.USE_TWO_LAYER = 1;

  const sidnCol = Array.isArray(sidnColor) && sidnColor.length >= 3
    ? new THREE.Color(sidnColor[0], sidnColor[1], sidnColor[2])
    : new THREE.Color(1.0, 0.76, 0.42);

  return new THREE.ShaderMaterial({
    side: twoSided ? THREE.DoubleSide : THREE.FrontSide,
    transparent: effectiveTransparent,
    depthWrite: effectiveDepthWrite,
    blending,
    defines,
    uniforms: {
      uMap: { value: texture },
      uHasMap: { value: texture ? 1.0 : 0.0 },
      uTexFailed: { value: 0.0 },
      uMap2: { value: null },
      uHasMap2: { value: 0.0 },
      uInvertLayerBlend: { value: invertLayerBlend ? 1.0 : 0.0 },
      uAlphaTest: { value: alphaTest },
      uOpaque: { value: effectiveTransparent ? 0.0 : 1.0 },
      uUnlit: { value: effectiveUnlit ? 1.0 : 0.0 },
      uNoFog: { value: noFog ? 1.0 : 0.0 },
      uBrightAtNight: { value: (brightAtNight || isWindow) ? 1.0 : 0.0 },
      uIsWindow: { value: isWindow ? 1.0 : 0.0 },
      uNightFactor: { value: Number.isFinite(nightFactor) ? nightFactor : 0.0 },
      uSidnColor: { value: sidnCol },
      uUvScroll: { value: new THREE.Vector2(Number(uvScroll?.[0]) || 0, Number(uvScroll?.[1]) || 0) },
      uPointLightPos: { value: pointLightPositions || new Float32Array(MAX_LOCAL_LIGHTS * 3) },
      uPointLightCol: { value: pointLightColors || new Float32Array(MAX_LOCAL_LIGHTS * 4) },
      uUseVC: { value: useVertexColors ? 1.0 : 0.0 },
      uAdditive: { value: isAdditive ? 1.0 : 0.0 },
      uAdditiveAlpha: { value: isAdditiveAlpha ? 1.0 : 0.0 },
      uModulate: { value: isModulate ? 1.0 : 0.0 },
      uEmissive: { value: Number.isFinite(emissive) ? emissive : 0.0 },
      uFoliage: { value: isFoliage ? 1.0 : 0.0 },
      uIsInterior: { value: isInterior ? 1.0 : 0.0 },
      uFade: { value: 1.0 },
      uTime: { value: 0.0 },
      uMinY: { value: Number.isFinite(minY) ? minY : 0.0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: toThreeColor(THREE, atmo.diffuseColor || atmo.sunColor, '#fff2cc') },
      uAmbientSky: { value: toThreeColor(THREE, atmo.ambientSky || atmo.ambientColor, '#7ab4f0') },
      uAmbientGround: { value: toThreeColor(THREE, atmo.ambientGround, '#4a5c35') },
      uInteriorAmbient: { value: toThreeColor(THREE, atmo.interiorAmbient, '#665242') },
      uFogColor: { value: toThreeColor(THREE, atmo.fogColor, '#b9d4cd') },
      uFogStart: { value: Number.isFinite(atmo.fogStart) ? atmo.fogStart : FOG_START },
      uFogEnd: { value: Number.isFinite(atmo.fogEnd) ? atmo.fogEnd : FOG_END },
    },
    vertexShader: `
      uniform float uFoliage;
      uniform float uTime;
      uniform float uMinY;
      uniform vec2 uUvScroll;
      #ifdef USE_VERTEX_COLOR
        attribute vec3 aColor;
        varying vec3 vColor;
      #endif
      #ifdef USE_TWO_LAYER
        attribute vec2 aUv2;
        attribute float aBlendAlpha;
        varying vec2 vUv2;
        varying float vBlendAlpha;
      #endif
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vDist;
      varying vec3 vWorldDir;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv + uUvScroll * uTime;
        #ifdef USE_VERTEX_COLOR
          vColor = aColor;
        #endif
        #ifdef USE_TWO_LAYER
          vUv2 = aUv2;
          vBlendAlpha = aBlendAlpha;
        #endif

        vec4 localPos = vec4(position, 1.0);
        vec3 localNrm = normal;
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
          localNrm = mat3(instanceMatrix) * localNrm;
        #endif

        vec4 worldPos = modelMatrix * localPos;
        if (uFoliage > 0.5) {
          float hFactor = clamp((position.y - uMinY) * 0.22, 0.0, 1.0);
          float phase = worldPos.x * 0.17 + worldPos.z * 0.13 + uTime * 1.45;
          worldPos.x += sin(phase) * 0.14 * hFactor;
          worldPos.z += cos(phase * 0.83 + 1.1) * 0.10 * hFactor;
        }

        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * localNrm);
        vec3 viewDelta = worldPos.xyz - cameraPosition;
        vWorldDir = viewDelta / max(length(viewDelta), 0.001);
        vec4 mvPos = viewMatrix * worldPos;
        vDist = length(mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uTexFailed;
      uniform sampler2D uMap2;
      uniform float uHasMap2;
      uniform float uInvertLayerBlend;
      uniform float uAlphaTest;
      uniform float uOpaque;
      uniform float uUnlit;
      uniform float uNoFog;
      uniform float uBrightAtNight;
      uniform float uIsWindow;
      uniform float uNightFactor;
      uniform vec3 uSidnColor;
      uniform vec3 uPointLightPos[8];
      uniform vec4 uPointLightCol[8];
      uniform float uUseVC;
      uniform float uAdditive;
      uniform float uAdditiveAlpha;
      uniform float uModulate;
      uniform float uEmissive;
      uniform float uFoliage;
      uniform float uIsInterior;
      uniform float uFade;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uAmbientSky;
      uniform vec3 uAmbientGround;
      uniform vec3 uInteriorAmbient;
      uniform vec3 uFogColor;
      uniform float uFogStart;
      uniform float uFogEnd;
      #ifdef USE_VERTEX_COLOR
        varying vec3 vColor;
      #endif
      #ifdef USE_TWO_LAYER
        varying vec2 vUv2;
        varying float vBlendAlpha;
      #endif
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vDist;
      varying vec3 vWorldDir;
      varying vec3 vWorldPos;
      ${GLSL_FOG_FN}
      ${GLSL_ACES_FN}
      ${GLSL_LOCAL_LIGHTS_FN}

      void main() {
        if (uFade < 0.99 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > uFade) discard;

        // Never draw untextured foliage cards, transparent/additive/modulate quads, or loading placeholders;
        // render a soft atmosphere-tinted stone/wood neutral fallback on opaque geometry after permanent 404.
        if (uHasMap < 0.5) {
          if (uAlphaTest > 0.01 || uAdditive > 0.5 || uModulate > 0.5 || uOpaque < 0.5 || uTexFailed < 0.5) discard;
        }
        vec3 fallbackCol = mix(vec3(0.42, 0.39, 0.35), clamp(uAmbientSky * 0.65 + uFogColor * 0.35, 0.22, 0.72), 0.35);
        vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(fallbackCol, 1.0);
        if (uAlphaTest > 0.01 && tex.a < uAlphaTest) discard;
        vec3 albedo = tex.rgb;

        #ifdef USE_TWO_LAYER
          if (uHasMap2 > 0.5) {
            vec4 tex2 = texture2D(uMap2, vUv2);
            float layer2Weight = uInvertLayerBlend > 0.5
              ? (1.0 - clamp(vBlendAlpha, 0.0, 1.0))
              : clamp(vBlendAlpha, 0.0, 1.0);
            // Ignore blank/black 0x00000000 placeholder overlay textures so gold & stone never darken to black
            if (max(tex2.r, max(tex2.g, tex2.b)) > 0.004 || tex2.a > 0.01) {
              albedo = mix(albedo, tex2.rgb, layer2Weight);
            }
          }
        #endif

        #ifdef USE_VERTEX_COLOR
          if (uUseVC > 0.5) {
            // In WoW, MOCV baked shadow/ambient combines with ambient + directional light rather than
            // crushing dark dungeon/shadow stonework to black; apply a WoW-faithful lift & interior floor.
            vec3 vc = mix(vec3(0.38), clamp(vColor * 1.45, 0.0, 1.35), 0.76);
            vec3 vcFloor = mix(vec3(0.54), vec3(0.64), uIsInterior);
            albedo *= max(vc, vcFloor);
          }
        #endif

        vec3 sDir = normalize(uSunDir);
        vec3 lit;
        if (uUnlit > 0.5) {
          lit = albedo * 1.12;
        } else {
          vec3 n = normalize(vNormal);
          if (!gl_FrontFacing) n = -n;
          vec3 hemiRaw = mix(uAmbientGround, uAmbientSky, n.y * 0.5 + 0.5);
          float hemiLuma = dot(hemiRaw, vec3(0.299, 0.587, 0.114));
          vec3 hemiTint = hemiLuma > 0.005 ? (hemiRaw / hemiLuma) : vec3(1.0);
          float minAmbient = mix(0.16, 0.24, uIsInterior) * (1.0 - uNightFactor * 0.30);
          vec3 hemi = max(hemiRaw, hemiTint * (minAmbient * 0.65) + vec3(minAmbient * 0.35));
          if (uFoliage > 0.5) {
            // Warm sunlit wrap-lighting + leaf translucency for foliage
            float ndl = max(0.0, (dot(n, sDir) + 0.32) / 1.32);
            float backTrans = pow(max(dot(n, -sDir), 0.0), 1.5) * 0.24;
            lit = albedo * (hemi * 0.80 + uSunColor * (ndl * 0.92 + backTrans * vec3(1.08, 1.04, 0.86)));
          } else {
            float ndl = max(0.0, (dot(n, sDir) + 0.26) / 1.26);
            float backFill = max(dot(n, -sDir), 0.0) * 0.26;
            lit = albedo * (hemi * 0.92 + uSunColor * (ndl * 0.90 + backFill));
          }
          if (uIsInterior > 0.5) {
            // Warm torch/forge + biome interior bounce so dark dungeon/raid stonework stays richly textured
            vec3 intBounce = max(uInteriorAmbient * 0.65, vec3(0.14, 0.11, 0.09));
            lit += (intBounce + vec3(0.14, 0.11, 0.08)) * albedo;
          }
          vec3 localLight = computeLocalPointLights(vWorldPos, n, uNightFactor, uIsInterior);
          lit += albedo * localLight;
        }

        if (uEmissive > 0.01 && uAdditive < 0.5) {
          lit += albedo * uEmissive * 0.6;
        }
        if (uBrightAtNight > 0.5 && uAdditive < 0.5) {
          float nightGlow = smoothstep(0.05, 0.95, uNightFactor);
          float winBoost = uIsWindow > 0.5 ? 1.15 : 0.85;
          float hasSidn = step(0.15, max(uSidnColor.r, max(uSidnColor.g, uSidnColor.b)));
          vec3 warmGlow = mix(vec3(1.0, 0.76, 0.42), uSidnColor, hasSidn);
          lit += albedo * warmGlow * nightGlow * winBoost;
        }

        float fogFactor = uNoFog > 0.5 ? 0.0 : computeHorizonFog(vDist, uFogStart, uFogEnd);
        vec3 finalCol;
        float outAlpha;
        if (uAdditive > 0.5) {
          // Attenuate additive glows by (1 - fogFactor) so distant runes/torches fade smoothly
          finalCol = lit * (1.0 - fogFactor);
          if (uAdditiveAlpha > 0.5) {
            finalCol *= tex.a;
          }
          if (max(finalCol.r, max(finalCol.g, finalCol.b)) < 0.015) discard;
          // AdditiveBlending uses SRC_ALPHA * src + ONE * dst; keep outAlpha = 1.0 since tex.a is applied above
          outAlpha = 1.0;
        } else if (uModulate > 0.5) {
          // MultiplyBlending fades transparent edges and distance fog smoothly toward neutral 1.0
          if (tex.a < 0.04) discard;
          float modWeight = clamp(tex.a * (1.0 - fogFactor), 0.0, 0.92);
          finalCol = mix(vec3(1.0), max(tex.rgb, vec3(0.08)), modWeight);
          outAlpha = 1.0;
        } else {
          if (uOpaque < 0.5) {
            if (uUnlit > 0.5) {
              float maxRgb = max(tex.r, max(tex.g, tex.b));
              if (tex.a < 0.04 || (maxRgb < 0.06 && tex.a > 0.5)) discard;
              outAlpha = tex.a * smoothstep(0.04, 0.22, maxRgb);
            } else {
              if (tex.a < 0.02) discard;
              outAlpha = tex.a;
            }
          } else {
            // Critical: opaque WoW BLP textures store specular/gloss masks in tex.a!
            // Always output alpha = 1.0 for opaque materials so gloss never punches black holes.
            outAlpha = 1.0;
          }
          float sunScatter = pow(max(dot(normalize(vWorldDir), sDir), 0.0), 6.0);
          vec3 aerialFog = mix(uFogColor, uFogColor + uSunColor * 0.22, sunScatter * 0.55);
          finalCol = mix(lit, aerialFog, fogFactor);
          finalCol = mix(finalCol, acesFilm(finalCol * 1.14), 0.52);
        }
        gl_FragColor = vec4(finalCol, outAlpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createWeatherSystem(THREE) {
  const count = 1100;
  const boxX = 72.0;
  const boxY = 40.0;
  const boxZ = 72.0;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = Math.random() * boxX;
    positions[i * 3 + 1] = Math.random() * boxY;
    positions[i * 3 + 2] = Math.random() * boxZ;
    seeds[i * 3] = Math.random() * Math.PI * 2.0; // phase
    seeds[i * 3 + 1] = 0.72 + Math.random() * 0.62; // speed multiplier
    seeds[i * 3 + 2] = Math.random(); // size & color tint variation
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uMode: { value: 0 },
      uPixelRatio: { value: 1.0 },
    },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform vec3 uCamPos;
      uniform float uMode;
      uniform float uPixelRatio;
      varying float vMode;
      varying float vFade;
      varying vec3 vSeed;

      void main() {
        vMode = uMode;
        vSeed = aSeed;
        vec3 boxSize = vec3(72.0, 40.0, 72.0);
        vec3 halfBox = boxSize * 0.5;
        float phase = aSeed.x;
        float spd = aSeed.y;
        float sizeVar = aSeed.z;
        vec3 p = position;

        float baseSize = 4.5;
        float maxSize = 14.0;
        if (uMode < 1.5) {
          // 1 = Snow: soft gently drifting flakes with wind sway
          p.y -= uTime * 2.45 * spd;
          p.x += sin(uTime * 0.85 + phase) * 2.2 + uTime * 0.85;
          p.z += cos(uTime * 0.72 + phase * 1.3) * 1.8 + uTime * 0.45;
          baseSize = mix(3.4, 6.2, sizeVar);
          maxSize = 14.0;
        } else if (uMode < 2.5) {
          // 2 = Rain: fast slanted translucent silver streaks
          p.y -= uTime * 28.0 * spd;
          p.x -= uTime * 4.8 * spd;
          p.z -= uTime * 2.1 * spd;
          baseSize = mix(10.5, 16.5, sizeVar);
          maxSize = 26.0;
        } else if (uMode < 3.5) {
          // 3 = Embers: warm rising sparks with gentle swirl
          p.y += uTime * 3.1 * spd;
          p.x += sin(uTime * 1.45 + phase) * 2.8 + uTime * 0.55;
          p.z += cos(uTime * 1.25 + phase * 1.4) * 2.6;
          baseSize = mix(3.2, 5.8, sizeVar);
          maxSize = 13.0;
        } else {
          // 4 = Arcane: slow floating iridescent violet-gold motes
          p.y += uTime * 0.85 * spd + sin(uTime * 0.75 + phase) * 1.2;
          p.x += sin(uTime * 0.55 + phase) * 2.6;
          p.z += cos(uTime * 0.62 + phase * 1.7) * 2.6;
          baseSize = mix(4.2, 7.2, sizeVar);
          maxSize = 16.0;
        }

        vec3 wrapped = mod(p - uCamPos + halfBox, boxSize) - halfBox + uCamPos;
        vec3 delta = abs(wrapped - uCamPos);
        vec3 edgeFade = 1.0 - smoothstep(halfBox - vec3(7.0, 5.0, 7.0), halfBox, delta);
        float boxVis = edgeFade.x * edgeFade.y * edgeFade.z;

        vec4 mvPos = viewMatrix * vec4(wrapped, 1.0);
        float dist = length(mvPos.xyz);
        float nearFade = smoothstep(1.4, 4.2, dist);
        vFade = boxVis * nearFade;

        gl_PointSize = clamp(baseSize * uPixelRatio * (18.0 / max(dist, 2.5)), 1.5, maxSize * uPixelRatio);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying float vMode;
      varying float vFade;
      varying vec3 vSeed;

      void main() {
        if (vMode < 0.5 || vFade < 0.01) discard;
        vec2 uv = gl_PointCoord - 0.5;
        vec3 col;
        float alpha;

        if (vMode < 1.5) {
          // Snow flake
          float r = length(uv);
          float disc = 1.0 - smoothstep(0.08, 0.5, r);
          col = mix(vec3(0.86, 0.93, 1.0), vec3(0.98, 0.99, 1.0), vSeed.z);
          alpha = disc * 0.78 * vFade;
        } else if (vMode < 2.5) {
          // Rain streak (slanted)
          vec2 ruv = vec2(uv.x * 0.98 + uv.y * 0.19, -uv.x * 0.19 + uv.y * 0.98);
          float streak = (1.0 - smoothstep(0.01, 0.08, abs(ruv.x))) * (1.0 - smoothstep(0.06, 0.5, abs(ruv.y)));
          col = vec3(0.76, 0.86, 0.96);
          alpha = streak * 0.42 * vFade;
        } else if (vMode < 3.5) {
          // Rising volcanic/fel embers
          float r = length(uv);
          float core = 1.0 - smoothstep(0.04, 0.48, r);
          float flicker = 0.65 + 0.35 * sin(uTime * 7.5 + vSeed.x * 11.0);
          col = mix(vec3(1.0, 0.36, 0.05), vec3(1.0, 0.88, 0.34), vSeed.z);
          alpha = core * core * 0.92 * flicker * vFade;
        } else {
          // Iridescent violet-gold arcane motes
          float r = length(uv);
          float glow = 1.0 - smoothstep(0.06, 0.5, r);
          float star = 1.0 - smoothstep(0.0, 0.22, r);
          float shimmer = 0.5 + 0.5 * sin(uTime * 1.6 + vSeed.x * 5.0);
          col = mix(vec3(0.72, 0.44, 1.0), vec3(1.0, 0.85, 0.42), shimmer * 0.75 + vSeed.z * 0.25);
          alpha = (glow * 0.55 + star * 0.45) * 0.85 * vFade;
        }

        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 20;
  points.visible = false;
  return points;
}

// ---------------------------------------------------------------------------
// Live 3D WoW Street View Stage Controller
// ---------------------------------------------------------------------------

export function createLive3DWorldStage(container, {
  apiBase = '/api/casc',
  cascFileProvider = null,
  onYawChange,
  onPositionChange,
  onStatusChange,
  onContextLost,
  onModeChange,
  onMinimapUpdate,
  allowMovement = true,
  allowZoom = true,
  initialFov = 70,
  bake360 = false,
} = {}) {
  const isBake360 = Boolean(
    bake360
    || (typeof window !== 'undefined'
      && new URLSearchParams(window.location?.search || '').get('svbake') === '1'),
  );
  const maxActiveWmos = isBake360 ? 72 : MAX_ACTIVE_WMOS;
  const maxActiveDoodads = isBake360 ? 3600 : MAX_ACTIVE_DOODADS;
  let movementEnabled = Boolean(allowMovement);
  let zoomEnabled = Boolean(allowZoom);
  let THREE = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let skyboxController = null;
  let weatherMesh = null;
  let groundCursorMesh = null;
  let raycaster = null;
  let resizeObserver = null;
  let rafId = null;
  let disposed = false;
  let initPromise = null;
  let sessionAbort = null;
  let loadGen = 0;

  const fetcher = new CascFetcher({ apiBase, maxConcurrent: 18, fileProvider: cascFileProvider });
  const wdtCache = new Map();
  const blpTexCache = new Map();    // `${fid}:${clampS}:${clampT}:${maxDim}` -> DataTexture
  const blpDecodePromises = new Map(); // `${fid}:${maxDim}` -> Promise<decoded>
  const wmoRootCache = new Map();
  const m2ModelCache = new Map();
  const m2GpuPool = new Map();
  const m2PoolPromises = new Map();
  const failedTexRetries = [];
  let retryTimerId = null;

  // Active world session state
  let currentMeta = null;
  let timeOfDay = 'day';
  let weatherMode = 'auto';
  let effectiveWeather = 'clear';
  let baseAtmoKey = 'elwynn';
  let currentAtmo = ATMOSPHERE_PRESETS.elwynn;
  let displayAtmo = null;
  let targetAtmo = null;
  let atmoTransition = null;
  let lastBiomeCheckAt = 0;
  let currentWdt = null;
  let originX = 0;
  let originY = 0;
  let activeTileKey = '';
  let lastProximityX = Infinity;
  let lastProximityY = Infinity;
  let lastProximityYaw = 0;
  let lastYawProximityAt = 0;
  let lastPumpStartX = Infinity;
  let lastPumpStartY = Infinity;
  let hasMovedSinceYawPump = false;
  let proximityPumpRunning = false;
  let proximityDirty = false;
  let proximityPassAbort = null;
  let hasS3tc = false;
  let cameraFrustum = null;
  let frustumProjScreenMatrix = null;
  let tmpBox3 = null;

  // Streaming containers
  let worldRoot = null;
  let objectsRoot = null;
  // tileKey -> { key, tx, ty, detail: 'inner'|'outer', group, root, obj0, terrainMeshes, disposables }
  const loadedTiles = new Map();
  // uid -> { uid, placement, obj, root, loadedGroupFids: Set, loadedDoodadIndices: Set, doodadCount: number, wmoMatCache: Map, meshes: [], disposables: [] }
  const activeWmos = new Map();
  // m2Fid -> { parts, meshes: THREE.InstancedMesh[], uids: Set, count: number, capacity: number }
  const activeInstancedDoodads = new Map();
  let totalWmoDoodads = 0;
  const waterMaterials = new Set();
  const foliageMaterials = new Set();
  const uvAnimatedMaterials = new Set();
  const trackedAtmoMaterials = new Set();
  const fadingMaterials = new Map(); // mat -> startTimeMs
  const FADE_DURATION_MS = 240;

  // Shared GPU local point light buffers (8 nearest WMO MOLT lights — zero-GC in-place updates)
  const pointLightPositions = new Float32Array(MAX_LOCAL_LIGHTS * 3);
  const pointLightColors = new Float32Array(MAX_LOCAL_LIGHTS * 4);
  let tmpLightPos = null;
  let lastLightsCamX = Infinity;
  let lastLightsCamY = Infinity;
  let lastLightsCamZ = Infinity;

  // Synthetic global WMO placements for WMO-only dungeon/raid WDTs
  let globalWmoPlacements = [];

  // Smooth aerial "Raven's View" state
  let ravensViewActive = false;
  let ravensSavedPose = null; // { camWorldZ, pitchDeg, navMode }
  let ravensSwoop = null;     // { startZ, endZ, startPitch, endPitch, startTime, duration, restoreNavMode }
  const minimapTileCanvases = new Map(); // tileKey -> { tx, ty, canvas, worldNorthX, worldSouthX, worldWestY, worldEastY }
  const minimapFetchingKeys = new Set();
  const pendingTerrainTexTokens = new Set();
  const pendingAssetTexTokens = new Set();
  let pendingWmoGroupFetches = 0;
  let placeholderGroundTex = null;
  let maxAnisotropy = 4;

  let stats = { tiles: 0, wmos: 0, props: 0, phase: 'idle' };

  function recomputePropStats() {
    let exteriorCount = 0;
    for (const rec of activeInstancedDoodads.values()) {
      exteriorCount += rec.count;
    }
    stats.props = exteriorCount + totalWmoDoodads;
  }

  // Camera & navigation state
  let navMode = 'walk';
  let camWorldX = 0;
  let camWorldY = 0;
  let camWorldZ = DEFAULT_EYE_HEIGHT;
  let yawDeg = 0;
  let pitchDeg = 0;
  let fov = clamp(initialFov, 32, 95);
  let targetFov = fov;
  let velYaw = 0;
  let velPitch = 0;
  let lastFrameTime = 0;
  let lastRenderedAt = 0;
  let dirtyFrames = 6;
  let userHasMoved = false;
  let walkGlide = null;
  let walkVelZ = 0;
  let isGrounded = true;
  let walkBobPhase = 0;
  let walkBobOffset = 0;

  // Virtual touch joystick & gyroscope state
  let virtualFwd = 0;
  let virtualRight = 0;
  let virtualUp = 0;
  let gyroEnabled = false;
  let gyroRequest = 0;
  let gyroBaseAlpha = null;
  let gyroStartYaw = 0;
  let gyroTargetYaw = null;
  let gyroTargetPitch = null;

  // Input state
  const keysDown = new Set();
  const activePointers = new Map();
  let isDragging = false;
  let pointerDownPos = { x: 0, y: 0 };
  let lastPointer = { x: 0, y: 0 };
  let didDragMove = false;
  let lastPinchDist = 0;
  let hoveredGroundHit = null;
  let lastHoverRaycastAt = 0;

  function markDirty(frames = 2) {
    if (dirtyFrames < frames) dirtyFrames = frames;
  }

  function startMaterialFade(mat) {
    if (!mat?.uniforms?.uFade) return;
    mat.uniforms.uFade.value = 0.05;
    fadingMaterials.set(mat, performance.now());
    markDirty(2);
  }

  function getNightFactor() {
    if (skyboxController) {
      return skyboxController.getDisplayState().nightFactor;
    }
    if (timeOfDay === 'night') return 1.0;
    if (timeOfDay === 'sunset' || timeOfDay === 'dawn') return 0.45;
    return 0.0;
  }

  function getRavensFogFactor(nowMs = performance.now()) {
    if (ravensSwoop) {
      const t = ravensSwoop.duration > 0
        ? clamp((nowMs - ravensSwoop.startTime) / ravensSwoop.duration, 0, 1)
        : 1;
      const ease = t < 0.5 ? (4 * t * t * t) : (1 - Math.pow(-2 * t + 2, 3) / 2);
      const from = ravensSwoop.startFogFactor ?? (ravensViewActive ? 0 : 1);
      const to = ravensSwoop.endFogFactor ?? (ravensViewActive ? 1 : 0);
      return clamp(from + (to - from) * ease, 0, 1);
    }
    return (ravensViewActive || currentMeta?.isRavensView) ? 1 : 0;
  }

  function applyRavensFogToUniforms(u, factor = getRavensFogFactor()) {
    if (!u || factor <= 0.001) return;
    if (u.uFogStart) {
      const baseStart = Number.isFinite(u.uFogStart.value) ? u.uFogStart.value : FOG_START;
      const aerialStart = Math.max(baseStart * 2.2, 420);
      u.uFogStart.value = baseStart + (aerialStart - baseStart) * factor;
    }
    if (u.uFogEnd) {
      const baseEnd = Number.isFinite(u.uFogEnd.value) ? u.uFogEnd.value : FOG_END;
      const aerialEnd = Math.max(baseEnd * 2.1, 1850);
      u.uFogEnd.value = baseEnd + (aerialEnd - baseEnd) * factor;
    }
  }

  function registerTrackedAtmoMaterial(mat) {
    if (!mat) return;
    trackedAtmoMaterials.add(mat);
    const biomeKey = currentMeta?.skyBiomeKey || baseAtmoKey;
    const ravensFogFactor = getRavensFogFactor();
    if (skyboxController) {
      const nightFactor = skyboxController.getDisplayState().nightFactor;
      skyboxController.syncMaterialUniforms(mat);
      if (mat.uniforms?.uNightFactor) {
        mat.uniforms.uNightFactor.value = nightFactor;
      }
      applyDarkBiomeAmbientFloor(THREE, mat.uniforms, biomeKey, nightFactor);
      applyRavensFogToUniforms(mat.uniforms, ravensFogFactor);
    } else {
      const nightFactor = getNightFactor();
      if (mat.uniforms?.uNightFactor) {
        mat.uniforms.uNightFactor.value = nightFactor;
      }
      if (mat.uniforms?.uFogStart) {
        mat.uniforms.uFogStart.value = Number.isFinite(currentAtmo?.fogStart) ? currentAtmo.fogStart : FOG_START;
      }
      if (mat.uniforms?.uFogEnd) {
        mat.uniforms.uFogEnd.value = Number.isFinite(currentAtmo?.fogEnd) ? currentAtmo.fogEnd : FOG_END;
      }
      applyDarkBiomeAmbientFloor(THREE, mat.uniforms, biomeKey, nightFactor);
      applyRavensFogToUniforms(mat.uniforms, ravensFogFactor);
    }
  }

  function syncTrackedAtmoFromSkybox() {
    if (!skyboxController) return;
    const nightFactor = skyboxController.getDisplayState().nightFactor;
    const biomeKey = currentMeta?.skyBiomeKey || baseAtmoKey;
    const ravensFogFactor = getRavensFogFactor();
    currentAtmo = skyboxController.getAtmosphereState();
    for (const mat of trackedAtmoMaterials) {
      skyboxController.syncMaterialUniforms(mat);
      if (mat?.uniforms?.uNightFactor) {
        mat.uniforms.uNightFactor.value = nightFactor;
      }
      applyDarkBiomeAmbientFloor(THREE, mat?.uniforms, biomeKey, nightFactor);
      applyRavensFogToUniforms(mat?.uniforms, ravensFogFactor);
    }
  }

  function applyAtmosphereToScene(atmo) {
    if (!atmo) return;
    if (skyboxController) {
      syncTrackedAtmoFromSkybox();
      return;
    }
    currentAtmo = atmo;
    const sd = atmo.sunDir || [0.5, 0.45, -0.7];
    const slen = Math.hypot(sd[0], sd[1], sd[2]) || 1;
    const snx = sd[0] / slen;
    const sny = sd[1] / slen;
    const snz = sd[2] / slen;
    const nightFactor = getNightFactor();
    const biomeKey = currentMeta?.skyBiomeKey || baseAtmoKey;
    const ravensFogFactor = getRavensFogFactor();
    const baseFogStart = Number.isFinite(atmo.fogStart) ? atmo.fogStart : FOG_START;
    const baseFogEnd = Number.isFinite(atmo.fogEnd) ? atmo.fogEnd : FOG_END;

    for (const mat of trackedAtmoMaterials) {
      const u = mat?.uniforms;
      if (!u) continue;
      if (u.uSunDir?.value) u.uSunDir.value.set(snx, sny, snz);
      if (u.uSunColor) setUniformColor(u.uSunColor, atmo.sunColor);
      if (u.uAmbientSky) setUniformColor(u.uAmbientSky, atmo.ambientSky);
      if (u.uAmbientGround) setUniformColor(u.uAmbientGround, atmo.ambientGround);
      if (u.uInteriorAmbient && atmo.interiorAmbient) setUniformColor(u.uInteriorAmbient, atmo.interiorAmbient);
      if (u.uFogColor) setUniformColor(u.uFogColor, atmo.fogColor);
      if (u.uFogStart) u.uFogStart.value = baseFogStart;
      if (u.uFogEnd) u.uFogEnd.value = baseFogEnd;
      if (u.uDeep) setUniformColor(u.uDeep, atmo.waterDeep);
      if (u.uShallow) setUniformColor(u.uShallow, atmo.waterShallow);
      if (u.uSkyHorizon) setUniformColor(u.uSkyHorizon, atmo.skyHorizon);
      if (u.uNightFactor) u.uNightFactor.value = nightFactor;
      applyDarkBiomeAmbientFloor(THREE, u, biomeKey, nightFactor);
      applyRavensFogToUniforms(u, ravensFogFactor);
    }
  }

  function updateLocalWmoLights(force = false) {
    if (!THREE || !tmpLightPos || disposed) return;
    if (
      !force
      && Math.hypot(camWorldX - lastLightsCamX, camWorldY - lastLightsCamY, camWorldZ - lastLightsCamZ) < 2.5
    ) {
      return;
    }
    lastLightsCamX = camWorldX;
    lastLightsCamY = camWorldY;
    lastLightsCamZ = camWorldZ;

    const [camSx, camSy, camSz] = worldToScene(camWorldX, camWorldY, camWorldZ);
    const candidates = [];
    const MAX_LIGHT_DIST = 140;

    for (const rec of activeWmos.values()) {
      const lights = rec.root?.lights;
      if (!lights || lights.length === 0 || !rec.obj) continue;
      const matWorld = rec.obj.matrixWorld;
      const wScale = rec.placement?.scale || 1;
      for (let i = 0; i < lights.length; i++) {
        const lt = lights[i];
        tmpLightPos.set(lt.pos[0], lt.pos[1], lt.pos[2]).applyMatrix4(matWorld);
        const dist = Math.hypot(tmpLightPos.x - camSx, tmpLightPos.y - camSy, tmpLightPos.z - camSz);
        if (dist > MAX_LIGHT_DIST) continue;
        const range = clamp((lt.attenEnd || 24) * wScale, 8, 180);
        const intensity = clamp(lt.intensity || 1.0, 0.25, 2.6);
        candidates.push({
          x: tmpLightPos.x,
          y: tmpLightPos.y,
          z: tmpLightPos.z,
          r: lt.color[0] * intensity,
          g: lt.color[1] * intensity,
          b: lt.color[2] * intensity,
          range,
          dist,
        });
      }
    }

    candidates.sort((a, b) => a.dist - b.dist);
    const count = Math.min(MAX_LOCAL_LIGHTS, candidates.length);
    for (let i = 0; i < MAX_LOCAL_LIGHTS; i++) {
      const pOff = i * 3;
      const cOff = i * 4;
      if (i < count) {
        const c = candidates[i];
        pointLightPositions[pOff] = c.x;
        pointLightPositions[pOff + 1] = c.y;
        pointLightPositions[pOff + 2] = c.z;
        pointLightColors[cOff] = c.r;
        pointLightColors[cOff + 1] = c.g;
        pointLightColors[cOff + 2] = c.b;
        pointLightColors[cOff + 3] = c.range;
      } else {
        pointLightPositions[pOff] = 0;
        pointLightPositions[pOff + 1] = -99999;
        pointLightPositions[pOff + 2] = 0;
        pointLightColors[cOff] = 0;
        pointLightColors[cOff + 1] = 0;
        pointLightColors[cOff + 2] = 0;
        pointLightColors[cOff + 3] = 0;
      }
    }
    if (count > 0) markDirty(1);
  }

  function startAtmoTransition(nextRawAtmo, durationMs = 900) {
    if (!nextRawAtmo) return;
    if (skyboxController) {
      syncTrackedAtmoFromSkybox();
      markDirty(2);
      return;
    }
    if (!THREE) {
      currentAtmo = nextRawAtmo;
      return;
    }
    const nextLerp = toLerpAtmo(THREE, nextRawAtmo);
    targetAtmo = nextLerp;
    if (!displayAtmo || durationMs <= 0) {
      displayAtmo = cloneLerpAtmo(nextLerp);
      atmoTransition = null;
      applyAtmosphereToScene(displayAtmo);
      markDirty(2);
      return;
    }
    atmoTransition = {
      from: cloneLerpAtmo(displayAtmo),
      to: nextLerp,
      startTime: performance.now(),
      duration: durationMs,
    };
    markDirty(2);
  }

  function setTimeOfDay(nextMode) {
    if (!VALID_TIME_MODES.has(nextMode)) return timeOfDay;
    timeOfDay = nextMode;
    if (skyboxController) {
      skyboxController.setTimeOfDay(timeOfDay, { durationMs: 950 });
      syncTrackedAtmoFromSkybox();
      markDirty(2);
      return timeOfDay;
    }
    const baseAtmo = ATMOSPHERE_PRESETS[baseAtmoKey] || ATMOSPHERE_PRESETS.elwynn;
    const nextTarget = resolveTimeOfDayAtmosphere(baseAtmo, timeOfDay);
    startAtmoTransition(nextTarget, 900);
    return timeOfDay;
  }

  function syncWeatherSystem() {
    effectiveWeather = weatherMode === 'auto'
      ? resolveBiomeWeather(baseAtmoKey, currentMeta?.zoneId)
      : weatherMode;
    if (weatherMesh && THREE) {
      const code = WEATHER_MODE_CODES[effectiveWeather] ?? 0;
      weatherMesh.visible = code > 0;
      weatherMesh.material.uniforms.uMode.value = code;
      weatherMesh.material.blending = (effectiveWeather === 'embers' || effectiveWeather === 'arcane')
        ? THREE.AdditiveBlending
        : THREE.NormalBlending;
    }
    markDirty(2);
    return effectiveWeather;
  }

  function setWeather(mode) {
    if (!VALID_WEATHER_MODES.has(mode)) return weatherMode;
    weatherMode = mode;
    syncWeatherSystem();
    return weatherMode;
  }

  function getCameraForwardWorld2D() {
    const yr = yawDeg * DEG2RAD;
    return [Math.cos(yr), -Math.sin(yr)];
  }

  function headingPriorityBias(targetWX, targetWY) {
    if (isBake360) return 0;
    if (!Number.isFinite(targetWX) || !Number.isFinite(targetWY)) return 0;
    const dx = targetWX - camWorldX;
    const dy = targetWY - camWorldY;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) return -0.32;
    const [camFwdWX, camFwdWY] = getCameraForwardWorld2D();
    const dot = (dx * camFwdWX + dy * camFwdWY) / len;
    return dot > 0.25 ? -0.32 : 0;
  }

  function computeViewConeBoost(targetWX, targetWY) {
    if (isBake360) return 1.0;
    if (!Number.isFinite(targetWX) || !Number.isFinite(targetWY)) return 1.0;
    const dx = targetWX - camWorldX;
    const dy = targetWY - camWorldY;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) return 1.65;
    const [camFwdWX, camFwdWY] = getCameraForwardWorld2D();
    const dot = (dx * camFwdWX + dy * camFwdWY) / len;
    // Front ~70° cone (cos(35°) ≈ 0.819; use 0.80 for crisp front prioritization), side 1.0, behind 0.65
    if (dot >= 0.80) return 1.65;
    if (dot >= -0.15) return 1.0;
    return 0.65;
  }

  function updateCameraFrustum() {
    if (!camera || !THREE || !cameraFrustum || !frustumProjScreenMatrix) return;
    const [cx, cy, cz] = worldToScene(camWorldX, camWorldY, camWorldZ);
    const yawRad = yawDeg * DEG2RAD;
    const pitchRad = pitchDeg * DEG2RAD;
    const cosP = Math.cos(pitchRad);
    camera.position.set(cx, cy, cz);
    camera.lookAt(
      cx + Math.sin(yawRad) * cosP * 50,
      cy + Math.sin(pitchRad) * 50,
      cz - Math.cos(yawRad) * cosP * 50,
    );
    camera.updateMatrixWorld(true);
    frustumProjScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    cameraFrustum.setFromProjectionMatrix(frustumProjScreenMatrix);
  }

  function evaluateWorldAabbVisibility(minWX, maxWX, minWY, maxWY, minWZ, maxWZ, centerWX, centerWY, dist) {
    if (isBake360) {
      return { inFrustum: true, isBehind: false, importanceMult: 1.0, fetchPrioDelta: 0 };
    }
    const dx = centerWX - camWorldX;
    const dy = centerWY - camWorldY;
    const len = Math.hypot(dx, dy);
    const [camFwdWX, camFwdWY] = getCameraForwardWorld2D();
    const dot = len < 1e-3 ? 1.0 : (dx * camFwdWX + dy * camFwdWY) / len;

    let inFrustum = false;
    if (cameraFrustum?.valid && tmpBox3) {
      tmpBox3.min.set(originY - maxWY, minWZ, originX - maxWX);
      tmpBox3.max.set(originY - minWY, maxWZ, originX - minWX);
      inFrustum = cameraFrustum.intersectsBox(tmpBox3);
    }

    const isBehind = !inFrustum && dot < -0.15 && dist > 45;
    if (inFrustum) {
      return { inFrustum: true, isBehind: false, importanceMult: 2.6, fetchPrioDelta: -0.45, dot };
    }
    if (isBehind) {
      return { inFrustum: false, isBehind: true, importanceMult: 0.35, fetchPrioDelta: 0.55, dot };
    }
    return {
      inFrustum: false,
      isBehind: false,
      importanceMult: computeViewConeBoost(centerWX, centerWY),
      fetchPrioDelta: 0,
      dot,
    };
  }

  function evaluateWorldPointVisibility(wx, wy, wz, dist) {
    if (isBake360) {
      return { inFrustum: true, isBehind: false, importanceMult: 1.0, fetchPrioDelta: 0 };
    }
    const dx = wx - camWorldX;
    const dy = wy - camWorldY;
    const len = Math.hypot(dx, dy);
    const [camFwdWX, camFwdWY] = getCameraForwardWorld2D();
    const dot = len < 1e-3 ? 1.0 : (dx * camFwdWX + dy * camFwdWY) / len;

    let inFrustum = false;
    if (cameraFrustum?.valid) {
      const [sx, sy, sz] = worldToScene(wx, wy, wz);
      inFrustum = cameraFrustum.containsCoords(sx, sy, sz);
    }

    const isBehind = !inFrustum && dot < -0.15 && dist > 45;
    if (inFrustum) {
      return { inFrustum: true, isBehind: false, importanceMult: 2.6, fetchPrioDelta: -0.45, dot };
    }
    if (isBehind) {
      return { inFrustum: false, isBehind: true, importanceMult: 0.35, fetchPrioDelta: 0.55, dot };
    }
    return {
      inFrustum: false,
      isBehind: false,
      importanceMult: computeViewConeBoost(wx, wy),
      fetchPrioDelta: 0,
      dot,
    };
  }

  function evaluateTileVisibility(tx, ty) {
    if (isBake360) {
      return { inFrustum: true, isBehind: false, importanceMult: 1.0, fetchPrioDelta: 0 };
    }
    const corner = tileToWorld(tx, ty);
    const minWX = corner.worldX - TILE_SIZE;
    const maxWX = corner.worldX;
    const minWY = corner.worldY - TILE_SIZE;
    const maxWY = corner.worldY;
    const centerWX = corner.worldX - TILE_SIZE * 0.5;
    const centerWY = corner.worldY - TILE_SIZE * 0.5;
    const dist = pointToAabbDist2D(camWorldX, camWorldY, { minX: minWX, maxX: maxWX, minY: minWY, maxY: maxWY });
    return evaluateWorldAabbVisibility(minWX, maxWX, minWY, maxWY, -600, 1800, centerWX, centerWY, dist);
  }

  function buildMinimapThumbnailCanvas(rgba, width, height) {
    if (typeof document === 'undefined' || !rgba || !width || !height) return null;
    try {
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = width;
      srcCanvas.height = height;
      const sCtx = srcCanvas.getContext('2d');
      if (!sCtx) return null;
      const clamped = rgba instanceof Uint8ClampedArray
        ? rgba
        : new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, width * height * 4);
      const imgData = sCtx.createImageData(width, height);
      imgData.data.set(clamped);
      sCtx.putImageData(imgData, 0, 0);

      if (width === 128 && height === 128) return srcCanvas;
      const out = document.createElement('canvas');
      out.width = 128;
      out.height = 128;
      const oCtx = out.getContext('2d');
      if (!oCtx) return srcCanvas;
      oCtx.imageSmoothingEnabled = true;
      oCtx.imageSmoothingQuality = 'high';
      oCtx.drawImage(srcCanvas, 0, 0, 128, 128);
      return out;
    } catch {
      return null;
    }
  }

  function storeMinimapTileCanvas(tx, ty, texOrDecoded) {
    const key = `${tx}_${ty}`;
    if (minimapTileCanvases.has(key) || !texOrDecoded) return;
    const img = texOrDecoded.image || texOrDecoded;
    const rgba = img.data || img.rgba;
    const width = img.width;
    const height = img.height;
    const canvas = buildMinimapThumbnailCanvas(rgba, width, height);
    if (!canvas) return;
    const corner = tileToWorld(tx, ty);
    minimapTileCanvases.set(key, {
      tx,
      ty,
      canvas,
      worldNorthX: corner.worldX,
      worldSouthX: corner.worldX - TILE_SIZE,
      worldWestY: corner.worldY,
      worldEastY: corner.worldY - TILE_SIZE,
    });
    onMinimapUpdate?.();
  }

  function ensureMinimapTileCached(tx, ty, entry, signal, priority = 2.25) {
    const key = `${tx}_${ty}`;
    if (minimapTileCanvases.has(key) || minimapFetchingKeys.has(key) || !entry || disposed || signal?.aborted) return;
    const miniFid = entry.minimapTexture || entry.mapTexture || 0;
    if (miniFid <= 0) return;
    minimapFetchingKeys.add(key);
    bindBlpTexture(
      miniFid,
      { clampS: true, clampT: true, priority, maxDim: 256, allowCompressed: false, signal },
      tex => {
        minimapFetchingKeys.delete(key);
        storeMinimapTileCanvas(tx, ty, tex);
      },
      0,
      () => {
        minimapFetchingKeys.delete(key);
      },
    );
  }

  function emitStatus(text, loading = false) {
    onStatusChange?.({ text, loading, stats: { ...stats }, navMode, weather: weatherMode, effectiveWeather });
  }

  function emitOrientation() {
    onYawChange?.(wrapDeg(yawDeg), pitchDeg, fov);
  }

  function emitPosition() {
    if (!currentMeta) return;
    onPositionChange?.({
      regionId: currentMeta.regionId,
      worldX: camWorldX,
      worldY: camWorldY,
      worldZ: camWorldZ,
      yawDeg: wrapDeg(yawDeg),
      pitchDeg,
    });
  }

  function worldToScene(wx, wy, wz) {
    return [originY - wy, wz, originX - wx];
  }

  function sceneToWorld(sx, sy, sz) {
    return [originX - sz, originY - sx, sy];
  }

  function linearToSrgbByte(c) {
    const v = clamp(c, 0, 1);
    const s = v <= 0.0031308 ? (v * 12.92) : (1.055 * Math.pow(v, 1 / 2.4) - 0.055);
    return Math.round(clamp(s, 0, 1) * 255);
  }

  function makePlaceholderGroundTexture(atmo) {
    const data = new Uint8Array(4 * 4 * 4);
    // THREE.Color stores linear RGB; convert back to sRGB bytes before flagging SRGBColorSpace
    // to prevent double-gamma crushing (which turned maritime #48594f pitch black and durotar #a0603e rust-red).
    const col = toThreeColor(THREE, atmo.ambientGround, '#5a6b48');
    const r = linearToSrgbByte(col.r);
    const g = linearToSrgbByte(col.g);
    const b = linearToSrgbByte(col.b);
    for (let i = 0; i < 16; i++) {
      data[i * 4] = r;
      data[i * 4 + 1] = g;
      data[i * 4 + 2] = b;
      data[i * 4 + 3] = 255;
    }
    const tex = new THREE.DataTexture(data, 4, 4, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  async function getBlpDataTexture(fid, { clampS = false, clampT = false, priority = 1.8, maxDim = 512, allowCompressed = true, signal = null } = {}) {
    if (!fid || !THREE || disposed || signal?.aborted) return null;
    const wantCompressed = Boolean(allowCompressed && hasS3tc && typeof extractBLP2Compressed === 'function');
    const modeTag = wantCompressed ? 'c' : 'r';
    const key = `${fid}:${clampS ? 1 : 0}:${clampT ? 1 : 0}:${maxDim}:${modeTag}`;
    if (blpTexCache.has(key)) {
      const hit = blpTexCache.get(key);
      blpTexCache.delete(key);
      blpTexCache.set(key, hit);
      return hit;
    }
    // Reuse a higher-resolution 512px cached texture when a 256px request asks for the same fid
    if (maxDim < 512) {
      const hiKey = `${fid}:${clampS ? 1 : 0}:${clampT ? 1 : 0}:512:${modeTag}`;
      if (blpTexCache.has(hiKey)) {
        const hit = blpTexCache.get(hiKey);
        blpTexCache.delete(hiKey);
        blpTexCache.set(hiKey, hit);
        return hit;
      }
    }

    // Always route through fetcher.fetch so priority upgrades apply and per-session aborts
    // never cancel or poison shared decode promises for other callers.
    const bytes = await fetcher.fetch(fid, { priority, signal });
    if (!bytes || signal?.aborted || disposed || !THREE) return null;
    if (blpTexCache.has(key)) {
      const hit = blpTexCache.get(key);
      blpTexCache.delete(key);
      blpTexCache.set(key, hit);
      return hit;
    }

    // Zero-CPU hardware S3TC/DXT pass-through: upload raw DXT1/DXT3/DXT5 blocks straight to GPU
    if (wantCompressed) {
      let comp = null;
      try {
        comp = extractBLP2Compressed(bytes, { maxDim });
      } catch {
        comp = null;
      }
      if (comp && comp.mipmaps?.length > 0) {
        const glFormat = comp.dxtFormat === 'dxt1'
          ? (THREE.RGB_S3TC_DXT1_Format ?? 33776)
          : (comp.dxtFormat === 'dxt1a'
            ? (THREE.RGBA_S3TC_DXT1_Format ?? 33777)
            : (comp.dxtFormat === 'dxt3'
              ? (THREE.RGBA_S3TC_DXT3_Format ?? 33778)
              : (THREE.RGBA_S3TC_DXT5_Format ?? 33779)));
        const tex = createCompressedS3tcTexture(THREE, comp, glFormat);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        tex.wrapT = clampT ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        tex.minFilter = comp.hasFullMipChain ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = maxAnisotropy;
        tex.generateMipmaps = false;
        tex.flipY = false;
        tex.needsUpdate = true;
        blpTexCache.set(key, tex);
        return tex;
      }
    }

    const decodeKey = `${fid}:${maxDim}`;
    let decodePromise = blpDecodePromises.get(decodeKey);
    if (!decodePromise) {
      decodePromise = Promise.resolve().then(() => {
        try {
          return decodeBLP2(bytes, { maxDim });
        } catch {
          return null;
        }
      });
      blpDecodePromises.set(decodeKey, decodePromise);
      decodePromise.finally(() => {
        if (blpDecodePromises.get(decodeKey) === decodePromise) {
          blpDecodePromises.delete(decodeKey);
        }
      });
    }

    const decoded = await decodePromise;
    if (!decoded || signal?.aborted || disposed || !THREE) return null;
    if (blpTexCache.has(key)) return blpTexCache.get(key);

    // Bounded LRU trimming runs safely via trimRuntimeCaches() / clearWorldSession() / dispose().
    const tex = new THREE.DataTexture(decoded.rgba, decoded.width, decoded.height, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.flipY = false;
    tex.wrapS = clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = clampT ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = maxAnisotropy;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    blpTexCache.set(key, tex);
    return tex;
  }

  const TEX_RETRY_BACKOFF_MS = [900, 1600, 2600, 4000, 5500, 6500];
  const TERRAIN_TEX_RETRY_BACKOFF_MS = [650, 1100, 1700, 2500, 3400, 4400, 5400, 6500, 7500, 8500];

  function scheduleFailedTexRetry() {
    if (retryTimerId || disposed || failedTexRetries.length === 0) return;
    const now = Date.now();
    let earliest = Infinity;
    for (const item of failedTexRetries) {
      if (item.retryAt < earliest) earliest = item.retryAt;
    }
    const waitMs = Math.max(120, Math.min(6000, earliest - now));
    retryTimerId = setTimeout(() => {
      retryTimerId = null;
      if (disposed || !sessionAbort || sessionAbort.signal.aborted) {
        const dropped = failedTexRetries.splice(0);
        for (const item of dropped) item.onGiveUp?.();
        return;
      }
      const tickNow = Date.now();
      const due = [];
      const pending = [];
      for (const item of failedTexRetries) {
        if (item.opts?.signal?.aborted) {
          item.onGiveUp?.();
        } else if (item.retryAt <= tickNow && due.length < 32) {
          due.push(item);
        } else {
          pending.push(item);
        }
      }
      failedTexRetries.length = 0;
      for (const item of pending) failedTexRetries.push(item);

      for (const item of due) {
        if (item.opts?.signal?.aborted || disposed) {
          item.onGiveUp?.();
          continue;
        }
        bindBlpTexture(item.fid, item.opts, item.onTexture, item.attempt + 1, item.onGiveUp);
      }
      if (failedTexRetries.length > 0) scheduleFailedTexRetry();
    }, waitMs);
  }

  /**
   * Fetch & bind a BLP texture with automatic exponential-backoff recovery if a transient
   * cold-cache rate limit or network hiccup dropped the first wave.
   */
  function bindBlpTexture(fid, opts, onTexture, attempt = 0, onGiveUp = null) {
    if (!fid || fid <= 0 || opts?.signal?.aborted || disposed) {
      onGiveUp?.();
      return;
    }
    const isCriticalTerrain = Boolean(opts?.criticalTerrain);
    const maxRetries = isCriticalTerrain ? TERRAIN_TEX_RETRY_BACKOFF_MS.length : TEX_RETRY_BACKOFF_MS.length;
    getBlpDataTexture(fid, opts).then(tex => {
      if (opts?.signal?.aborted || disposed) {
        onGiveUp?.();
        return;
      }
      if (tex) {
        onTexture(tex);
        markDirty(2);
      } else if (attempt < maxRetries && !fetcher.missingFids.has(fid)) {
        const table = isCriticalTerrain ? TERRAIN_TEX_RETRY_BACKOFF_MS : TEX_RETRY_BACKOFF_MS;
        const delayMs = table[Math.min(attempt, table.length - 1)];
        const retryPrio = isCriticalTerrain
          ? Math.min(opts.priority ?? 0.45, 0.48)
          : Math.min(opts.priority ?? 1.45, 1.32);
        failedTexRetries.push({
          fid,
          opts: { ...opts, priority: retryPrio },
          onTexture,
          attempt,
          onGiveUp,
          retryAt: Date.now() + delayMs,
        });
        scheduleFailedTexRetry();
      } else {
        onGiveUp?.();
      }
    });
  }

  function collectBoundGpuResources() {
    const usedTextures = new Set();
    const usedGeos = new Set();
    if (placeholderGroundTex) usedTextures.add(placeholderGroundTex);
    for (const tile of loadedTiles.values()) {
      for (const d of tile.disposables) {
        const u = d?.uniforms;
        if (!u) continue;
        if (u.uMap?.value) usedTextures.add(u.uMap.value);
        if (u.tTex0?.value) usedTextures.add(u.tTex0.value);
        if (u.tTex1?.value) usedTextures.add(u.tTex1.value);
        if (u.tTex2?.value) usedTextures.add(u.tTex2.value);
        if (u.tTex3?.value) usedTextures.add(u.tTex3.value);
      }
    }
    for (const rec of activeWmos.values()) {
      for (const mat of rec.wmoMatCache.values()) {
        if (mat?.uniforms?.uMap?.value) usedTextures.add(mat.uniforms.uMap.value);
        if (mat?.uniforms?.uMap2?.value) usedTextures.add(mat.uniforms.uMap2.value);
      }
      rec.obj?.traverse?.(child => {
        if (child?.geometry) usedGeos.add(child.geometry);
        const u = child?.material?.uniforms;
        if (u?.uMap?.value) usedTextures.add(u.uMap.value);
        if (u?.uMap2?.value) usedTextures.add(u.uMap2.value);
      });
    }
    for (const rec of activeInstancedDoodads.values()) {
      for (const p of rec.parts) {
        if (p?.geo) usedGeos.add(p.geo);
        if (p?.mat?.uniforms?.uMap?.value) usedTextures.add(p.mat.uniforms.uMap.value);
      }
    }
    if (skyboxController?.m2Container) {
      skyboxController.m2Container.traverse(child => {
        if (child?.geometry) usedGeos.add(child.geometry);
        const u = child?.material?.uniforms;
        if (u?.uMap?.value) usedTextures.add(u.uMap.value);
      });
    }
    return { usedTextures, usedGeos };
  }

  function trimRuntimeCaches() {
    if (disposed) return;

    if (wmoRootCache.size > 160) {
      const target = 120;
      for (const fid of wmoRootCache.keys()) {
        if (wmoRootCache.size <= target) break;
        wmoRootCache.delete(fid);
      }
    }

    if (m2ModelCache.size > 340) {
      const target = 260;
      for (const fid of m2ModelCache.keys()) {
        if (m2ModelCache.size <= target) break;
        m2ModelCache.delete(fid);
      }
    }

    if (m2GpuPool.size > 320 || blpTexCache.size > 900) {
      const { usedTextures, usedGeos } = collectBoundGpuResources();

      if (m2GpuPool.size > 320) {
        const targetPool = 240;
        for (const [poolKey, parts] of [...m2GpuPool.entries()]) {
          if (m2GpuPool.size <= targetPool) break;
          let inUse = false;
          for (const p of parts) {
            if (p?.geo && usedGeos.has(p.geo)) {
              inUse = true;
              break;
            }
          }
          if (inUse) continue;
          m2GpuPool.delete(poolKey);
          for (const p of parts) {
            foliageMaterials.delete(p.mat);
            uvAnimatedMaterials.delete(p.mat);
            trackedAtmoMaterials.delete(p.mat);
            fadingMaterials.delete(p.mat);
            p.geo?.dispose?.();
            p.mat?.dispose?.();
          }
        }
      }

      if (blpTexCache.size > 900) {
        // Protect textures still referenced by surviving m2GpuPool parts
        for (const parts of m2GpuPool.values()) {
          for (const p of parts) {
            if (p?.mat?.uniforms?.uMap?.value) usedTextures.add(p.mat.uniforms.uMap.value);
          }
        }
        const targetTex = 750;
        for (const [key, tex] of [...blpTexCache.entries()]) {
          if (blpTexCache.size <= targetTex) break;
          if (usedTextures.has(tex)) continue;
          blpTexCache.delete(key);
          tex?.dispose?.();
        }
      }
    }
  }

  function sampleLoadedTerrainAndWater(wx, wy) {
    const t = worldToTile(wx, wy);
    const rec = loadedTiles.get(`${t.tx}_${t.ty}`);
    if (!rec?.root) return null;
    const groundZ = sampleTileHeight(rec.root, t.fx, t.fy);
    const wIdx = Math.min(128, Math.round(t.fy * 128)) * 129 + Math.min(128, Math.round(t.fx * 128));
    const waterZ = rec.root.waterGrid129[wIdx] > 0 ? rec.root.waterHeightGrid129[wIdx] : -99999;
    let hasHole = false;
    if (rec.root.hasHoles && rec.root.holesGrid128) {
      const hx = Math.min(127, Math.max(0, Math.floor(t.fx * 128)));
      const hy = Math.min(127, Math.max(0, Math.floor(t.fy * 128)));
      hasHole = Boolean(rec.root.holesGrid128[hy * 128 + hx]);
    }
    return {
      groundZ,
      waterZ,
      surfaceZ: Math.max(groundZ, waterZ > -10000 ? waterZ : groundZ),
      hasHole,
    };
  }

  function getWalkableWmoMeshesNear(sx, sz, pad = 2.5) {
    const meshes = [];
    for (const rec of activeWmos.values()) {
      for (const m of rec.meshes) {
        const wb = m.userData?.worldBox;
        if (wb) {
          if (sx < wb.min.x - pad || sx > wb.max.x + pad || sz < wb.min.z - pad || sz > wb.max.z + pad) continue;
        }
        meshes.push(m);
      }
    }
    return meshes;
  }

  function getAllWalkableMeshesNear(sx, sz, maxRadius = 150) {
    const meshes = [];
    for (const rec of loadedTiles.values()) {
      if (rec.detail === 'inner' && rec.terrainMeshes?.length) {
        for (const m of rec.terrainMeshes) meshes.push(m);
      }
    }
    for (const rec of activeWmos.values()) {
      for (const m of rec.meshes) {
        const wb = m.userData?.worldBox;
        if (wb) {
          if (sx < wb.min.x - maxRadius || sx > wb.max.x + maxRadius || sz < wb.min.z - maxRadius || sz > wb.max.z + maxRadius) continue;
        }
        meshes.push(m);
      }
    }
    return meshes;
  }

  const MICRO_CRACK_OFFSETS = [
    [0.65, 0],
    [-0.65, 0],
    [0, 0.65],
    [0, -0.65],
  ];

  function castUpwardWmoFloors(sx, sz, rayTop, maxDist, wmoMeshes) {
    const results = [];
    if (!raycaster || !THREE || !wmoMeshes.length) return results;
    const down = new THREE.Vector3(0, -1, 0);
    const origin = new THREE.Vector3(sx, rayTop, sz);
    const collect = (ox, oz) => {
      origin.set(ox, rayTop, oz);
      raycaster.set(origin, down);
      raycaster.far = maxDist;
      const hits = raycaster.intersectObjects(wmoMeshes, false);
      for (const hit of hits) {
        if (hit.face?.normal) {
          const wn = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
          // Strictly upward-facing floor normal: rejects ceilings, undersides, and sheer walls
          if (wn.y < 0.42) continue;
        }
        results.push(hit.point.y);
      }
    };

    collect(sx, sz);
    // Micro-crack tolerance: if center ray slips through a seam, probe ±0.65 yd offsets
    if (results.length === 0) {
      for (const [dx, dz] of MICRO_CRACK_OFFSETS) {
        collect(sx + dx, sz + dz);
      }
    }
    return results;
  }

  function sampleWalkFloorZ(wx, wy, refFeetZ) {
    const sample = sampleLoadedTerrainAndWater(wx, wy);
    const hasTerrain = Boolean(sample && !sample.hasHole);
    const baseZ = sample ? sample.surfaceZ : refFeetZ;
    if (!raycaster || !THREE) {
      if (!sample || sample.hasHole || Math.abs(refFeetZ - baseZ) > 10) return refFeetZ;
      return baseZ;
    }

    const [sx, , sz] = worldToScene(wx, wy, 0);
    const wmoMeshes = getWalkableWmoMeshesNear(sx, sz, 2.5);

    let bestWmoZ = null;
    let bestWmoDelta = Infinity;
    if (wmoMeshes.length > 0) {
      const hitsZ = castUpwardWmoFloors(sx, sz, refFeetZ + 6.5, 18, wmoMeshes);
      for (const hy of hitsZ) {
        if (hy <= refFeetZ + 4.5 && hy >= refFeetZ - 7.5) {
          const delta = Math.abs(hy - refFeetZ);
          if (delta < bestWmoDelta) {
            bestWmoDelta = delta;
            bestWmoZ = hy;
          }
        }
      }
    }

    const terrainInRange = hasTerrain && baseZ <= refFeetZ + 4.5 && baseZ >= refFeetZ - 7.5;

    if (bestWmoZ !== null && terrainInRange) {
      // Prefer WMO cobblestones when within 1.2 yd of ADT terrain poking through
      if (Math.abs(bestWmoZ - baseZ) <= 1.2) return bestWmoZ;
      return bestWmoDelta <= Math.abs(baseZ - refFeetZ) ? bestWmoZ : baseZ;
    }
    if (bestWmoZ !== null) return bestWmoZ;
    if (terrainInRange) return baseZ;

    // Hold elevation if walking over an ADT hole or on an elevated/underground city deck
    if (!sample || sample.hasHole || Math.abs(refFeetZ - baseZ) > 10) {
      return refFeetZ;
    }
    return baseZ;
  }

  function findSpawnFloorZ(wx, wy, spawnHintZ) {
    const sample = sampleLoadedTerrainAndWater(wx, wy);
    const hasTerrain = Boolean(sample && !sample.hasHole);
    const baseZ = sample ? sample.surfaceZ : (Number.isFinite(spawnHintZ) ? spawnHintZ : 0);

    const wmoFloors = [];
    if (raycaster && THREE) {
      const [sx, , sz] = worldToScene(wx, wy, 0);
      const wmoMeshes = getWalkableWmoMeshesNear(sx, sz, 2.5);
      if (wmoMeshes.length > 0) {
        const rayTop = Number.isFinite(spawnHintZ) ? Math.max(2000, spawnHintZ + 300) : 2000;
        const maxDist = Math.max(3600, rayTop + 2000);
        const hitsZ = castUpwardWmoFloors(sx, sz, rayTop, maxDist, wmoMeshes);
        for (const hy of hitsZ) wmoFloors.push(hy);
      }
    }

    const overDeepWater = Boolean(hasTerrain && sample.waterZ > sample.groundZ + 0.5);
    const wmoAboveWater = overDeepWater ? wmoFloors.filter(z => z > sample.waterZ + 0.5) : [];

    // When standing over deep water (e.g. Booty Bay docks/decks) and a walkable WMO floor
    // exists above water, prefer the WMO deck over the submerged seabed/water surface.
    const candidates = (overDeepWater && wmoAboveWater.length > 0)
      ? [...wmoAboveWater]
      : [...wmoFloors, ...(hasTerrain ? [baseZ] : [])];

    if (Number.isFinite(spawnHintZ)) {
      if (candidates.length === 0) return spawnHintZ;
      let bestZ = candidates[0];
      let bestDelta = Math.abs(bestZ - spawnHintZ);
      for (let i = 1; i < candidates.length; i++) {
        const delta = Math.abs(candidates[i] - spawnHintZ);
        if (delta < bestDelta) {
          bestDelta = delta;
          bestZ = candidates[i];
        }
      }
      return bestZ;
    }

    if (overDeepWater && wmoAboveWater.length > 0) {
      let bestDeck = -Infinity;
      for (const z of wmoAboveWater) {
        if (z <= sample.waterZ + 120 && z > bestDeck) {
          bestDeck = z;
        }
      }
      if (bestDeck > -Infinity) return bestDeck;
      return Math.min(...wmoAboveWater);
    }

    // Arbitrary Pegman drop without Z hint: prefer highest WMO floor within [baseZ - 2, baseZ + 120]
    let highestWmo = -Infinity;
    for (const z of wmoFloors) {
      if (z >= baseZ - 2 && z <= baseZ + 120 && z > highestWmo) {
        highestWmo = z;
      }
    }
    if (highestWmo > -Infinity) return highestWmo;
    return baseZ;
  }

  // -------------------------------------------------------------------------
  // Terrain Builders: Full Inner 129x129 GPU Splat + Outer 5x5 Horizon 33x33
  // -------------------------------------------------------------------------

  function buildGpuSplatTerrainTile(tx, ty, root, tex0, atmo, isCenter, signal) {
    const corner = tileToWorld(tx, ty);
    const baseX = originY - corner.worldY;
    const baseZ = originX - corner.worldX;
    const step = TILE_SIZE / 128;
    const hGrid = root.heightGrid129;
    const cGrid = root.colorGrid129;
    const holes = root.holesGrid128;

    let nGrid;
    if (root.hasNormals && root.normalGrid129 && root.normalGrid129.length >= 129 * 129 * 3) {
      nGrid = root.normalGrid129;
    } else {
      nGrid = new Float32Array(129 * 129 * 3);
      for (let gy = 0; gy < 129; gy++) {
        const ym = Math.max(0, gy - 1);
        const yp = Math.min(128, gy + 1);
        for (let gx = 0; gx < 129; gx++) {
          const xm = Math.max(0, gx - 1);
          const xp = Math.min(128, gx + 1);
          const hL = Number.isFinite(hGrid[gy * 129 + xm]) ? hGrid[gy * 129 + xm] : 0;
          const hR = Number.isFinite(hGrid[gy * 129 + xp]) ? hGrid[gy * 129 + xp] : 0;
          const hU = Number.isFinite(hGrid[ym * 129 + gx]) ? hGrid[ym * 129 + gx] : 0;
          const hD = Number.isFinite(hGrid[yp * 129 + gx]) ? hGrid[yp * 129 + gx] : 0;
          const dhdx = (hR - hL) / ((xp - xm) * step || 1);
          const dhdz = (hD - hU) / ((yp - ym) * step || 1);
          const len = Math.hypot(-dhdx, 1, -dhdz) || 1;
          const oi = (gy * 129 + gx) * 3;
          nGrid[oi] = -dhdx / len;
          nGrid[oi + 1] = 1 / len;
          nGrid[oi + 2] = -dhdz / len;
        }
      }
    }

    const splat = buildTileAlphaSplatRGBA(tex0);
    const alphaTex = new THREE.DataTexture(splat.rgba, splat.width, splat.height, THREE.RGBAFormat, THREE.UnsignedByteType);
    alphaTex.flipY = false;
    alphaTex.wrapS = THREE.ClampToEdgeWrapping;
    alphaTex.wrapT = THREE.ClampToEdgeWrapping;
    alphaTex.minFilter = THREE.LinearFilter;
    alphaTex.magFilter = THREE.LinearFilter;
    alphaTex.generateMipmaps = false;
    alphaTex.needsUpdate = true;

    const batches = new Map();
    for (let cy = 0; cy < 16; cy++) {
      for (let cx = 0; cx < 16; cx++) {
        const chIdx = cy * 16 + cx;
        if (!root.chunks[chIdx]?.outer9x9) continue;
        const layers = tex0?.chunks?.[chIdx]?.layers || [];
        const fids = [
          layers[0]?.diffuseFid || 0,
          layers[1]?.diffuseFid || 0,
          layers[2]?.diffuseFid || 0,
          layers[3]?.diffuseFid || 0,
        ];
        let layerCount = 1;
        if (fids[3]) layerCount = 4;
        else if (fids[2]) layerCount = 3;
        else if (fids[1]) layerCount = 2;

        const key = `${fids[0]}:${fids[1]}:${fids[2]}:${fids[3]}`;
        let batch = batches.get(key);
        if (!batch) {
          batch = { fids, layerCount, positions: [], normals: [], colors: [], uvs: [], alphaUvs: [], indices: [], vertCount: 0 };
          batches.set(key, batch);
        }

        const vBase = batch.vertCount;
        for (let vy = 0; vy < 9; vy++) {
          const gy = cy * 8 + vy;
          const z = baseZ + gy * step;
          const aV = (cy + (0.5 + (vy / 8) * 63) / 64) / 16;
          for (let vx = 0; vx < 9; vx++) {
            const gx = cx * 8 + vx;
            const x = baseX + gx * step;
            const gi = gy * 129 + gx;
            const h = Number.isFinite(hGrid[gi]) ? hGrid[gi] : 0;
            batch.positions.push(x, h, z);
            batch.normals.push(nGrid[gi * 3], nGrid[gi * 3 + 1], nGrid[gi * 3 + 2]);
            batch.colors.push(cGrid[gi * 3] / 127, cGrid[gi * 3 + 1] / 127, cGrid[gi * 3 + 2] / 127);
            batch.uvs.push(vx, vy);
            batch.alphaUvs.push((cx + (0.5 + (vx / 8) * 63) / 64) / 16, aV);
          }
        }
        batch.vertCount += 81;

        for (let qy = 0; qy < 8; qy++) {
          for (let qx = 0; qx < 8; qx++) {
            if (root.hasHoles && holes[(cy * 8 + qy) * 128 + (cx * 8 + qx)]) continue;
            const v00 = vBase + qy * 9 + qx;
            const v10 = v00 + 1;
            const v01 = v00 + 9;
            const v11 = v01 + 1;
            batch.indices.push(v00, v01, v10, v10, v01, v11);
          }
        }
      }
    }

    const group = new THREE.Group();
    const terrainMeshes = [];
    const disposables = [alphaTex];
    const texSlotsByFid = new Map();

    for (const batch of batches.values()) {
      if (batch.indices.length < 3) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(batch.normals, 3));
      geo.setAttribute('aColor', new THREE.Float32BufferAttribute(batch.colors, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uvs, 2));
      geo.setAttribute('aAlphaUv', new THREE.Float32BufferAttribute(batch.alphaUvs, 2));
      geo.setIndex(new THREE.BufferAttribute(batch.vertCount > 65535 ? new Uint32Array(batch.indices) : new Uint16Array(batch.indices), 1));
      geo.computeBoundingSphere();

      const mat = createTerrainSplatMaterial(THREE, {
        alphaMap: alphaTex,
        tex0: placeholderGroundTex,
        tex1: placeholderGroundTex,
        tex2: placeholderGroundTex,
        tex3: placeholderGroundTex,
        layerCount: batch.layerCount,
        atmo,
        pointLightPositions,
        pointLightColors,
        nightFactor: getNightFactor(),
      });
      registerTrackedAtmoMaterial(mat);
      startMaterialFade(mat);
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
      terrainMeshes.push(mesh);
      disposables.push(geo, mat);

      for (let slot = 0; slot < batch.layerCount; slot++) {
        const fid = batch.fids[slot];
        if (!fid) continue;
        let list = texSlotsByFid.get(fid);
        if (!list) {
          list = [];
          texSlotsByFid.set(fid, list);
        }
        list.push({ mat, uniformName: `tTex${slot}` });
      }
    }

    const tileVis = isCenter ? { fetchPrioDelta: 0 } : evaluateTileVisibility(tx, ty);
    const groundPrio = isCenter
      ? 0.30
      : clamp(0.40 + tileVis.fetchPrioDelta * 0.12, 0.34, 0.46);
    const pendingTexTokens = [];
    for (const [fid, bindings] of texSlotsByFid.entries()) {
      const token = Symbol(`terrain-tex:${tx}_${ty}:${fid}`);
      pendingTerrainTexTokens.add(token);
      pendingTexTokens.push(token);
      const settleToken = () => {
        pendingTerrainTexTokens.delete(token);
      };
      bindBlpTexture(
        fid,
        { clampS: false, clampT: false, priority: groundPrio, maxDim: 512, signal, criticalTerrain: true },
        tex => {
          settleToken();
          for (const b of bindings) {
            b.mat.uniforms[b.uniformName].value = tex;
          }
        },
        0,
        settleToken,
      );
    }

    return { group, terrainMeshes, disposables, pendingTexTokens };
  }

  /**
   * Lightweight 33x33 outer horizon tile textured with Blizzard's single pre-baked WDT mapTexture.
   * Renders distant mountains & valleys cleanly out to 1,400+ yards with 1 draw call & 1 texture!
   */
  function buildOuterHorizonTerrainTile(tx, ty, root, entry, atmo, signal) {
    const corner = tileToWorld(tx, ty);
    const baseX = originY - corner.worldY;
    const baseZ = originX - corner.worldX;
    const res = 33;
    const stride = 4; // 32 * 4 = 128 (aligns every vertex directly onto inner tile border vertices!)
    const step = TILE_SIZE / (res - 1);
    const hGrid = root.heightGrid129;

    const positions = [];
    const uvs = [];
    for (let r = 0; r < res; r++) {
      const gy = r * stride;
      const z = baseZ + r * step;
      for (let c = 0; c < res; c++) {
        const gx = c * stride;
        const x = baseX + c * step;
        const h = Number.isFinite(hGrid[gy * 129 + gx]) ? hGrid[gy * 129 + gx] : 0;
        positions.push(x, h, z);
        uvs.push(c / (res - 1), r / (res - 1));
      }
    }

    const indices = [];
    for (let r = 0; r < res - 1; r++) {
      for (let c = 0; c < res - 1; c++) {
        const v00 = r * res + c;
        const v10 = v00 + 1;
        const v01 = v00 + res;
        const v11 = v01 + 1;
        indices.push(v00, v01, v10, v10, v01, v11);
      }
    }

    // Add subtle downward edge skirts along all 4 borders so high-altitude flying
    // never reveals a 1px sky sliver between outer 33x33 and inner 129x129 triangles.
    const skirtDrop = 18;
    const addSkirt = (edgeVerts, flip) => {
      const baseV = positions.length / 3;
      for (let i = 0; i < edgeVerts.length; i++) {
        const vi = edgeVerts[i];
        positions.push(positions[vi * 3], positions[vi * 3 + 1] - skirtDrop, positions[vi * 3 + 2]);
        uvs.push(uvs[vi * 2], uvs[vi * 2 + 1]);
      }
      for (let i = 0; i < edgeVerts.length - 1; i++) {
        const top0 = edgeVerts[i];
        const top1 = edgeVerts[i + 1];
        const bot0 = baseV + i;
        const bot1 = baseV + i + 1;
        if (flip) indices.push(top0, top1, bot0, top1, bot1, bot0);
        else indices.push(top0, bot0, top1, top1, bot0, bot1);
      }
    };
    const topEdge = [];
    const botEdge = [];
    const leftEdge = [];
    const rightEdge = [];
    for (let i = 0; i < res; i++) {
      topEdge.push(i);
      botEdge.push((res - 1) * res + i);
      leftEdge.push(i * res);
      rightEdge.push(i * res + (res - 1));
    }
    addSkirt(topEdge, false);
    addSkirt(botEdge, true);
    addSkirt(leftEdge, true);
    addSkirt(rightEdge, false);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(indices), 1));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const mat = createOuterTerrainMaterial(THREE, null, atmo);
    registerTrackedAtmoMaterial(mat);
    const mesh = new THREE.Mesh(geo, mat);
    const mapTexFid = entry.mapTexture || entry.minimapTexture || 0;
    const pendingTexTokens = [];
    if (mapTexFid > 0) {
      const tileVis = evaluateTileVisibility(tx, ty);
      const mapTexPrio = clamp(1.04 + tileVis.fetchPrioDelta * 0.20, 0.95, 1.15);
      const token = Symbol(`outer-maptex:${tx}_${ty}:${mapTexFid}`);
      pendingTerrainTexTokens.add(token);
      pendingTexTokens.push(token);
      const settleToken = () => {
        pendingTerrainTexTokens.delete(token);
      };
      bindBlpTexture(
        mapTexFid,
        { clampS: true, clampT: true, priority: mapTexPrio, maxDim: 512, signal, criticalTerrain: true },
        tex => {
          settleToken();
          mat.uniforms.uMap.value = tex;
          mat.uniforms.uHasMap.value = 1.0;
          storeMinimapTileCanvas(tx, ty, tex);
        },
        0,
        settleToken,
      );
    }
    return { mesh, disposables: [geo, mat], pendingTexTokens };
  }

  function buildWaterMeshForTile(tx, ty, root, atmo) {
    if (!root?.hasWater) return null;
    const corner = tileToWorld(tx, ty);
    const baseX = originY - corner.worldY;
    const baseZ = originX - corner.worldX;
    const step = TILE_SIZE / 64;
    const hGrid = root.heightGrid129;
    const positions = [];
    const liquidTypes = [];
    const waterDepths = [];
    const indices = [];
    let vc = 0;

    for (let cy = 0; cy < 64; cy++) {
      const gy0 = cy * 2;
      const gy1 = Math.min(128, gy0 + 2);
      for (let cx = 0; cx < 64; cx++) {
        const gx0 = cx * 2;
        const gx1 = Math.min(128, gx0 + 2);
        const gi00 = gy0 * 129 + gx0;
        if (!root.waterGrid129[gi00]) continue;
        const wz = root.waterHeightGrid129[gi00];
        if (!Number.isFinite(wz) || wz < -9000) continue;
        const kind = classifyLiquidKind(root.liquidTypeGrid129?.[gi00]);
        const lCode = kind === 'slime' ? 3.0 : (kind === 'magma' ? 2.0 : (kind === 'ocean' ? 1.0 : 0.0));
        const x0 = baseX + cx * step;
        const z0 = baseZ + cy * step;
        const x1 = x0 + step;
        const z1 = z0 + step;

        const gi10 = gy0 * 129 + gx1;
        const gi01 = gy1 * 129 + gx0;
        const gi11 = gy1 * 129 + gx1;
        const h00 = (hGrid && Number.isFinite(hGrid[gi00])) ? hGrid[gi00] : (wz - 6.0);
        const h10 = (hGrid && Number.isFinite(hGrid[gi10])) ? hGrid[gi10] : (wz - 6.0);
        const h01 = (hGrid && Number.isFinite(hGrid[gi01])) ? hGrid[gi01] : (wz - 6.0);
        const h11 = (hGrid && Number.isFinite(hGrid[gi11])) ? hGrid[gi11] : (wz - 6.0);

        positions.push(x0, wz, z0, x1, wz, z0, x0, wz, z1, x1, wz, z1);
        liquidTypes.push(lCode, lCode, lCode, lCode);
        waterDepths.push(
          Math.max(0.0, wz - h00),
          Math.max(0.0, wz - h10),
          Math.max(0.0, wz - h01),
          Math.max(0.0, wz - h11),
        );
        indices.push(vc, vc + 2, vc + 1, vc + 1, vc + 2, vc + 3);
        vc += 4;
      }
    }
    if (vc === 0) return null;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('aLiquidType', new THREE.Float32BufferAttribute(liquidTypes, 1));
    geo.setAttribute('aWaterDepth', new THREE.Float32BufferAttribute(waterDepths, 1));
    geo.setIndex(new THREE.BufferAttribute(vc > 65535 ? new Uint32Array(indices) : new Uint16Array(indices), 1));
    geo.computeBoundingSphere();
    const mat = createWaterMaterial(THREE, atmo);
    waterMaterials.add(mat);
    registerTrackedAtmoMaterial(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 5;
    return { mesh, disposables: [geo, mat] };
  }

  // -------------------------------------------------------------------------
  // Dynamic Proximity WMO & M2 Object Streamer (Distance-Prioritized!)
  // -------------------------------------------------------------------------

  async function ensureWmoLoaded(w, atmo, passSignal, sessionSignal = sessionAbort?.signal) {
    const uid = w.uid;
    let rec = activeWmos.get(uid);
    const camDist = pointToAabbDist2D(camWorldX, camWorldY, w.boundsWorld);
    const wmoBias = headingPriorityBias(w.worldX, w.worldY);
    const visPrioDelta = Number.isFinite(w.visPrioDelta) ? w.visPrioDelta : 0;

    if (!rec) {
      // Reserve slot immediately to avoid duplicate fetches
      const wmoObj = new THREE.Group();
      const [sx, sy, sz] = worldToScene(w.worldX, w.worldY, w.worldZ);
      wmoObj.position.set(sx, sy, sz);
      wmoObj.rotation.order = 'YXZ';
      wmoObj.rotation.set(w.rot[0] * DEG2RAD, w.rot[1] * DEG2RAD, w.rot[2] * DEG2RAD);
      wmoObj.scale.setScalar(w.scale || 1);
      wmoObj.updateMatrixWorld(true);
      objectsRoot.add(wmoObj);

      // Per-WMO abort controller linked to sessionSignal so aborting a stale proximity pass
      // never cancels texture loads for structures that remain active in the scene!
      const wmoAbort = new AbortController();
      const onSessionEnd = () => wmoAbort.abort();
      if (sessionSignal) {
        if (sessionSignal.aborted) wmoAbort.abort();
        else sessionSignal.addEventListener('abort', onSessionEnd, { once: true });
      }

      rec = {
        uid,
        placement: w,
        obj: wmoObj,
        root: null,
        abort: wmoAbort,
        _sessionSignal: sessionSignal,
        _onSessionEnd: onSessionEnd,
        loadedGroupFids: new Set(),
        loadedDoodadIndices: new Set(),
        doodadCount: 0,
        wmoMatCache: new Map(),
        meshes: [],
        disposables: [],
      };
      activeWmos.set(uid, rec);
      stats.wmos = activeWmos.size;
    }

    const texSignal = rec.abort.signal;

    if (!rec.root) {
      let wmoRoot = wmoRootCache.get(w.fileDataId);
      if (wmoRoot) {
        wmoRootCache.delete(w.fileDataId);
        wmoRootCache.set(w.fileDataId, wmoRoot);
      } else {
        const baseRootPrio = camDist < 120
          ? (0.90 + camDist * 0.0016)
          : (camDist < 220
            ? (1.10 + (camDist - 120) * 0.0025)
            : (1.48 + Math.min(camDist - 220, 780) * 0.00045));
        const rootPrio = clamp(baseRootPrio + visPrioDelta * 0.30 + wmoBias * 0.20, 0.88, 1.95);
        const rootBytes = await fetcher.fetch(w.fileDataId, {
          priority: rootPrio,
          signal: passSignal,
          cacheBytes: true,
        });
        if (!rootBytes || passSignal?.aborted || disposed || !activeWmos.has(uid)) return;
        try {
          wmoRoot = parseWMORoot(rootBytes);
          wmoRootCache.set(w.fileDataId, wmoRoot);
        } catch {
          return;
        }
      }
      rec.root = wmoRoot;

      // For WMO-only WDT global dungeons/raids placed at (0,0,0), verify whether the
      // current yaw places the player inside/near the WMO root AABB vs flipped 180°.
      if (w.isGlobalWmo && wmoRoot?.bbMin && wmoRoot?.bbMax && !rec.orientationVerified) {
        rec.orientationVerified = true;
        const [camSxCheck, camSyCheck, camSzCheck] = worldToScene(camWorldX, camWorldY, camWorldZ);
        const measureDistToRootAabb = () => {
          rec.obj.updateMatrixWorld(true);
          let bMinX = Infinity, bMinY = Infinity, bMinZ = Infinity;
          let bMaxX = -Infinity, bMaxY = -Infinity, bMaxZ = -Infinity;
          const xs = [wmoRoot.bbMin[1], wmoRoot.bbMax[1]];
          const ys = [wmoRoot.bbMin[2], wmoRoot.bbMax[2]];
          const zs = [wmoRoot.bbMin[0], wmoRoot.bbMax[0]];
          const c = new THREE.Vector3();
          for (let ix = 0; ix < 2; ix++) {
            for (let iy = 0; iy < 2; iy++) {
              for (let iz = 0; iz < 2; iz++) {
                c.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(rec.obj.matrixWorld);
                if (c.x < bMinX) bMinX = c.x;
                if (c.y < bMinY) bMinY = c.y;
                if (c.z < bMinZ) bMinZ = c.z;
                if (c.x > bMaxX) bMaxX = c.x;
                if (c.y > bMaxY) bMaxY = c.y;
                if (c.z > bMaxZ) bMaxZ = c.z;
              }
            }
          }
          const dx = camSxCheck < bMinX ? (bMinX - camSxCheck) : (camSxCheck > bMaxX ? (camSxCheck - bMaxX) : 0);
          const dy = camSyCheck < bMinY ? (bMinY - camSyCheck) : (camSyCheck > bMaxY ? (camSyCheck - bMaxY) : 0);
          const dz = camSzCheck < bMinZ ? (bMinZ - camSzCheck) : (camSzCheck > bMaxZ ? (camSzCheck - bMaxZ) : 0);
          return Math.hypot(dx, dy, dz);
        };
        const dCur = measureDistToRootAabb();
        if (dCur > 5) {
          rec.obj.rotation.y += Math.PI;
          const dFlip = measureDistToRootAabb();
          if (dFlip >= dCur - 5) {
            rec.obj.rotation.y -= Math.PI;
            rec.obj.updateMatrixWorld(true);
          }
        }
      }

      if (wmoRoot?.lights?.length > 0) {
        updateLocalWmoLights(true);
      }
    }

    const wmoRoot = rec.root;
    if (!wmoRoot?.groups?.length || passSignal?.aborted || disposed || !activeWmos.has(uid)) return;

    // Dynamically pick newly-close WMO groups based on CURRENT camera position & frustum!
    const [camSx, camSy, camSz] = worldToScene(camWorldX, camWorldY, camWorldZ);
    const camVec = new THREE.Vector3(camSx, camSy, camSz);
    const wmoSpan = w.boundsWorld
      ? Math.max(w.boundsWorld.maxX - w.boundsWorld.minX, w.boundsWorld.maxY - w.boundsWorld.minY)
      : 0;
    const isDungeonOrInstance = Boolean(w.isGlobalWmo || currentMeta?.isInstance);
    const isMegaWmo = wmoSpan >= 250 || isDungeonOrInstance;
    const wmoGroupLimit = isDungeonOrInstance ? 900 : WMO_GROUP_DIST;
    const allowInteriors = isDungeonOrInstance
      ? camDist < 900
      : camDist < (isMegaWmo ? 380 : WMO_INTERIOR_DIST);
    const tmpCorner = new THREE.Vector3();

    // Pre-transform all group AABBs so we know upfront whether the camera is standing INSIDE
    // an enclosed mega-WMO (e.g. Ironforge 103/104 interior groups, Undercity, dungeons/raids)
    // vs an open-air city WMO (e.g. Stormwind with 200+ closed shop interiors behind walls).
    let interiorGroupCount = 0;
    for (const g of wmoRoot.groups) {
      if (g.isInterior) interiorGroupCount++;
    }
    const isEnclosedInteriorWmo = wmoRoot.groups.length > 0 && (interiorGroupCount / wmoRoot.groups.length) >= 0.65;
    let camInsideWmo = Boolean(isDungeonOrInstance || (isMegaWmo && isEnclosedInteriorWmo && camDist < 12));
    const groupCandidates = [];
    for (const g of wmoRoot.groups) {
      if (!g.fileDataId || g.fileDataId <= 0) continue;

      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      if (g.bbMin && g.bbMax) {
        const xs = [g.bbMin[1], g.bbMax[1]];
        const ys = [g.bbMin[2], g.bbMax[2]];
        const zs = [g.bbMin[0], g.bbMax[0]];
        for (let ix = 0; ix < 2; ix++) {
          for (let iy = 0; iy < 2; iy++) {
            for (let iz = 0; iz < 2; iz++) {
              tmpCorner.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(rec.obj.matrixWorld);
              if (tmpCorner.x < minX) minX = tmpCorner.x;
              if (tmpCorner.y < minY) minY = tmpCorner.y;
              if (tmpCorner.z < minZ) minZ = tmpCorner.z;
              if (tmpCorner.x > maxX) maxX = tmpCorner.x;
              if (tmpCorner.y > maxY) maxY = tmpCorner.y;
              if (tmpCorner.z > maxZ) maxZ = tmpCorner.z;
            }
          }
        }
      }
      const hasWb = Number.isFinite(minX);
      const wb = hasWb ? { minX, minY, minZ, maxX, maxY, maxZ } : null;
      const containsCam2D = hasWb
        && camSx >= minX - 4 && camSx <= maxX + 4
        && camSz >= minZ - 4 && camSz <= maxZ + 4;
      if (containsCam2D && (isEnclosedInteriorWmo || g.isInterior)) camInsideWmo = true;
      if (!rec.loadedGroupFids.has(g.fileDataId)) {
        groupCandidates.push({ g, wb, hasWb, containsCam2D });
      }
    }

    const boostAllInteriors = Boolean(isDungeonOrInstance || (camInsideWmo && isEnclosedInteriorWmo));
    const maxGroups = boostAllInteriors
      ? Math.max(240, wmoRoot.groups.length)
      : (isMegaWmo
        ? (camDist < 260 ? 180 : (camDist < 550 ? 96 : 42))
        : (camDist < 200 ? 140 : (camDist < 450 ? 64 : 28)));

    // Share ONE ShaderMaterial per (matId, hasVC, hasTwoLayer, isInterior) across all groups of this WMO,
    // prioritizing visible building textures in [0.90..1.55] and capping distant to 256px!
    const getWmoMaterial = (matId, mDef, hasVC, hasTwoLayer, isInterior, groupDist, groupPrioDelta = visPrioDelta) => {
      const effectiveInterior = Boolean(isInterior && !mDef.useExteriorLight);
      const mKey = `${matId}:${hasVC ? 1 : 0}:${hasTwoLayer ? 1 : 0}:${effectiveInterior ? 1 : 0}`;
      if (rec.wmoMatCache.has(mKey)) return rec.wmoMatCache.get(mKey);
      const blendMode = mDef.blendMode ?? 0;
      const alphaTest = blendMode === 1 ? 0.38 : 0.0;
      const transparent = blendMode >= 2;
      const mat = createWowMeshMaterial(THREE, null, currentAtmo || atmo, {
        twoSided: Boolean(mDef.twoSided || blendMode === 1),
        unlit: Boolean(mDef.unlit),
        noFog: Boolean(mDef.noFog),
        brightAtNight: Boolean(mDef.brightAtNight),
        isWindow: Boolean(mDef.isWindow),
        sidnColor: mDef.sidnColor || null,
        nightFactor: getNightFactor(),
        pointLightPositions,
        pointLightColors,
        alphaTest,
        transparent,
        useVertexColors: hasVC,
        blendMode,
        isInterior: effectiveInterior,
        isTwoLayer: hasTwoLayer,
        invertLayerBlend: Boolean(mDef.invertLayerBlend),
        emissive: mDef.emissiveStrength || 0,
      });
      registerTrackedAtmoMaterial(mat);
      rec.wmoMatCache.set(mKey, mat);
      rec.disposables.push(mat);

      const isNonLocalOutdoorInterior = Boolean(effectiveInterior && !camInsideWmo && !isDungeonOrInstance && groupDist > 35);
      const baseTexPrio = isNonLocalOutdoorInterior
        ? (1.60 + Math.min(groupDist, 600) * 0.00055)
        : (groupDist < 140
          ? (0.96 + groupDist * 0.0014)
          : (groupDist <= 280
            ? (1.16 + (groupDist - 140) * 0.0018)
            : (1.42 + Math.min(groupDist - 280, 600) * 0.00045)));
      const foliageBonus = alphaTest > 0.01 ? -0.06 : 0;
      const texPrio = clamp(baseTexPrio + foliageBonus + groupPrioDelta * 0.25, 0.90, 1.85);
      const texMaxDim = groupDist > (isBake360 ? 280 : 140) ? 256 : 512;
      const diffuseFid = mDef.diffuseTexFid || mDef.tex1 || mDef.tex2 || mDef.tex3 || 0;
      if (diffuseFid > 0) {
        const texToken = Symbol('wmoTex');
        pendingAssetTexTokens.add(texToken);
        const clearTexToken = () => pendingAssetTexTokens.delete(texToken);
        if (texSignal) {
          if (texSignal.aborted) clearTexToken();
          else texSignal.addEventListener('abort', clearTexToken, { once: true });
        }
        bindBlpTexture(diffuseFid, {
          clampS: Boolean(mDef.clampS),
          clampT: Boolean(mDef.clampT),
          priority: texPrio,
          maxDim: texMaxDim,
          signal: texSignal,
        }, tex => {
          clearTexToken();
          mat.uniforms.uMap.value = tex;
          mat.uniforms.uHasMap.value = 1.0;
          mat.uniforms.uTexFailed.value = 0.0;
          startMaterialFade(mat);
        }, 0, () => {
          clearTexToken();
          if (!texSignal?.aborted && !disposed && mat.uniforms.uHasMap.value < 0.5) {
            mat.uniforms.uTexFailed.value = 1.0;
            markDirty(1);
          }
        });
      } else {
        mat.uniforms.uTexFailed.value = 1.0;
      }
      if (hasTwoLayer && mDef.isTwoLayer && mDef.overlayTexFid > 0) {
        const texToken2 = Symbol('wmoTex2');
        pendingAssetTexTokens.add(texToken2);
        const clearTexToken2 = () => pendingAssetTexTokens.delete(texToken2);
        if (texSignal) {
          if (texSignal.aborted) clearTexToken2();
          else texSignal.addEventListener('abort', clearTexToken2, { once: true });
        }
        bindBlpTexture(mDef.overlayTexFid, {
          clampS: Boolean(mDef.clampS),
          clampT: Boolean(mDef.clampT),
          priority: Math.min(1.88, texPrio + 0.04),
          maxDim: texMaxDim,
          signal: texSignal,
        }, tex => {
          clearTexToken2();
          mat.uniforms.uMap2.value = tex;
          mat.uniforms.uHasMap2.value = 1.0;
        }, 0, () => {
          clearTexToken2();
        });
      }
      return mat;
    };

    const groupsToLoad = [];
    for (const { g, wb, hasWb, containsCam2D } of groupCandidates) {
      if (g.isInterior && !allowInteriors && !boostAllInteriors && !containsCam2D) continue;

      let d = camDist;
      if (hasWb) {
        const { minX, minY, minZ, maxX, maxY, maxZ } = wb;
        const dx = camSx < minX ? (minX - camSx) : (camSx > maxX ? (camSx - maxX) : 0);
        const dy = camSy < minY ? (minY - camSy) : (camSy > maxY ? (camSy - maxY) : 0);
        const dz = camSz < minZ ? (minZ - camSz) : (camSz > maxZ ? (camSz - maxZ) : 0);
        d = Math.hypot(dx, dy, dz);
      }
      if (!containsCam2D && d >= wmoGroupLimit) continue;
      // On open-air outdoor city WMOs (e.g. Stormwind), skip closed interior rooms > 95 yd away
      // behind exterior facades while keeping 100% of enclosed interiors (Ironforge/Undercity/dungeons)
      if (g.isInterior && !boostAllInteriors && !containsCam2D && d > 95) continue;

      let gVisDelta = visPrioDelta;
      let gInFrustum = false;
      if (isBake360) {
        gInFrustum = true;
        gVisDelta = 0;
      } else if (hasWb && cameraFrustum?.valid && tmpBox3) {
        tmpBox3.min.set(wb.minX, wb.minY, wb.minZ);
        tmpBox3.max.set(wb.maxX, wb.maxY, wb.maxZ);
        gInFrustum = cameraFrustum.intersectsBox(tmpBox3);
        if (gInFrustum) {
          gVisDelta = -0.45;
        } else {
          const gCenterWX = originX - (wb.minZ + wb.maxZ) * 0.5;
          const gCenterWY = originY - (wb.minX + wb.maxX) * 0.5;
          const gdx = gCenterWX - camWorldX;
          const gdy = gCenterWY - camWorldY;
          const glen = Math.hypot(gdx, gdy);
          const [cfx, cfy] = getCameraForwardWorld2D();
          const gdot = glen < 1e-3 ? 1 : (gdx * cfx + gdy * cfy) / glen;
          gVisDelta = (gdot < -0.15 && d > 45) ? 0.55 : 0;
        }
      }

      groupsToLoad.push({
        g,
        d,
        wb,
        containsCam2D,
        gVisDelta,
        sortKey: containsCam2D ? (-1000 + d) : (gInFrustum ? (d * 0.45) : (gVisDelta > 0 ? d * 1.9 : d)),
      });
    }

    groupsToLoad.sort((a, b) => a.sortKey - b.sortKey);
    const groupSlice = groupsToLoad.slice(0, Math.max(0, maxGroups - rec.loadedGroupFids.size));

    for (const item of groupSlice) {
      rec.loadedGroupFids.add(item.g.fileDataId);
    }

    // Stream groups via work-stealing async pool with containing-group & in-frustum priority first
    let anyTransientGroupDrop = false;
    await runAsyncPool(groupSlice, 6, async ({ g: gInfo, d: gDist, wb: groupWb, containsCam2D, gVisDelta }) => {
      if (passSignal?.aborted || disposed || !activeWmos.has(uid)) {
        rec.loadedGroupFids.delete(gInfo.fileDataId);
        return;
      }
      pendingWmoGroupFetches++;
      let gBytes = null;
      try {
        const isNonLocalOutdoorInterior = Boolean(gInfo.isInterior && !containsCam2D && !camInsideWmo && !isDungeonOrInstance);
        const baseGroupPrio = containsCam2D
          ? 0.92
          : (isNonLocalOutdoorInterior
            ? (1.58 + Math.min(gDist, 600) * 0.00060)
            : (gDist < 160
              ? (0.96 + gDist * 0.0014)
              : (gDist <= 320
                ? (1.18 + (gDist - 160) * 0.0016)
                : (1.44 + Math.min(gDist - 320, 620) * 0.00045))));
        gBytes = await fetcher.fetch(gInfo.fileDataId, {
          priority: clamp(baseGroupPrio + gVisDelta * 0.25, 0.88, 1.85),
          signal: passSignal,
        });
      } finally {
        pendingWmoGroupFetches = Math.max(0, pendingWmoGroupFetches - 1);
      }
      if (!gBytes || passSignal?.aborted || disposed || !activeWmos.has(uid)) {
        if (!fetcher.missingFids.has(gInfo.fileDataId)) {
          rec.loadedGroupFids.delete(gInfo.fileDataId);
          if (!passSignal?.aborted && !disposed && activeWmos.has(uid)) {
            anyTransientGroupDrop = true;
          }
        }
        return;
      }
      const parsed = parseWMOGroup(gBytes);
      if (!parsed || !parsed.batches.length) return;

      const byMat = new Map();
      for (const b of parsed.batches) {
        let arr = byMat.get(b.matId);
        if (!arr) {
          arr = [];
          byMat.set(b.matId, arr);
        }
        for (let k = b.startIndex; k < b.startIndex + b.count; k++) arr.push(parsed.indices[k]);
      }

      const addedMeshes = [];
      for (const [matId, idxArr] of byMat.entries()) {
        if (idxArr.length < 3) continue;
        // Out-of-range matId or untextured batch guard (fixes Ironforge grey batches)
        if (matId >= wmoRoot.materials.length) continue;
        const mDef = wmoRoot.materials[matId];
        if (!mDef || (!mDef.diffuseTexFid && !mDef.tex1 && !mDef.tex2 && !mDef.tex3)) continue;
        if ((mDef.blendMode ?? 0) > 7) continue;

        const vMap = new Map();
        const pos = [];
        const nrm = [];
        const uv = [];
        const hasVC = Boolean(parsed.colors);
        const col = hasVC ? [] : null;
        const hasTwoLayer = Boolean(mDef.isTwoLayer);
        const uv2 = hasTwoLayer ? [] : null;
        const blendAlphas = hasTwoLayer ? [] : null;
        const srcUv2 = parsed.uvs2 || parsed.uvs;
        const idx = [];
        let vc = 0;

        for (let k = 0; k < idxArr.length; k++) {
          const sv = idxArr[k];
          let dv = vMap.get(sv);
          if (dv === undefined) {
            dv = vc++;
            vMap.set(sv, dv);
            pos.push(parsed.positions[sv * 3], parsed.positions[sv * 3 + 1], parsed.positions[sv * 3 + 2]);
            nrm.push(parsed.normals[sv * 3], parsed.normals[sv * 3 + 1], parsed.normals[sv * 3 + 2]);
            uv.push(parsed.uvs[sv * 2], parsed.uvs[sv * 2 + 1]);
            if (hasVC) {
              col.push(parsed.colors[sv * 3], parsed.colors[sv * 3 + 1], parsed.colors[sv * 3 + 2]);
            }
            if (hasTwoLayer) {
              uv2.push(srcUv2[sv * 2], srcUv2[sv * 2 + 1]);
              blendAlphas.push(parsed.blendAlphas ? parsed.blendAlphas[sv] : (mDef.invertLayerBlend ? 1.0 : 0.0));
            }
          }
          idx.push(dv);
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        if (hasVC) {
          geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
        }
        if (hasTwoLayer) {
          geo.setAttribute('aUv2', new THREE.Float32BufferAttribute(uv2, 2));
          geo.setAttribute('aBlendAlpha', new THREE.Float32BufferAttribute(blendAlphas, 1));
        }
        geo.setIndex(new THREE.BufferAttribute(vc > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
        geo.computeBoundingSphere();
        geo.computeBoundingBox();

        const mat = getWmoMaterial(matId, mDef, hasVC, hasTwoLayer, Boolean(gInfo.isInterior), gDist, gVisDelta);
        const mesh = new THREE.Mesh(geo, mat);
        rec.obj.add(mesh);
        mesh.updateMatrixWorld(true);
        if (geo.boundingBox) {
          mesh.userData.worldBox = geo.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
        }
        rec.meshes.push(mesh);
        addedMeshes.push(mesh);
        rec.disposables.push(geo);
      }

      markDirty(2);
      if (rec.meshes.length > 0) {
        emitStatus(`Live 3D · ${activeWmos.size} structures · ${stats.props} props`, true);
      }

      // Spawn settle window: whenever ANY WMO group containing the player's XZ arrives
      // while !userHasMoved, re-evaluate findSpawnFloorZ (supports both upward AND downward snaps!)
      if (!userHasMoved && navMode === 'walk' && currentMeta && currentMeta.fixedEyeZ == null && addedMeshes.length > 0) {
        const [curCamSx, , curCamSz] = worldToScene(camWorldX, camWorldY, 0);
        let groupCoversCam = Boolean(
          groupWb
          && curCamSx >= groupWb.minX - 2.5 && curCamSx <= groupWb.maxX + 2.5
          && curCamSz >= groupWb.minZ - 2.5 && curCamSz <= groupWb.maxZ + 2.5,
        );
        if (!groupCoversCam) {
          for (const m of addedMeshes) {
            const mwb = m.userData?.worldBox;
            if (mwb && curCamSx >= mwb.min.x - 2.5 && curCamSx <= mwb.max.x + 2.5 && curCamSz >= mwb.min.z - 2.5 && curCamSz <= mwb.max.z + 2.5) {
              groupCoversCam = true;
              break;
            }
          }
        }
        if (groupCoversCam) {
          const floorZ = findSpawnFloorZ(camWorldX, camWorldY, currentMeta.spawnHintZ);
          if (Number.isFinite(floorZ)) {
            camWorldZ = floorZ + DEFAULT_EYE_HEIGHT;
            markDirty(2);
          }
        }
      }
    }, passSignal);

    if (anyTransientGroupDrop && !passSignal?.aborted && !disposed && activeWmos.has(uid)) {
      rec.groupRetryPasses = (rec.groupRetryPasses || 0) + 1;
      if (rec.groupRetryPasses <= 3) {
        proximityDirty = true;
      }
    }

    // Stream WMO-internal doodads asynchronously (non-blocking!) so a giant city WMO's
    // 180 internal lamps/barrels NEVER stall adjacent buildings or surrounding forests!
    if (wmoRoot.doodads.length > 0 && camDist < WMO_DOODAD_DIST && rec.loadedDoodadIndices.size < 180) {
      const setsToUse = new Set([0, w.doodadSet || 0]);
      const nearDoodads = [];
      const tmpPos = new THREE.Vector3();
      for (const sIdx of setsToUse) {
        const ds = wmoRoot.doodadSets[sIdx];
        if (!ds) continue;
        for (let k = ds.startIndex; k < ds.startIndex + ds.count && k < wmoRoot.doodads.length; k++) {
          if (rec.loadedDoodadIndices.has(k)) continue;
          const d = wmoRoot.doodads[k];
          if (!d || !d.fileDataId) continue;
          tmpPos.set(d.pos[0], d.pos[1], d.pos[2]);
          rec.obj.localToWorld(tmpPos);
          const dist = tmpPos.distanceTo(camVec);
          if (dist <= WMO_DOODAD_DIST) {
            nearDoodads.push({ k, d, dist });
          }
        }
      }
      nearDoodads.sort((a, b) => a.dist - b.dist);
      const budget = Math.max(0, 180 - rec.loadedDoodadIndices.size);
      const sliceAll = nearDoodads.slice(0, budget);
      for (const item of sliceAll) rec.loadedDoodadIndices.add(item.k);
      if (sliceAll.length > 0) {
        runAsyncPool(sliceAll, 6, async ({ d, dist }) => {
          if (passSignal?.aborted || disposed || !activeWmos.has(uid)) return;
          const holder = await attachStaticM2(d.fileDataId, rec.obj, {
            pos: d.pos,
            quat: d.quat,
            scale: d.scale,
            atmo,
            dist: dist + 140, // slightly lower priority than exterior buildings/trees
            signal: passSignal,
            texSignal: sessionSignal,
          });
          if (holder && activeWmos.has(uid)) {
            rec.doodadCount++;
            totalWmoDoodads++;
            recomputePropStats();
          }
        }, passSignal);
      }
    }
  }

  function unloadWmo(uid) {
    const rec = activeWmos.get(uid);
    if (!rec) return;
    activeWmos.delete(uid);
    if (rec._sessionSignal && rec._onSessionEnd) {
      rec._sessionSignal.removeEventListener('abort', rec._onSessionEnd);
    }
    rec.abort?.abort();
    objectsRoot?.remove(rec.obj);
    for (const d of rec.disposables) {
      foliageMaterials.delete(d);
      uvAnimatedMaterials.delete(d);
      trackedAtmoMaterials.delete(d);
      fadingMaterials.delete(d);
      d?.dispose?.();
    }
    totalWmoDoodads = Math.max(0, totalWmoDoodads - (rec.doodadCount || 0));
    stats.wmos = activeWmos.size;
    recomputePropStats();
    if (rec.root?.lights?.length > 0) {
      updateLocalWmoLights(true);
    }
  }

  async function getStaticM2(m2Fid, priority, signal) {
    if (m2ModelCache.has(m2Fid)) {
      const hit = m2ModelCache.get(m2Fid);
      m2ModelCache.delete(m2Fid);
      m2ModelCache.set(m2Fid, hit);
      return hit;
    }
    const m2Bytes = await fetcher.fetch(m2Fid, { priority, signal });
    if (!m2Bytes || signal?.aborted || disposed) return null;
    const header = parseM2Header(m2Bytes);
    if (!header || !header.sfid.length) {
      m2ModelCache.set(m2Fid, null);
      return null;
    }
    const skinBytes = await fetcher.fetch(header.sfid[0], { priority: Math.max(1.10, priority - 0.04), signal });
    if (!skinBytes || signal?.aborted || disposed) return null;
    const built = buildStaticM2Submeshes(header, skinBytes, { maxTriangles: 26000 });
    if (m2ModelCache.size >= 340) {
      m2ModelCache.delete(m2ModelCache.keys().next().value);
    }
    m2ModelCache.set(m2Fid, built);
    return built;
  }

  function ensureM2PartTexturesBound(parts, dist, signal, prioDelta = 0) {
    if (!parts || !parts.length || signal?.aborted || disposed) return;
    // Nearby exterior M2 trees/landmarks (< 220 yd) share priority 1.20..1.50 alongside
    // mid-distance WMOs so street props & foliage never starve behind distant WMO interiors.
    const baseTexPrio = dist < 220
      ? (1.20 + (dist / 220) * 0.30)
      : (1.58 + Math.min(dist - 220, 300) * 0.0016);
    const texMaxDim = dist > 140 ? 256 : 512;
    for (const part of parts) {
      if (part.bound || part.pending || !part.texFid || part.texFid <= 0) continue;
      part.pending = true;
      const isAlphaTested = (part.mat?.uniforms?.uAlphaTest?.value || 0) > 0.01 || part.blendMode === 1;
      const foliageBonus = isAlphaTested ? -0.08 : 0;
      const texPrio = clamp(baseTexPrio + foliageBonus + prioDelta * 0.45, 1.12, 2.65);
      bindBlpTexture(
        part.texFid,
        {
          clampS: part.clampS,
          clampT: part.clampT,
          priority: texPrio,
          maxDim: texMaxDim,
          signal,
        },
        tex => {
          part.bound = true;
          part.pending = false;
          part.mat.uniforms.uMap.value = tex;
          part.mat.uniforms.uHasMap.value = 1.0;
          part.mat.uniforms.uTexFailed.value = 0.0;
          startMaterialFade(part.mat);
        },
        0,
        () => {
          part.pending = false;
          if (!signal?.aborted && !disposed && !part.bound && part.mat?.uniforms?.uTexFailed) {
            part.mat.uniforms.uTexFailed.value = 1.0;
            markDirty(1);
          }
        },
      );
    }
  }

  async function getSharedM2Parts(m2Fid, atmo, dist, passSignal, prioDelta = 0, texSignal = sessionAbort?.signal) {
    const poolKey = String(m2Fid);
    if (m2GpuPool.has(poolKey)) {
      const cached = m2GpuPool.get(poolKey);
      m2GpuPool.delete(poolKey);
      m2GpuPool.set(poolKey, cached);
      ensureM2PartTexturesBound(cached, dist, texSignal || passSignal, prioDelta);
      return cached;
    }
    if (m2PoolPromises.has(poolKey)) {
      const parts = await m2PoolPromises.get(poolKey);
      if (parts && !passSignal?.aborted && !disposed) {
        ensureM2PartTexturesBound(parts, dist, texSignal || passSignal, prioDelta);
        return parts;
      }
      if (passSignal?.aborted || disposed) return null;
    }

    const buildPromise = (async () => {
      // Nearby exterior M2 props/trees (< 220 yd) share 1.15..1.45 alongside mid-distance WMOs
      // so dense cities (Boralus, Drustvar, Broken Shore, Castle Nathria) stream props immediately.
      const baseModelPrio = dist < 220
        ? (1.15 + (dist / 220) * 0.30)
        : (1.52 + Math.min(dist - 220, 300) * 0.0016);
      const modelPrio = clamp(baseModelPrio + prioDelta * 0.45, 1.10, 2.65);
      const model = await getStaticM2(m2Fid, modelPrio, passSignal);
      if (!model || !model.submeshes.length || passSignal?.aborted || disposed) return null;
      if (m2GpuPool.has(poolKey)) return m2GpuPool.get(poolKey);

      const parts = [];
      for (const sub of model.submeshes) {
        const blendMode = sub.blendMode ?? 0;
        const isFoliage = blendMode === 1;
        let minY = Number.isFinite(sub.minY) ? sub.minY : (Number.isFinite(model.minY) ? model.minY : 0);
        if (isFoliage && !Number.isFinite(sub.minY) && !Number.isFinite(model.minY) && sub.positions?.length >= 3) {
          let lo = Infinity;
          for (let i = 1; i < sub.positions.length; i += 3) {
            if (sub.positions[i] < lo) lo = sub.positions[i];
          }
          if (Number.isFinite(lo)) minY = lo;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(sub.positions, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(sub.normals, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(sub.uvs, 2));
        geo.setIndex(new THREE.BufferAttribute(sub.indices, 1));
        geo.computeBoundingSphere();

        const uvScroll = Array.isArray(sub.uvScroll) ? sub.uvScroll : [0, 0];
        const hasUvScrollU = Math.abs(uvScroll[0] || 0) > 1e-4;
        const hasUvScrollV = Math.abs(uvScroll[1] || 0) > 1e-4;
        const hasUvScroll = hasUvScrollU || hasUvScrollV;

        const mat = createWowMeshMaterial(THREE, null, currentAtmo || atmo, {
          twoSided: Boolean(sub.twoSided || blendMode === 1),
          unlit: Boolean(sub.unlit),
          noFog: Boolean(sub.noFog),
          depthWrite: sub.depthWrite !== false,
          uvScroll,
          nightFactor: getNightFactor(),
          pointLightPositions,
          pointLightColors,
          alphaTest: blendMode === 1 ? 0.36 : 0.0,
          transparent: blendMode >= 2,
          useVertexColors: false,
          blendMode,
          isFoliage,
          minY,
        });
        registerTrackedAtmoMaterial(mat);
        if (isFoliage) {
          foliageMaterials.add(mat);
        }
        if (hasUvScroll) {
          uvAnimatedMaterials.add(mat);
        }

        parts.push({
          geo,
          mat,
          texFid: sub.texFid || 0,
          clampS: hasUvScrollU ? false : Boolean(sub.clampS),
          clampT: hasUvScrollV ? false : Boolean(sub.clampT),
          maxDim: dist > 140 ? 256 : 512,
          blendMode,
          bound: false,
          pending: false,
        });
      }

      // Shared M2 GPU parts are bounded-LRU trimmed safely via trimRuntimeCaches()
      m2GpuPool.set(poolKey, parts);
      ensureM2PartTexturesBound(parts, dist, texSignal || passSignal, prioDelta);
      return parts;
    })();

    m2PoolPromises.set(poolKey, buildPromise);
    try {
      const parts = await buildPromise;
      if (parts && !passSignal?.aborted && !disposed) {
        ensureM2PartTexturesBound(parts, dist, texSignal || passSignal, prioDelta);
      }
      return parts;
    } finally {
      if (m2PoolPromises.get(poolKey) === buildPromise) {
        m2PoolPromises.delete(poolKey);
      }
    }
  }

  async function attachStaticM2(m2Fid, parentObj, { pos, rotDeg = null, quat = null, scale = 1, atmo, dist = 100, signal, texSignal = sessionAbort?.signal }) {
    if (!m2Fid || signal?.aborted || disposed) return null;
    const parts = await getSharedM2Parts(m2Fid, atmo, dist, signal, 0, texSignal);
    if (!parts || !parts.length || signal?.aborted || disposed) return null;

    const holder = new THREE.Group();
    holder.position.set(pos[0], pos[1], pos[2]);
    if (quat) {
      holder.quaternion.set(quat[0], quat[1], quat[2], quat[3]);
    } else if (rotDeg) {
      holder.rotation.order = 'YXZ';
      holder.rotation.set(rotDeg[0] * DEG2RAD, rotDeg[1] * DEG2RAD, rotDeg[2] * DEG2RAD);
    }
    holder.scale.setScalar(scale || 1);
    for (const part of parts) holder.add(new THREE.Mesh(part.geo, part.mat));
    parentObj.add(holder);
    markDirty(1);
    return holder;
  }

  /**
   * Scan ALL loaded tiles' obj0 lists around the CURRENT camera position & frustum.
   * Ranks WMOs by screen-space importance (size + distance + camera frustum + near-building bonus)
   * and M2 doodads by scale + distance + view cone, aborting stale passes whenever the player
   * walks/flies >= 42 yd so newly approached landmarks like Lion's Pride Inn jump straight to #1!
   */
  function scheduleProximityUpdate(force = false) {
    if (!sessionAbort || sessionAbort.signal.aborted || disposed) return;
    const moveDist = Math.hypot(camWorldX - lastProximityX, camWorldY - lastProximityY);
    const yawDiff = Math.abs(((yawDeg - lastProximityYaw + 540) % 360) - 180);
    if (!force && moveDist < 28 && !(hasMovedSinceYawPump && yawDiff > 55)) return;

    lastProximityX = camWorldX;
    lastProximityY = camWorldY;
    lastProximityYaw = yawDeg;
    hasMovedSinceYawPump = false;

    const pumpMoveDist = Math.hypot(camWorldX - lastPumpStartX, camWorldY - lastPumpStartY);
    if (proximityPumpRunning && proximityPassAbort && (pumpMoveDist >= 42 || (force && pumpMoveDist >= 12))) {
      proximityPassAbort.abort();
    }

    proximityDirty = true;
    if (!proximityPumpRunning) {
      runProximityPump(sessionAbort.signal);
    }
  }

  function clearInstancedDoodads() {
    for (const rec of activeInstancedDoodads.values()) {
      for (const mesh of rec.meshes) {
        objectsRoot?.remove(mesh);
        mesh?.dispose?.();
      }
    }
    activeInstancedDoodads.clear();
    recomputePropStats();
  }

  async function runProximityPump(sessionSignal) {
    if (proximityPumpRunning) return;
    proximityPumpRunning = true;
    try {
      while (proximityDirty && !sessionSignal.aborted && !disposed) {
        proximityDirty = false;
        lastPumpStartX = camWorldX;
        lastPumpStartY = camWorldY;
        updateCameraFrustum();

        const passAbort = new AbortController();
        proximityPassAbort = passAbort;
        const onSessionAbort = () => passAbort.abort();
        if (sessionSignal.aborted) {
          passAbort.abort();
          break;
        }
        sessionSignal.addEventListener('abort', onSessionAbort, { once: true });
        const passSignal = passAbort.signal;

        try {
          // 1. Gather ALL candidate WMOs & M2 doodads across ALL loaded tiles and rank by
          //    screen-space importance (size + distance + real camera frustum visibility)
          const wmoCandidates = new Map();
          const allDoodadCandidates = new Map();

          // Inject global WMOs from WMO-only dungeon/raid WDTs at top priority
          for (const gw of globalWmoPlacements) {
            if (!gw.fileDataId) continue;
            wmoCandidates.set(gw.uid, {
              ...gw,
              dist: 0,
              importance: 1_000_000,
              visPrioDelta: -0.45,
            });
          }

          for (const tile of loadedTiles.values()) {
            if (!tile.obj0) continue;
            for (const w of tile.obj0.wmos) {
              if (!w.fileDataId) continue;
              // Deduplicate cross-tile WMO FID swaps (e.g. Retail/Classic double Ironforge sharing uniqueId + position)
              const uid = w.uniqueId
                ? `${w.uniqueId}:${Math.round(w.worldX / 4)}:${Math.round(w.worldY / 4)}`
                : `${w.fileDataId}:${Math.round(w.worldX)}:${Math.round(w.worldY)}`;
              const existingCand = wmoCandidates.get(uid);
              if (existingCand) {
                const activeRec = activeWmos.get(uid);
                if (activeRec && activeRec.placement.fileDataId === existingCand.fileDataId) continue;
                if (w.fileDataId <= existingCand.fileDataId) continue;
              }
              const dist = pointToAabbDist2D(camWorldX, camWorldY, w.boundsWorld);
              if (dist <= WMO_VIEW_DIST) {
                const bb = w.boundsWorld;
                const span = bb ? Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY, 12) : 12;
                const cx = bb ? (bb.minX + bb.maxX) * 0.5 : w.worldX;
                const cy = bb ? (bb.minY + bb.maxY) * 0.5 : w.worldY;
                const vis = bb
                  ? evaluateWorldAabbVisibility(
                    bb.minX, bb.maxX,
                    bb.minY, bb.maxY,
                    Number.isFinite(bb.minZ) ? bb.minZ : (w.worldZ - 40),
                    Number.isFinite(bb.maxZ) ? bb.maxZ : (w.worldZ + 120),
                    cx, cy, dist,
                  )
                  : evaluateWorldPointVisibility(w.worldX, w.worldY, w.worldZ, dist);
                const nearBonus = dist < 75 ? (1000 + (75 - dist) * 12) : 0;
                const importance = ((span * 1.45 + 32) / (dist + 16)) * vis.importanceMult + nearBonus;
                wmoCandidates.set(uid, { ...w, uid, dist, importance, visPrioDelta: vis.fetchPrioDelta });
              }
            }
            for (const d of tile.obj0.doodads) {
              if (!d.fileDataId || d.scale < 0.05 || d.scale > 35.0) continue;
              const uid = d.uniqueId
                ? `${d.uniqueId}:${d.fileDataId}`
                : `${d.fileDataId}:${Math.round(d.worldX)}:${Math.round(d.worldY)}`;
              if (allDoodadCandidates.has(uid)) continue;
              const dist = Math.hypot(d.worldX - camWorldX, d.worldY - camWorldY);
              const minSpawnDist = (currentMeta && Math.hypot(d.worldX - originX, d.worldY - originY) < 6.0) ? 6.0 : 1.5;
              const scale = d.scale || 1;
              const m2MaxDist = scale < 0.85 ? 180 : (scale <= 1.4 ? 340 : DOODAD_VIEW_DIST);
              if (dist >= minSpawnDist && dist <= m2MaxDist) {
                const vis = evaluateWorldPointVisibility(d.worldX, d.worldY, d.worldZ, dist);
                const m2Score = ((scale * 14 + 10) / (dist + 12)) * vis.importanceMult;
                allDoodadCandidates.set(uid, { ...d, uid, dist, m2Score, inFrustum: vis.inFrustum });
              }
            }
          }

          const sortedWmos = [...wmoCandidates.values()]
            .sort((a, b) => b.importance - a.importance)
            .slice(0, maxActiveWmos);
          const keepWmoUids = new Set(sortedWmos.map(w => w.uid));

          const topDoodads = [...allDoodadCandidates.values()]
            .sort((a, b) => b.m2Score - a.m2Score)
            .slice(0, maxActiveDoodads);

          // Group exterior M2 placements by m2Fid for GPU-instanced rendering (THREE.InstancedMesh)
          const groupsByFid = new Map();
          for (const d of topDoodads) {
            let g = groupsByFid.get(d.fileDataId);
            if (!g) {
              g = {
                m2Fid: d.fileDataId,
                placements: [],
                minDist: d.dist,
                maxScore: d.m2Score,
                anyInFrustum: d.inFrustum,
                minWX: d.worldX,
                maxWX: d.worldX,
                minWY: d.worldY,
                maxWY: d.worldY,
                minWZ: d.worldZ,
                maxWZ: d.worldZ,
                maxScale: d.scale || 1,
                uids: new Set(),
              };
              groupsByFid.set(d.fileDataId, g);
            }
            g.placements.push(d);
            g.uids.add(d.uid);
            if (d.dist < g.minDist) g.minDist = d.dist;
            if (d.m2Score > g.maxScore) g.maxScore = d.m2Score;
            if (d.inFrustum) g.anyInFrustum = true;
            if (d.worldX < g.minWX) g.minWX = d.worldX;
            if (d.worldX > g.maxWX) g.maxWX = d.worldX;
            if (d.worldY < g.minWY) g.minWY = d.worldY;
            if (d.worldY > g.maxWY) g.maxWY = d.worldY;
            if (d.worldZ < g.minWZ) g.minWZ = d.worldZ;
            if (d.worldZ > g.maxWZ) g.maxWZ = d.worldZ;
            if ((d.scale || 1) > g.maxScale) g.maxScale = d.scale || 1;
          }
          const m2Groups = [];
          for (const g of groupsByFid.values()) {
            const pad = Math.min(40, g.maxScale * 8 + 4);
            const vis = isBake360
              ? { inFrustum: true, isBehind: false, importanceMult: 1.0, fetchPrioDelta: 0 }
              : (g.anyInFrustum
                ? { inFrustum: true, importanceMult: 2.6, fetchPrioDelta: -0.45 }
                : evaluateWorldAabbVisibility(
                  g.minWX - pad, g.maxWX + pad,
                  g.minWY - pad, g.maxWY + pad,
                  g.minWZ - pad, g.maxWZ + pad * 2,
                  (g.minWX + g.maxWX) * 0.5,
                  (g.minWY + g.maxWY) * 0.5,
                  g.minDist,
                ));
            g.prioDelta = vis.fetchPrioDelta;
            g.rankScore = isBake360
              ? g.maxScore
              : g.maxScore * (vis.inFrustum ? 1.35 : (vis.fetchPrioDelta > 0 ? 0.5 : 1.0));
            m2Groups.push(g);
          }
          m2Groups.sort((a, b) => b.rankScore - a.rankScore);

          // 2. Importance-ranked eviction: unload out-of-range or displaced WMOs & evicted m2Fid batches
          for (const [uid, rec] of [...activeWmos.entries()]) {
            if (rec.placement?.isGlobalWmo) continue;
            const d = pointToAabbDist2D(camWorldX, camWorldY, rec.placement.boundsWorld);
            if (
              d > WMO_VIEW_DIST + 100
              || (!keepWmoUids.has(uid) && (activeWmos.size > maxActiveWmos - 6 || d > 280))
            ) {
              unloadWmo(uid);
            }
          }
          for (const [m2Fid, rec] of [...activeInstancedDoodads.entries()]) {
            if (!groupsByFid.has(m2Fid)) {
              for (const mesh of rec.meshes) {
                objectsRoot?.remove(mesh);
                mesh?.dispose?.();
              }
              activeInstancedDoodads.delete(m2Fid);
            }
          }
          recomputePropStats();

          // 3. Stream WMOs & GPU-instanced M2 batches concurrently via work-stealing async pools
          const wmoPromise = runAsyncPool(sortedWmos, 6, async w => {
            if (passSignal.aborted || disposed) return;
            await ensureWmoLoaded(w, currentAtmo, passSignal, sessionSignal);
            emitStatus(`Live 3D · ${activeWmos.size} structures · ${stats.props} props`, true);
          }, passSignal);

          const dummy = new THREE.Object3D();
          let instBatchUpdates = 0;
          const doodadPromise = runAsyncPool(m2Groups, 12, async ({ m2Fid, placements, minDist, prioDelta, uids }) => {
            if (passSignal.aborted || disposed || !placements.length) return;

            const existing = activeInstancedDoodads.get(m2Fid);
            if (existing && existing.uids.size === uids.size) {
              let same = true;
              for (const u of uids) {
                if (!existing.uids.has(u)) {
                  same = false;
                  break;
                }
              }
              if (same) {
                ensureM2PartTexturesBound(existing.parts, minDist, sessionSignal, prioDelta);
                return;
              }
            }

            const parts = await getSharedM2Parts(m2Fid, currentAtmo, minDist, passSignal, prioDelta, sessionSignal);
            if (!parts || !parts.length || passSignal.aborted || disposed) return;

            let rec = activeInstancedDoodads.get(m2Fid);
            if (!rec || rec.parts !== parts || rec.capacity < placements.length) {
              if (rec) {
                for (const mesh of rec.meshes) {
                  objectsRoot?.remove(mesh);
                  mesh?.dispose?.();
                }
              }
              const capacity = Math.max(placements.length, Math.ceil(placements.length * 1.25));
              const meshes = [];
              for (const part of parts) {
                const im = new THREE.InstancedMesh(part.geo, part.mat, capacity);
                im.frustumCulled = false;
                objectsRoot.add(im);
                meshes.push(im);
              }
              rec = { parts, meshes, uids: new Set(uids), count: placements.length, capacity };
              activeInstancedDoodads.set(m2Fid, rec);
            }

            for (let i = 0; i < placements.length; i++) {
              const d = placements[i];
              const [sx, sy, sz] = worldToScene(d.worldX, d.worldY, d.worldZ);
              dummy.position.set(sx, sy, sz);
              dummy.rotation.order = 'YXZ';
              dummy.rotation.set(d.rot[0] * DEG2RAD, d.rot[1] * DEG2RAD, d.rot[2] * DEG2RAD);
              dummy.scale.setScalar(d.scale || 1);
              dummy.updateMatrix();
              for (const mesh of rec.meshes) {
                mesh.setMatrixAt(i, dummy.matrix);
              }
            }
            for (const mesh of rec.meshes) {
              mesh.count = placements.length;
              mesh.instanceMatrix.needsUpdate = true;
              mesh.computeBoundingSphere?.();
              mesh.frustumCulled = Boolean(mesh.boundingSphere);
            }
            rec.uids = new Set(uids);
            rec.count = placements.length;
            recomputePropStats();
            markDirty(1);
            instBatchUpdates++;
            if (instBatchUpdates % 6 === 0 || instBatchUpdates < 10) {
              emitStatus(`Live 3D · ${activeWmos.size} structures · ${stats.props} props`, true);
            }
          }, passSignal);

          await Promise.all([wmoPromise, doodadPromise]);

          if (!passSignal.aborted && !disposed) {
            trimRuntimeCaches();
            emitStatus(`Live 3D · ${activeWmos.size} structures · ${stats.props} props`, false);
          }
        } finally {
          sessionSignal.removeEventListener('abort', onSessionAbort);
          if (proximityPassAbort === passAbort) proximityPassAbort = null;
        }
      }
    } finally {
      proximityPumpRunning = false;
    }
  }

  // -------------------------------------------------------------------------
  // 5x5 Terrain Ring Manager (Seamless Upgrade/Downgrade, Zero Missing Edges!)
  // -------------------------------------------------------------------------

  function disposeTileMeshes(rec) {
    if (!rec) return;
    if (rec.pendingTexTokens?.length) {
      for (const tok of rec.pendingTexTokens) pendingTerrainTexTokens.delete(tok);
      rec.pendingTexTokens = [];
    }
    if (rec.group && worldRoot) worldRoot.remove(rec.group);
    for (const d of rec.disposables) {
      waterMaterials.delete(d);
      trackedAtmoMaterials.delete(d);
      fadingMaterials.delete(d);
      d?.dispose?.();
    }
    rec.disposables = [];
    rec.terrainMeshes = [];
  }

  function unloadTile(key) {
    const rec = loadedTiles.get(key);
    if (!rec) return;
    loadedTiles.delete(key);
    disposeTileMeshes(rec);
    stats.tiles = loadedTiles.size;
  }

  async function ensureTileAtDetail(tx, ty, targetDetail, isCenter, signal, { onRootReady = null } = {}) {
    const key = `${tx}_${ty}`;
    if (!currentWdt || signal?.aborted || disposed) {
      onRootReady?.();
      return;
    }
    const entry = currentWdt.tiles.get(key);
    if (!entry || !entry.rootADT) {
      onRootReady?.();
      return;
    }

    let rec = loadedTiles.get(key);
    if (rec && rec.detail === targetDetail && rec.built) {
      onRootReady?.();
      return;
    }

    if (!rec) {
      rec = {
        key,
        tx,
        ty,
        detail: targetDetail,
        built: false,
        hasPreview: false,
        group: new THREE.Group(),
        root: null,
        tex0: null,
        obj0: null,
        obj0IsOuterFiltered: false,
        outerObj0Pending: false,
        innerTex0Pending: false,
        innerObj0Pending: false,
        terrainMeshes: [],
        disposables: [],
        pendingTexTokens: [],
      };
      worldRoot.add(rec.group);
      loadedTiles.set(key, rec);
      stats.tiles = loadedTiles.size;
    } else {
      // Upgrading outer -> inner or downgrading inner -> outer
      // Keep existing outer mesh visible (hasPreview stays true) until inner 129x129 splat finishes!
      const wasBuiltOuter = rec.detail === 'outer' && rec.built;
      rec.detail = targetDetail;
      rec.built = false;
      if (wasBuiltOuter && targetDetail === 'inner') {
        rec.hasPreview = true;
      }
    }

    const tileVis = isCenter ? { inFrustum: true, isBehind: false, fetchPrioDelta: -0.45 } : evaluateTileVisibility(tx, ty);
    const corner = tileToWorld(tx, ty);
    const tileAhead = tileVis.inFrustum || headingPriorityBias(corner.worldX - TILE_SIZE * 0.5, corner.worldY - TILE_SIZE * 0.5) < 0;

    // Terrain chunks & inner tex0/ground BLPs ALWAYS run ahead of outer horizon tiles and WMOs!
    const rootPrio = isCenter
      ? 0.10
      : (targetDetail === 'inner'
        ? (tileAhead ? 0.18 : (tileVis.isBehind ? 0.28 : 0.22))
        : (tileAhead ? 0.50 : (tileVis.isBehind ? 0.62 : 0.55)));

    if (!rec.root) {
      const rootBytes = await fetcher.fetch(entry.rootADT, { priority: rootPrio, signal, cacheBytes: true });
      if (!rootBytes || signal?.aborted || disposed || loadedTiles.get(key) !== rec) {
        // Remove incomplete rec on transient rootADT failure so subsequent movement retries cleanly!
        if (!rec.root && !rec.built && !rec.hasPreview && loadedTiles.get(key) === rec) {
          unloadTile(key);
        }
        onRootReady?.();
        return;
      }
      if (!rec.root) {
        try {
          rec.root = parseADTRoot(rootBytes);
        } catch {
          if (!rec.built && !rec.hasPreview && loadedTiles.get(key) === rec) {
            unloadTile(key);
          }
          onRootReady?.();
          return;
        }
      }
    }

    if (isCenter && currentMeta && !userHasMoved && navMode === 'walk' && currentMeta.fixedEyeZ == null) {
      const floorZ = findSpawnFloorZ(camWorldX, camWorldY, currentMeta.spawnHintZ);
      if (Number.isFinite(floorZ) && (!Number.isFinite(currentMeta.spawnHintZ) || Math.abs(floorZ - currentMeta.spawnHintZ) <= 45)) {
        camWorldZ = floorZ + DEFAULT_EYE_HEIGHT;
        markDirty(2);
      }
      emitStatus(`Streaming ${currentMeta.name} · Terrain loaded`, true);
    }

    // Release ring waiters as soon as rootADT is parsed & spawn floor is snapped
    onRootReady?.();

    if (targetDetail === 'outer') {
      // Stale overwrite guard: never allow an in-flight outer build to clobber an inner upgrade!
      if (rec.detail !== 'outer' || signal?.aborted || disposed || loadedTiles.get(key) !== rec) return;
      disposeTileMeshes(rec);
      rec.group = new THREE.Group();
      worldRoot.add(rec.group);
      const outer = buildOuterHorizonTerrainTile(tx, ty, rec.root, entry, currentAtmo, signal);
      rec.group.add(outer.mesh);
      rec.disposables.push(...outer.disposables);
      if (outer.pendingTexTokens?.length) rec.pendingTexTokens.push(...outer.pendingTexTokens);
      const water = buildWaterMeshForTile(tx, ty, rec.root, currentAtmo);
      if (water) {
        rec.group.add(water.mesh);
        rec.disposables.push(...water.disposables);
      }
      rec.built = true;
      rec.hasPreview = true;
      markDirty(2);

      // Asynchronously stream mega-landmark / capital city WMOs (>= 140 yd span) on outer 5x5 horizon tiles
      if (entry.obj0ADT > 0 && !rec.obj0 && !rec.outerObj0Pending) {
        rec.outerObj0Pending = true;
        fetcher.fetch(entry.obj0ADT, { priority: 2.45, signal, cacheBytes: true }).then(obj0Bytes => {
          rec.outerObj0Pending = false;
          if (!obj0Bytes || signal?.aborted || disposed || loadedTiles.get(key) !== rec) return;
          if (rec.detail === 'inner' && rec.obj0 && !rec.obj0IsOuterFiltered) return;
          try {
            const parsedObj0 = parseADTObj0(obj0Bytes);
            if (rec.detail === 'inner') {
              rec.obj0 = parsedObj0;
              rec.obj0IsOuterFiltered = false;
              scheduleProximityUpdate(true);
            } else {
              const megaWmos = parsedObj0.wmos.filter(w => {
                const bb = w.boundsWorld;
                return bb && Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY) >= 140;
              });
              rec.obj0 = { wmos: megaWmos, doodads: [] };
              rec.obj0IsOuterFiltered = true;
              if (megaWmos.length > 0) {
                scheduleProximityUpdate(true);
              } else {
                scheduleProximityUpdate(false);
              }
            }
          } catch {
            // Ignore malformed outer obj0
          }
        });
      }
      return;
    }

    if (rec.detail !== 'inner' || signal?.aborted || disposed || loadedTiles.get(key) !== rec) return;

    // Instant Progressive Terrain Mesh: as soon as rootADT is parsed for an unbuilt inner tile,
    // IMMEDIATELY attach the lightweight 33x33 heightmap + mapTexture + water mesh so crossing
    // zone borders (e.g. Elwynn -> Duskwood 31_51) NEVER flashes empty sky!
    if (!rec.built && !rec.hasPreview) {
      disposeTileMeshes(rec);
      rec.group = new THREE.Group();
      worldRoot.add(rec.group);
      const preview = buildOuterHorizonTerrainTile(tx, ty, rec.root, entry, currentAtmo, signal);
      rec.group.add(preview.mesh);
      rec.terrainMeshes.push(preview.mesh);
      rec.disposables.push(...preview.disposables);
      if (preview.pendingTexTokens?.length) rec.pendingTexTokens.push(...preview.pendingTexTokens);
      const water = buildWaterMeshForTile(tx, ty, rec.root, currentAtmo);
      if (water) {
        rec.group.add(water.mesh);
        rec.disposables.push(...water.disposables);
      }
      rec.hasPreview = true;
      markDirty(2);
    }

    const tex0Prio = isCenter
      ? 0.14
      : (tileAhead ? 0.22 : (tileVis.isBehind ? 0.34 : 0.26));
    const obj0Prio = isCenter
      ? 0.52
      : (tileAhead ? 0.58 : (tileVis.isBehind ? 0.74 : 0.64));

    // Fetch tex0ADT and obj0ADT INDEPENDENTLY (never block 129x129 GPU splat mesh on obj0ADT!)
    const tex0Task = (async () => {
      if (rec.built || rec.innerTex0Pending) return;
      rec.innerTex0Pending = true;
      try {
        if (!rec.tex0 && entry.tex0ADT) {
          const retryDelays = [0, 650, 1250, 2100, 3200, 4400];
          for (let attempt = 0; attempt < retryDelays.length; attempt++) {
            if (signal?.aborted || disposed || loadedTiles.get(key) !== rec || rec.detail !== 'inner') return;
            if (fetcher.missingFids.has(entry.tex0ADT)) break;
            if (retryDelays[attempt] > 0) {
              await new Promise(r => setTimeout(r, retryDelays[attempt]));
              if (signal?.aborted || disposed || loadedTiles.get(key) !== rec || rec.detail !== 'inner') return;
            }
            const tex0Bytes = await fetcher.fetch(entry.tex0ADT, { priority: tex0Prio, signal, cacheBytes: true });
            if (signal?.aborted || disposed || loadedTiles.get(key) !== rec || rec.detail !== 'inner') return;
            if (tex0Bytes && !rec.tex0) {
              try {
                rec.tex0 = parseADTTex0(tex0Bytes, { hasBigAlpha: currentWdt.hasBigAlpha });
                break;
              } catch {
                rec.tex0 = null;
                break;
              }
            }
          }
        }
        if (signal?.aborted || disposed || loadedTiles.get(key) !== rec || rec.detail !== 'inner') return;

        // NEVER destroy a textured mapTexture preview to replace it with an untextured placeholderGroundTex mesh!
        if (!rec.tex0 && rec.hasPreview) {
          rec.built = true;
          markDirty(2);
          ensureMinimapTileCached(tx, ty, entry, signal, isCenter ? 2.10 : 2.22);
          return;
        }

        // Seamlessly replace lightweight preview with full 129x129 GPU splat terrain
        disposeTileMeshes(rec);
        rec.group = new THREE.Group();
        worldRoot.add(rec.group);
        const terrain = buildGpuSplatTerrainTile(tx, ty, rec.root, rec.tex0, currentAtmo, isCenter, signal);
        rec.group.add(terrain.group);
        rec.terrainMeshes.push(...terrain.terrainMeshes);
        rec.disposables.push(...terrain.disposables);
        if (terrain.pendingTexTokens?.length) rec.pendingTexTokens.push(...terrain.pendingTexTokens);

        const water = buildWaterMeshForTile(tx, ty, rec.root, currentAtmo);
        if (water) {
          rec.group.add(water.mesh);
          rec.disposables.push(...water.disposables);
        }
        rec.built = true;
        rec.hasPreview = false;
        markDirty(3);

        // Minimap tile thumbnails stay behind 3D terrain chunks & WMOs (2.10-2.40)
        ensureMinimapTileCached(tx, ty, entry, signal, isCenter ? 2.10 : 2.22);
      } finally {
        rec.innerTex0Pending = false;
      }
    })();

    const obj0Task = (async () => {
      const needsFullObj0 = !rec.obj0 || rec.obj0IsOuterFiltered;
      if (needsFullObj0 && entry.obj0ADT && !rec.innerObj0Pending) {
        rec.innerObj0Pending = true;
        try {
          const obj0Bytes = await fetcher.fetch(entry.obj0ADT, { priority: obj0Prio, signal, cacheBytes: true });
          if (signal?.aborted || disposed || loadedTiles.get(key) !== rec || rec.detail !== 'inner') return;
          if (obj0Bytes) {
            try {
              rec.obj0 = parseADTObj0(obj0Bytes);
              rec.obj0IsOuterFiltered = false;
            } catch {
              rec.obj0 = null;
            }
          }
        } finally {
          rec.innerObj0Pending = false;
        }
      }
      if (signal?.aborted || disposed || loadedTiles.get(key) !== rec || rec.detail !== 'inner') return;

      if (rec.obj0) {
        if (isCenter && currentMeta && !userHasMoved && navMode === 'walk' && currentMeta.fixedEyeZ == null) {
          const hasCoveringWmo = rec.obj0.wmos.some(w => pointToAabbDist2D(camWorldX, camWorldY, w.boundsWorld) <= 10);
          if (!hasCoveringWmo) {
            const floorZ = findSpawnFloorZ(camWorldX, camWorldY, currentMeta.spawnHintZ);
            if (Number.isFinite(floorZ)) {
              camWorldZ = floorZ + DEFAULT_EYE_HEIGHT;
              markDirty(2);
            }
          }
        }
        scheduleProximityUpdate(true);
      } else if (isCenter && currentMeta && !userHasMoved && navMode === 'walk' && currentMeta.fixedEyeZ == null) {
        const floorZ = findSpawnFloorZ(camWorldX, camWorldY, currentMeta.spawnHintZ);
        if (Number.isFinite(floorZ)) {
          camWorldZ = floorZ + DEFAULT_EYE_HEIGHT;
          markDirty(2);
        }
      }
    })();

    await Promise.all([tex0Task, obj0Task]);
  }

  function updateStreamingRing() {
    if (!currentWdt || currentWdt.tiles.size === 0 || !sessionAbort || sessionAbort.signal.aborted || disposed) return;
    const t = worldToTile(camWorldX, camWorldY);
    const nextKey = `${t.tx}_${t.ty}`;
    if (nextKey === activeTileKey) return;
    activeTileKey = nextKey;
    const signal = sessionAbort.signal;
    updateCameraFrustum();

    // 1. Unload tiles outside the 5x5 horizon (Chebyshev distance > 2)
    for (const [key, rec] of [...loadedTiles.entries()]) {
      if (Math.max(Math.abs(rec.tx - t.tx), Math.abs(rec.ty - t.ty)) > 2) {
        unloadTile(key);
      }
    }

    // 1b. Prefetch all 25 CASC terrain minimap tiles across the 5x5 window (2.10-2.40, never ahead of 3D terrain!)
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const mtx = t.tx + dx;
        const mty = t.ty + dy;
        ensureMinimapTileCached(
          mtx,
          mty,
          currentWdt.tiles.get(`${mtx}_${mty}`),
          signal,
          2.10 + (Math.abs(dx) + Math.abs(dy)) * 0.075,
        );
      }
    }

    // 2. Non-blocking Streaming Ring: sort inner neighbors and outer horizon tiles by camera
    //    frustum visibility, snap spawn floor on center rootADT first, then launch ALL inner
    //    neighbors and ALL 16 outer tiles concurrently (strict priority queue orders everything!).
    const sortTilesByView = coords => coords
      .map(([dx, dy]) => {
        const vis = evaluateTileVisibility(t.tx + dx, t.ty + dy);
        return { dx, dy, rank: (vis.inFrustum ? -2 : (vis.isBehind ? 2 : 0)) + (Math.abs(dx) + Math.abs(dy)) * 0.1 };
      })
      .sort((a, b) => a.rank - b.rank)
      .map(({ dx, dy }) => [dx, dy]);

    const innerNeighbors = sortTilesByView([
      [0, -1], [0, 1], [-1, 0], [1, 0],
      [-1, -1], [1, -1], [-1, 1], [1, 1],
    ]);
    const outerCoordsRaw = [];
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === 2) outerCoordsRaw.push([dx, dy]);
      }
    }
    const outerCoords = sortTilesByView(outerCoordsRaw);

    (async () => {
      // Wait only for center rootADT (instant height snap + preview) before unleashing all neighbors + outer ring
      let resolveCenterRoot;
      const centerRootPromise = new Promise(r => { resolveCenterRoot = r; });
      const centerFullPromise = ensureTileAtDetail(t.tx, t.ty, 'inner', true, signal, {
        onRootReady: resolveCenterRoot,
      });
      await centerRootPromise;
      if (signal.aborted || disposed) return;

      // Launch inner neighbors and outer 5x5 horizon tiles concurrently — never stall outer tiles behind inner obj0!
      await Promise.all([
        centerFullPromise,
        ...innerNeighbors.map(([dx, dy]) => ensureTileAtDetail(t.tx + dx, t.ty + dy, 'inner', false, signal)),
        ...outerCoords.map(([dx, dy]) => ensureTileAtDetail(t.tx + dx, t.ty + dy, 'outer', false, signal)),
      ]);
      if (!signal.aborted && !disposed) {
        trimRuntimeCaches();
      }
    })();
  }

  // -------------------------------------------------------------------------
  // Public Location Loader
  // -------------------------------------------------------------------------

  async function ensureInitialized() {
    if (disposed) return false;
    if (renderer) return true;
    if (!initPromise) {
      initPromise = (async () => {
        THREE = await loadThree();
        if (disposed || !container) return false;

        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        maxAnisotropy = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);
        hasS3tc = Boolean(
          renderer.extensions?.has?.('WEBGL_compressed_texture_s3tc')
          && renderer.extensions?.has?.('WEBGL_compressed_texture_s3tc_srgb'),
        );

        const canvas = renderer.domElement;
        canvas.className = 'sv-canvas sv-canvas--live3d';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.display = 'block';
        canvas.addEventListener('webglcontextlost', handleContextLost, false);
        container.appendChild(canvas);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.4, 4800);
        cameraFrustum = new CameraFrustum();
        frustumProjScreenMatrix = new THREE.Matrix4();
        tmpBox3 = new THREE.Box3();
        tmpLightPos = new THREE.Vector3();
        raycaster = new THREE.Raycaster();
        worldRoot = new THREE.Group();
        objectsRoot = new THREE.Group();
        scene.add(worldRoot);
        scene.add(objectsRoot);

        skyboxController = createWowSkyboxController(THREE, {
          fetcher,
          parseM2Header,
          buildStaticM2Submeshes,
          bindBlpTexture,
          scene,
          onDirty: () => markDirty(2),
          biome: baseAtmoKey,
          timeOfDay,
          enableCascM2: true,
        });
        currentAtmo = skyboxController.getAtmosphereState();

        weatherMesh = createWeatherSystem(THREE);
        weatherMesh.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
        scene.add(weatherMesh);
        syncWeatherSystem();

        // Google Street View style glowing 3D ground disc cursor
        const discGroup = new THREE.Group();
        const outerRing = new THREE.Mesh(
          new THREE.RingGeometry(1.15, 1.55, 32),
          new THREE.MeshBasicMaterial({ color: 0xf0c05a, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false }),
        );
        const innerDisc = new THREE.Mesh(
          new THREE.RingGeometry(0.01, 1.12, 32),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }),
        );
        discGroup.add(innerDisc, outerRing);
        discGroup.visible = false;
        discGroup.renderOrder = 25;
        scene.add(discGroup);
        groundCursorMesh = discGroup;

        resize();
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => resize());
          resizeObserver.observe(container);
        }

        container.addEventListener('pointerdown', onPointerDown);
        container.addEventListener('pointermove', onPointerMove);
        container.addEventListener('pointerup', onPointerUp);
        container.addEventListener('pointercancel', onPointerUp);
        container.addEventListener('lostpointercapture', onPointerUp);
        container.addEventListener('pointerleave', onPointerLeave);
        container.addEventListener('wheel', onWheel, { passive: false });
        container.addEventListener('gesturestart', onGesture, { passive: false });
        container.addEventListener('gesturechange', onGesture, { passive: false });
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', clearMovementInput);

        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
        return true;
      })();
    }
    return initPromise;
  }

  function disposeM2GpuPool() {
    for (const parts of m2GpuPool.values()) {
      for (const p of parts) {
        foliageMaterials.delete(p.mat);
        uvAnimatedMaterials.delete(p.mat);
        trackedAtmoMaterials.delete(p.mat);
        fadingMaterials.delete(p.mat);
        p.geo?.dispose?.();
        p.mat?.dispose?.();
      }
    }
    m2GpuPool.clear();
  }

  function clearWorldSession() {
    if (proximityPassAbort) {
      proximityPassAbort.abort();
      proximityPassAbort = null;
    }
    if (sessionAbort) {
      sessionAbort.abort();
      sessionAbort = null;
    }
    if (retryTimerId) {
      clearTimeout(retryTimerId);
      retryTimerId = null;
    }
    const droppedRetries = failedTexRetries.splice(0);
    for (const item of droppedRetries) item.onGiveUp?.();

    for (const key of [...loadedTiles.keys()]) unloadTile(key);
    for (const uid of [...activeWmos.keys()]) unloadWmo(uid);
    clearInstancedDoodads();
    totalWmoDoodads = 0;
    m2PoolPromises.clear();
    waterMaterials.clear();
    fadingMaterials.clear();
    minimapTileCanvases.clear();
    minimapFetchingKeys.clear();
    pendingTerrainTexTokens.clear();
    pendingAssetTexTokens.clear();
    pendingWmoGroupFetches = 0;

    // Cache coherence: whenever blpTexCache is disposed/cleared, ALWAYS also dispose & clear
    // m2GpuPool (after instanced M2 meshes are already cleared above) so zero materials ever
    // point to disposed WebGL textures! Protect active skybox M2 textures.
    if (blpTexCache.size > 1400) {
      const skyUsed = new Set();
      if (skyboxController?.m2Container) {
        skyboxController.m2Container.traverse(child => {
          const u = child?.material?.uniforms;
          if (u?.uMap?.value) skyUsed.add(u.uMap.value);
        });
      }
      disposeM2GpuPool();
      for (const [k, tex] of [...blpTexCache.entries()]) {
        if (skyUsed.has(tex)) continue;
        blpTexCache.delete(k);
        tex?.dispose?.();
      }
    } else if (m2GpuPool.size > 400) {
      disposeM2GpuPool();
    } else {
      // Reset any in-flight texture pending flags from aborted session so surviving parts self-heal
      for (const parts of m2GpuPool.values()) {
        for (const p of parts) p.pending = false;
      }
    }

    globalWmoPlacements = [];
    pointLightColors.fill(0);
    lastLightsCamX = Infinity;
    lastLightsCamY = Infinity;
    lastLightsCamZ = Infinity;
    ravensViewActive = false;
    ravensSavedPose = null;
    ravensSwoop = null;
    activeTileKey = '';
    lastProximityX = Infinity;
    lastProximityY = Infinity;
    lastProximityYaw = 0;
    lastYawProximityAt = 0;
    lastPumpStartX = Infinity;
    lastPumpStartY = Infinity;
    hasMovedSinceYawPump = false;
    proximityDirty = false;
    walkGlide = null;
    walkVelZ = 0;
    isGrounded = true;
    walkBobPhase = 0;
    walkBobOffset = 0;
    virtualFwd = 0;
    virtualRight = 0;
    virtualUp = 0;
    atmoTransition = null;
    lastBiomeCheckAt = 0;
    hoveredGroundHit = null;
    if (groundCursorMesh) groundCursorMesh.visible = false;
    stats = { tiles: 0, wmos: 0, props: 0, phase: 'idle' };
  }

  async function loadLocation(meta) {
    if (!meta) return false;
    const myGen = ++loadGen;
    const preAtmoKey = meta.atmosphere || inferAtmosphereForPoint(meta.regionId, meta.worldX, meta.worldY, meta.zoneId);
    baseAtmoKey = ATMOSPHERE_PRESETS[preAtmoKey] ? preAtmoKey : 'elwynn';
    if (meta.timeOfDay && VALID_TIME_MODES.has(meta.timeOfDay)) {
      timeOfDay = meta.timeOfDay;
    }
    const ok = await ensureInitialized();
    if (!ok || disposed || myGen !== loadGen) return false;

    clearWorldSession();
    sessionAbort = new AbortController();
    const signal = sessionAbort.signal;

    const regionInfo = CASC_WORLD_REGIONS[meta.regionId] || CASC_WORLD_REGIONS['eastern-kingdoms'];
    const wdtFid = meta.wdtFid || regionInfo.wdtFid;
    const atmoKey = meta.atmosphere || inferAtmosphereForPoint(meta.regionId, meta.worldX, meta.worldY, meta.zoneId);
    baseAtmoKey = ATMOSPHERE_PRESETS[atmoKey] ? atmoKey : 'elwynn';
    const skyBiomeKey = atmoKey || baseAtmoKey;
    if (meta.timeOfDay && VALID_TIME_MODES.has(meta.timeOfDay)) {
      timeOfDay = meta.timeOfDay;
    }
    const baseAtmo = ATMOSPHERE_PRESETS[baseAtmoKey] || ATMOSPHERE_PRESETS.elwynn;
    const resolvedAtmo = resolveTimeOfDayAtmosphere(baseAtmo, timeOfDay);
    displayAtmo = toLerpAtmo(THREE, resolvedAtmo);
    targetAtmo = cloneLerpAtmo(displayAtmo);
    atmoTransition = null;
    currentMeta = {
      ...meta,
      wdtFid,
      atmosphere: baseAtmoKey,
      skyBiomeKey,
      isInstance: Boolean(meta.isInstance || meta.isWmoOnly || meta.category === 'raid' || meta.category === 'dungeon' || meta.category === 'cave'),
    };

    if (skyboxController) {
      skyboxController.setBiome(skyBiomeKey, { timeOfDay, durationMs: 0 });
      currentAtmo = skyboxController.getAtmosphereState();
    } else {
      currentAtmo = displayAtmo;
    }
    placeholderGroundTex?.dispose?.();
    placeholderGroundTex = makePlaceholderGroundTexture(currentAtmo || displayAtmo);
    applyAtmosphereToScene(currentAtmo || displayAtmo);
    if (meta.weather && VALID_WEATHER_MODES.has(meta.weather)) {
      weatherMode = meta.weather;
    }
    syncWeatherSystem();

    originX = meta.worldX;
    originY = meta.worldY;
    camWorldX = meta.worldX;
    camWorldY = meta.worldY;
    camWorldZ = meta.fixedEyeZ != null
      ? meta.fixedEyeZ
      : (Number.isFinite(meta.spawnHintZ) ? meta.spawnHintZ + DEFAULT_EYE_HEIGHT : 60);
    yawDeg = wrapDeg(meta.headingDeg ?? 0);
    pitchDeg = clamp(meta.pitchDeg ?? 0, -82, 82);
    if (Number.isFinite(meta.fov)) {
      fov = clamp(meta.fov, 32, 95);
      targetFov = fov;
      if (camera) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    if (meta.navMode === 'fly' || meta.navMode === 'walk') {
      navMode = meta.navMode;
      onModeChange?.(navMode);
    }
    userHasMoved = false;
    markDirty(4);

    emitOrientation();
    emitPosition();
    emitStatus(`Connecting to Blizzard CASC · ${meta.name || regionInfo.name}…`, true);

    let wdt = wdtCache.get(wdtFid);
    if (!wdt) {
      const wdtBytes = await fetcher.fetch(wdtFid, { priority: 0, signal, cacheBytes: true });
      if (signal.aborted || myGen !== loadGen || disposed) return false;
      if (!wdtBytes) {
        emitStatus('Could not reach CASC map data — try 360° Pano mode', false);
        return false;
      }
      wdt = parseWDT(wdtBytes);
      wdtCache.set(wdtFid, wdt);
    }
    if (signal.aborted || myGen !== loadGen || disposed) return false;
    currentWdt = wdt;

    // Build synthetic global WMO placements for WMO-only dungeon/raid WDTs (e.g. Molten Core, Onyxia's Lair, BRD, Wailing Caverns)
    globalWmoPlacements = [];
    if (wdt.isWmoOnly || (Array.isArray(wdt.globalWmos) && wdt.globalWmos.length > 0)) {
      const rawGlobals = Array.isArray(wdt.globalWmos) ? wdt.globalWmos : [];
      for (let idx = 0; idx < rawGlobals.length; idx++) {
        const gw = rawGlobals[idx];
        const fid = (gw.fileDataId && gw.fileDataId > 0)
          ? gw.fileDataId
          : (currentMeta.wmoFid > 0 ? currentMeta.wmoFid : 0);
        if (!fid) continue;
        const bb = gw.boundsWorld;
        const hasValidBb = bb && (bb.maxX - bb.minX > 1 || bb.maxY - bb.minY > 1);
        const isZeroOrigin = Math.abs(gw.worldX || 0) < 1e-3 && Math.abs(gw.worldY || 0) < 1e-3;
        const rot = Array.isArray(gw.rot) ? [gw.rot[0] || 0, gw.rot[1] || 0, gw.rot[2] || 0] : [0, 0, 0];
        if (isZeroOrigin && Math.abs(rot[0]) < 0.01 && Math.abs(rot[1]) < 0.01 && Math.abs(rot[2]) < 0.01) {
          rot[1] = 180;
        }
        globalWmoPlacements.push({
          ...gw,
          fileDataId: fid,
          rot,
          boundsWorld: hasValidBb ? bb : {
            minX: camWorldX - 2500,
            maxX: camWorldX + 2500,
            minY: camWorldY - 2500,
            maxY: camWorldY + 2500,
            minZ: -2000,
            maxZ: 2000,
          },
          isGlobalWmo: true,
          uid: `global:${gw.uniqueId || idx}:${fid}`,
        });
      }
      if (globalWmoPlacements.length === 0 && currentMeta.wmoFid > 0) {
        globalWmoPlacements.push({
          fileDataId: currentMeta.wmoFid,
          nameId: currentMeta.wmoFid,
          uniqueId: 1,
          worldX: 0,
          worldY: 0,
          worldZ: 0,
          rot: [0, 180, 0],
          boundsWorld: {
            minX: camWorldX - 2500,
            maxX: camWorldX + 2500,
            minY: camWorldY - 2500,
            maxY: camWorldY + 2500,
            minZ: -2000,
            maxZ: 2000,
          },
          scale: 1,
          flags: 0x8,
          doodadSet: 0,
          isGlobalWmo: true,
          uid: `global:0:${currentMeta.wmoFid}`,
        });
      }
    }

    const initTile = worldToTile(camWorldX, camWorldY);
    if (!wdt.isWmoOnly && !wdt.tiles.has(`${initTile.tx}_${initTile.ty}`) && wdt.tileList.length > 0) {
      let bestTile = null;
      let bestDist = Infinity;
      for (const candidate of wdt.tileList) {
        if (!candidate.rootADT) continue;
        const d = Math.hypot(candidate.tx - initTile.tx, candidate.ty - initTile.ty);
        if (d < bestDist) {
          bestDist = d;
          bestTile = candidate;
        }
      }
      if (bestTile) {
        const c = tileToWorld(bestTile.tx, bestTile.ty);
        camWorldX = c.worldX - TILE_SIZE * 0.5;
        camWorldY = c.worldY - TILE_SIZE * 0.5;
        originX = camWorldX;
        originY = camWorldY;
        currentMeta.worldX = camWorldX;
        currentMeta.worldY = camWorldY;
      }
    }

    updateCameraFrustum();
    if (wdt.tiles.size > 0) {
      updateStreamingRing();
    }
    if (globalWmoPlacements.length > 0) {
      scheduleProximityUpdate(true);
    }
    return true;
  }

  // -------------------------------------------------------------------------
  // Input Handlers (Drag-to-Look, Click-to-Walk Ground Disc, WASD, Fly)
  // -------------------------------------------------------------------------

  function updateGroundHoverCursor(clientX, clientY) {
    if (!movementEnabled || !groundCursorMesh || !raycaster || !camera || !container || navMode !== 'walk') {
      if (groundCursorMesh) groundCursorMesh.visible = false;
      hoveredGroundHit = null;
      return;
    }
    const now = performance.now();
    if (now - lastHoverRaycastAt < 28) return;
    lastHoverRaycastAt = now;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = 160;

    const [camSx, , camSz] = worldToScene(camWorldX, camWorldY, camWorldZ);
    const hits = raycaster.intersectObjects(getAllWalkableMeshesNear(camSx, camSz, 165), false);
    for (const hit of hits) {
      if (hit.distance < 3.5) continue;
      const normal = new THREE.Vector3(0, 1, 0);
      if (hit.face?.normal) {
        normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).normalize();
      }
      if (normal.y < 0.45) continue;
      hoveredGroundHit = { point: hit.point.clone(), normal };
      groundCursorMesh.position.copy(hit.point).addScaledVector(normal, 0.14);
      groundCursorMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      groundCursorMesh.scale.setScalar(clamp(hit.distance * 0.032, 0.7, 2.4));
      groundCursorMesh.visible = true;
      container.style.cursor = 'pointer';
      markDirty(1);
      return;
    }

    hoveredGroundHit = null;
    if (groundCursorMesh.visible) {
      groundCursorMesh.visible = false;
      markDirty(1);
    }
    container.style.cursor = isDragging ? 'grabbing' : 'grab';
  }

  function startWalkGlideTo(scenePoint) {
    const [wx, wy, wz] = sceneToWorld(scenePoint.x, scenePoint.y, scenePoint.z);
    const dist = Math.hypot(wx - camWorldX, wy - camWorldY);
    if (dist < 1.2) return;
    userHasMoved = true;
    walkVelZ = 0;
    isGrounded = true;
    walkGlide = {
      startX: camWorldX,
      startY: camWorldY,
      startZ: camWorldZ,
      endX: wx,
      endY: wy,
      endZ: wz + DEFAULT_EYE_HEIGHT,
      startTime: performance.now(),
      duration: clamp(dist * 16, 300, 820),
    };
  }

  function onPointerDown(event) {
    if (disposed || event.defaultPrevented || (event.button && event.button !== 0)
      || event.target?.closest?.('button, a, input, select, textarea, [role="button"]')) return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try { container?.setPointerCapture?.(event.pointerId); } catch { /* ignore */ }

    if (activePointers.size === 1) {
      isDragging = true;
      didDragMove = false;
      pointerDownPos = { x: event.clientX, y: event.clientY };
      lastPointer = { x: event.clientX, y: event.clientY };
      velYaw = 0;
      velPitch = 0;
      container?.classList.add('is-dragging');
    } else if (activePointers.size === 2) {
      isDragging = false;
      didDragMove = true;
      velYaw = velPitch = 0;
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  }

  function onPointerMove(event) {
    if (disposed) return;
    if (!activePointers.has(event.pointerId)) {
      if (event.pointerType !== 'touch') updateGroundHoverCursor(event.clientX, event.clientY);
      return;
    }
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.size === 2) {
      if (!zoomEnabled) return;
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) targetFov = clamp(targetFov + (lastPinchDist - dist) * 0.14, 32, 95);
      lastPinchDist = dist;
      return;
    }

    if (!isDragging) return;
    if (Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y) > 6) {
      didDragMove = true;
      if (groundCursorMesh) groundCursorMesh.visible = false;
    }

    const dx = event.clientX - lastPointer.x;
    const dy = event.clientY - lastPointer.y;
    lastPointer = { x: event.clientX, y: event.clientY };
    const sens = (fov / 70) * 0.21;
    yawDeg = wrapDeg(yawDeg - dx * sens);
    pitchDeg = clamp(pitchDeg + dy * sens, -82, 82);
    velYaw = -dx * sens * 0.45;
    velPitch = dy * sens * 0.45;
    emitOrientation();
  }

  function onPointerUp(event) {
    if (disposed || !activePointers.has(event.pointerId)) return;
    const wasSingle = activePointers.size === 1;
    activePointers.delete(event.pointerId);
    try { container?.releasePointerCapture?.(event.pointerId); } catch { /* ignore */ }
    if (event.type !== 'pointerup') {
      didDragMove = true;
      velYaw = velPitch = 0;
    }
    if (activePointers.size < 2) {
      lastPinchDist = 0;
    } else if (activePointers.size === 2) {
      const [first, second] = activePointers.values();
      lastPinchDist = Math.hypot(first.x - second.x, first.y - second.y);
    }
    if (activePointers.size === 0) {
      isDragging = false;
      container?.classList.remove('is-dragging');
      if (movementEnabled && wasSingle && !didDragMove && navMode === 'walk'
          && Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y) <= 6) {
        lastHoverRaycastAt = 0;
        updateGroundHoverCursor(event.clientX, event.clientY);
        if (hoveredGroundHit?.point) startWalkGlideTo(hoveredGroundHit.point);
      }
    } else if (activePointers.size === 1) {
      const [pt] = activePointers.values();
      lastPointer = { ...pt };
      isDragging = true;
    }
  }

  function onPointerLeave() {
    if (groundCursorMesh) groundCursorMesh.visible = false;
    hoveredGroundHit = null;
  }

  function onWheel(event) {
    if (disposed || !zoomEnabled || !event.deltaY) return;
    event.preventDefault();
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1;
    const delta = clamp(event.deltaY * scale, -140, 140) * 0.045;
    targetFov = clamp(targetFov + delta, 32, 95);
  }

  function onGesture(event) {
    if (disposed) return;
    event.preventDefault();
  }

  function handleContextLost(event) {
    event.preventDefault();
    if (!disposed) onContextLost?.();
  }

  function triggerJump() {
    if (disposed || !movementEnabled || navMode !== 'walk') return false;
    if (!isGrounded) return false;
    walkGlide = null;
    walkVelZ = 11.8;
    isGrounded = false;
    userHasMoved = true;
    markDirty(2);
    return true;
  }

  function setVirtualMove(fwd = 0, right = 0, up = 0) {
    virtualFwd = Number.isFinite(fwd) ? clamp(fwd, -1, 1) : 0;
    virtualRight = Number.isFinite(right) ? clamp(right, -1, 1) : 0;
    virtualUp = Number.isFinite(up) ? clamp(up, -1, 1) : 0;
    if (virtualFwd !== 0 || virtualRight !== 0 || virtualUp !== 0) {
      walkGlide = null;
      userHasMoved = true;
      markDirty(2);
    }
  }

  function onDeviceOrientation(event) {
    if (!gyroEnabled || disposed) return;
    if (!Number.isFinite(event.alpha) || !Number.isFinite(event.beta)) return;
    if (gyroBaseAlpha === null) {
      gyroBaseAlpha = event.alpha;
      gyroStartYaw = yawDeg;
    }
    const deltaAlpha = gyroBaseAlpha - event.alpha;
    gyroTargetYaw = wrapDeg(gyroStartYaw + deltaAlpha);
    gyroTargetPitch = clamp(event.beta - 75, -82, 82);
    markDirty(2);
  }

  async function setGyroEnabled(enable) {
    const request = ++gyroRequest;
    if (disposed || typeof window === 'undefined' || typeof window.DeviceOrientationEvent === 'undefined') {
      return false;
    }
    if (!enable) {
      gyroEnabled = false;
      gyroBaseAlpha = null;
      gyroTargetYaw = null;
      gyroTargetPitch = null;
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      return false;
    }
    if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const perm = await window.DeviceOrientationEvent.requestPermission();
        if (disposed || request !== gyroRequest || perm !== 'granted') return false;
      } catch {
        return false;
      }
    }
    gyroEnabled = true;
    gyroBaseAlpha = null;
    gyroTargetYaw = null;
    gyroTargetPitch = null;
    window.addEventListener('deviceorientation', onDeviceOrientation);
    return true;
  }

  function syncCameraAndSceneForRender(nowMs = performance.now(), includeWalkBob = true, dtSec = 0.016) {
    if (!camera) return;
    const yawRad = yawDeg * DEG2RAD;
    const pitchRad = pitchDeg * DEG2RAD;
    const fwdX = Math.sin(yawRad);
    const fwdZ = -Math.cos(yawRad);
    const [cx, cyBase, cz] = worldToScene(camWorldX, camWorldY, camWorldZ);
    const cy = cyBase + (includeWalkBob && navMode === 'walk' && isGrounded ? walkBobOffset : 0);
    camera.position.set(cx, cy, cz);
    const cosP = Math.cos(pitchRad);
    camera.lookAt(cx + fwdX * cosP * 50, cy + Math.sin(pitchRad) * 50, cz + fwdZ * cosP * 50);
    camera.updateMatrixWorld(true);
    if (cameraFrustum && frustumProjScreenMatrix) {
      frustumProjScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      cameraFrustum.setFromProjectionMatrix(frustumProjScreenMatrix);
    }

    const timeSec = nowMs * 0.001;
    if (skyboxController) {
      const skyAnimating = skyboxController.update(camera.position, dtSec, timeSec);
      if (skyAnimating || skyboxController.isTransitioning()) {
        syncTrackedAtmoFromSkybox();
        markDirty(2);
      }
    }
    if (weatherMesh && weatherMesh.visible) {
      weatherMesh.material.uniforms.uTime.value = timeSec;
      weatherMesh.material.uniforms.uCamPos.value.set(cx, cy, cz);
    }
    for (const wm of waterMaterials) {
      wm.uniforms.uTime.value = timeSec;
    }
    for (const fm of foliageMaterials) {
      fm.uniforms.uTime.value = timeSec;
    }
    for (const um of uvAnimatedMaterials) {
      um.uniforms.uTime.value = timeSec;
    }
  }

  function captureSnapshot() {
    if (disposed || !renderer || !scene || !camera) return null;
    syncCameraAndSceneForRender(performance.now(), false);
    renderer.render(scene, camera);
    try {
      return renderer.domElement.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  function countUnbuiltInnerTiles() {
    let count = 0;
    for (const rec of loadedTiles.values()) {
      if (rec.detail === 'inner' && !rec.built) count++;
    }
    return count;
  }

  function getStreamingMetrics() {
    return {
      tiles: loadedTiles.size,
      wmos: activeWmos.size,
      props: stats.props,
      inFlight: fetcher.inFlight,
      queued: fetcher.queue.length,
      activeTileKey,
      unbuiltInnerTiles: countUnbuiltInnerTiles(),
      pendingTerrainTextures: pendingTerrainTexTokens.size,
      pendingAssetTextures: pendingAssetTexTokens.size,
      pendingWmoGroups: pendingWmoGroupFetches,
      pendingTexRetries: failedTexRetries.length,
      activeBlpDecodes: blpDecodePromises.size,
      activeM2Builds: m2PoolPromises.size,
    };
  }

  async function waitUntilIdle({ timeoutMs = 75000, settleMs = 1800 } = {}) {
    const start = Date.now();
    let idleSince = 0;

    while (!disposed) {
      const now = Date.now();
      const unbuiltInnerTiles = countUnbuiltInnerTiles();
      const hasLoadedWorld = loadedTiles.size > 0 || activeWmos.size > 0;
      const isIdle = hasLoadedWorld
        && fetcher.inFlight === 0
        && fetcher.queue.length === 0
        && !proximityPumpRunning
        && !proximityDirty
        && failedTexRetries.length === 0
        && blpDecodePromises.size === 0
        && m2PoolPromises.size === 0
        && unbuiltInnerTiles === 0
        && pendingTerrainTexTokens.size === 0
        && pendingAssetTexTokens.size === 0
        && pendingWmoGroupFetches === 0;

      if (isIdle) {
        if (idleSince === 0) idleSince = now;
        if (now - idleSince >= settleMs) break;
      } else {
        idleSince = 0;
      }

      if (now - start >= timeoutMs) break;
      await new Promise(r => setTimeout(r, 150));
    }

    if (!disposed && renderer && scene && camera) {
      // Snap any in-progress screen-door fade-ins to 1.0 before the final settled render
      for (const mat of fadingMaterials.keys()) {
        if (mat?.uniforms?.uFade) mat.uniforms.uFade.value = 1.0;
      }
      fadingMaterials.clear();
      updateLocalWmoLights(true);
      const settleNow = performance.now();
      syncCameraAndSceneForRender(settleNow, false, 0);
      if (skyboxController) {
        let step = 0;
        while (skyboxController.isTransitioning() && step < 24) {
          skyboxController.update(camera.position, 0.25, settleNow * 0.001 + step * 0.25);
          step++;
        }
        syncTrackedAtmoFromSkybox();
      }
      renderer.render(scene, camera);
    }
    return getStreamingMetrics();
  }

  /**
   * In-engine 4K 360° equirectangular panorama capture matching streetview-viewer.js's
   * PanoStage orientation (u=0.5 North / yaw=0, u=0.75 East, u=0.0 South, u=0.25 West).
   * Renders 6 true 90° cubemap faces from camera.position and stitches them on GPU.
   */
  function renderEquirectangular360({ width = 4096, height = 2048, cubeSize = 1536 } = {}) {
    if (disposed || !THREE || !renderer || !scene || !camera || typeof document === 'undefined') return null;

    // Ensure no dither fade-in artifacts appear in the captured 360° frame
    for (const mat of fadingMaterials.keys()) {
      if (mat?.uniforms?.uFade) mat.uniforms.uFade.value = 1.0;
    }
    fadingMaterials.clear();

    const prevCursorVis = groundCursorMesh ? groundCursorMesh.visible : false;
    if (groundCursorMesh) groundCursorMesh.visible = false;

    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;

    const faceTargets = [];
    let equirectRT = null;
    let quadGeo = null;
    let stitchMat = null;

    try {
      const captureNow = performance.now();
      syncCameraAndSceneForRender(captureNow, false, 0);
      if (skyboxController) {
        skyboxController.update(camera.position, 0, captureNow * 0.001);
      }

      // Use HalfFloatType for intermediate linear cubemap faces when supported (zero shadow banding),
      // falling back to UnsignedByteType for universal WebGL compatibility.
      const useHalfFloat = Boolean(
        THREE.HalfFloatType
        && (renderer.extensions?.has?.('EXT_color_buffer_float')
          || renderer.extensions?.has?.('EXT_color_buffer_half_float')),
      );
      const faceType = useHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;

      for (let i = 0; i < 6; i++) {
        faceTargets.push(new THREE.WebGLRenderTarget(cubeSize, cubeSize, {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          format: THREE.RGBAFormat,
          type: faceType,
          generateMipmaps: false,
        }));
      }

      // 6 right-handed Three.js cubemap faces matching streetview-3d-world.js scene coords
      // (-Z = North, +X = East, +Z = South, -X = West, +Y = Up; far=4800 covers 4200yd sky dome)
      const CUBE_FACES = [
        { target: [1, 0, 0],  up: [0, 1, 0] },  // +X (East)
        { target: [-1, 0, 0], up: [0, 1, 0] },  // -X (West)
        { target: [0, 1, 0],  up: [0, 0, 1] },  // +Y (Zenith)
        { target: [0, -1, 0], up: [0, 0, -1] }, // -Y (Nadir)
        { target: [0, 0, 1],  up: [0, 1, 0] },  // +Z (South)
        { target: [0, 0, -1], up: [0, 1, 0] },  // -Z (North)
      ];

      const cubeCam = new THREE.PerspectiveCamera(90, 1, 0.35, 4800);
      renderer.autoClear = true;
      for (let f = 0; f < 6; f++) {
        const spec = CUBE_FACES[f];
        cubeCam.position.copy(camera.position);
        cubeCam.up.set(spec.up[0], spec.up[1], spec.up[2]);
        cubeCam.lookAt(
          camera.position.x + spec.target[0],
          camera.position.y + spec.target[1],
          camera.position.z + spec.target[2],
        );
        cubeCam.updateMatrixWorld(true);
        renderer.setRenderTarget(faceTargets[f]);
        renderer.clear();
        renderer.render(scene, cubeCam);
      }

      // Stitch the 6 linear cubemap faces into sRGB equirectangular output matching PanoStage
      equirectRT = new THREE.WebGLRenderTarget(width, height, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false,
      });

      const stitchScene = new THREE.Scene();
      const stitchCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      quadGeo = new THREE.PlaneGeometry(2, 2);
      stitchMat = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uPX: { value: faceTargets[0].texture },
          uNX: { value: faceTargets[1].texture },
          uPY: { value: faceTargets[2].texture },
          uNY: { value: faceTargets[3].texture },
          uPZ: { value: faceTargets[4].texture },
          uNZ: { value: faceTargets[5].texture },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uPX;
          uniform sampler2D uNX;
          uniform sampler2D uPY;
          uniform sampler2D uNY;
          uniform sampler2D uPZ;
          uniform sampler2D uNZ;
          varying vec2 vUv;

          const float PI = 3.141592653589793;

          vec4 sampleCube6(vec3 d) {
            vec3 a = abs(d);
            vec2 uv;
            if (a.x >= a.y && a.x >= a.z) {
              if (d.x > 0.0) {
                uv = vec2(d.z, d.y) / a.x * 0.5 + 0.5;
                return texture2D(uPX, uv);
              } else {
                uv = vec2(-d.z, d.y) / a.x * 0.5 + 0.5;
                return texture2D(uNX, uv);
              }
            } else if (a.y >= a.x && a.y >= a.z) {
              if (d.y > 0.0) {
                uv = vec2(d.x, d.z) / a.y * 0.5 + 0.5;
                return texture2D(uPY, uv);
              } else {
                uv = vec2(d.x, -d.z) / a.y * 0.5 + 0.5;
                return texture2D(uNY, uv);
              }
            } else {
              if (d.z > 0.0) {
                uv = vec2(-d.x, d.y) / a.z * 0.5 + 0.5;
                return texture2D(uPZ, uv);
              } else {
                uv = vec2(d.x, d.y) / a.z * 0.5 + 0.5;
                return texture2D(uNZ, uv);
              }
            }
          }

          vec3 linearToSrgb(vec3 c) {
            c = clamp(c, 0.0, 1.0);
            vec3 lo = c * 12.92;
            vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
            return mix(lo, hi, step(vec3(0.0031308), c));
          }

          void main() {
            // u=0.5 -> lon=0 -> dir=(0,0,-1) North (yaw=0); u=0.75 -> (+1,0,0) East;
            // u=0.0 -> (0,0,+1) South; u=0.25 -> (-1,0,0) West; v=1 -> Zenith, v=0 -> Nadir
            float lon = (vUv.x - 0.5) * 2.0 * PI;
            float lat = (vUv.y - 0.5) * PI;
            vec3 dir = vec3(
              cos(lat) * sin(lon),
              sin(lat),
              -cos(lat) * cos(lon)
            );
            vec3 lin = sampleCube6(dir).rgb;
            gl_FragColor = vec4(linearToSrgb(lin), 1.0);
          }
        `,
      });
      stitchScene.add(new THREE.Mesh(quadGeo, stitchMat));

      renderer.setRenderTarget(equirectRT);
      renderer.clear();
      renderer.render(stitchScene, stitchCam);

      const pixels = new Uint8Array(width * height * 4);
      renderer.readRenderTargetPixels(equirectRT, 0, 0, width, height, pixels);

      const outCanvas = document.createElement('canvas');
      outCanvas.width = width;
      outCanvas.height = height;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) return null;
      const imgData = ctx.createImageData(width, height);
      const dst = imgData.data;
      const rowBytes = width * 4;
      for (let y = 0; y < height; y++) {
        const srcOff = (height - 1 - y) * rowBytes;
        dst.set(pixels.subarray(srcOff, srcOff + rowBytes), y * rowBytes);
      }
      ctx.putImageData(imgData, 0, 0);
      return outCanvas.toDataURL('image/png');
    } catch {
      return null;
    } finally {
      for (const rt of faceTargets) rt?.dispose?.();
      equirectRT?.dispose?.();
      quadGeo?.dispose?.();
      stitchMat?.dispose?.();
      renderer.setRenderTarget(prevTarget);
      renderer.autoClear = prevAutoClear;
      if (groundCursorMesh) groundCursorMesh.visible = prevCursorVis;
      renderer.render(scene, camera);
    }
  }

  function getMinimapTiles() {
    return [...minimapTileCanvases.values()];
  }

  function teleportToWorld(worldX, worldY, { spawnHintZ = null } = {}) {
    if (disposed || !currentMeta || !Number.isFinite(worldX) || !Number.isFinite(worldY)) return false;
    camWorldX = worldX;
    camWorldY = worldY;
    userHasMoved = false;
    walkGlide = null;
    ravensViewActive = false;
    ravensSavedPose = null;
    ravensSwoop = null;
    walkVelZ = 0;
    isGrounded = true;
    walkBobPhase = 0;
    walkBobOffset = 0;
    currentMeta.spawnHintZ = Number.isFinite(spawnHintZ) ? spawnHintZ : null;
    currentMeta.fixedEyeZ = null;
    currentMeta.worldX = worldX;
    currentMeta.worldY = worldY;

    const targetTile = worldToTile(worldX, worldY);
    const loadedRec = loadedTiles.get(`${targetTile.tx}_${targetTile.ty}`);
    if (loadedRec?.root) {
      const floorZ = findSpawnFloorZ(worldX, worldY, currentMeta.spawnHintZ);
      if (Number.isFinite(floorZ)) {
        camWorldZ = floorZ + DEFAULT_EYE_HEIGHT;
      } else if (Number.isFinite(spawnHintZ)) {
        camWorldZ = spawnHintZ + DEFAULT_EYE_HEIGHT;
      }
    } else if (Number.isFinite(spawnHintZ)) {
      camWorldZ = spawnHintZ + DEFAULT_EYE_HEIGHT;
    } else if (!Number.isFinite(camWorldZ)) {
      camWorldZ = 60;
    }

    const nextBiome = inferAtmosphereForPoint(currentMeta.regionId, camWorldX, camWorldY, '');
    if (nextBiome && nextBiome !== baseAtmoKey && ATMOSPHERE_PRESETS[nextBiome]) {
      baseAtmoKey = nextBiome;
      currentMeta.atmosphere = nextBiome;
      if (skyboxController) {
        skyboxController.setBiome(baseAtmoKey, { timeOfDay, durationMs: 1600 });
        syncTrackedAtmoFromSkybox();
      } else {
        startAtmoTransition(resolveTimeOfDayAtmosphere(ATMOSPHERE_PRESETS[baseAtmoKey], timeOfDay), 1600);
      }
      syncWeatherSystem();
    }

    updateCameraFrustum();
    updateStreamingRing();
    scheduleProximityUpdate(true);
    updateLocalWmoLights(true);
    emitPosition();
    markDirty(4);
    return true;
  }

  function onKeyDown(event) {
    if (disposed || !movementEnabled || event.defaultPrevented || event.isComposing
        || event.metaKey || event.ctrlKey || event.altKey || event.target?.isContentEditable
        || container?.closest?.('dialog:not([open])')) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const code = event.code;
    if (code === 'KeyF') {
      if (!event.repeat) setNavMode(navMode === 'walk' ? 'fly' : 'walk');
      return;
    }
    if (code === 'Space' && event.target?.closest?.('button, a, summary, [role="button"]')) return;
    if (code === 'Space' && navMode === 'walk') {
      event.preventDefault();
      if (!event.repeat) triggerJump();
      keysDown.add(code);
      return;
    }
    if (/^(KeyW|KeyA|KeyS|KeyD|KeyQ|KeyE|KeyC|Space|ShiftLeft|ShiftRight|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(code)) {
      if (!code.startsWith('Shift')) event.preventDefault();
      keysDown.add(code);
      walkGlide = null;
    }
  }

  function onKeyUp(event) {
    keysDown.delete(event.code);
  }

  function clearMovementInput() {
    keysDown.clear();
    activePointers.clear();
    isDragging = false;
    container?.classList.remove('is-dragging');
    velYaw = velPitch = 0;
    lastPinchDist = 0;
    walkGlide = null;
    setVirtualMove(0, 0, 0);
  }

  function setNavMode(nextMode) {
    const normalized = nextMode === 'fly' ? 'fly' : 'walk';
    if (normalized === 'walk' && ravensViewActive) {
      ravensViewActive = false;
      ravensSwoop = null;
      ravensSavedPose = null;
      applyAtmosphereToScene(currentAtmo || displayAtmo);
      markDirty(2);
    }
    if (normalized === navMode) return;
    navMode = normalized;
    walkGlide = null;
    walkVelZ = 0;
    isGrounded = true;
    walkBobPhase = 0;
    walkBobOffset = 0;
    if (navMode === 'fly' && groundCursorMesh) groundCursorMesh.visible = false;
    onModeChange?.(navMode);
    emitStatus(
      navMode === 'fly'
        ? 'Free Fly Mode · WASD + Space/C · Shift Boost'
        : `Live 3D · ${activeWmos.size} structures · ${stats.props} props`,
      false,
    );
  }

  function setRavensView(enabled, options = {}) {
    if (disposed) return ravensViewActive;
    const want = Boolean(enabled);
    if (want === ravensViewActive && !ravensSwoop) return ravensViewActive;

    walkGlide = null;
    walkVelZ = 0;
    isGrounded = true;
    walkBobPhase = 0;
    walkBobOffset = 0;

    const duration = Number.isFinite(options.durationMs) ? Math.max(0, options.durationMs) : 750;

    if (want) {
      if (!ravensViewActive) {
        ravensSavedPose = { camWorldZ, pitchDeg, navMode };
      }
      const curFeetZ = camWorldZ - DEFAULT_EYE_HEIGHT;
      const sampledFloor = sampleWalkFloorZ(camWorldX, camWorldY, curFeetZ);
      const groundZ = Number.isFinite(sampledFloor) ? sampledFloor : curFeetZ;
      const target = computeRavensViewTarget([camWorldX, camWorldY, camWorldZ], groundZ, {
        altitudeOffset: Number.isFinite(options.altitudeOffset) ? options.altitudeOffset : 165,
        pitchDeg: Number.isFinite(options.pitchDeg) ? options.pitchDeg : -33,
        eyeHeight: DEFAULT_EYE_HEIGHT,
      });

      const prevFogFactor = getRavensFogFactor();
      ravensViewActive = true;
      userHasMoved = true;
      setNavMode('fly');
      ravensSwoop = {
        startZ: camWorldZ,
        endZ: target.worldPos[2],
        startPitch: pitchDeg,
        endPitch: clamp(target.pitchDeg, -82, 82),
        startFogFactor: prevFogFactor,
        endFogFactor: 1,
        startTime: performance.now(),
        duration,
        restoreNavMode: null,
      };
      applyAtmosphereToScene(currentAtmo || displayAtmo);
      emitStatus("Raven's View · Aerial 360° Mode", false);
      markDirty(4);
      return true;
    }

    const saved = ravensSavedPose;
    const sample = sampleLoadedTerrainAndWater(camWorldX, camWorldY);
    const hintZ = saved
      ? (saved.camWorldZ - DEFAULT_EYE_HEIGHT)
      : (sample ? sample.surfaceZ : (camWorldZ - 165));
    const floorZ = findSpawnFloorZ(camWorldX, camWorldY, hintZ);
    const targetZ = (Number.isFinite(floorZ) ? floorZ : hintZ) + DEFAULT_EYE_HEIGHT;
    const targetPitch = clamp(saved?.pitchDeg ?? 0, -82, 82);
    const restoreNavMode = saved?.navMode === 'fly' ? 'fly' : 'walk';

    const prevFogFactor = getRavensFogFactor();
    ravensViewActive = false;
    ravensSavedPose = null;
    ravensSwoop = {
      startZ: camWorldZ,
      endZ: targetZ,
      startPitch: pitchDeg,
      endPitch: targetPitch,
      startFogFactor: prevFogFactor,
      endFogFactor: currentMeta?.isRavensView ? 1 : 0,
      startTime: performance.now(),
      duration,
      restoreNavMode,
    };
    applyAtmosphereToScene(currentAtmo || displayAtmo);
    markDirty(4);
    return false;
  }

  // -------------------------------------------------------------------------
  // Main Render & Physics Loop
  // -------------------------------------------------------------------------

  function tick(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    // 1. Smooth time-of-day & biome atmosphere interpolation
    if (atmoTransition && displayAtmo) {
      const t = clamp((now - atmoTransition.startTime) / atmoTransition.duration, 0, 1);
      const ease = t * t * (3 - 2 * t);
      lerpAtmoInto(displayAtmo, atmoTransition.from, atmoTransition.to, ease);
      applyAtmosphereToScene(displayAtmo);
      markDirty(2);
      if (t >= 1) atmoTransition = null;
    }

    // 2. Smooth progressive screen-door fade-in for newly streamed terrain, WMOs, and M2s
    if (fadingMaterials.size > 0) {
      for (const [mat, startMs] of fadingMaterials.entries()) {
        const t = clamp((now - startMs) / FADE_DURATION_MS, 0, 1);
        if (mat.uniforms?.uFade) {
          mat.uniforms.uFade.value = 0.05 + 0.95 * t;
        }
        if (t >= 1) {
          if (mat.uniforms?.uFade) mat.uniforms.uFade.value = 1.0;
          fadingMaterials.delete(mat);
        }
      }
      markDirty(2);
    }

    // 3. Smooth gyroscope orientation updates
    if (gyroEnabled && gyroTargetYaw !== null && !isDragging) {
      const dYaw = ((gyroTargetYaw - yawDeg + 540) % 360) - 180;
      const dPitch = gyroTargetPitch - pitchDeg;
      if (Math.abs(dYaw) > 0.02 || Math.abs(dPitch) > 0.02) {
        const smooth = Math.min(1, dt * 14);
        yawDeg = wrapDeg(yawDeg + dYaw * smooth);
        pitchDeg = clamp(pitchDeg + dPitch * smooth, -82, 82);
        emitOrientation();
        markDirty(1);
      }
    }

    if (!isDragging && (Math.abs(velYaw) > 0.01 || Math.abs(velPitch) > 0.01)) {
      yawDeg = wrapDeg(yawDeg + velYaw);
      pitchDeg = clamp(pitchDeg + velPitch, -82, 82);
      velYaw *= Math.pow(0.84, dt * 60);
      velPitch *= Math.pow(0.84, dt * 60);
      emitOrientation();
    }

    if (Math.abs(targetFov - fov) > 0.05) {
      fov += (targetFov - fov) * Math.min(1, dt * 12);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      emitOrientation();
    }

    let moved = false;
    if (ravensSwoop) {
      const t = ravensSwoop.duration > 0
        ? clamp((now - ravensSwoop.startTime) / ravensSwoop.duration, 0, 1)
        : 1;
      const ease = t < 0.5 ? (4 * t * t * t) : (1 - Math.pow(-2 * t + 2, 3) / 2);
      camWorldZ = ravensSwoop.startZ + (ravensSwoop.endZ - ravensSwoop.startZ) * ease;
      pitchDeg = clamp(ravensSwoop.startPitch + (ravensSwoop.endPitch - ravensSwoop.startPitch) * ease, -82, 82);
      emitOrientation();
      moved = true;
      if (t >= 1) {
        const restoreNav = ravensSwoop.restoreNavMode;
        ravensSwoop = null;
        if (restoreNav) setNavMode(restoreNav);
      }
      applyAtmosphereToScene(currentAtmo || displayAtmo);
    }
    if (walkGlide) {
      const t = clamp((now - walkGlide.startTime) / walkGlide.duration, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      camWorldX = walkGlide.startX + (walkGlide.endX - walkGlide.startX) * ease;
      camWorldY = walkGlide.startY + (walkGlide.endY - walkGlide.startY) * ease;
      const lerpZ = walkGlide.startZ + (walkGlide.endZ - walkGlide.startZ) * ease;
      const targetFeet = sampleWalkFloorZ(camWorldX, camWorldY, lerpZ - DEFAULT_EYE_HEIGHT);
      if (Math.abs(targetFeet - (lerpZ - DEFAULT_EYE_HEIGHT)) <= 4.5) {
        camWorldZ += (targetFeet + DEFAULT_EYE_HEIGHT - camWorldZ) * Math.min(1, dt * 14);
      } else {
        camWorldZ += (lerpZ - camWorldZ) * Math.min(1, dt * 14);
      }
      moved = true;
      if (t >= 1) walkGlide = null;
    }

    const yawRad = yawDeg * DEG2RAD;
    const pitchRad = pitchDeg * DEG2RAD;
    const fwdX = Math.sin(yawRad);
    const fwdZ = -Math.cos(yawRad);
    const rightX = Math.cos(yawRad);
    const rightZ = Math.sin(yawRad);

    let moveFwd = 0;
    let moveRight = 0;
    let moveUp = 0;
    if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) moveFwd += 1;
    if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) moveFwd -= 1;
    if (keysDown.has('KeyD')) moveRight += 1;
    if (keysDown.has('KeyA')) moveRight -= 1;
    if (keysDown.has('ArrowLeft')) { yawDeg = wrapDeg(yawDeg - 95 * dt); emitOrientation(); }
    if (keysDown.has('ArrowRight')) { yawDeg = wrapDeg(yawDeg + 95 * dt); emitOrientation(); }
    if (keysDown.has('Space') || keysDown.has('KeyE')) moveUp += 1;
    if (keysDown.has('KeyC') || keysDown.has('KeyQ')) moveUp -= 1;

    moveFwd = clamp(moveFwd + virtualFwd, -1, 1);
    moveRight = clamp(moveRight + virtualRight, -1, 1);
    moveUp = clamp(moveUp + virtualUp, -1, 1);

    const boost = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
    const hasHorizInput = Math.abs(moveFwd) > 1e-3 || Math.abs(moveRight) > 1e-3;

    if (navMode === 'fly') {
      walkBobOffset = 0;
      walkVelZ = 0;
      isGrounded = true;
      if (hasHorizInput || Math.abs(moveUp) > 1e-3) {
        userHasMoved = true;
        const speed = boost ? FLY_BOOST_SPEED : FLY_SPEED;
        const stepDist = speed * dt;
        const cosP = Math.cos(pitchRad);
        const sxDelta = (fwdX * cosP * moveFwd + rightX * moveRight) * stepDist;
        const szDelta = (fwdZ * cosP * moveFwd + rightZ * moveRight) * stepDist;
        const syDelta = (Math.sin(pitchRad) * moveFwd + moveUp) * stepDist;
        camWorldY -= sxDelta;
        camWorldX -= szDelta;
        camWorldZ += syDelta;
        moved = true;
      }
    } else {
      // Walk mode horizontal movement + gentle waist-height wall slide
      if (hasHorizInput) {
        userHasMoved = true;
        const speed = boost ? SPRINT_SPEED : WALK_SPEED;
        const rawMag = Math.hypot(moveFwd, moveRight);
        const dirMag = rawMag || 1;
        const inputScale = Math.min(1, rawMag);
        const stepDist = speed * inputScale * dt;
        let sxDelta = ((fwdX * moveFwd + rightX * moveRight) / dirMag) * stepDist;
        let szDelta = ((fwdZ * moveFwd + rightZ * moveRight) / dirMag) * stepDist;

        const horizLen = Math.hypot(sxDelta, szDelta);
        if (horizLen > 1e-4 && raycaster && THREE) {
          const [curSx, , curSz] = worldToScene(camWorldX, camWorldY, camWorldZ);
          const nearbyWmo = getWalkableWmoMeshesNear(curSx, curSz, 6.0);
          if (nearbyWmo.length > 0) {
            const wallOrigin = new THREE.Vector3(curSx, camWorldZ - 2.2, curSz);
            const wallDir = new THREE.Vector3(sxDelta / horizLen, 0, szDelta / horizLen);
            raycaster.set(wallOrigin, wallDir);
            raycaster.far = Math.max(1.35, horizLen + 0.85);
            const wallHits = raycaster.intersectObjects(nearbyWmo, false);
            for (const hit of wallHits) {
              if (hit.distance > 1.25) break;
              if (!hit.face?.normal) continue;
              const wn = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
              if (Math.abs(wn.y) < 0.35) {
                const nLen = Math.hypot(wn.x, wn.z);
                if (nLen > 1e-4) {
                  const unx = wn.x / nLen;
                  const unz = wn.z / nLen;
                  const dotInto = sxDelta * unx + szDelta * unz;
                  sxDelta -= unx * dotInto;
                  szDelta -= unz * dotInto;
                }
                break;
              }
            }
          }
        }

        camWorldY -= sxDelta;
        camWorldX -= szDelta;

        if (isGrounded) {
          walkBobPhase += dt * (boost ? 14.5 : 9.5);
          const targetBob = Math.sin(walkBobPhase) * (boost ? 0.14 : 0.08);
          walkBobOffset += (targetBob - walkBobOffset) * Math.min(1, dt * 16);
        }
        moved = true;
      } else if (isGrounded && Math.abs(walkBobOffset) > 0.001) {
        walkBobOffset *= Math.pow(0.78, dt * 60);
        if (Math.abs(walkBobOffset) <= 0.001) walkBobOffset = 0;
        markDirty(1);
      }

      // Walk mode vertical physics: jump arc, gravity, and floor landing
      if (!isGrounded) {
        walkVelZ -= 32.0 * dt;
        let feetZ = (camWorldZ - DEFAULT_EYE_HEIGHT) + walkVelZ * dt;
        const floorZ = sampleWalkFloorZ(camWorldX, camWorldY, feetZ);
        if (walkVelZ <= 0 && feetZ <= floorZ) {
          feetZ = floorZ;
          walkVelZ = 0;
          isGrounded = true;
        }
        camWorldZ = feetZ + DEFAULT_EYE_HEIGHT;
        walkBobOffset *= Math.pow(0.75, dt * 60);
        moved = true;
      } else if (hasHorizInput) {
        const floorZ = sampleWalkFloorZ(camWorldX, camWorldY, camWorldZ - DEFAULT_EYE_HEIGHT);
        camWorldZ += (floorZ + DEFAULT_EYE_HEIGHT - camWorldZ) * Math.min(1, dt * 12);
      }
    }

    if (moved) {
      hasMovedSinceYawPump = true;
      updateCameraFrustum();
      updateStreamingRing();
      scheduleProximityUpdate(false);
      updateLocalWmoLights(false);
      emitPosition();

      // Live biome atmosphere cross-fade while walking/flying (throttled every ~500ms)
      if (currentMeta && (now - lastBiomeCheckAt) >= 500) {
        lastBiomeCheckAt = now;
        const nextBiome = inferAtmosphereForPoint(currentMeta.regionId, camWorldX, camWorldY, '');
        if (nextBiome && nextBiome !== baseAtmoKey && ATMOSPHERE_PRESETS[nextBiome]) {
          baseAtmoKey = nextBiome;
          currentMeta.atmosphere = nextBiome;
          if (skyboxController) {
            skyboxController.setBiome(baseAtmoKey, { timeOfDay, durationMs: 2500 });
            syncTrackedAtmoFromSkybox();
          } else {
            const nextTarget = resolveTimeOfDayAtmosphere(ATMOSPHERE_PRESETS[baseAtmoKey], timeOfDay);
            startAtmoTransition(nextTarget, 2500);
          }
          syncWeatherSystem();
        }
      }
    } else if (currentWdt && (now - lastYawProximityAt) >= 350) {
      // Turning the camera >= 32° re-prioritizes the new frustum view direction immediately
      const yawDelta = Math.abs(((yawDeg - lastProximityYaw + 540) % 360) - 180);
      if (yawDelta >= 32) {
        lastYawProximityAt = now;
        updateCameraFrustum();
        scheduleProximityUpdate(true);
      }
    }

    const activeMotion = isDragging
      || moved
      || Boolean(walkGlide)
      || Boolean(ravensSwoop)
      || Boolean(atmoTransition)
      || Boolean(skyboxController?.isTransitioning?.())
      || fadingMaterials.size > 0
      || uvAnimatedMaterials.size > 0
      || !isGrounded
      || Math.abs(walkBobOffset) > 0.001
      || Math.abs(velYaw) > 0.01
      || Math.abs(velPitch) > 0.01
      || Math.abs(targetFov - fov) > 0.05;
    const weatherActive = effectiveWeather !== 'clear';
    if (!activeMotion && !weatherActive && dirtyFrames <= 0 && (now - lastRenderedAt) < 120) {
      return;
    }
    if (dirtyFrames > 0) dirtyFrames--;
    lastRenderedAt = now;

    syncCameraAndSceneForRender(now, true, dt);
    renderer.render(scene, camera);
  }

  function resize() {
    if (!renderer || !camera || !container) return;
    const w = Math.max(1, container.clientWidth || window.innerWidth || 800);
    const h = Math.max(1, container.clientHeight || window.innerHeight || 600);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (weatherMesh?.material?.uniforms?.uPixelRatio) {
      weatherMesh.material.uniforms.uPixelRatio.value = dpr;
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    updateCameraFrustum();
    markDirty(2);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearMovementInput();
    if (rafId) cancelAnimationFrame(rafId);
    clearWorldSession();

    if (container) {
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('lostpointercapture', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('gesturestart', onGesture);
      container.removeEventListener('gesturechange', onGesture);
      container.style.cursor = '';
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearMovementInput);
      if (gyroEnabled) {
        window.removeEventListener('deviceorientation', onDeviceOrientation);
        gyroEnabled = false;
      }
    }
    resizeObserver?.disconnect?.();

    disposeM2GpuPool();
    foliageMaterials.clear();
    uvAnimatedMaterials.clear();
    trackedAtmoMaterials.clear();
    fadingMaterials.clear();
    minimapTileCanvases.clear();
    minimapFetchingKeys.clear();
    pendingTerrainTexTokens.clear();
    pendingAssetTexTokens.clear();
    pendingWmoGroupFetches = 0;
    skyboxController?.dispose?.();
    skyboxController = null;
    for (const tex of blpTexCache.values()) tex?.dispose?.();
    blpTexCache.clear();
    placeholderGroundTex?.dispose?.();
    if (weatherMesh) {
      scene?.remove?.(weatherMesh);
      weatherMesh.geometry?.dispose?.();
      weatherMesh.material?.dispose?.();
      weatherMesh = null;
    }

    if (renderer) {
      renderer.domElement?.removeEventListener('webglcontextlost', handleContextLost, false);
      const gl = renderer.getContext?.();
      renderer.dispose?.();
      gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
      renderer.domElement?.remove?.();
      renderer = null;
    }
  }

  return {
    loadLocation,
    setCascFileProvider(fn) {
      fetcher.setFileProvider(fn);
    },
    setNavMode,
    getNavMode: () => navMode,
    setRavensView,
    isRavensView: () => ravensViewActive,
    getActiveSkyboxFids: () => (skyboxController ? skyboxController.getActiveSkyboxFids() : []),
    setTimeOfDay,
    getTimeOfDay: () => timeOfDay,
    setWeather,
    getWeather: () => weatherMode,
    getEffectiveWeather: () => effectiveWeather,
    setVirtualMove,
    triggerJump,
    setGyroEnabled,
    captureSnapshot,
    waitUntilIdle,
    getStreamingMetrics,
    renderEquirectangular360,
    getMinimapTiles,
    teleportToWorld,
    setAllowZoom(enabled) { zoomEnabled = Boolean(enabled); },
    setAllowMovement(enabled) {
      movementEnabled = Boolean(enabled);
      if (!movementEnabled) {
        clearMovementInput();
        if (groundCursorMesh) groundCursorMesh.visible = false;
      }
    },
    faceNorth() {
      yawDeg = 0;
      pitchDeg = 0;
      updateCameraFrustum();
      markDirty(2);
      emitOrientation();
    },
    zoomBy(deltaFov) {
      targetFov = clamp(targetFov + deltaFov, 32, 95);
    },
    nudgeLook(dYaw, dPitch) {
      yawDeg = wrapDeg(yawDeg + dYaw);
      pitchDeg = clamp(pitchDeg + dPitch, -82, 82);
      updateCameraFrustum();
      markDirty(2);
      emitOrientation();
    },
    getOrientation: () => ({ yawDeg: wrapDeg(yawDeg), pitchDeg, fov }),
    getWorldPosition: () => ({ worldX: camWorldX, worldY: camWorldY, worldZ: camWorldZ, regionId: currentMeta?.regionId }),
    resize,
    dispose,
  };
}
