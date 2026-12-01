import { composeChart } from './map-projection.js';
import { whirlpoolTexture } from './game-maps.js';
import { paintedOcean } from './ocean-texture.js';
import { textureBounds, unprojectSphere } from './sphere.js';
import { createSwordPass, paintSwordPixels, projectSilithusSword } from './silithus-sword.js';

const vertexSource = `
  attribute vec2 position;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const layerRange = (detail, index) => detail.reveal || (index === 0 ? [1.04, 1.30] : [1.72, 3.15]);
const detailFade = (scale, [start, end]) => Math.max(0, Math.min(1, (scale - start) / (end - start)));
const nativeOpacity = (scale, reveal, sharp) => sharp ? Number(scale >= reveal[1]) : detailFade(scale, reveal);
const layerFade = (scale, detail, index) => detailFade(scale, layerRange(detail, index)) *
  (detail.fadeOut ? 1 - detailFade(scale, detail.fadeOut) : 1);
const detailSlots = ['regional', 'local', 'upper'];
const nativeSlot = detailSlots.length + 1;
const citySlot = nativeSlot + 1;
// Blend before the Mercator chart reaches its edge at sin(latitude) ≈ .917.
const polarBlend = [.887, .911];
const defaultSun = [-.48, .62, .76];
const chartEdgeLatitude = .5 - Math.atan(Math.sinh(Math.PI / 2)) / Math.PI;
const polarPigment = () => paintedOcean({ width: 1024, height: 512, spherical: true });
const tau = Math.PI * 2;
// Texture-longitude center and half-width, in turns. The default reproduces
// the original Retail cloud field for callers without registered coastlines.
export const defaultRetailFogBand = [.5 - (1.89 + 4.05) / (2 * tau), (4.05 - 1.89) / (2 * tau)];

export function retailFogBand(easternShoreX, westernShoreX, signedGapWidth) {
  const [left, , span] = textureBounds;
  if (!Number.isFinite(easternShoreX) || !Number.isFinite(westernShoreX)) return defaultRetailFogBand;
  const delta = westernShoreX - easternShoreX;
  // Coastlines may straddle the longitude seam. An explicit signed width
  // preserves the intended winding even when the open sea spans a hemisphere.
  const gap = signedGapWidth ?? (delta < 0 ? delta + span : delta);
  const width = Math.min(span, Math.max(0, gap));
  const center = (easternShoreX + width / 2 - left) / span;
  return [center - Math.floor(center), width / (2 * span)];
}

export function retailFogVisible(yaw, [center, radius] = defaultRetailFogBand) {
  if (radius <= 0) return false;
  const separation = yaw - (center - .5) * tau;
  return radius >= .25 || Math.cos(separation) > Math.cos(radius * tau + Math.PI / 2);
}

function smoothStep(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

const fragmentSource = `
  precision highp float;
  uniform sampler2D atlas;
  uniform sampler2D regionalMap;
  uniform sampler2D localMap;
  uniform sampler2D upperMap;
  uniform sampler2D nativeMap;
  uniform sampler2D cityMap;
  uniform sampler2D polarMap;
  uniform vec4 regionalRect;
  uniform vec4 localRect;
  uniform vec4 upperRect;
  uniform vec4 nativeRect;
  uniform float nativeMix;
  uniform vec4 cityRect;
  uniform float cityMix;
  uniform vec3 layers;
  uniform vec3 trimmed;
  uniform float cloudMode;
  uniform float cloudTime;
  uniform vec2 fogBand;
  uniform vec3 sunDirection;
  uniform vec2 center;
  uniform float radius;
  uniform float yaw;
  uniform vec2 pitch;
  uniform vec4 whirlpool;
  uniform float phase;

  vec3 inlay(vec3 base, sampler2D map, vec4 rect, vec2 uv, float blend, float mask) {
    if (blend <= 0.0) return base;
    vec2 point = (uv - rect.xy) / max(rect.zw, vec2(0.0001));
    vec2 border = min(point, 1.0 - point);
    if (min(border.x, border.y) < 0.0) return base;
    vec4 artwork = texture2D(map, point);
    float edge = mix(smoothstep(0.01, 0.15, min(border.x, border.y)), 1.0, mask);
    return mix(base, artwork.rgb, blend * edge * artwork.a);
  }

  float hashCell(vec3 cell) {
    return fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  float grain(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hashCell(cell), hashCell(cell + vec3(1,0,0)), f.x),
          mix(hashCell(cell + vec3(0,1,0)), hashCell(cell + vec3(1,1,0)), f.x), f.y),
      mix(mix(hashCell(cell + vec3(0,0,1)), hashCell(cell + vec3(1,0,1)), f.x),
          mix(hashCell(cell + vec3(0,1,1)), hashCell(cell + vec3(1,1,1)), f.x), f.y), f.z);
  }

  void main() {
    vec2 xy = (gl_FragCoord.xy - center) / radius;
    float d = length(xy);
    bool dream = cloudMode > 3.5;
    if (d > 1.0) {
      float haze = exp(-40.0 * (d - 1.0)) * 0.44;
      gl_FragColor = vec4(dream ? vec3(0.23, 0.85, 0.49) : vec3(0.30, 0.61, 0.66), haze);
      return;
    }

    float z = sqrt(max(0.0, 1.0 - dot(xy, xy)));
    vec3 normal = vec3(xy, z);
    float sourceY = xy.y * pitch.x + z * pitch.y;
    float sourceZ = z * pitch.x - xy.y * pitch.y;
    float north = clamp(sourceY, -0.9999999, 0.9999999);
    float chartY = 0.5 - 0.5 * log((1.0 + north) / (1.0 - north)) / 3.14159265;
    vec2 uv = vec2(fract(atan(xy.x, sourceZ) / 6.2831853 + yaw / 6.2831853 + 0.5),
                   chartY);
    float foam = 0.0;
    if (phase >= 0.0) {
      vec2 offset = (uv - whirlpool.xy) / whirlpool.zw;
      float distance = length(offset);
      if (distance < 1.0) {
        float angle = atan(offset.y, offset.x);
        float falloff = (1.0 - smoothstep(0.68, 1.0, distance)) * smoothstep(0.0, 0.18, distance);
        float turn = angle * 3.0 + distance * 15.0 - phase;
        uv += vec2(-offset.y, offset.x) * whirlpool.zw * (sin(turn) * 0.07 * falloff);
        foam = (pow(0.5 + 0.5 * sin(turn), 3.0) - 0.24) * 0.13 * falloff;
      }
    }
    vec3 art = texture2D(atlas, uv).rgb + vec3(0.8, 0.92, 0.96) * foam;
    art = inlay(art, regionalMap, regionalRect, uv, layers.x, trimmed.x);
    art = inlay(art, localMap, localRect, uv, layers.y, trimmed.y);
    art = inlay(art, upperMap, upperRect, uv, layers.z, trimmed.z);
    if (nativeMix > 0.0) {
      float localX = uv.x + floor(nativeRect.x + nativeRect.z * 0.5 - uv.x + 0.5);
      vec2 nativePoint = (vec2(localX, uv.y) - nativeRect.xy) / nativeRect.zw;
      vec2 nativeBorder = min(nativePoint, 1.0 - nativePoint);
      if (min(nativeBorder.x, nativeBorder.y) >= 0.0) {
        vec4 detail = texture2D(nativeMap, nativePoint);
        art = art * (1.0 - detail.a * nativeMix) + detail.rgb * nativeMix;
      }
    }
    if (cityMix > 0.0) {
      float localX = uv.x + floor(cityRect.x + cityRect.z * 0.5 - uv.x + 0.5);
      vec2 cityPoint = (vec2(localX, uv.y) - cityRect.xy) / cityRect.zw;
      vec2 cityBorder = min(cityPoint, 1.0 - cityPoint);
      if (min(cityBorder.x, cityBorder.y) >= 0.0) {
        vec4 city = texture2D(cityMap, cityPoint);
        art = art * (1.0 - city.a * cityMix) + city.rgb * cityMix;
      }
    }
    if (abs(north) > ${polarBlend[0]}) {
      // Sample ocean directly on the sphere outside the painted chart.
      vec2 pole = vec2(0.5, step(north, 0.0));
      vec2 oceanUV = vec2(uv.x, 0.5 - asin(north) / 3.14159265);
      vec2 oceanEdge = vec2(pole.x, mix(${chartEdgeLatitude}, ${1 - chartEdgeLatitude}, pole.y));
      vec3 pigment = texture2D(polarMap, oceanUV).rgb - texture2D(polarMap, oceanEdge).rgb;
      vec3 cap = texture2D(atlas, pole).rgb + pigment;
      art = mix(art, cap, smoothstep(${polarBlend[0]}, ${polarBlend[1]}, abs(north)));
    }
    vec3 point = vec3(xy.x * cos(yaw) + sourceZ * sin(yaw), sourceY,
                      sourceZ * cos(yaw) - xy.x * sin(yaw));
    art += (grain(point * 480.0) - 0.5) * 0.037 * smoothstep(420.0, 780.0, radius);
    if (dream) {
      float turn = cloudTime * 6.2831853;
      vec3 drift = vec3(cos(turn), sin(turn), cos(turn + 1.5));
      vec3 wind = point * 6.0 + sin(point.yzx * 6.0 + drift) * 0.92;
      float mist = grain(wind + drift * 0.74) * 0.60
                 + grain(wind * 2.1 + drift * 1.2) * 0.27
                 + grain(wind * 4.1) * 0.13;
      art = mix(art, vec3(0.53, 0.96, 0.71), smoothstep(0.38, 0.76, mist) * 0.48);
    } else if (cloudMode > 0.0) {
      float unexplored = smoothstep(0.67, 1.06,
        length((uv - vec2(0.516, 0.485)) / vec2(0.232, 0.255)));
      if (cloudMode > 2.5) {
        float distance = abs(fract(uv.x - fogBand.x + 0.5) - 0.5);
        unexplored = (1.0 - smoothstep(fogBand.y * 0.63, max(fogBand.y, 0.000001), distance)) *
          step(0.000001, fogBand.y) * (1.0 - smoothstep(0.83, 0.98, abs(point.y)));
      } else if (cloudMode > 1.5) {
        unexplored = max(smoothstep(0.78, 0.99, abs(point.y)), smoothstep(-0.18, 0.64, -point.z));
      }
      float angle = cloudTime * 6.2831853;
      vec3 drift = vec3(cos(angle), sin(angle), cos(angle + 1.1)) * 0.42;
      float folds = grain(point * 9.0 + drift) * 0.52
                  + grain(point * 21.0 + drift * 1.8) * 0.29
                  + grain(point * 47.0 + drift * 2.8) * 0.19;
      float opacity = smoothstep(0.27, 0.73, folds) * unexplored;
      art = mix(art, vec3(0.80, 0.81, 0.75), opacity * 0.64);
    }

    float light = max(0.0, dot(normal, normalize(sunDirection)));
    vec3 lit = art * (0.49 + 0.62 * light);
    float edge = pow(1.0 - z, 3.0);
    vec3 rim = dream ? mix(vec3(0.08, 0.28, 0.17), vec3(0.30, 0.76, 0.49), light)
                     : mix(vec3(0.10, 0.23, 0.28), vec3(0.39, 0.66, 0.65), light);
    gl_FragColor = vec4(mix(lit, rim, edge * 0.67), 1.0);
  }
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || 'Globe shader could not compile');
  }
  return shader;
}

function gpuSurface(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Globe shader could not link');
  gl.useProgram(program);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const attribute = gl.getAttribLocation(program, 'position');
  gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(attribute);
  const locations = Object.fromEntries(['center', 'radius', 'pitch', 'yaw', 'phase', 'cloudMode', 'cloudTime', 'fogBand', 'trimmed', 'sunDirection', 'nativeRect', 'nativeMix', 'cityRect', 'cityMix'].map(name => [name, gl.getUniformLocation(program, name)]));
  gl.uniform4fv(gl.getUniformLocation(program, 'whirlpool'), whirlpoolTexture);
  const textures = ['atlas', ...detailSlots.map(slot => slot + 'Map'), 'nativeMap', 'cityMap', 'polarMap'].map((name, index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(gl.getUniformLocation(program, name), index);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([41, 79, 88, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    return texture;
  });
  const rects = detailSlots.map(slot => gl.getUniformLocation(program, slot + 'Rect'));
  const layerVisibility = gl.getUniformLocation(program, 'layers');
  const [left, top, width, height] = textureBounds;
  let detailLayers = [];
  let nativeReveal;
  let hasCity = false;
  const lastImages = [];
  let swordPass;
  const cap = polarPigment();

  return {
    texture(base, details = [], world, vortex = whirlpoolTexture, band = defaultRetailFogBand, native) {
      gl.uniform2fv(locations.fogBand, band);
      gl.uniform4fv(gl.getUniformLocation(program, 'whirlpool'), vortex);
      const inputs = [base, ...detailSlots.map((_, index) => details[index]?.image), native?.image, undefined, cap];
      inputs.forEach((image, index) => {
        if (!image || image === lastImages[index]) return;
        gl.activeTexture(gl.TEXTURE0 + index);
        gl.bindTexture(gl.TEXTURE_2D, textures[index]);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, index === nativeSlot || index === citySlot);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        lastImages[index] = image;
      });
      detailLayers = details;
      nativeReveal = native?.reveal;
      if (native) {
        const [x, y, w, h] = native.rect;
        gl.uniform4f(locations.nativeRect, (x - left) / width, (y - top) / height, w / width, h / height);
      }
      gl.uniform3f(locations.trimmed, ...detailSlots.map((_, index) => Number(Boolean(details[index]?.masked))));
      gl.uniform1f(locations.cloudMode, world === 'emerald-dream' ? 4 : world === 'draenor' ? 1 :
        world === 'unexplored' ? 2 : world === 'retail-unexplored' ? 3 : 0);
      details.forEach(({ rect: [x, y, w, h] }, index) =>
        gl.uniform4f(rects[index], (x - left) / width, (y - top) / height, w / width, h / height));
    },
    city(layer) {
      if (!layer) {
        hasCity = false;
        return;
      }
      hasCity = true;
      const [x, y, w, h] = layer.rect;
      gl.uniform4f(locations.cityRect, (x - left) / width, (y - top) / height, w / width, h / height);
      if (layer.image && layer.image !== lastImages[citySlot]) {
        gl.activeTexture(gl.TEXTURE0 + citySlot);
        gl.bindTexture(gl.TEXTURE_2D, textures[citySlot]);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer.image);
        lastImages[citySlot] = layer.image;
      }
    },
    draw(width, height, center, radius, view, phase, time, sun = defaultSun, sword, sharpDetail = false, cityMix = 0) {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        gl.viewport(0, 0, pixelWidth, pixelHeight);
      }
      gl.uniform2f(locations.center, center[0] * ratio, pixelHeight - center[1] * ratio);
      gl.uniform1f(locations.radius, radius * ratio);
      gl.uniform1f(locations.yaw, view.yaw);
      gl.uniform1f(locations.phase, phase);
      gl.uniform1f(locations.cloudTime, time);
      gl.uniform3fv(locations.sunDirection, sun);
      gl.uniform3f(layerVisibility, ...detailSlots.map((_, index) => detailLayers[index] ? layerFade(view.scale, detailLayers[index], index) : 0));
      gl.uniform1f(locations.nativeMix, nativeReveal ? nativeOpacity(view.scale, nativeReveal, sharpDetail) : 0);
      gl.uniform1f(locations.cityMix, hasCity ? Math.max(0, Math.min(1, cityMix)) : 0);
      gl.uniform2f(locations.pitch, Math.cos(view.pitch), Math.sin(view.pitch));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const faces = projectSilithusSword(sword, view, sun);
      if (faces.length) {
        swordPass ??= createSwordPass(gl, compile);
        swordPass(faces, center.map(value => value * ratio), radius * ratio, pixelWidth, pixelHeight);
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(attribute);
      }
    },
  };
}

// Software sphere rendering keeps the same camera and hit targets when WebGL
// is unavailable, for example in a browser with graphics acceleration disabled.
function softwareSurface(canvas) {
  const context = canvas.getContext('2d');
  const texture = document.createElement('canvas');
  const source = texture.getContext('2d', { willReadFrequently: true });
  const cap = polarPigment();
  const capPixels = cap.getContext('2d').getImageData(0, 0, cap.width, cap.height).data;
  let pixels;
  let frame;
  let vortex = whirlpoolTexture;
  let baseImage;
  let detailLayers = [];
  let blendKey;
  let cloudWorld;
  let nativeTexture;
  let nativePixels;
  let cityTexture;
  let cityPixels;
  let band = defaultRetailFogBand;
  return {
    texture(base, details = [], world, whirlpool = whirlpoolTexture, fogBand = defaultRetailFogBand, native) {
      band = fogBand;
      vortex = whirlpool;
      baseImage = base;
      detailLayers = details;
      blendKey = null;
      cloudWorld = world;
      if (nativeTexture !== native) {
        nativeTexture = native;
        const image = native?.image;
        nativePixels = image?.getContext('2d').getImageData(0, 0, image.width, image.height).data;
      }
    },
    city(layer) {
      if (cityTexture !== layer) {
        cityTexture = layer;
        const image = layer?.image;
        cityPixels = image?.getContext('2d').getImageData(0, 0, image.width, image.height).data;
      }
    },
    frameInterval: 80,
    draw(width, height, center, radius, view, phase, time = 0, sun = defaultSun, sword, sharpDetail = false, cityMix = 0) {
      const fades = detailLayers.map((detail, index) => Math.round(layerFade(view.scale, detail, index) * 8) / 8);
      if (baseImage && fades.join() !== blendKey) {
        blendKey = fades.join();
        const layers = detailLayers.map((layer, index) => ({ ...layer, opacity: fades[index] }))
          .filter(layer => layer.opacity > 0);
        const image = layers.length ? composeChart(baseImage, layers) : baseImage;
        texture.width = image.width;
        texture.height = image.height;
        source.drawImage(image, 0, 0);
        pixels = source.getImageData(0, 0, image.width, image.height).data;
      }
      const nativeFade = nativeTexture ? nativeOpacity(view.scale, nativeTexture.reveal, sharpDetail) : 0;
      const ratio = Math.min(1, (nativeFade ? 820 : 520) / Math.max(width, height));
      const w = Math.max(1, Math.round(width * ratio));
      const h = Math.max(1, Math.round(height * ratio));
      if (!frame || canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        frame = context.createImageData(w, h);
      }
      const [left, top, span, depth] = textureBounds;
      const data = frame.data;
      const [vortexX, vortexY, radiusX, radiusY] = vortex;
      const pitchCosine = Math.cos(view.pitch);
      const pitchSine = Math.sin(view.pitch);
      const dream = cloudWorld === 'emerald-dream';
      const retailFog = cloudWorld === 'retail-unexplored';
      const fog = cloudWorld === 'unexplored' || retailFog && retailFogVisible(view.yaw, band);
      const [fogCenter, fogRadius] = band;
      const driftX = Math.cos(time * tau);
      const driftY = Math.sin(time * tau);
      data.fill(0);
      for (let row = 0; row < h; row++) {
        const y = (center[1] - row / ratio) / radius;
        if (Math.abs(y) > 1.11) continue;
        for (let column = 0; column < w; column++) {
          const x = (column / ratio - center[0]) / radius;
          const outside = x * x + y * y;
          if (outside > 1.24) continue;
          const i = (row * w + column) * 4;
          if (outside > 1) {
            data[i] = dream ? 59 : 77;
            data[i + 1] = dream ? 217 : 156;
            data[i + 2] = dream ? 125 : 168;
            data[i + 3] = 110 * Math.exp(-40 * (Math.sqrt(outside) - 1));
            continue;
          }
          const z = Math.sqrt(1 - outside);
          const light = Math.max(0, -.43 * x + .55 * y + .7 * z);
          let red = 41;
          let green = 79;
          let blue = 88;
          if (pixels) {
            const north = y * pitchCosine + z * pitchSine;
            const point = unprojectSphere(x, y, view, pitchCosine, pitchSine);
            let u = (point[0] - left) / span;
            let v = (point[1] - top) / depth;
            let foam = 0;
            if (phase >= 0 && Math.abs(u - vortexX) < radiusX && Math.abs(v - vortexY) < radiusY) {
              const dx = (u - vortexX) / radiusX;
              const dy = (v - vortexY) / radiusY;
              const distance = Math.hypot(dx, dy);
              if (distance < 1) {
                const falloff = Math.min(1, (1 - distance) / .32, distance / .18);
                const turn = Math.atan2(dy, dx) * 3 + distance * 15 - phase;
                const current = Math.sin(turn);
                u -= dy * radiusX * current * .07 * falloff;
                v += dx * radiusY * current * .07 * falloff;
                foam = ((.5 + .5 * current) ** 3 - .24) * 33 * falloff;
              }
            }
            const tx = Math.max(0, Math.min(texture.width - 1, Math.floor(u * texture.width)));
            const ty = Math.max(0, Math.min(texture.height - 1, Math.floor(v * texture.height)));
            const pixel = (ty * texture.width + tx) * 4;
            red = pixels[pixel] + foam * .8;
            green = pixels[pixel + 1] + foam * .92;
            blue = pixels[pixel + 2] + foam * .96;
            if (nativeFade) {
              const [nx, ny, nw, nh] = nativeTexture.rect;
              const localX = point[0] + span * Math.round((nx + nw / 2 - point[0]) / span);
              const px = (localX - nx) / nw;
              const py = (point[1] - ny) / nh;
              if (px >= 0 && px < 1 && py >= 0 && py < 1) {
                const { width: sourceWidth, height: sourceHeight } = nativeTexture.image;
                const localPixel = (Math.floor(py * sourceHeight) * sourceWidth + Math.floor(px * sourceWidth)) * 4;
                const weight = nativeFade * nativePixels[localPixel + 3] / 255;
                red += (nativePixels[localPixel] - red) * weight;
                green += (nativePixels[localPixel + 1] - green) * weight;
                blue += (nativePixels[localPixel + 2] - blue) * weight;
              }
            }
            if (cityMix > 0 && cityTexture && cityPixels) {
              const [cx, cy, cw, ch] = cityTexture.rect;
              const localX = point[0] + span * Math.round((cx + cw / 2 - point[0]) / span);
              const px = (localX - cx) / cw;
              const py = (point[1] - cy) / ch;
              if (px >= 0 && px < 1 && py >= 0 && py < 1) {
                const { width: sourceWidth, height: sourceHeight } = cityTexture.image;
                const localPixel = (Math.floor(py * sourceHeight) * sourceWidth + Math.floor(px * sourceWidth)) * 4;
                const weight = Math.min(1, cityMix) * cityPixels[localPixel + 3] / 255;
                red += (cityPixels[localPixel] - red) * weight;
                green += (cityPixels[localPixel + 1] - green) * weight;
                blue += (cityPixels[localPixel + 2] - blue) * weight;
              }
            }
            const polar = Math.abs(north);
            const capMix = polar > polarBlend[0] ? smoothStep(polarBlend[0], polarBlend[1], polar) : 0;
            if (capMix > 0) {
              const latitude = Math.asin(Math.max(-1, Math.min(1, north)));
              const capX = Math.min(cap.width - 1, Math.max(0, Math.floor(u * cap.width)));
              const capY = Math.round((.5 - latitude / Math.PI) * (cap.height - 1));
              const pigment = (capY * cap.width + capX) * 4;
              const pole = north > 0 ? 0 : 1;
              const edgeY = Math.round((pole ? 1 - chartEdgeLatitude : chartEdgeLatitude) * (cap.height - 1));
              const capEdge = (edgeY * cap.width + Math.floor(cap.width / 2)) * 4;
              const atlasEdge = (pole * (texture.height - 1) * texture.width + Math.floor(texture.width / 2)) * 4;
              red += (pixels[atlasEdge] + capPixels[pigment] - capPixels[capEdge] - red) * capMix;
              green += (pixels[atlasEdge + 1] + capPixels[pigment + 1] - capPixels[capEdge + 1] - green) * capMix;
              blue += (pixels[atlasEdge + 2] + capPixels[pigment + 2] - capPixels[capEdge + 2] - blue) * capMix;
            }
            if (dream) {
              const longitude = u * tau;
              const latitude = Math.asin(Math.max(-1, Math.min(1, north)));
              const curve = Math.sin(latitude * 9 + longitude * 2 + driftX) * 1.8;
              const folds = .5 + .26 * Math.sin(longitude * 6 - latitude * 8 + curve + driftY)
                + .14 * Math.sin(longitude * 13 + latitude * 22 + curve)
                + .08 * Math.cos(longitude * 24 - latitude * 41 + driftX);
              const mist = .39 * smoothStep(.43, .82, .5 + (folds - .5) * (1 - capMix));
              red += (135 - red) * mist;
              green += (245 - green) * mist;
              blue += (181 - blue) * mist;
            } else if (fog) {
              const longitude = Math.PI - u * tau;
              const offset = Math.abs(u - fogCenter);
              const latitude = Math.asin(Math.max(-1, Math.min(1, north)));
              const coverage = retailFog
                ? (1 - smoothStep(fogRadius * .63, fogRadius, Math.min(offset, 1 - offset))) *
                  (1 - smoothStep(.83, .98, polar))
                : Math.max(smoothStep(.78, .99, polar), smoothStep(-.18, .64, -Math.cos(latitude) * Math.cos(longitude)));
              if (coverage > 0) {
                const folds = .54 + .23 * Math.sin(longitude * 13 + latitude * 8 + driftX)
                  + .14 * Math.sin(longitude * 27 - latitude * 15 + driftY * 1.5)
                  + .09 * Math.sin(longitude * 44 + latitude * 19 + driftX + driftY);
                const opacity = .64 * coverage * smoothStep(.25, .79, .54 + (folds - .54) * (1 - capMix));
                red += (204 - red) * opacity;
                green += (207 - green) * opacity;
                blue += (191 - blue) * opacity;
              }
            }
          }
          const shade = .49 + .62 * light;
          const rim = (1 - z) ** 3 * .67;
          data[i] = red * shade * (1 - rim) + (dream ? 20 + 56 * light : 26 + 75 * light) * rim;
          data[i + 1] = green * shade * (1 - rim) + (dream ? 71 + 123 * light : 59 + 111 * light) * rim;
          data[i + 2] = blue * shade * (1 - rim) + (dream ? 43 + 82 * light : 71 + 96 * light) * rim;
          data[i + 3] = 255;
        }
      }
      paintSwordPixels(frame, projectSilithusSword(sword, view, sun), center.map(value => value * ratio), radius * ratio);
      context.putImageData(frame, 0, 0);
    },
  };
}

export function createSurface(canvas) {
  try {
    const surface = gpuSurface(canvas);
    if (surface) return surface;
  } catch {
    const replacement = canvas.cloneNode();
    canvas.replaceWith(replacement);
    return softwareSurface(replacement);
  }
  return softwareSurface(canvas);
}
