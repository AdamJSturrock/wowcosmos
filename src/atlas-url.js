import { getLocale, localizePath, stripLocalePrefix } from './i18n.js';
import { socialDestination, socialDestinationForPath, socialPath } from './social-catalog.js';

export function atlasUrl(hash, search = '', locale = getLocale()) {
  return `${localizePath(socialPath(socialDestination(hash)), locale)}${search}`;
}

export function atlasRoute(path = location.pathname, hash = location.hash, saved = history.state?.atlasRoute) {
  if (hash) return hash;
  const entry = socialDestinationForPath(stripLocalePrefix(path));
  const remembered = saved && socialDestination(saved);
  if (remembered && remembered.hash === saved && entry && socialPath(remembered) === socialPath(entry)) return saved;
  return entry?.hash || '';
}

export function tourSearch(search = '', tourId = null, stopId = null) {
  const params = new URLSearchParams(search);
  if (tourId) {
    params.set('tour', tourId);
    if (stopId) params.set('stop', stopId);
    else params.delete('stop');
    params.delete('autoplay');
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
  return atlasUrl(route, tourSearch(search));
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
