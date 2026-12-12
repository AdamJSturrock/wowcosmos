const illustrations = new Map([
  ['awc-mdi-finals', '/src/archive-illustration-awc-mdi-finals.webp'],
  ['azeroth-housing-soundtrack', '/src/archive-illustration-azeroth-housing-soundtrack.webp'],
  ['azeroth-interiors', '/src/archive-illustration-azeroth-interiors.webp'],
  ['blizzcon-cosplay-artists', '/src/archive-illustration-blizzcon-cosplay-artists.webp'],
  ['dark-legacy-comics', '/src/archive-illustration-dark-legacy-comics.webp'],
  ['doom-of-karesh-audio', '/src/lore-karesh.webp'],
  ['doom-of-karesh-text', '/src/karesh-preview.webp'],
  ['hearthstone-timeways', '/src/archive-illustration-hearthstone-timeways.webp'],
  ['inside-the-art-of-wow', '/src/archive-illustration-inside-the-art-of-wow.webp'],
  ['looking-for-group', '/src/archive-illustration-looking-for-group.webp'],
  ['looking-for-group-documentary', '/src/archive-illustration-looking-for-group-documentary.webp'],
  ['lore-watch', '/src/archive-illustration-lore-watch.webp'],
  ['midnight-ost', '/src/audio-tours/titles/expansion-midnight.webp'],
  ['recreating-ahnqiraj', '/src/audio-tours/art/gates-of-ahnqiraj.webp'],
  ['running-of-the-gnomes', '/src/archive-illustration-running-of-the-gnomes.webp'],
  ['screenshot-spotlight-2022', '/src/archive-illustration-screenshot-spotlight-2022.webp'],
  ['small-world-of-warcraft', '/src/archive-illustration-small-world-of-warcraft.webp'],
  ['student-art-contest-2025', '/src/archive-illustration-student-art-contest-2025.webp'],
  ['the-guild', '/src/archive-illustration-the-guild.webp'],
  ['the-remarkable-life-of-ibelin', '/src/archive-illustration-the-remarkable-life-of-ibelin.webp'],
  ['the-void-between', '/src/lore-silvermoon.webp'],
  ['tomb-of-the-forgotten-tcg', '/src/archive-illustration-tomb-of-the-forgotten-tcg.webp'],
  ['war-of-the-thorns', '/src/audio-tours/art/teldrassil.webp'],
  ['warcraft-film', '/src/archive-illustration-warcraft-film.webp'],
  ['warcraft-ii-tides-of-darkness', '/src/audio-tours/art/boralus.webp'],
  ['warcraft-iii-campaign-history', '/src/audio-tours/art/arthas-prince.webp'],
  ['warcraft-iii-forsaken-kingdom', '/src/audio-tours/art/undercity.webp'],
  ['warcraft-orcs-and-humans', '/src/audio-tours/art/anduin-lothar.webp'],
  ['warcraft-rts', '/src/archive-illustration-warcraft-rts.webp'],
  ['warcraft-rumble', '/src/archive-illustration-warcraft-rumble.webp'],
]);

export function archiveWorkIllustration(work) {
  return illustrations.get(work.id) || '';
}

export function archiveWorkThumbnail(work) {
  if (work.kind === 'machinima') {
    const videoId = work.destinations?.find(destination => destination.type === 'watch' && /^[A-Za-z0-9_-]{11}$/.test(destination.videoId || ''))?.videoId;
    if (videoId) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }
  const image = typeof work.image === 'string' ? work.image : work.image?.src;
  if (image?.startsWith('/src/')) return image;
  return work.cover?.startsWith('/src/') ? work.cover : archiveWorkIllustration(work);
}
