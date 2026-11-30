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
