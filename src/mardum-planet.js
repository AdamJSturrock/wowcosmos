import { drawMoon } from './moon-surface.js';

const artwork = new URL('./mardum-unknown-planet.webp', import.meta.url).href;
let planet;
let loading;

export function loadMardumPlanet() {
  if (!loading) {
    const image = new Image();
    image.src = artwork;
    loading = image.decode().then(() => {
      const source = document.createElement('canvas');
      const mapWidth = source.width = image.naturalWidth;
      const mapHeight = source.height = image.naturalHeight;
      const context = source.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, mapWidth, mapHeight);
      const pixels = new Uint8ClampedArray(mapWidth * mapHeight * 3);
      const blendWidth = Math.round(mapWidth / 32);
      for (let y = 0; y < mapHeight; y++) {
        const start = y * mapWidth;
        for (let x = 0; x < mapWidth; x++) {
          const edge = Math.min(x, mapWidth - 1 - x);
          const wrap = .5 * Math.max(0, 1 - edge / blendWidth) ** 2;
          const sample = (start + x) * 4;
          const opposite = (start + mapWidth - 1 - x) * 4;
          const output = (start + x) * 3;
          for (let channel = 0; channel < 3; channel++) {
            const value = data[sample + channel];
            pixels[output + channel] = 1.48 * (value + (data[opposite + channel] - value) * wrap);
          }
        }
      }
      const texture = { pixels, mapWidth, mapHeight, rim: [113, 149, 39], ambient: .79 };
      planet = document.createElement('canvas');
      planet.width = planet.height = 640;
      drawMoon(planet, texture, { yaw: .91, pitch: .12 }, [.16, .74, .66]);
      return planet;
    }).catch(() => null);
  }
  return loading;
}

export function paintMardumPlanet(context, x, y, radius) {
  if (!planet) return false;
  const size = radius / .445;
  context.drawImage(planet, x - size / 2, y - size / 2, size, size);
  return true;
}
