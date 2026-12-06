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

export function nativeCoastRings(id, [left, top, width, height], type = 'rings', profile = 'retail') {
  const coast = nativeCoastOptions(id, profile);
  return coast?.[type]?.map(ring => ring.split(' ').map(pair => {
    const [x, y] = pair.split(',').map(Number);
    return [left + width * x / coast.size[0], top + height * y / coast.size[1]];
  }));
}

export function coastAtEveryZoom(id, profile = 'retail') {
  return Boolean(nativeCoastOptions(id, profile)?.exactAtAllZooms);
}
