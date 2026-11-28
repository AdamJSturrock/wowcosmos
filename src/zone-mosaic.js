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
  const landFrame = regionChart(region);
  const focus = localZoneChart(region, tiles.at(-1).place);
  const padding = Math.max(focus[2], focus[3]) * 1.3;
  const rect = [focus[0] - padding, focus[1] - padding, focus[2] + padding * 2, focus[3] + padding * 2];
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
    const [sourceX, sourceY, sourceWidth, sourceHeight] = place.sourceCrop || [0, 0, image.naturalWidth, image.naturalHeight];
    const size = Math.min(1, 1080 / sourceWidth);
    map.width = stencil.width = Math.max(1, Math.round(sourceWidth * size));
    map.height = stencil.height = Math.max(1, Math.round(sourceHeight * size));
    tile.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, map.width, map.height);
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
    tile.filter = `blur(${target?.registered ? 5 : 12}px)`;
    tile.drawImage(stencil, 0, 0);
    tile.filter = 'none';
    for (const [end, horizontal] of [[map.width, true], [map.height, false]]) {
      const fade = tile.createLinearGradient(0, 0, horizontal ? end : 0, horizontal ? 0 : end);
      const margin = place.kind === 'capital' ? .085 : .045;
      fade.addColorStop(0, '#fff0');
      fade.addColorStop(margin, '#fff');
      fade.addColorStop(1 - margin, '#fff');
      fade.addColorStop(1, '#fff0');
      tile.fillStyle = fade;
      tile.fillRect(0, 0, map.width, map.height);
    }
    paint.drawImage(map, (left - x) * density, (top - y) * density, w * density, h * density);
  }
  if (land) {
    paint.globalCompositeOperation = 'destination-in';
    const [left, top, w, h] = landFrame;
    paint.drawImage(land, (left - x) * density, (top - y) * density, w * density, h * density);
  }
  return { image: canvas, rect, masked: true, reveal: [1.95, 2.85] };
}
