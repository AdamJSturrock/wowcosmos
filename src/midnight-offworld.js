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

// Shorelines traced against the full chart, including the two portal-destination insets.
const predaceaTerrain = `M197 25 201 17 202 11 208 7 226 6 234 10 239 19 239 28 243 35
  246 44 244 53 247 59 255 61 263 62 269 67 275 70 275 81 272 87
  271 99 275 107 279 113 277 119 264 120 262 126 264 133 270 139
  279 141 284 139 288 146 290 153 296 158 301 159 303 172 307 180
  302 188 298 191 298 202 297 208 291 213 290 221 286 226 283 229
  286 234 290 241 289 250 290 255 286 260 271 262 267 267 253 268
  244 261 235 260 233 253 230 249 219 247 214 251 209 251 207 258
  196 261 186 260 176 263 166 261 158 267 150 269 146 273 137 271
  133 263 129 253 137 249 139 243 134 238 132 229 128 223 118 224
  116 219 110 215 109 210 103 206 102 200 91 199 89 184 90 178
  84 174 83 170 86 164 82 161 83 156 77 153 76 147 77 140 79 132
  80 125 87 119 90 110 92 104 98 100 107 97 118 99 125 103 138 102
  136 95 139 89 139 85 134 82 136 72 138 65 150 61 155 57 160 51
  162 45 170 41 181 39 189 42 195 40 196 37 193 32Z
  M55 48 60 42 67 41 72 35 79 38 83 47 91 50 88 56 94 64 91 73 84 75
  79 83 70 81 64 75 57 75 54 68 49 65 51 58Z
  M42 36 51 39 49 45 39 45 37 42Z M89 39 96 34 98 39 92 44Z
  M42 55 48 53 48 59 41 63Z M47 70 51 68 54 72 51 77 45 76Z
  M96 63 104 67 103 71 95 70Z M57 30 61 29 63 32 59 35Z
  M331 66 340 66 344 72 349 70 354 75 360 69 367 70 369 77 365 82
  371 88 367 95 360 95 357 102 349 101 345 106 335 102 332 96 325 94
  319 90 319 86 327 81 326 75Z
  M319 62 324 67 321 73 315 66Z M332 52 337 58 333 64 328 60Z
  M346 57 350 61 348 66 342 60Z M357 60 361 63 361 68 356 67Z
  M375 66 378 62 381 66 376 73Z M379 79 384 77 385 81 379 85Z
  M376 92 381 92 383 97 378 98Z M320 75 323 78 320 82 316 79Z`;

export function prepareMidnightChart(image, id) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (id === 'predacea') {
    // Clip in chart space without changing the source chart dimensions or placement.
    context.save();
    context.scale(canvas.width / 420, canvas.height / 281);
    context.clip(new Path2D(predaceaTerrain));
    context.drawImage(image, 0, 0, 420, 281);
    context.restore();
    return canvas;
  }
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
