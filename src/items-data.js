import { itemsPath } from './library-paths.js';

export const items = [
  {
    id: 19019,
    slug: 'thunderfury',
    category: 'gear',
    acquisition: 'Quest chain',
    source: 'Garr and Baron Geddon',
    requirement: 'Both Bindings of the Windseeker',
    relatedGuides: ['arachnofrost-vest', 'mimirons-head'],
    modelSlug: 'thunderfury',
    name: 'Thunderfury, Blessed Blade of the Windseeker',
    kind: 'Legendary sword',
    editions: ['retail', 'classic'],
    editionLabel: 'Retail and Classic Era',
    location: 'Molten Core and Silithus',
    summary: 'Collect one binding from Garr and the other from Baron Geddon in Molten Core, then complete Highlord Demitrian’s quest chain in Silithus.',
    map: ['Open the Molten Core map', '/atlas/retail/molten-core/'],
    steps: [
      'Loot the right Binding of the Windseeker from Garr and the left binding from Baron Geddon. Take either binding to Highlord Demitrian in northwest Silithus to begin the chain.',
      'Collect the Essence of the Firelord from Ragnaros after accepting Thunderaan the Windseeker. Turn it in with both bindings and ten bars. The quest calls for Enchanted Elementium Bars in Retail and Elementium Bars in Classic Era.',
      'Defeat Prince Thunderaan when Demitrian summons him. Loot the Dormant Wind Kissed Blade and use it to begin the final turn-in for Thunderfury.',
    ],
    related: [
      ['Silithus before the wound map', '/midnight/kalimdor/silithus-before-the-wound/'],
      ['Classic Era Silithus map', '/classic/kalimdor/silithus/'],
      ['Blackwing Lair map', '/atlas/retail/blackwing-lair/'],
      ['Molten Core audio tour', '/tours/raid-molten-core/'],
    ],
  },
  {
    id: 45693,
    slug: 'mimirons-head',
    category: 'mounts',
    acquisition: 'Raid drop',
    source: 'Yogg-Saron',
    requirement: 'Defeat Yogg-Saron with zero Keepers assisting',
    relatedGuides: ['reins-of-the-time-lost-proto-drake', 'invincibles-reins'],
    modelSlug: 'mimirons-head',
    name: 'Mimiron’s Head',
    kind: 'Flying mount',
    editions: ['retail'],
    editionLabel: 'Retail',
    location: 'Ulduar, The Storm Peaks',
    summary: 'Defeat Yogg-Saron in Ulduar without assistance from any of the four Keepers for a chance at Mimiron’s Head.',
    map: ['Open the Ulduar raid map', '/atlas/retail/ulduar/'],
    steps: [
      'Enter Ulduar in the north of the Storm Peaks and make your way to Yogg-Saron.',
      'Leave all four Keepers unassigned for the final encounter. After defeating their encounters, avoid asking Hodir, Thorim, Freya, or Mimiron to assist you.',
      'Defeat Yogg-Saron with zero Keepers assisting. The mount is a chance drop from the encounter.',
    ],
    related: [
      ['The Storm Peaks map', '/wrath-of-the-lich-king/northrend/the-storm-peaks/'],
      ['Ulduar audio tour', '/tours/raid-ulduar/'],
      ['Yogg-Saron in the 3D Model Viewer', '/models/yogg-saron/'],
    ],
  },
  {
    id: 44168,
    slug: 'reins-of-the-time-lost-proto-drake',
    category: 'mounts',
    acquisition: 'Rare spawn',
    source: 'Time-Lost Proto-Drake',
    requirement: 'Shares spawn areas and patrols with Vyragosa',
    relatedGuides: ['mimirons-head', 'ashes-of-alar'],
    modelSlug: 'time-lost-proto-drake',
    name: 'Reins of the Time-Lost Proto-Drake',
    kind: 'Flying mount',
    editions: ['retail'],
    editionLabel: 'Retail',
    location: 'The Storm Peaks, Northrend',
    summary: 'Find and defeat the Time-Lost Proto-Drake, a rare flying enemy in the Storm Peaks that shares its patrols with Vyragosa.',
    map: ['Open The Storm Peaks map', '/wrath-of-the-lich-king/northrend/the-storm-peaks/'],
    steps: [
      'Travel to the Storm Peaks in Northrend. Start your search at one of the four reported spawn areas below.',
      'Watch the air along the nearby patrol. Vyragosa uses the same spawn areas and patrols. Check the creature’s name before engaging.',
      'If the Time-Lost Proto-Drake appears, engage it where you can reach the body to loot the reins.',
    ],
    waypoints: [
      ['Frozen Lake', 31, 69],
      ['Brunnhildar Village', 51, 71],
      ['Bor’s Breath waterfall', 35, 76],
      ['Ulduar Ravine', 52, 35],
    ],
    waypointMap: 120,
    related: [['Northrend map', '/wrath-of-the-lich-king/northrend/']],
  },
  {
    id: 50818,
    slug: 'invincibles-reins',
    category: 'mounts',
    acquisition: 'Raid drop',
    source: 'The Lich King',
    requirement: '25-player Heroic Icecrown Citadel',
    relatedGuides: ['mimirons-head', 'ashes-of-alar'],
    modelSlug: 'invincible',
    name: 'Invincible’s Reins',
    kind: 'Flying mount',
    editions: ['retail'],
    editionLabel: 'Retail',
    location: 'Icecrown Citadel, Icecrown',
    summary: 'Invincible’s Reins can drop from the Lich King in 25-player Heroic Icecrown Citadel. Set the raid to that size and difficulty before entering.',
    map: ['Open the Icecrown Citadel raid map', '/atlas/retail/icecrown-citadel/'],
    steps: [
      'Travel to Icecrown Citadel in southern Icecrown. Set the raid difficulty to 25-player Heroic before you enter the portal.',
      'Clear the raid to reach the Lich King at the Frozen Throne. Use the Icecrown Citadel map to see how the raid floors connect.',
      'Defeat the Lich King and check his loot for Invincible’s Reins.',
    ],
    related: [
      ['Icecrown map', '/wrath-of-the-lich-king/northrend/icecrown/'],
      ['The Lich King in the 3D Model Viewer', '/models/arthas-lich-king/'],
      ['Icecrown Citadel audio tour', '/tours/raid-icecrown-citadel/'],
    ],
  },
  {
    id: 32458,
    slug: 'ashes-of-alar',
    category: 'mounts',
    acquisition: 'Raid drop',
    source: 'Kael’thas Sunstrider',
    requirement: 'The Eye, the raid wing of Tempest Keep',
    relatedGuides: ['invincibles-reins', 'mimirons-head'],
    modelSlug: 'ashes-of-alar',
    name: 'Ashes of Al’ar',
    kind: 'Flying mount',
    editions: ['retail'],
    editionLabel: 'Retail',
    location: 'The Eye, Netherstorm',
    summary: 'Ashes of Al’ar is a phoenix mount that can drop from Kael’thas Sunstrider in The Eye, the raid wing of Tempest Keep in Netherstorm.',
    map: ['Open the Eye raid map', '/atlas/retail/the-eye/'],
    steps: [
      'Fly to Tempest Keep in eastern Netherstorm. Enter The Eye through the central fortress among the floating wings.',
      'Head to the final encounter and defeat Kael’thas Sunstrider. He carries the phoenix mount that bears Al’ar’s name.',
    ],
    related: [
      ['Netherstorm map', '/burning-crusade/outland/netherstorm/'],
      ['Kael’thas Sunstrider in the 3D Model Viewer', '/models/kaelthas-sunstrider-the-eye/'],
    ],
  },
  {
    id: 221176,
    slug: 'arachnofrost-vest',
    category: 'gear',
    acquisition: 'Dungeon drop',
    source: 'Fangs of the Queen',
    requirement: 'Cloth armour · Critical Strike and Haste',
    relatedGuides: ['thunderfury'],
    name: 'Arachnofrost Vest',
    kind: 'Cloth chest armour',
    editions: ['retail'],
    editionLabel: 'Retail · The War Within',
    location: 'City of Threads, Azj-Kahet',
    summary: 'The Arachnofrost Vest is a bind-on-pickup cloth chest piece from the Fangs of the Queen encounter in City of Threads. It provides Critical Strike and Haste.',
    map: ['Open the City of Threads dungeon map', '/atlas/retail/city-of-threads/'],
    encounter: {
      title: 'Fangs of the Queen',
      modelSlug: 'fangs-of-the-queen',
      description: 'Twins Nx and Vx are Queen Ansurek’s assassins. The vest is listed for their shared encounter in the Transformatory.',
    },
    steps: [
      'Choose a character and loot specialisation eligible for cloth armour. In the Adventure Guide, open The War Within → City of Threads and select the difficulty you intend to run.',
      'Enter City of Threads in Azj-Kahet and reach the Fangs of the Queen. Use the dungeon map to see the entrance and the encounter route.',
      'Defeat Nx and Vx and check the encounter loot. The vest is a possible drop. The item level and stat values depend on the version you obtain.',
    ],
    related: [
      ['Azj-Kahet zone map', '/the-war-within/khaz-algar/azj-kahet/'],
    ],
  },
];

const itemsById = new Map(items.map(item => [item.id, item]));
const itemsByModel = new Map(items.filter(item => item.modelSlug).map(item => [item.modelSlug, item]));

export const itemPath = item => `${itemsPath}${item.slug}/`;

export function itemGuideForId(id, edition) {
  const item = itemsById.get(Number(id));
  return item?.editions.includes(edition) ? item : undefined;
}

export function itemPageForId(id, edition) {
  const item = itemGuideForId(id, edition);
  return item ? itemPath(item) : undefined;
}

export function itemPageForModel(slug) {
  const item = itemsByModel.get(slug);
  return item ? itemPath(item) : undefined;
}
