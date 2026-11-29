const mapSource = id => `https://wow.zamimg.com/images/wow/maps/enus/original/${id}.jpg`;
const revelations = 'https://worldofwarcraft.blizzard.com/en-gb/news/24266797';

export const midnightCharts = [
  {
    id: 'harandar',
    name: 'Harandar',
    subtitle: 'Beneath Azeroth’s world trees',
    description: 'Follow the rootways to the home of the haranir.',
    world: 'azeroth',
    mapParent: 'quelthalas',
    chartSize: [1024, 681],
    image: mapSource(15355),
  },
  {
    id: 'predacea',
    name: 'Predacea',
    subtitle: 'Voidstorm',
    description: 'In the Voidstorm, the Greater Void Portal in Howling Reach alternates weekly between Val and Naigtal.',
    world: 'predacea',
    chartSize: [1024, 683],
    image: mapSource(15458),
  },
  {
    id: 'val',
    name: 'Val',
    subtitle: 'Icy world · Greater Void Portal',
    description: 'An icy world where Imperator Pertinax has established his bastion.',
    world: 'val',
    mapParent: 'predacea',
    chartSize: [1024, 681],
    image: mapSource(16900),
  },
  {
    id: 'naigtal',
    name: 'Naigtal',
    subtitle: 'Fungal world · Greater Void Portal',
    description: 'A fungal world rich in arcane power, occupied by the Hal’hadar.',
    world: 'naigtal',
    mapParent: 'predacea',
    chartSize: [1024, 683],
    image: mapSource(16943),
  },
].map(chart => ({ ...chart, art: chart.image, projection: 'plane' }));

export const midnightLegacyPaths = { harandar: 'harandar', voidstorm: 'predacea' };

export const greaterVoidPortal = {
  id: 'greater-void-portal',
  name: 'Greater Void Portal',
  description: 'The portal at Howling Reach alternates weekly between Val and Naigtal.',
  destinations: ['val', 'naigtal'],
  source: revelations,
  anchor: [.514, .713],
};

const fairbreezeRootway = { destination: 'harandar', name: 'Rootway to Harandar', zone: 'eversong-woods', anchor: [.453, .473] };
const silvermoonRootway = { destination: 'harandar', name: 'Rootway to Harandar', zone: 'silvermoon-city', anchor: [.369, .68] };
const silvermoonVoidPortal = { destination: 'predacea', name: 'Portal to Voidstorm', zone: 'silvermoon-city', anchor: [.353, .662] };

export const midnightPortalLinks = {
  quelthalas: [fairbreezeRootway, silvermoonVoidPortal],
  'eversong-woods': [fairbreezeRootway],
  'silvermoon-city': [silvermoonRootway, silvermoonVoidPortal],
  harandar: [{ destination: 'predacea', name: 'Portal to Voidstorm', anchor: [.530, .557] }],
  predacea: [
    // These links are pinned to the two location insets on the published chart.
    { destination: 'val', name: 'Val', anchor: [.177, .227] },
    { destination: 'naigtal', name: 'Naigtal', anchor: [.831, .299] },
    greaterVoidPortal,
  ],
};

export function prepareMidnightChart(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  context.globalCompositeOperation = 'destination-in';
  for (const [extent, horizontal] of [[canvas.width, true], [canvas.height, false]]) {
    const edge = Math.min(12 / extent, .04);
    const fade = context.createLinearGradient(0, 0, horizontal ? extent : 0, horizontal ? 0 : extent);
    fade.addColorStop(0, '#0000');
    fade.addColorStop(edge, '#000');
    fade.addColorStop(1 - edge, '#000');
    fade.addColorStop(1, '#0000');
    context.fillStyle = fade;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.globalCompositeOperation = 'source-over';
  return canvas;
}
