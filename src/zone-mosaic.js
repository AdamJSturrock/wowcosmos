import { textureBounds, worldXNear, wrappedLayerLefts } from './sphere.js';
import { paintedOcean } from './ocean-texture.js';
import { coastAtEveryZoom, nativeCoastOptions, nativeCoastRings } from './retail-native-coasts.js';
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

// Inverse sampling keeps small corrections to road and river endpoints local.
function warpZoneArt(context, width, height, padding, controls) {
  if (!controls?.length) return;
  const source = context.getImageData(padding, padding, width, height);
  const output = context.createImageData(width, height);
  output.data.set(source.data);
  const left = Math.max(0, Math.floor(Math.min(...controls.map(({ to, radius }) => to[0] - radius)) * width));
  const right = Math.min(width, Math.ceil(Math.max(...controls.map(({ to, radius }) => to[0] + radius)) * width));
  const top = Math.max(0, Math.floor(Math.min(...controls.map(({ to, radius }) => to[1] - radius)) * height));
  const bottom = Math.min(height, Math.ceil(Math.max(...controls.map(({ to, radius }) => to[1] + radius)) * height));
  for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
    let dx = 0;
    let dy = 0;
    let weight = 0;
    for (const { from, to, radius } of controls) {
      const distance = ((x / width - to[0]) ** 2 + (y / height - to[1]) ** 2) / radius ** 2;
      if (distance >= 1) continue;
      const influence = (1 - distance) ** 2;
      dx += (from[0] - to[0]) * width * influence;
      dy += (from[1] - to[1]) * height * influence;
      weight += influence;
    }
    if (!weight) continue;
    const sx = Math.max(0, Math.min(width - 1, x + dx / Math.max(1, weight)));
    const sy = Math.max(0, Math.min(height - 1, y + dy / Math.max(1, weight)));
    const x0 = Math.floor(sx), x1 = Math.min(width - 1, x0 + 1);
    const y0 = Math.floor(sy), y1 = Math.min(height - 1, y0 + 1);
    const fx = sx - x0, fy = sy - y0;
    for (let channel = 0; channel < 4; channel++) {
      const upper = source.data[(y0 * width + x0) * 4 + channel] * (1 - fx) +
        source.data[(y0 * width + x1) * 4 + channel] * fx;
      const lower = source.data[(y1 * width + x0) * 4 + channel] * (1 - fx) +
        source.data[(y1 * width + x1) * 4 + channel] * fx;
      output.data[(y * width + x) * 4 + channel] = upper * (1 - fy) + lower * fy;
    }
  }
  context.putImageData(output, padding, padding);
}

function offshoreRings(place, rect) {
  return (place.offshore || []).map(([x, y, rx, ry]) => Array.from({ length: 30 }, (_, i) => {
    const angle = Math.PI * 2 * i / 30;
    return chartPoint(rect, x + Math.cos(angle) * rx, y + Math.sin(angle) * ry);
  }));
}

function paintTile(paint, map, stencil, data, region, target, rect, density, tracedShore, nativeFrame, edition = 'retail') {
  const { image, place, regionShore, focusedCity } = data;
  const registration = localZoneChart(region, place);
  const [left, top, w, h] = nativeFrame || registration;
  const retail = edition === 'retail' && region.maskProfile !== 'tbc';
  const fullSource = retail && (Boolean(nativeFrame) || coastAtEveryZoom(place.id));
  const [sourceX, sourceY, sourceWidth, sourceHeight] = place.sourceCrop || [0, 0, image.naturalWidth, image.naturalHeight];
  const size = Math.min(1, nativeFrame ? 4096 / Math.max(sourceWidth, sourceHeight) : 1000 / sourceWidth);
  const width = Math.max(1, Math.round(sourceWidth * size));
  const height = Math.max(1, Math.round(sourceHeight * size));
  const padding = fullSource ? 0 : Math.ceil(Math.min(width, height) * (place.kind === 'capital' ? .0 : .10));
  map.width = stencil.width = width + padding * 2;
  map.height = stencil.height = height + padding * 2;
  const tile = map.getContext('2d');
  const mask = stencil.getContext('2d');
  const paper = fullSource ? 0 : (place.kind === 'capital' ? .022 : .017) * Math.min(sourceWidth, sourceHeight);
  const source = [sourceX + paper, sourceY + paper, sourceWidth - 2 * paper, sourceHeight - 2 * paper];
  if (padding && place.reflectArtwork !== false) reflectedMargin(tile, image, source, width, height, padding);
  else tile.drawImage(image, ...source, padding, padding, width, height);
  warpZoneArt(tile, width, height, padding, place.artWarp);
  const externalX = w * padding / width;
  const externalY = h * padding / height;
  const frame = [left - externalX, top - externalY, w + 2 * externalX, h + 2 * externalY];
  const regionFrame = regionChart(region);
  const detailedIslands = target?.detailPaths?.slice(1) || [];
  const overflow = place.detailArtworkOverflow?.map(ring =>
    ring.map(point => chartPoint(regionFrame, ...point))) || [];
  const offshore = tracedShore ? detailedIslands : offshoreRings(place, regionFrame);
  const cityLayout = data.cityOverlay && place.layout;
  const coverage = focusedCity ? undefined : cityLayout?.zoneOutline || place.coverage;
  const coverageFrame = cityLayout ? data.parentFrame : regionFrame;
  const known = coverage?.map(ring => ring.map(point => chartPoint(coverageFrame, ...point))) || target?.paths;
  const nativeRings = fullSource && nativeCoastRings(place.id, frame);
  const nativeOptions = nativeRings ? nativeCoastOptions(place.id) : undefined;
  const nativeSharpCoast = nativeRings && nativeCoastRings(place.id, frame, 'coast');
  const shift = left - registration[0];
  const shape = nativeRings || [...(nativeFrame && target?.detailPaths && !coverage ? target.detailPaths : known || []),
    ...offshore, ...overflow].map(ring => ring.map(([x, y]) => [x + shift, y]));
  if (focusedCity) {
    mask.fillRect(0, 0, map.width, map.height);
  } else if (shape.length) {
    trace(mask, shape, frame, map.width, map.height);
    mask.fill();
    if (!nativeRings) {
      mask.lineWidth = place.bleed ? place.bleed * regionFrame[2] / frame[2] * map.width
        : target?.registered ? 35 : 26;
      mask.lineJoin = 'round';
      mask.stroke();
    }
  } else {
    const inset = Math.min(map.width, map.height) * .016;
    mask.fillRect(inset, inset, map.width - inset * 2, map.height - inset * 2);
  }
  tile.globalCompositeOperation = 'destination-in';
  const feather = nativeRings ? (nativeOptions?.feather ?? 1.8) : target?.registered || coverage ? 9 : 12;
  tile.filter = focusedCity ? 'none' : `blur(${feather}px)`;
  tile.drawImage(stencil, 0, 0);
  tile.filter = 'none';
  if (nativeSharpCoast?.length) {
    mask.clearRect(0, 0, map.width, map.height);
    trace(mask, nativeSharpCoast, frame, map.width, map.height);
    mask.fill();
    tile.filter = `blur(${nativeOptions?.coastFeather ?? 1.2}px)`;
    tile.drawImage(stencil, 0, 0);
    tile.filter = 'none';
  }
  if (regionShore && !nativeRings) {
    const [shoreX, shoreY, shoreWidth, shoreHeight] = regionFrame;
    const offset = worldXNear(shoreX, frame[0]) - frame[0];
    const shoreIslands = (tracedShore ? [...offshore, ...overflow] : offshore)
      .map(ring => ring.map(([rx, ry]) => [rx + shift, ry]));
    if (shoreIslands.length) {
      mask.clearRect(0, 0, map.width, map.height);
      mask.drawImage(regionShore, offset / frame[2] * map.width, (shoreY - frame[1]) / frame[3] * map.height,
        shoreWidth / frame[2] * map.width, shoreHeight / frame[3] * map.height);
      trace(mask, shoreIslands, frame, map.width, map.height);
      mask.filter = tracedShore ? 'blur(0.55px)' : 'blur(2px)';
      mask.fill();
      mask.filter = 'none';
      tile.drawImage(stencil, 0, 0);
    } else {
      tile.drawImage(regionShore, offset / frame[2] * map.width, (shoreY - frame[1]) / frame[3] * map.height,
        shoreWidth / frame[2] * map.width, shoreHeight / frame[3] * map.height);
    }
  }
  if (!nativeOptions?.noEdgeFade) {
    for (const [end, horizontal] of [[map.width, true], [map.height, false]]) {
      const fade = tile.createLinearGradient(0, 0, horizontal ? end : 0, horizontal ? 0 : end);
      const margin = fullSource ? .045 : place.kind === 'capital' ? .065 : .035;
      fade.addColorStop(0, '#fff0');
      fade.addColorStop(margin, '#fff');
      fade.addColorStop(1 - margin, '#fff');
      fade.addColorStop(1, '#fff0');
      tile.fillStyle = fade;
      tile.fillRect(0, 0, map.width, map.height);
    }
  }
  const [x, y] = rect;
  paint.drawImage(map, (frame[0] - x) * density, (frame[1] - y) * density, frame[2] * density, frame[3] * density);
  return { offshore, overflow };
}

export function paintCityOverlay(region, place, image) {
  const frame = localZoneChart(region, place);
  const [sourceX, sourceY, sourceWidth, sourceHeight] = place.sourceCrop || [0, 0, image.naturalWidth, image.naturalHeight];
  const scale = Math.min(1, 1024 / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
  warpZoneArt(ctx, width, height, 0, place.artWarp);
  ctx.globalCompositeOperation = 'destination-in';
  for (const [end, horizontal] of [[width, true], [height, false]]) {
    const fade = ctx.createLinearGradient(0, 0, horizontal ? end : 0, horizontal ? 0 : end);
    const margin = 0.055;
    fade.addColorStop(0, '#fff0');
    fade.addColorStop(margin, '#fff');
    fade.addColorStop(1 - margin, '#fff');
    fade.addColorStop(1, '#fff0');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
  }
  return { id: place.id, image: canvas, rect: frame };
}

export function zoneMosaic(region, targets, tiles, land, wide = false, edition) {
  const landFrame = regionChart(region);
  const focus = localZoneChart(region, tiles.at(-1).place);
  const padding = Math.max(focus[2], focus[3]) * 1.55;
  const rect = wide ? landFrame : [focus[0] - padding, focus[1] - padding, focus[2] + padding * 2, focus[3] + padding * 2];
  const [x, y, width, height] = rect;
  const density = (!wide || edition === 'forever' || region.id === 'outland' ? 4096 : 2700) / Math.max(width, height);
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
  const tracedShore = edition === 'forever' && ['kalimdor', 'eastern-kingdoms'].includes(region.id);
  const sourceCoasts = edition === 'retail' && region.maskProfile !== 'tbc'
    ? layers.filter(({ place }) => coastAtEveryZoom(place.id))
      .sort((a, b) => (nativeCoastOptions(a.place.id)?.paintPriority ?? 0) - (nativeCoastOptions(b.place.id)?.paintPriority ?? 0))
    : [];
  const paintedTiles = layers.filter(data => !sourceCoasts.includes(data)).map(data => paintTile(paint, map, stencil, data, region,
    targetById.get(data.place.chartParent || data.place.id), rect, density, tracedShore, undefined, edition));
  // Feathered registration ovals from older maps can bring the sea hatching back.
  const islandShapes = paintedTiles.flatMap(({ offshore, overflow }) =>
    tracedShore ? [...offshore, ...overflow] : offshore);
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
      context.filter = tracedShore ? 'blur(0.55px)' : 'blur(2px)';
      context.fill();
    }
    paint.globalCompositeOperation = 'destination-in';
    paint.drawImage(shore, (left - x) * density, (top - y) * density, w * density, h * density);
    paint.globalCompositeOperation = 'source-over';
  }
  const water = sourceCoasts.flatMap(({ place }) => nativeCoastRings(place.id, localZoneChart(region, place), 'water') || []);
  if (water.length) paintWater(paint, water, rect, paintedOcean());
  for (const data of sourceCoasts) {
    paintTile(paint, map, stencil, data, region, targetById.get(data.place.id), rect, density, false, undefined, edition);
  }
  return { image: canvas, rect, masked: true, reveal: [1.95, 2.85] };
}

// Pack the loaded region mosaics into one overlay with a fixed world-space frame.
export function composeZoneMosaics(layers, rect, wrap = false) {
  if (!layers.length) return null;
  const [x, y, width, height] = rect;
  const density = 4096 / Math.max(width, height);
  const image = document.createElement('canvas');
  image.width = Math.ceil(width * density);
  image.height = Math.ceil(height * density);
  const paint = image.getContext('2d');
  for (const layer of layers) {
    const [left, top, w, h] = layer.rect;
    for (const drawX of wrap ? wrappedLayerLefts(left, w, x, width) : [left]) {
      paint.drawImage(layer.image, (drawX - x) / width * image.width, (top - y) / height * image.height,
        w / width * image.width, h / height * image.height);
    }
  }
  return { image, rect, masked: true, reveal: [1.95, 2.85] };
}


function paintWater(paint, rings, rect, ocean) {
  const [left, top, width, height] = rect;
  const [worldX, worldY, worldWidth, worldHeight] = textureBounds;
  const nearestWorld = Math.round((left + width / 2 - worldX - worldWidth / 2) / worldWidth);
  const water = document.createElement('canvas');
  water.width = Math.ceil(paint.canvas.width / 2);
  water.height = Math.ceil(paint.canvas.height / 2);
  const tone = water.getContext('2d');
  const xScale = water.width / width;
  const yScale = water.height / height;
  for (const shift of [nearestWorld - 1, nearestWorld, nearestWorld + 1]) {
    const x = (worldX + shift * worldWidth - left) * xScale;
    if (x >= water.width || x + worldWidth * xScale <= 0) continue;
    tone.drawImage(ocean, x, (worldY - top) * yScale, worldWidth * xScale, worldHeight * yScale);
  }
  // Keep the edge of the replacement sea from drawing a visible ring.
  tone.globalCompositeOperation = 'destination-in';
  tone.filter = 'blur(5px)';
  trace(tone, rings, rect, water.width, water.height);
  tone.fill();
  paint.drawImage(water, 0, 0, paint.canvas.width, paint.canvas.height);
}

// This frame covers the camera and a margin for panning. Tile masks belong to
// their individual charts. A continent's coarse cutout never clips this layer.
export function paintRetailNativeMosaic(rect, tiles, surfaces, ocean, requestedDensity, edition = 'retail') {
  const [left, top, width, height] = rect;
  const textureLimit = 4096;
  const density = Math.min(requestedDensity, textureLimit / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(textureLimit, Math.ceil(width * density));
  canvas.height = Math.min(textureLimit, Math.ceil(height * density));
  const paint = canvas.getContext('2d');
  const worldWidth = textureBounds[2];
  const water = edition === 'retail'
    ? tiles.flatMap(({ place, frame, region }) => region?.maskProfile === 'tbc' ? [] : nativeCoastRings(place.id, frame, 'water') || [])
    : [];
  if (water.length) paintWater(paint, water, rect, ocean);
  const map = document.createElement('canvas');
  const stencil = document.createElement('canvas');
  const isInset = ({ place }) => place.kind === 'capital' || place.chartInset;
  const drawTile = tile => paintTile(paint, map, stencil, tile, tile.region, tile.target, rect, density, Boolean(tile.tracedShore), tile.frame, edition);
  tiles.filter(tile => !isInset(tile)).forEach(drawTile);
  for (const { image, rect: [x, y, w, h] } of surfaces) {
    const unwrapped = x + worldWidth * Math.round((left + width / 2 - x - w / 2) / worldWidth);
    paint.drawImage(image, (unwrapped - left) * density, (y - top) * density, w * density, h * density);
  }
  tiles.filter(isInset).forEach(drawTile);
  paint.globalCompositeOperation = 'destination-in';
  for (const [extent, horizontal] of [[canvas.width, true], [canvas.height, false]]) {
    const gradient = paint.createLinearGradient(0, 0, horizontal ? extent : 0, horizontal ? 0 : extent);
    gradient.addColorStop(0, '#0000');
    gradient.addColorStop(.085, '#000');
    gradient.addColorStop(.915, '#000');
    gradient.addColorStop(1, '#0000');
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}
