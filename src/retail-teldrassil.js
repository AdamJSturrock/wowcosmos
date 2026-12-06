import { expansionById } from './expansion-timeline.js';
import { chartPoint, localZoneChart } from './map-projection.js';
import { textureBounds } from './sphere.js';

// The Teldrassil crown and southern islet traced on the Retail Kalimdor chart.
export const teldrassilCoast = 'M414.8 21.6L420.4 25.8L425.2 26.2L422.6 20.4L427 20.6L430 28.8L432.8 28.8L435.6 20.4L438 27.4L442.8 27L448.4 20.6L451.2 21L452.8 27.4L458.2 28.4L464.2 22.2L465.8 21.6L463.4 28L462.8 33.6L465.6 33.6L471.8 29.4L469.2 34.4L467.8 38.6L472.4 36L474.4 36.6L473.2 41.4L476.4 46.2L482.6 44.8L484 46.4L477 49.6L475.8 52.4L483 55.8L483.6 57L479.4 58.6L478.4 62.8L484.2 67L484 68.2L478.6 69.4L476.6 72L480 78.8L476.6 81.6L473.2 83.4L472.2 84.8L474.4 85L471 88.8L471.4 92L474.6 95.4L478.8 99.6L474.8 98.4L469.6 94.2L466.6 92.8L467.2 95.6L470 101.2L467.8 100.4L465 95.2L461.2 92L458.4 92.8L457.2 96.8L460.4 101.6L455.4 99.8L451.4 98.2L448.4 99L445.6 102L439.6 100.2L434.2 100.4L428.8 100L422.8 102.2L420 100.4L414.6 102L412.8 99.6L409 99.2L405.2 100.6L403.8 99.8L407.6 95L407.6 92.6L401 93.8L401.2 91.6L407.4 88.2L408 86.2L403.6 85.6L399.4 86L395.8 83L390.8 85.2L391 83.4L395.4 79.8L394 71.8L391.4 66L390.8 61L393.8 56.2L396.2 51.4L396 49.8L399.6 50.8L404.8 47L404.8 44.2L400.4 40.6L399.4 36.6L401.6 37.2L406.8 39.4L410.2 38.2L413.6 34.6L415 30.6L415 26.8Z M444.4 109.8L446.6 107.8 448.4 107.6 451.6 110.6 452 112.6 449 114 446.6 114.4 444.8 113Z';

const burnedArtwork = new URL('./teldrassil-burned.webp', import.meta.url).href;
export const historicalTeldrassilId = 'teldrassil-before-the-burning';

export function restoreRetailTeldrassil(context, image, width, height) {
  context.save();
  context.scale(width / 1024, height / 683);
  context.clearRect(379, 10, 118, 110);
  context.clip(new Path2D(teldrassilCoast));
  context.drawImage(image, 0, 0, 1024, 683);
  context.restore();
}

export function retailTeldrassilPhases(zone) {
  return [
    {
      ...zone,
      art: 'https://warcraft.wiki.gg/wiki/Burning_of_Teldrassil',
      image: burnedArtwork,
      chartLabel: 'The Burning',
      chartLinks: [zone.id, historicalTeldrassilId],
    },
    {
      ...zone,
      id: historicalTeldrassilId,
      name: 'Teldrassil before the Burning',
      chartLabel: 'Before the Burning (Zidormi)',
      chartParent: zone.id,
    },
  ];
}

export function teldrassilFireSite(catalog, expansion, zone, city) {
  const bfaYear = expansionById.get('battle-for-azeroth').year;
  if (catalog?.id !== 'retail' || !expansion || expansion.year < bfaYear ||
    zone === historicalTeldrassilId || city === 'darnassus') return undefined;
  const kalimdor = catalog.regionById.get('kalimdor');
  const teldrassil = catalog.zoneById.get('teldrassil');
  if (!kalimdor || !teldrassil) return undefined;
  const frame = localZoneChart(kalimdor, teldrassil);
  const [cx, cy] = chartPoint(frame, .50, .44);
  const [left, top, width, height] = textureBounds;
  return {
    u: (cx - left) / width,
    v: (cy - top) / height,
    rx: frame[2] * .33 / width,
    ry: frame[3] * .43 / height,
    intensity: expansion.year === bfaYear ? 1 : .86,
  };
}
