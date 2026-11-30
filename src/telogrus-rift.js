// Blizzard’s VoidElfHub area chart depicts the void elf refuge on the
// fragments of Telogrus. Keep its native framing and registration.
export const telogrusRiftChart = {
  id: 'telogrus-rift',
  name: 'Telogrus Rift',
  subtitle: 'Void elf refuge',
  description: 'The ren’dorei have made their home among these shattered fragments. Void elves can return through the rift beside the Stormwind Embassy.',
  world: 'telogrus-rift',
  projection: 'plane',
  standaloneChart: true,
  chartSize: [1002, 668],
  image: new URL('./telogrus-rift-chart.webp', import.meta.url).href,
  art: 'https://warcraft.wiki.gg/wiki/File:WorldMap-VoidElfHub.jpg',
  source: 'https://worldofwarcraft.blizzard.com/en-us/game/races/void-elf',
};
