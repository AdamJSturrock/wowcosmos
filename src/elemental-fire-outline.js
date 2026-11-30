// Work in the same units as the 248px preview. Sample the clipped map once,
// then measure outward from the coast so fire also follows small islands.
export function fireOutlineField(image) {
  const scale = 1.7;
  const padding = 31;
  const chartHeight = 248 * image.height / image.width;
  const canvas = document.createElement('canvas');
  const width = canvas.width = Math.ceil((248 + 2 * padding) * scale);
  const height = canvas.height = Math.ceil((chartHeight + 2 * padding) * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, padding * scale, padding * scale, 248 * scale, chartHeight * scale);
  const mask = ctx.getImageData(0, 0, width, height).data;
  const isLand = index => mask[index * 4 + 3] >= 110;
  const distance = new Float32Array(width * height).fill(Infinity);
  const coast = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x;
      if (!isLand(index) || [index - 1, index + 1, index - width, index + width].every(isLand)) continue;
      distance[index] = 0;
      coast.push(index);
    }
  }
  const diagonal = Math.SQRT2;
  function spread(index, neighbor, step) {
    distance[index] = Math.min(distance[index], distance[neighbor] + step);
  }
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x;
      spread(index, index - 1, 1);
      spread(index, index - width, 1);
      spread(index, index - width - 1, diagonal);
      spread(index, index - width + 1, diagonal);
    }
  }
  for (let y = height - 2; y > 0; y--) {
    for (let x = width - 2; x > 0; x--) {
      const index = y * width + x;
      spread(index, index + 1, 1);
      spread(index, index + width, 1);
      spread(index, index + width - 1, diagonal);
      spread(index, index + width + 1, diagonal);
    }
  }
  const coordinates = [];
  for (let index = 0; index < distance.length; index++) {
    if (distance[index] > padding * scale || isLand(index)) continue;
    const x = index % width / scale;
    const y = Math.floor(index / width) / scale;
    const rimDistance = distance[index] / scale;
    // Evaluate turbulence in continuous chart coordinates so the flame
    // doesn't split where neighboring pixels have different coast roots.
    coordinates.push({
      offset: index * 4, height: rimDistance * 2.1 - 1.5,
      u: x * 1.65 + y * .62, lift: 1.2 * (y - padding) / chartHeight - .6,
      margin: 1.45 * (padding - rimDistance),
    });
  }
  const emitters = coast.filter((_, i) => i % 13 === 0).map(index => [
    index % width / scale, Math.floor(index / width) / scale,
  ]);
  return { canvas, ctx, pixels: ctx.createImageData(width, height), coordinates, padding, scale, chartHeight, emitters };
}
