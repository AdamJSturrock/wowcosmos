const mapArt = 'https://wow.zamimg.com/images/wow/maps/enus/original/';

// The outdoor chart uses AreaTable 5695 / UiMap 327. The source JPG has a seven
// pixel black strip at the right and a five pixel strip at the bottom.
export const aqOutdoor = {
  id: 'ahnqiraj-the-fallen-kingdom',
  name: 'Ahn’Qiraj: The Fallen Kingdom',
  region: 'kalimdor',
  zone: 'silithus',
  image: mapArt + '5695.jpg',
  art: 'https://www.wowhead.com/zone=5695/ahnqiraj-the-fallen-kingdom',
  sourceCrop: [0, 0, 1002, 668],
  anchor: [420 / 1024, 602 / 683],
  bounds: [.35802, .82919, .46807, .93924],
  outline: [[[398, 568], [414, 568], [431, 570], [443, 575], [450, 587], [452, 599],
    [448, 611], [439, 619], [430, 624], [429, 633], [416, 638], [407, 635],
    [400, 626], [398, 615], [391, 605], [391, 595], [396, 584], [402, 578]]
    .map(([x, y]) => [x / 1024, y / 683])],
};

// The painted Gate landmark has the same placement on both original Silithus maps.
export const aqScarabWall = {
  id: 'gates-of-ahnqiraj',
  name: 'Gates of Ahn’Qiraj',
  region: 'kalimdor',
  zone: 'silithus',
  anchor: [294 / 1002, 630 / 668],
};

export const aqRaidMaps = [
  {
    id: 'ruins-of-ahnqiraj',
    name: 'Ruins of Ahn’Qiraj',
    players: 20,
    image: mapArt + '3429.jpg',
    art: 'https://www.wowhead.com/classic/zone=3429/ruins-of-ahnqiraj',
  },
  {
    id: 'temple-of-ahnqiraj',
    name: 'Temple of Ahn’Qiraj',
    players: 40,
    image: mapArt + '3428-1.jpg',
    art: 'https://www.wowhead.com/classic/zone=3428/ahnqiraj',
  },
];

export const zulGurub = {
  id: 'zul-gurub',
  name: 'Zul’Gurub',
  zone: 'stranglethorn-vale',
  anchor: [.540, .176],
  image: mapArt + '1977.jpg',
  foreverMap: 'https://foreverdb.net/dungeon/309-zulgurub#map',
};
