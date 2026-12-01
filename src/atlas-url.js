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
