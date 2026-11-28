import { regionChart } from './map-projection.js';
import { mapFragments } from './worlds-fragments.js';

const layout = mapFragments.argus;
const [chartX, chartY, chartWidth, chartHeight] = regionChart({ world: 'argus' });
const { width, height, paths } = layout;
const origin = [627, 541];
const artRadius = 688;
const lightDirection = [-.48, .62, .76];
const elevations = paths.map((_, i) => [-.052, -.043, .012, .105, .028][i] ?? .02 + .017 * (i % 6));
// Shorelines from the 720 × 480 reference renders of the three detail plates.
// These remove the printed void and metal corners before drawing the terrain.
const zoneShorelines = {
  krokuun: 'M83 392 67 257 91 219 120 213 130 192 129 157 175 129 218 86 265 61 283 57 ' +
    '308 78 313 24 409 24 417 103 425 54 478 25 625 28 670 53 702 103 707 289 666 382 ' +
    '642 420 596 448 495 457 374 452 264 443 188 435 140 439 92 418Z',
  'eredath-macaree': 'M19 174 31 119 36 57 106 30 211 17 321 18 354 31 392 40 423 56 ' +
    '432 82 450 87 457 125 486 126 531 142 547 120 566 119 599 128 626 166 613 191 ' +
    '535 209 514 257 504 307 443 361 418 396 391 445 366 427 339 430 297 398 276 381 ' +
    '257 334 245 296 224 272 204 265 166 286 140 277 102 269 58 249 33 213Z ' +
    'M125 341 157 307 189 305 205 335 193 366 160 403 130 388 115 361Z ' +
    'M211 397 230 373 262 391 274 417 247 430 219 416Z',
  'antoran-wastes': 'M31 89 112 41 213 24 347 25 390 42 422 44 440 56 468 63 511 96 ' +
    '520 115 539 144 544 163 533 194 556 194 578 191 615 206 632 224 638 254 623 278 ' +
    '607 279 618 294 594 346 566 372 548 364 541 336 524 353 523 386 535 407 535 444 ' +
    '506 459 489 453 474 433 439 445 419 461 319 467 294 448 287 420 278 387 272 355 ' +
    '270 331 232 347 205 343 188 331 156 330 145 355 122 396 90 417 47 431 20 411 13 377Z ' +
    'M548 388 577 368 618 351 655 355 670 377 654 399 593 402 560 405Z',
};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const maskCode = i => (i + 1) * 10;

function pointOnCrust(u, v, depth = 0) {
  const x = (u * width - origin[0]) / artRadius;
  const y = (origin[1] - v * height) / artRadius;
  return [x, y, Math.sqrt(Math.max(.018, 1 - x * x - y * y)) + depth];
}

const coordinatesOf = (x, y) => [(x * artRadius + origin[0]) / width, (origin[1] - y * artRadius) / height];
const artPoint = (x, y) => [(x - chartX) / chartWidth, (y - chartY) / chartHeight];
const chartPoint = (u, v) => [chartX + u * chartWidth, chartY + v * chartHeight];

function rotationFor(view) {
  return [Math.sin(view.yaw), Math.cos(view.yaw), Math.sin(view.pitch), Math.cos(view.pitch)];
}

function rotate([x, y, z], [sy, cy, sp, cp]) {
  const depth = x * sy + z * cy;
  return [x * cy - z * sy, y * cp - depth * sp, y * sp + depth * cp];
}

function shelfFade(u, v) {
  return 1 - clamp((Math.hypot((u - .407) * 2.43, (v - .502) * 2.02) - .923) / .087, 0, 1);
}

function panelGeometry(path) {
  const commands = path.match(/[MLQZ]|-?\d+(?:\.\d+)?/g);
  let kind;
  let previous;
  const points = [];
  for (let i = 0; i < commands.length;) {
    if (/[MLQZ]/.test(commands[i])) kind = commands[i++];
    if (kind === 'Z') break;
    const next = [Number(commands[i++]), Number(commands[i++])];
    if (kind !== 'Q') {
      points.push(next);
      previous = next;
      continue;
    }
    const last = [Number(commands[i++]), Number(commands[i++])];
    for (const time of [.25, .5, .75, 1]) {
      const a = 1 - time;
      points.push(last.map((p, j) => a * a * previous[j] + 2 * a * time * next[j] + time * time * p));
    }
    previous = last;
  }
  return points;
}

function fragmentMesh() {
  const data = [];
  const vertexWidth = 10;
  for (const [index, path] of paths.entries()) {
    const polygon = panelGeometry(path);
    const [left, top] = [0, 1].map(axis => Math.min(...polygon.map(point => point[axis])));
    const [right, bottom] = [0, 1].map(axis => Math.max(...polygon.map(point => point[axis])));
    const lift = elevations[index];
    const depth = index === 0 || index === 4 ? .22 : index < 5 ? .16 : .052;
    const makeVertex = ([x, y], layer, wall) => {
      const u = x / width;
      const v = y / height;
      const normal = pointOnCrust(u, v);
      const position = normal.map(value => value * (1 - depth * layer));
      position[2] += lift;
      return [...position, ...(wall || normal), u, v, maskCode(index) / 255, wall ? 1 : layer * 2];
    };
    const quad = (a, b, c, d) => data.push(...a, ...b, ...c, ...a, ...c, ...d);
    const nx = Math.max(1, Math.ceil((right - left) / 15));
    const ny = Math.max(1, Math.ceil((bottom - top) / 15));
    for (let row = 0; row < ny; row++) for (let column = 0; column < nx; column++) {
      const x = left + (right - left) * column / nx;
      const y = top + (bottom - top) * row / ny;
      const a = [x, y];
      const b = [left + (right - left) * (column + 1) / nx, y];
      const c = [b[0], top + (bottom - top) * (row + 1) / ny];
      const d = [x, c[1]];
      for (const layer of [0, 1]) quad(makeVertex(a, layer), makeVertex(b, layer), makeVertex(c, layer), makeVertex(d, layer));
    }
    polygon.forEach((a, i) => {
      const b = polygon[(i + 1) % polygon.length];
      const [x, y] = [b[0] - a[0], b[1] - a[1]];
      const length = Math.hypot(x, y) || 1;
      const wall = [y / length, x / length, .14];
      quad(makeVertex(a, 0, wall), makeVertex(b, 0, wall), makeVertex(b, 1, wall), makeVertex(a, 1, wall));
    });
  }
  return { vertices: new Float32Array(data), vertexWidth };
}

const vertexShader = `
  attribute vec3 position;
  attribute vec3 normal;
  attribute vec4 material;
  uniform vec4 viewport;
  uniform vec4 orient;
  varying vec4 modelArt;
  varying vec3 modelLight;
  varying vec3 modelPoint;
  vec3 rotatePoint(vec3 p) {
    float depth = p.x * orient.x + p.z * orient.y;
    return vec3(p.x * orient.y - p.z * orient.x, p.y * orient.w - depth * orient.z,
      p.y * orient.z + depth * orient.w);
  }
  void main() {
    vec3 p = rotatePoint(position);
    modelArt = material;
    modelLight = rotatePoint(normal * (material.w < 1.5 ? 1.0 : -1.0));
    modelPoint = position;
    gl_Position = vec4(viewport.xy + p.xy * viewport.zw, -p.z * 0.55, 1.0);
  }
`;

const pixelShader = `
  precision highp float;
  uniform sampler2D art;
  uniform sampler2D mask;
  uniform sampler2D detail;
  uniform vec4 chart;
  uniform vec2 zoom;
  uniform vec3 light;
  varying vec4 modelArt;
  varying vec3 modelLight;
  varying vec3 modelPoint;
  void main() {
    vec2 uv = modelArt.xy;
    float id = modelArt.z;
    float face = modelArt.w;
    float shade = max(0.0, dot(normalize(modelLight), normalize(light)));
    float edge = 1.0;
    if (id < 0.05 || abs(id - 50.0 / 255.0) < 0.006) {
      edge = 1.0 - smoothstep(0.923, 1.01, length((uv - vec2(.407, .502)) * vec2(2.43, 2.02)));
      if (edge < .055) discard;
    }
    if (abs(face - 1.0) > .1 && abs(texture2D(mask, uv).r - id) > .015) discard;
    vec3 color = texture2D(art, uv).rgb;
    if (face < 0.5) {
      vec2 tile = (uv - chart.xy) / chart.zw;
      vec2 inside = min(tile, 1.0 - tile);
      if (zoom.x > .01 && abs(zoom.y - id) < .012 && min(inside.x, inside.y) > 0.0) {
        vec4 localArt = texture2D(detail, tile);
        color = mix(color, localArt.rgb,
          zoom.x * localArt.a * smoothstep(0.0, .085, min(inside.x, inside.y)));
      }
      color *= .57 + .57 * shade;
    } else {
      float strata = .6 + .4 * sin(110.0 * modelPoint.z + 18.0 * sin(38.0 * modelPoint.x));
      float crack = pow(max(0.0, sin(32.0 * modelPoint.x - 28.0 * modelPoint.y +
        sin(15.0 * modelPoint.z) * 2.0)), 11.0);
      color = mix(vec3(.135, .113, .125), color, face < 1.5 ? .38 : .17);
      color = color * (0.44 + .61 * shade + .26 * strata) + vec3(.27, .51, .046) * crack * (face < 1.5 ? .38 : .61);
    }
    gl_FragColor = vec4(color, edge);
  }
`;

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, pixelShader]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  return program;
}

function makeMask() {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  paths.forEach((source, id) => {
    context.fillStyle = 'rgb(' + maskCode(id) + ', 0, 0)';
    context.fill(new Path2D(source));
  });
  return { canvas, pixels: context.getImageData(0, 0, width, height).data };
}

function fragmentAt(pixels, u, v) {
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return -1;
  const i = (Math.floor(v * height) * width + Math.floor(u * width)) * 4;
  const index = Math.round(pixels[i] / 10) - 1;
  return pixels[i + 3] < 128 || (index === 0 || index === 4) && shelfFade(u, v) < .30 ? -1 : index;
}

function makeTextures(gl, program) {
  return ['art', 'mask', 'detail'].map((name, index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(gl.getUniformLocation(program, name), index);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, index === 1 ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, index === 1 ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return image => {
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    };
  });
}

function gpuRenderer(canvas, gl, mask) {
  const program = programFor(gl);
  const { vertices, vertexWidth } = fragmentMesh();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  [['position', 3, 0], ['normal', 3, 3], ['material', 4, 6]].forEach(([name, size, offset]) => {
    const location = gl.getAttribLocation(program, name);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, vertexWidth * 4, offset * 4);
    gl.enableVertexAttribArray(location);
  });
  const [artwork, applyMask, detail] = makeTextures(gl, program);
  const uniforms = Object.fromEntries(['viewport', 'orient', 'light', 'chart', 'zoom'].map(name =>
    [name, gl.getUniformLocation(program, name)]));
  applyMask(mask);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    artwork,
    detail,
    draw(w, h, [cx, cy], radius, view, light, tile) {
      const ratio = Math.min(1.6, window.devicePixelRatio || 1);
      const px = Math.max(1, Math.round(w * ratio));
      const py = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== px || canvas.height !== py) {
        canvas.width = px;
        canvas.height = py;
      }
      gl.viewport(0, 0, px, py);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(uniforms.viewport, 2 * cx / w - 1, 1 - 2 * cy / h, 2 * radius / w, 2 * radius / h);
      gl.uniform4fv(uniforms.orient, rotationFor(view));
      gl.uniform3fv(uniforms.light, light);
      gl.uniform4fv(uniforms.chart, tile?.rect || [0, 0, 1, 1]);
      gl.uniform2f(uniforms.zoom, tile ? clamp((view.scale - 1.65) / .72, 0, 1) : 0, tile?.id || 0);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / vertexWidth);
    },
  };
}

function softwareRenderer(canvas, mask) {
  const stage = document.createElement('canvas');
  const texture = stage.getContext('2d');
  const context = canvas.getContext('2d');
  stage.width = width;
  stage.height = height;
  let tileImage;
  return {
    artwork(image) {
      texture.drawImage(image, 0, 0, width, height);
      texture.globalCompositeOperation = 'destination-in';
      texture.drawImage(mask, 0, 0);
    },
    detail(image) { tileImage = image; },
    draw(w, h, [cx, cy], radius, view, _light, tile) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      context.clearRect(0, 0, w, h);
      const left = cx - radius * (Math.sin(view.yaw) + origin[0] / artRadius);
      const top = cy - radius * (origin[1] / artRadius - Math.sin(view.pitch));
      const span = radius / artRadius;
      context.drawImage(stage, left, top, width * span, height * span);
      if (tile && tileImage && view.scale > 2) {
        const [x, y, w, h] = tile.rect;
        context.drawImage(tileImage, left + x * width * span, top + y * height * span, w * width * span, h * height * span);
      }
    },
  };
}

function cropZoneArt(image, path) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const shape = mask.getContext('2d');
  shape.scale(mask.width / 720, mask.height / 480);
  shape.fill(new Path2D(path));
  context.globalCompositeOperation = 'destination-in';
  context.filter = 'blur(7px)';
  context.drawImage(mask, 0, 0);
  return canvas;
}

export function createArgusSurface(canvas) {
  const mask = makeMask();
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true });
  const renderer = gl ? gpuRenderer(canvas, gl, mask.canvas) : softwareRenderer(canvas, mask.canvas);
  let tile;
  let ready = false;
  return {
    texture(image) {
      renderer.artwork(image);
      ready = true;
    },
    zone(image, place) {
      tile = undefined;
      if (!image || !place?.anchor || !place.detailAnchor) return;
      const index = fragmentAt(mask.pixels, ...place.anchor);
      if (index < 0) return;
      const span = Math.min(.38, (place.bounds[2] - place.bounds[0]) * 1.17);
      const vertical = span * image.naturalHeight * width / image.naturalWidth / height;
      const [u, v] = place.anchor;
      const [a, b] = place.detailAnchor;
      tile = { id: maskCode(index) / 255, rect: [u - a * span, v - b * vertical, span, vertical] };
      const outline = zoneShorelines[place.id];
      renderer.detail(outline ? cropZoneArt(image, outline) : image);
    },
    draw(w, h, center, radius, view, light = lightDirection) {
      if (ready) renderer.draw(w, h, center, radius, view, light, tile);
    },
    project(x, y, view) {
      const [u, v] = artPoint(x, y);
      const index = fragmentAt(mask.pixels, u, v);
      if (index < 0) return [0, 0, -1];
      const coordinates = pointOnCrust(u, v, elevations[index]);
      const rotated = rotate(coordinates, rotationFor(view));
      return gl ? rotated : [coordinates[0] - Math.sin(view.yaw), coordinates[1] - Math.sin(view.pitch), 1];
    },
    pick(x, y, view) {
      if (!gl) {
        const uv = coordinatesOf(x + Math.sin(view.yaw), y + Math.sin(view.pitch));
        return fragmentAt(mask.pixels, ...uv) >= 0 ? chartPoint(...uv) : null;
      }
      const [sy, cy, sp, cp] = rotationFor(view);
      const direction = [sy * cp, sp, cy * cp];
      const base = [x * cy - y * sy * sp, y * cp, -x * sy - y * cy * sp];
      let nearest = null;
      let nearestDepth = -Infinity;
      for (const [index, elevation] of elevations.entries()) {
        const start = [base[0], base[1], base[2] - elevation];
        const b = start.reduce((sum, value, axis) => sum + value * direction[axis], 0);
        const square = b * b + 1 - start.reduce((sum, value) => sum + value * value, 0);
        if (square < 0) continue;
        const t = -b + Math.sqrt(square);
        if (t <= nearestDepth || t < 0) continue;
        const uv = coordinatesOf(start[0] + direction[0] * t, start[1] + direction[1] * t);
        if (fragmentAt(mask.pixels, ...uv) !== index) continue;
        nearest = chartPoint(...uv);
        nearestDepth = t;
      }
      return nearest;
    },
  };
}

export function argusFocus(point, scale, place) {
  if (!place) return { yaw: 0, pitch: 0, scale };
  const [x, y, z] = pointOnCrust(...(place.anchor || artPoint(...point)));
  return { yaw: Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z)), scale };
}
