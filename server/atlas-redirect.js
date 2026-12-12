import { archiveAliases } from '../src/archives-aliases.js';

export const atlasRedirectManifest = '/atlas-redirects.json';

// Serve the same historical paths in local previews and on the public site.
export function siteAliasPath(path) {
  const archive = /^(\/(?:fr|es|de|it))?\/archives\/([a-z0-9-]+)\/?$/.exec(path);
  if (archive && archiveAliases.has(archive[2])) return (archive[1] || '') + archiveAliases.get(archive[2]);
  const store = /^(\/(?:fr|es|de|it))?\/store\/(library|merchandise)\/?$/.exec(path);
  if (store) return `${store[1] || ''}/${store[2]}/`;
  const firelands = /^(\/(?:fr|es|de|it))?\/cataclysm\/(molten-front|anvil-of-conflagration|sulfuron-keep)\/?$/.exec(path);
  if (firelands) return `${firelands[1] || ''}/cataclysm/firelands/${firelands[2]}/`;
  const play = /^(\/(?:fr|es|de|it))?\/play\/?$/.exec(path);
  return play ? `${play[1] || ''}/wowguesser/` : null;
}

export function legacyAtlasKey(path) {
  return /^(?:\/(?:fr|es|de|it))?\/share\/([a-z0-9-]+)\/?$/.exec(path)?.[1];
}

export function atlasRedirect(url, path) {
  const prefix = /^(\/(?:fr|es|de|it))\/share\//.exec(url.pathname)?.[1] || '';
  return new Response(null, { status: 301, headers: { Location: prefix + path + url.search } });
}
