const tau = 2 * Math.PI;
const moons = {
  'pale-lady': {
    center: [497, 130],
    radius: 117,
    rim: [93, 151, 189],
    ambient: .56,
    mean: [55, 73, 90],
    tones: [[16, 25, 62], [31, 60, 81], [104, 171, 202]],
    cloudEdge: [[455, 247], [485, 225], [495, 211], [513, 198], [523, 183],
      [543, 169], [551, 159], [571, 153], [591, 151], [616, 156]],
    edgeFeather: 7,
    gain: 1.04,
    textureWeight: .14,
  },
  'draenor-small-moon': {
    center: [354, 20],
    radius: 29,
    rim: [45, 69, 111],
    ambient: .68,
    mean: [46, 48, 60],
    tones: [[12, 17, 48], [13, 20, 51], [18, 26, 57]],
    edgeFeather: 8,
    gain: 1.32,
    textureWeight: .08,
  },
};

const mix = (left, right, amount) => left + (right - left) * amount;
function smooth(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

let reference;
function loadReference() {
  if (!reference) {
    const image = new Image();
    image.src = new URL('./draenor-moons-reference.webp', import.meta.url).href;
    reference = image.decode().then(() => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, canvas.width, canvas.height);
    }).catch(() => null);
  }
  return reference;
}

function cloudBoundary(edge, x) {
  if (x < edge[0][0]) return Infinity;
  for (let i = 1; i < edge.length; i++) {
    const [right, bottom] = edge[i];
    if (x <= right) {
      const [left, top] = edge[i - 1];
      return mix(top, bottom, (x - left) / (right - left));
    }
  }
  return edge.at(-1)[1];
}

function visibility(source, moon, x, y, limb) {
  const edge = Math.min(x, y, source.width - 1 - x, source.height - 1 - y);
  const crop = smooth(1, moon.edgeFeather, edge);
  const cloud = moon.cloudEdge ? smooth(2, 14, cloudBoundary(moon.cloudEdge, x) - y) : 1;
  return limb * crop * cloud;
}

function sample({ data, width }, x, y, channel) {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const start = 4 * (top * width + left) + channel;
  const below = start + 4 * width;
  return mix(mix(data[start], data[start + 4], x - left),
    mix(data[below], data[below + 4], x - left), y - top);
}

export async function applyDraenorMoonReference(id, texture) {
  const moon = moons[id];
  if (!moon) return texture;
  const source = await loadReference();
  if (!source) return texture;

  const { mapWidth, mapHeight } = texture;
  const [centerX, centerY] = moon.center;
  const [shade, midtone, highlight] = moon.tones;
  const pixels = new Uint8ClampedArray(texture.pixels.length);
  for (let row = 0; row < mapHeight; row++) {
    const latitude = (.5 - row / (mapHeight - 1)) * Math.PI;
    const y = Math.sin(latitude);
    const span = Math.cos(latitude);
    const sourceY = centerY - y * moon.radius;
    const above = smooth(0, .88, y);
    const below = smooth(0, .85, -y);
    for (let column = 0; column < mapWidth; column++) {
      const longitude = (column / mapWidth - .5) * tau;
      const x = span * Math.sin(longitude);
      const z = span * Math.cos(longitude);
      const sourceX = centerX + x * moon.radius;
      const mirrorX = centerX - x * moon.radius;
      const limb = smooth(.33, .55, Math.abs(z));
      const visible = visibility(source, moon, sourceX, sourceY, limb);
      const reflected = visibility(source, moon, mirrorX, sourceY, limb);
      // The reverse repeats the observed hemisphere softly across the limb.
      // A horizontal reflection also fills parts of the disk hidden by clouds.
      const retained = mix(.58, 1, smooth(-.45, .45, z));
      const fill = (1 - visible) * reflected * .52;
      const offset = 3 * (row * mapWidth + column);
      for (let channel = 0; channel < 3; channel++) {
        const base = midtone[channel] + (highlight[channel] - midtone[channel]) * above
          + (shade[channel] - midtone[channel]) * below;
        const mutedTexture = (texture.pixels[offset + channel] - moon.mean[channel]) * moon.textureWeight * span;
        let color = base + mutedTexture;
        if (fill) color = mix(color, sample(source, mirrorX, sourceY, channel) * moon.gain, fill * retained);
        if (visible) color = mix(color, sample(source, sourceX, sourceY, channel) * moon.gain, visible * retained);
        pixels[offset + channel] = color;
      }
    }
  }
  return { ...texture, pixels, rim: moon.rim, ambient: moon.ambient };
}
