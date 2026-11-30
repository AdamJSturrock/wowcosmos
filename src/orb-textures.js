import { applyDraenorMoonReference } from './draenor-moon-surface.js';

const size = 768;
const titanIds = ['amanthul', 'eonar', 'norgannon', 'khazgoroth', 'golganneth', 'aggramar', 'sargeras'];
const distantIds = ['fanlindeskor', 'nathreza', 'pale-lady', 'draenor-small-moon'];
const rims = [[223,175,111], [87,173,119], [159,114,233], [200,129,71], [106,168,226], [222,104,63],
  [148,211,68], [181,138,87], [126,145,86], [102,160,187], [95,103,150]];
const atlases = new Map();
const textures = new Map();

function atlasAt(name) {
  if (!atlases.has(name)) {
    const image = new Image();
    image.src = name === 'titan' ? new URL('./titan-surfaces.webp', import.meta.url).href
      : new URL('./distant-surfaces.webp', import.meta.url).href;
    atlases.set(name, image.decode().then(() => image));
  }
  return atlases.get(name);
}

export function loadOrbTexture(id) {
  if (textures.has(id)) return textures.get(id);
  const titan = titanIds.indexOf(id);
  const index = titan >= 0 ? titan : distantIds.indexOf(id);
  const height = size / 2;
  const loading = atlasAt(titan >= 0 ? 'titan' : 'distant').then(image => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.drawImage(image, (index % 2) * size, Math.floor(index / 2) * height, size, height, 0, 0, size, height);
    const data = context.getImageData(0, 0, size, height).data;
    const pixels = new Uint8ClampedArray(size * height * 3);
    for (let i = 0, p = 0; i < data.length; i += 4, p += 3) {
      pixels[p] = data[i];
      pixels[p + 1] = data[i + 1];
      pixels[p + 2] = data[i + 2];
    }
    const texture = { pixels, rim: rims[titan >= 0 ? index : titanIds.length + index], mapWidth: size, mapHeight: height, ambient: .38 };
    return applyDraenorMoonReference(id, texture);
  });
  textures.set(id, loading);
  return loading;
}
