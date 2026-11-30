import { socialDestination, socialPath } from './social-catalog.js';

export function atlasUrl(hash, search = '') {
  return `${socialPath(socialDestination(hash))}${search}${hash}`;
}
