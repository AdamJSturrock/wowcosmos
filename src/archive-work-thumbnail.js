// Prefer the actual film thumbnail for machinima; other works retain their artwork.
export function archiveWorkThumbnail(work) {
  if (work.kind === 'machinima') {
    const videoId = work.destinations?.find(destination => destination.type === 'watch' && /^[A-Za-z0-9_-]{11}$/.test(destination.videoId || ''))?.videoId;
    if (videoId) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }
  const image = typeof work.image === 'string' ? work.image : work.image?.src;
  return image?.startsWith('/src/') ? image : '';
}
