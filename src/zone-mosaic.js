import { localZoneChart, regionChart } from './map-projection.js';

const intersects = (a, b, margin) =>
  a[0] < b[0] + b[2] + margin && b[0] < a[0] + a[2] + margin &&
  a[1] < b[1] + b[3] + margin && b[1] < a[1] + a[3] + margin;

export function nearbyZones(region, place, targets, catalog) {
  const focus = localZoneChart(region, place);
  const tiles = targets.filter(target => target.zone.id !== place.id && target.zone.bounds &&
    intersects(focus, localZoneChart(region, target.zone), Math.max(focus[2], focus[3]) * .32))
    .map(target => target.zone);
  if (place.zone) {
    const parent = catalog.zoneById.get(place.zone);
    if (parent && !tiles.includes(parent)) tiles.unshift(parent);
  }
  return [...tiles, place];
}

function trace(context, rings, rect, width, height) {
  context.beginPath();
  const [x, y, w, h] = rect;
  for (const ring of rings) {
    ring.forEach(([wx, wy], index) => {
      const coordinate = [(wx - x) / w * width, (wy - y) / h * height];
      if (index === 0) context.moveTo(...coordinate);
      else context.lineTo(...coordinate);
    });
    context.closePath();
  }
}

export function zoneMosaic(region, targets, tiles, land) {
  const rect = regionChart(region);
  const [x, y, width, height] = rect;
  const density = 2600 / Math.max(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const paint = canvas.getContext('2d');
  const map = document.createElement('canvas');
  const tile = map.getContext('2d');
  const stencil = document.createElement('canvas');
  const mask = stencil.getContext('2d');
  const targetById = new Map(targets.map(target => [target.zone.id, target]));
  for (const { image, place } of tiles) {
    const frame = localZoneChart(region, place);
    const [left, top, w, h] = frame;
    const size = Math.min(1, 1080 / image.naturalWidth);
    map.width = stencil.width = Math.max(1, Math.round(image.naturalWidth * size));
    map.height = stencil.height = Math.max(1, Math.round(image.naturalHeight * size));
    tile.drawImage(image, 0, 0, map.width, map.height);
    const target = targetById.get(place.id);
    if (target?.paths.length) {
      trace(mask, target.paths, frame, map.width, map.height);
      mask.fill();
      mask.lineWidth = target.registered ? 9 : 20;
      mask.lineJoin = 'round';
      mask.stroke();
    } else {
      const inset = Math.min(map.width, map.height) * .045;
      mask.fillRect(inset, inset, map.width - inset * 2, map.height - inset * 2);
    }
    tile.globalCompositeOperation = 'destination-in';
    tile.filter = `blur(${target?.registered ? 4 : 12}px)`;
    tile.drawImage(stencil, 0, 0);
    paint.drawImage(map, (left - x) * density, (top - y) * density, w * density, h * density);
  }
  if (land) {
    paint.globalCompositeOperation = 'destination-in';
    paint.drawImage(land, 0, 0, canvas.width, canvas.height);
  }
  return { image: canvas, rect, masked: true, reveal: [2.1, 3.25] };
}
