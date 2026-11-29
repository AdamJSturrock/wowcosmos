// Midnight's UiMap 81 contains old terrain and phase 9491 (The Wound).
// https://wago.tools/db2/UiMapXMapArt?build=12.1.5.70448
const woundArtwork = new URL('./retail-silithus-wound.webp', import.meta.url).href;
const historicalId = 'silithus-before-the-wound';

export function retailSilithusPhases(zone) {
  return [
    {
      ...zone,
      art: 'https://warcraft.wiki.gg/wiki/File:WorldMap-Silithus_Terrain1.jpg',
      image: woundArtwork,
      chartLabel: 'The Wound',
      chartLinks: [zone.id, historicalId],
    },
    {
      ...zone,
      id: historicalId,
      name: 'Silithus before the Wound',
      chartLabel: 'Before the Wound',
      chartParent: zone.id,
    },
  ];
}
