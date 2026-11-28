import { chartPoint, localZoneChart, regionChart } from './map-projection.js';

const intersects = (a, b, margin) =>
  a[0] < b[0] + b[2] + margin && b[0] < a[0] + a[2] + margin &&
  a[1] < b[1] + b[3] + margin && b[1] < a[1] + a[3] + margin;

export function nearbyZones(region, place, targets, catalog, wide = false) {
  const focus = localZoneChart(region, place);
  const tiles = targets.filter(target => target.zone.id !== place.id && target.zone.bounds &&
    (wide || intersects(focus, localZoneChart(region, target.zone), Math.max(focus[2], focus[3]) * .64)))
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

function reflectedMargin(context, image, source, width, height, padding) {
  for (const y of [-1, 0, 1]) for (const x of [-1, 0, 1]) {
    context.save();
    context.translate(padding + (x + Math.abs(x)) * width, padding + (y + Math.abs(y)) * height);
    context.scale(x ? -1 : 1, y ? -1 : 1);
    context.drawImage(image, ...source, 0, 0, width, height);
    context.restore();
  }
}

function offshoreRings(place, rect) {
  return (place.offshore || []).map(([x, y, rx, ry]) => Array.from({ length: 30 }, (_, i) => {
    const angle = Math.PI * 2 * i / 30;
    return chartPoint(rect, x + Math.cos(angle) * rx, y + Math.sin(angle) * ry);
  }));
}

function paintTile(paint, map, stencil, data, region, target, rect, density) {
  const { image, place } = data;
  const [left, top, w, h] = localZoneChart(region, place);
  const [sourceX, sourceY, sourceWidth, sourceHeight] = place.sourceCrop || [0, 0, image.naturalWidth, image.naturalHeight];
  const size = Math.min(1, 1000 / sourceWidth);
  const width = Math.max(1, Math.round(sourceWidth * size));
  const height = Math.max(1, Math.round(sourceHeight * size));
  const padding = Math.ceil(Math.min(width, height) * (place.kind === 'capital' ? .0 : .10));
  map.width = stencil.width = width + padding * 2;
  map.height = stencil.height = height + padding * 2;
  const tile = map.getContext('2d');
  const mask = stencil.getContext('2d');
  const paper = (place.kind === 'capital' ? .022 : .017) * Math.min(sourceWidth, sourceHeight);
  const source = [sourceX + paper, sourceY + paper, sourceWidth - 2 * paper, sourceHeight - 2 * paper];
  if (padding && place.reflectArtwork !== false) reflectedMargin(tile, image, source, width, height, padding);
  else tile.drawImage(image, ...source, padding, padding, width, height);
  const externalX = w * padding / width;
  const externalY = h * padding / height;
  const frame = [left - externalX, top - externalY, w + 2 * externalX, h + 2 * externalY];
  const regionFrame = regionChart(region);
  const offshore = offshoreRings(place, regionFrame);
  const cityLayout = data.cityOverlay && place.layout;
  const coverage = cityLayout?.zoneOutline || place.coverage;
  const coverageFrame = cityLayout ? data.parentFrame : regionFrame;
  const known = coverage?.map(ring => ring.map(point => chartPoint(coverageFrame, ...point))) || target?.paths;
  const shape = [...(known || []), ...offshore];
  if (shape.length) {
    trace(mask, shape, frame, map.width, map.height);
    mask.fill();
    mask.lineWidth = place.bleed ? place.bleed * regionFrame[2] / frame[2] * map.width
      : target?.registered ? 35 : 26;
    mask.lineJoin = 'round';
    mask.stroke();
  } else {
    const inset = Math.min(map.width, map.height) * .016;
    mask.fillRect(inset, inset, map.width - inset * 2, map.height - inset * 2);
  }
  tile.globalCompositeOperation = 'destination-in';
  tile.filter = `blur(${target?.registered || coverage ? 9 : 12}px)`;
  tile.drawImage(stencil, 0, 0);
  tile.filter = 'none';
  for (const [end, horizontal] of [[map.width, true], [map.height, false]]) {
    const fade = tile.createLinearGradient(0, 0, horizontal ? end : 0, horizontal ? 0 : end);
    const margin = place.kind === 'capital' ? .065 : .035;
    fade.addColorStop(0, '#fff0');
    fade.addColorStop(margin, '#fff');
    fade.addColorStop(1 - margin, '#fff');
    fade.addColorStop(1, '#fff0');
    tile.fillStyle = fade;
    tile.fillRect(0, 0, map.width, map.height);
  }
  const [x, y] = rect;
  paint.drawImage(map, (frame[0] - x) * density, (frame[1] - y) * density, frame[2] * density, frame[3] * density);
  return offshore;
}

export function zoneMosaic(region, targets, tiles, land, wide = false, edition) {
  const landFrame = regionChart(region);
  const focus = localZoneChart(region, tiles.at(-1).place);
  const padding = Math.max(focus[2], focus[3]) * 1.55;
  const rect = wide ? landFrame : [focus[0] - padding, focus[1] - padding, focus[2] + padding * 2, focus[3] + padding * 2];
  const [x, y, width, height] = rect;
  const density = 2700 / Math.max(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const paint = canvas.getContext('2d');
  const map = document.createElement('canvas');
  const stencil = document.createElement('canvas');
  const targetById = new Map(targets.map(target => [target.zone.id, target]));
  let layers = [...tiles].sort((a, b) => Number(a.place.kind === 'capital') - Number(b.place.kind === 'capital'));
  if (edition === 'forever') {
    const indexById = new Map(targets.map((target, index) => [target.zone.id, index]));
    const priority = place => indexById.get(place.id) ?? -1;
    layers = [...tiles].sort((a, b) => Number(a.place.kind === 'capital') - Number(b.place.kind === 'capital')
      || (a.place.paintPriority ?? 0) - (b.place.paintPriority ?? 0) || priority(a.place) - priority(b.place));
  }
  const islandShapes = layers.flatMap(data => paintTile(paint, map, stencil, data, region,
    targetById.get(data.place.id), rect, density));
  if (land) {
    const [left, top, w, h] = landFrame;
    let shore = land;
    if (islandShapes.length) {
      shore = document.createElement('canvas');
      shore.width = land.width;
      shore.height = land.height;
      const context = shore.getContext('2d');
      context.drawImage(land, 0, 0);
      trace(context, islandShapes, landFrame, shore.width, shore.height);
      context.filter = 'blur(2px)';
      context.fill();
    }
    paint.globalCompositeOperation = 'destination-in';
    paint.drawImage(shore, (left - x) * density, (top - y) * density, w * density, h * density);
  }
  return { image: canvas, rect, masked: true, reveal: [1.95, 2.85] };
}
