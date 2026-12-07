// Nazjatar (UI map 1355 / AreaTable 10052) lies east of the Maelstrom and west
// of Kul Tiras and the Broken Isles in the Great Sea. Artwork is the textless
// Battle for Azeroth adventure-map plate scaled to 2048 × 1366 (2× 1024 × 683).
import { blurCanvas, drawBlurred, supportsCanvasFilter } from './canvas-filter-fallback.js';
const sourceWidth = 1024;
const sourceHeight = 683;

// Seabed cliff rim measured in 1024 × 683 source pixels around Gate of the Queen,
// Zin-Azshari, Mezzamere, Newhome, Spears of Azshara, and Tide’s Fall.
const seabedPoints = [
  [510,43], [535,48], [552,57], [616,56], [641,69], [657,84], [676,89], [693,81], [698,50], [704,43],
  [715,64], [713,70], [717,72], [706,81], [706,86], [719,113], [743,132], [787,152], [813,179], [833,206],
  [865,222], [875,232], [876,248], [883,255], [879,268], [852,304], [849,315], [836,327], [836,351], [821,363],
  [803,366], [786,360], [770,364], [742,380], [726,382], [705,395], [694,394], [666,409], [655,409], [650,404],
  [641,403], [614,421], [606,416], [599,416], [567,439], [566,448], [571,456], [572,472], [564,472], [557,464],
  [545,466], [538,473], [541,501], [541,494], [537,490], [516,493], [517,498], [534,502], [536,517], [527,527],
  [522,543], [532,546], [537,552], [530,557], [512,555], [506,568], [503,614], [510,627], [498,650], [487,646],
  [487,618], [474,606], [435,605], [418,603], [409,598], [394,598], [382,606], [377,616], [387,641], [387,648],
  [379,653], [368,648], [361,630], [361,619], [370,588], [368,574], [358,563], [359,546], [356,544], [362,534],
  [361,504], [357,492], [360,481], [353,479], [347,484], [342,480], [344,471], [358,472], [360,465], [357,461],
  [346,459], [347,451], [338,445], [326,428], [307,427], [293,410], [291,401], [302,379], [302,366], [298,364],
  [298,351], [266,322], [263,307], [268,242], [255,221], [255,215], [265,196], [293,167], [298,155], [304,150],
  [299,138], [300,131], [304,136], [313,136], [323,126], [326,113], [336,101], [339,84], [352,70], [366,62],
  [378,60], [427,63], [441,58], [493,53],
];

const seabedPath = `M${seabedPoints.map(([x, y]) => `${x} ${y}`).join(' L')}Z`;

export const nazjatarRegion = {
  id: 'nazjatar',
  name: 'Nazjatar',
  subtitle: 'The Sunken Kingdom · Battle for Azeroth',
  description: 'Queen Azshara used the Tidestone of Golganneth to part the Great Sea east of the Maelstrom, exposing sunken Zin-Azshari and the Eternal Palace inside towering walls of water.',
  anchor: [.508, .505],
  cartographicAnchor: [.514, .518],
  loreSurfaceScale: 1.45,
  chartSize: [sourceWidth, sourceHeight],
  image: new URL('./adventure-nazjatar.webp', import.meta.url).href,
  art: 'https://www.wowhead.com/zone=10052/nazjatar',
  source: 'https://warcraft.wiki.gg/wiki/Nazjatar',
  shore: seabedPoints.map(([x, y]) => [x / sourceWidth, y / sourceHeight]),
};

// Keeps the exposed seabed cliffs crisp while softening the surrounding parted
// turquoise ocean wall into Azeroth’s painted sea, removing the outer parchment.
export function clipNazjatarArtwork(image) {
  const width = image.naturalWidth || image.width || sourceWidth;
  const height = image.naturalHeight || image.height || sourceHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, width, height);

  const mask = document.createElement('canvas');
  mask.width = width;
  mask.height = height;
  const paint = mask.getContext('2d');
  const scaleX = width / sourceWidth;
  const scaleY = height / sourceHeight;
  const seabed = new Path2D(seabedPath);

  paint.save();
  paint.scale(scaleX, scaleY);
  paint.globalAlpha = .82;
  paint.fillStyle = '#000';
  paint.strokeStyle = '#000';
  paint.lineWidth = 20;
  paint.lineJoin = 'round';
  if (supportsCanvasFilter()) {
    paint.filter = `blur(${(12 * scaleX).toFixed(1)}px)`;
    paint.fill(seabed);
    paint.stroke(seabed);
  } else {
    paint.fill(seabed);
    paint.stroke(seabed);
    blurCanvas(mask, 12 * scaleX);
  }
  paint.restore();

  paint.save();
  paint.scale(scaleX, scaleY);
  paint.fillStyle = '#000';
  drawBlurred(paint, 1.2 * scaleX, c => {
    c.fill(seabed);
  });
  paint.restore();

  context.globalCompositeOperation = 'destination-in';
  context.drawImage(mask, 0, 0);
  return canvas;
}
