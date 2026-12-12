import { getLocale, localizePath, stripLocalePrefix } from './i18n.js';
import { socialDestination, socialDestinationForPath, socialPath } from './social-catalog.js';

export function atlasUrl(hash, search = '', locale = getLocale()) {
  return `${localizePath(socialPath(socialDestination(hash)), locale)}${search}`;
}

export function atlasNavigationUrl(hash, search = '', locale = getLocale()) {
  const entry = socialDestination(hash);
  const path = socialPath(entry);
  // Several eras share a static page. Keep the selected era when opening the link in a new tab.
  const needsHash = hash && entry.hash === hash && hash !== '#retail/worlds'
    && socialDestinationForPath(path)?.hash !== hash;
  return `${localizePath(path, locale)}${search}${needsHash ? hash : ''}`;
}

export function atlasRoute(path = location.pathname, hash = location.hash, saved = history.state?.atlasRoute) {
  if (hash) return hash;
  const entry = socialDestinationForPath(stripLocalePrefix(path));
  const remembered = saved && socialDestination(saved);
  if (remembered && remembered.hash === saved && entry && socialPath(remembered) === socialPath(entry)) return saved;
  return entry?.hash || '';
}

export function instanceFloorFromSearch(search) {
  const value = new URLSearchParams(search).get('floor');
  if (!/^[1-9]\d*$/.test(value ?? '')) return null;
  const floor = Number(value);
  return Number.isSafeInteger(floor) ? floor : null;
}

export function instanceFloorSearch(search, floor) {
  const params = new URLSearchParams(search);
  if (Number.isSafeInteger(floor) && floor > 1) {
    if (params.get('floor') === String(floor) && params.getAll('floor').length === 1) return search;
    params.set('floor', String(floor));
  } else {
    if (!params.has('floor')) return search;
    params.delete('floor');
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

function validInstanceBossId(value) {
  return typeof value === 'string' && value.length <= 72
    && /^(?:[1-9]\d{0,8}|classic-[a-z0-9]+(?:-[a-z0-9]+)*)$/.test(value);
}

export function instanceBossFromSearch(search) {
  const [value, duplicate] = new URLSearchParams(search).getAll('boss');
  return duplicate === undefined && validInstanceBossId(value) ? value : null;
}

export function instanceBossSearch(search, bossId) {
  const params = new URLSearchParams(search);
  const value = String(bossId ?? '');
  if (validInstanceBossId(value)) {
    if (params.get('boss') === value && params.getAll('boss').length === 1) return search;
    params.set('boss', value);
  } else {
    if (!params.has('boss')) return search;
    params.delete('boss');
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function questIdFromSearch(search) {
  const [value, duplicate] = new URLSearchParams(search).getAll('quest');
  return duplicate === undefined && /^[1-9]\d{0,8}$/.test(value ?? '') ? Number(value) : null;
}

export function clearQuestSearch(search) {
  const params = new URLSearchParams(search);
  if (!params.has('quest')) return search;
  params.delete('quest');
  const query = params.toString();
  return query ? '?' + query : '';
}

export function tourSearch(search = '', tourId = null, stopId = null) {
  const params = new URLSearchParams(search);
  if (tourId) {
    params.set('tour', tourId);
    if (stopId) params.set('stop', stopId);
    else params.delete('stop');
    if (params.get('autoplay') !== '0') params.delete('autoplay');
  } else {
    params.delete('tour');
    params.delete('stop');
    params.delete('autoplay');
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function tourExitUrl(route, search) {
  // During popstate the URL already belongs to the destination, not the tour.
  if (!new URLSearchParams(search).has('tour')) return null;
  return atlasNavigationUrl(route, tourSearch(search));
}

export function streetViewPanoOptions(params) {
  const number = (key, positive = false) => {
    const raw = params.get(key);
    if (raw == null || raw.trim() === '') return undefined;
    const value = Number(raw);
    return Number.isFinite(value) && (!positive || value > 0) ? value : undefined;
  };
  return {
    initialYawDeg: number('yaw'),
    initialPitchDeg: number('pitch'),
    initialFov: number('fov', true),
  };
}

export function streetViewSearch(search, nodeId = null, livePosition = null) {
  const params = new URLSearchParams(search);
  if (!nodeId && !livePosition && !params.has('sv') && !params.has('sv3d')) return search;
  if (livePosition || !nodeId || params.get('sv') !== nodeId) {
    for (const key of ['yaw', 'pitch', 'fov']) params.delete(key);
  }
  params.delete('sv');
  params.delete('sv3d');
  if (livePosition) params.set('sv3d', livePosition);
  else if (nodeId) params.set('sv', nodeId);
  const query = params.toString();
  return query ? `?${query}` : '';
}
