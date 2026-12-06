import { brokenIslesZoneCoasts } from './retail-broken-isles-zones.js';
import { pandariaNativeCoasts } from './retail-pandaria-coasts.js';
import { tolBaradNativeCoasts } from './retail-tol-barad-coasts.js';
import { gilneasNativeCoasts } from './retail-gilneas-layout.js';
import { khazDepthCoasts } from './retail-dorn-surface.js';
import { zaralekNativeCoasts } from './dragon-isles-layout.js';
import { outlandNativeCoasts } from './retail-outland-coasts.js';
import { draenorNativeCoasts } from './retail-draenor-coasts.js';
import { northrendNativeCoasts } from './retail-northrend-coasts.js';
import { bfaNativeCoasts } from './retail-bfa-coasts.js';
import { dragonIslesNativeCoasts } from './retail-dragon-isles-coasts.js';
import { quelthalasNativeCoasts } from './retail-quelthalas-coasts.js';
import { kalimdorNativeCoasts } from './retail-kalimdor-coasts.js';
import { ekNativeCoasts } from './retail-ek-coasts.js';
import { classicNativeCoasts } from './classic-native-coasts.js';

// Source shapes for native zone charts. Rivers joining land tiles stay in the
// artwork; open ocean, neighboring zone titles, and ornamental parchment stay out.
export const retailNativeCoasts = {
  ...brokenIslesZoneCoasts,
  ...pandariaNativeCoasts,
  ...tolBaradNativeCoasts,
  ...gilneasNativeCoasts,
  ...khazDepthCoasts,
  ...zaralekNativeCoasts,
  ...outlandNativeCoasts,
  ...draenorNativeCoasts,
  ...northrendNativeCoasts,
  ...bfaNativeCoasts,
  ...dragonIslesNativeCoasts,
  ...quelthalasNativeCoasts,
  ...kalimdorNativeCoasts,
  ...ekNativeCoasts,
};

const sharedTbcZones = new Set(['azuremyst-isle', 'bloodmyst-isle']);

export function coastProfileFor(place, region, edition = 'retail') {
  if (edition === 'forever') return 'none';
  if (place?.coastProfile) return place.coastProfile;
  if (edition === 'classic' || region?.maskProfile === 'tbc') return 'classic';
  return 'retail';
}

export function nativeCoastOptions(id, profile = 'retail') {
  if (profile === 'none') return undefined;
  if (profile === 'classic') {
    return classicNativeCoasts[id] || (sharedTbcZones.has(id) ? retailNativeCoasts[id] : undefined);
  }
  return retailNativeCoasts[id];
}

const parsedRingCache = new WeakMap();

function parsedNormalizedRings(coast, type) {
  let byType = parsedRingCache.get(coast);
  if (!byType) {
    byType = Object.create(null);
    parsedRingCache.set(coast, byType);
  }
  if (type in byType) return byType[type];
  const raw = coast[type];
  if (!raw) return byType[type] = undefined;
  const invW = 1 / coast.size[0];
  const invH = 1 / coast.size[1];
  return byType[type] = raw.map(ring => {
    const pairs = ring.split(' ');
    const out = new Float64Array(pairs.length * 2);
    for (let i = 0; i < pairs.length; i++) {
      const pair = pairs[i];
      const comma = pair.indexOf(',');
      out[i * 2] = Number(pair.slice(0, comma)) * invW;
      out[i * 2 + 1] = Number(pair.slice(comma + 1)) * invH;
    }
    return out;
  });
}

export function nativeCoastRings(id, [left, top, width, height], type = 'rings', profile = 'retail') {
  const coast = nativeCoastOptions(id, profile);
  const normalized = coast && parsedNormalizedRings(coast, type);
  if (!normalized) return undefined;
  const result = new Array(normalized.length);
  for (let r = 0; r < normalized.length; r++) {
    const coords = normalized[r];
    const len = coords.length >> 1;
    const ring = new Array(len);
    for (let i = 0; i < len; i++) {
      ring[i] = [left + width * coords[i * 2], top + height * coords[i * 2 + 1]];
    }
    result[r] = ring;
  }
  return result;
}

export function coastAtEveryZoom(id, profile = 'retail') {
  return Boolean(nativeCoastOptions(id, profile)?.exactAtAllZooms);
}
