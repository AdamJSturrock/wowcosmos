import { itemsPath } from './library-paths.js';

export const items = [
  {
    id: 19019,
    slug: 'thunderfury',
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
    ],
  },
  {
    id: 45693,
    slug: 'mimirons-head',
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
      ['Yogg-Saron in the 3D Model Viewer', '/models/yogg-saron/'],
    ],
  },
  {
    id: 44168,
    slug: 'reins-of-the-time-lost-proto-drake',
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
      ['Icecrown Citadel audio tour', '/tours/raid-icecrown-citadel/'],
    ],
  },
  {
    id: 32458,
    slug: 'ashes-of-alar',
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
];

const itemsById = new Map(items.map(item => [item.id, item]));
const itemsByModel = new Map(items.map(item => [item.modelSlug, item]));

export const itemPath = item => `${itemsPath}${item.slug}/`;

export function itemPageForId(id, edition) {
  const item = itemsById.get(Number(id));
  return item?.editions.includes(edition) ? itemPath(item) : undefined;
}

export function itemPageForModel(slug) {
  const item = itemsByModel.get(slug);
  return item ? itemPath(item) : undefined;
}
