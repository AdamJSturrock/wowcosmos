export const atlasRedirectManifest = '/atlas-redirects.json';

export function legacyAtlasKey(path) {
  return /^\/share\/([a-z0-9-]+)\/?$/.exec(path)?.[1];
}

export function atlasRedirect(url, path) {
  return new Response(null, { status: 301, headers: { Location: path + url.search } });
}
