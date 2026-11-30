import { socialDestination, socialDestinationForPath, socialPath } from './social-catalog.js';

export function atlasUrl(hash, search = '') {
  return `${socialPath(socialDestination(hash))}${search}`;
}

export function atlasRoute(path = location.pathname, hash = location.hash, saved = history.state?.atlasRoute) {
  if (hash) return hash;
  const entry = socialDestinationForPath(path);
  const remembered = saved && socialDestination(saved);
  if (remembered && remembered.hash === saved && entry && socialPath(remembered) === socialPath(entry)) return saved;
  return entry?.hash || '';
}
