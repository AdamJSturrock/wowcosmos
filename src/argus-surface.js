import { regionChart } from './map-projection.js';
import { clipMapFragments, mapFragments } from './worlds-fragments.js';
import { createFlatMap, projectFlat, unprojectFlat } from './flat-map.js';
import { argusCrustMesh, argusCrustRadius, argusCrustShader, argusRadiusAt, argusSkybox } from './argus-crust.js';
import { createMonumentPass, monumentFrameOnSlab, projectMonumentHit } from './world-landmark-gl.js';
import { calibrateCascRegionRect } from './terrain-3d.js';
import { drawBlurredMask } from './canvas-filter-fallback.js';

const layout = mapFragments.argus;
const [chartX, chartY, chartWidth, chartHeight] = regionChart({ world: 'argus' });
const { width, height } = layout;
const origin = [512, 395];
const artRadius = 600;
const lightDirection = [-.48, .62, .76];
const argusModel = { ...layout, origin, radius: artRadius };
export const crustWorlds = new Set(['outland', 'mardum', 'niskara', 'dreadscar-rift']);
const outlandElevations = [-.014, .012, -.006, .018, -.016, .008, -.010];
const slabWorlds = Object.fromEntries([...crustWorlds].map(id => {
  const layout = mapFragments[id];
  const [x, y, w, h] = layout.crop;
  return [id, {
    ...layout, slab: true, fel: id !== 'outland', outland: id === 'outland', niskara: id === 'niskara',
    origin: [x + w / 2, y + h / 2], radius: Math.max(w, h) / 2,
    frame: regionChart({ id, projection: 'plane', chartSize: [layout.width, layout.height] }),
    elevations: layout.paths.map((_, i) => id === 'outland'
      ? (i === 0 ? 0 : outlandElevations[(i - 1) % outlandElevations.length])
      : [0, -.025][i] ?? .012 + .02 * (i % 3)),
  }];
}));
export const outlandPose = { yaw: -.16, pitch: -.30 };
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
// Outland contains dozens of small fragments. Keep their individual IDs
// distinguishable in the one-byte mask without changing the other models.
const maskStep = model => model.outland ? 5 : 10;
const maskCode = (index, model) => (index + 1) * maskStep(model);
const slabDepth = (index, model, relativeSize) => {
  if (model.niskara) return index === 0 ? .18 : clamp(relativeSize * .52, .012, .05);
  if (model.outland) return index === 0 ? .28 : clamp(relativeSize * .52, .035, .16);
  if (index === 0) return .39;
  if (index === 1) return .27;
  return .09;
};
const outlandWallBands = [0, .27, .61, 1];
// Keep the main concave Outland continent's taper modest so bay cliff walls stay
// tucked under the landmass, while floating islands taper more sharply beneath.
const outlandInset = (layer, continent = false) =>
  continent ? layer * (.03 + .05 * layer) : layer * (.085 + .17 * layer);

function outlandRockPoint([x, y, z], [centerX, centerY], depth, layer, continent = false) {
  const inset = outlandInset(layer, continent);
  return [x + (centerX - x) * inset, y + (centerY - y) * inset, z - layer * depth];
}

function pointOnCrust(u, v) {
  const x = (u * width - origin[0]) / artRadius;
  const y = (origin[1] - v * height) / artRadius;
  return [x, y, Math.sqrt(Math.max(.018, 1 - x * x - y * y))];
}

function pointOnSlab({ width, height, radius, origin: [x, y] }, u, v, elevation = 0) {
  return [(u * width - x) / radius, (y - v * height) / radius, elevation];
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

export function rotateCrustPoint(point, view) {
  return rotate(point, rotationFor(view));
}

function shelfFade(u, v) {
  return clamp((u - .027) / .078, 0, 1) * clamp((.973 - u) / .078, 0, 1) * clamp((.960 - v) / .108, 0, 1);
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

function polygonArea2(points) {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    area += x1 * y2 - x2 * y1;
  }
  return area;
}

function cleanPolygon(points) {
  const cleaned = [];
  for (const point of points) {
    const prev = cleaned.at(-1);
    if (!prev || Math.hypot(point[0] - prev[0], point[1] - prev[1]) > 1e-4) cleaned.push(point);
  }
  if (cleaned.length > 1 && Math.hypot(cleaned[0][0] - cleaned.at(-1)[0], cleaned[0][1] - cleaned.at(-1)[1]) <= 1e-4) {
    cleaned.pop();
  }
  // Normalize to clockwise in image space (y-down, positive signed area) so
  // wall normals and ear-clipping orientation are consistent.
  return polygonArea2(cleaned) < 0 ? cleaned.reverse() : cleaned;
}

function triangulatePolygon(points) {
  const n = points.length;
  if (n < 3) return [];
  const indices = Array.from({ length: n }, (_, i) => i);
  const triangles = [];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inTriangle = (p, a, b, c) => {
    const c1 = cross(a, b, p);
    const c2 = cross(b, c, p);
    const c3 = cross(c, a, p);
    return c1 >= -1e-7 && c2 >= -1e-7 && c3 >= -1e-7;
  };
  let guard = n * n;
  while (indices.length > 3 && guard-- > 0) {
    let clipped = false;
    const m = indices.length;
    for (let i = 0; i < m; i++) {
      const i0 = indices[(i - 1 + m) % m];
      const i1 = indices[i];
      const i2 = indices[(i + 1) % m];
      const a = points[i0];
      const b = points[i1];
      const c = points[i2];
      // Image space y-down CW has convex corners with cross(a, b, c) > 0.
      if (cross(a, b, c) <= 1e-7) continue;
      let contains = false;
      for (let j = 0; j < m; j++) {
        const idx = indices[j];
        if (idx === i0 || idx === i1 || idx === i2) continue;
        if (inTriangle(points[idx], a, b, c)) {
          contains = true;
          break;
        }
      }
      if (contains) continue;
      triangles.push(i0, i1, i2);
      indices.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) {
      // Drop any collinear/near-degenerate vertex to guarantee termination.
      let best = 0;
      let bestAbs = Infinity;
      for (let i = 0; i < m; i++) {
        const a = points[indices[(i - 1 + m) % m]];
        const b = points[indices[i]];
        const c = points[indices[(i + 1) % m]];
        const area = Math.abs(cross(a, b, c));
        if (area < bestAbs) {
          bestAbs = area;
          best = i;
        }
      }
      const i0 = indices[(best - 1 + m) % m];
      const i1 = indices[best];
      const i2 = indices[(best + 1) % m];
      if (cross(points[i0], points[i1], points[i2]) > 0) triangles.push(i0, i1, i2);
      indices.splice(best, 1);
    }
  }
  if (indices.length === 3) triangles.push(indices[0], indices[1], indices[2]);
  return triangles;
}

function fragmentMesh(model, customPaths) {
  const vertexWidth = 10;
  if (!model.slab) return { vertices: new Float32Array(argusCrustMesh()), vertexWidth };
  const { width, height, elevations } = model;
  const paths = customPaths || model.paths;
  const data = [];
  const wallBands = model.outland ? outlandWallBands : [0, 1];
  for (const [index, path] of paths.entries()) {
    const rawPolygon = panelGeometry(path);
    const polygon = model.outland ? cleanPolygon(rawPolygon) : rawPolygon;
    const [left, top] = [0, 1].map(axis => Math.min(...polygon.map(point => point[axis])));
    const [right, bottom] = [0, 1].map(axis => Math.max(...polygon.map(point => point[axis])));
    const lift = elevations[index] ?? 0;
    const depth = slabDepth(index, model, Math.sqrt((right - left) * (bottom - top)) / model.radius);
    const midpoint = pointOnSlab(model, (left + right) / width / 2, (top + bottom) / height / 2);
    const makeVertex = ([x, y], layer, wall) => {
      const u = x / width;
      const v = y / height;
      const normal = [0, 0, 1];
      let position;
      if (model.outland) {
        position = outlandRockPoint(pointOnSlab(model, u, v, lift), midpoint, depth, layer, index === 0);
      } else {
        position = pointOnSlab(model, u, v).map((value, axis) =>
          axis < 2 ? value + layer * (midpoint[axis] - value) * .18 : value * (1 - depth * layer));
        const strata = .8 + .13 * Math.sin(x * .053 + y * .043) + .08 * Math.cos(y * .112);
        position[2] += lift - layer * depth * strata;
      }
      return [...position, ...(wall || normal), u, v, maskCode(index, model) / 255, wall ? 1 : layer * 2];
    };
    const quad = (a, b, c, d) => data.push(...a, ...b, ...c, ...a, ...c, ...d);
    if (model.outland) {
      // Exact vector triangulation eliminates raster mask staircase aliasing at any zoom.
      const tris = triangulatePolygon(polygon);
      for (const layer of [0, 1]) {
        const verts = polygon.map(point => makeVertex(point, layer));
        for (let t = 0; t < tris.length; t += 3) {
          data.push(...verts[tris[t]], ...verts[tris[t + 1]], ...verts[tris[t + 2]]);
        }
      }
    } else {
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
    }
    polygon.forEach((a, i) => {
      const b = polygon[(i + 1) % polygon.length];
      const [x, y] = [b[0] - a[0], b[1] - a[1]];
      const length = Math.hypot(x, y) || 1;
      for (let band = 1; band < wallBands.length; band++) {
        const [upper, lower] = [wallBands[band - 1], wallBands[band]];
        const wall = [y / length, x / length, model.outland ? .14 + .23 * upper : .14];
        quad(makeVertex(a, upper, wall), makeVertex(b, upper, wall), makeVertex(b, lower, wall), makeVertex(a, lower, wall));
      }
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
    modelLight = rotatePoint(normal * (material.w < 1.5 || material.w > 2.5 ? 1.0 : -1.0));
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
  uniform float slab;
  uniform float outland;
  uniform vec2 slabPass;
  varying vec4 modelArt;
  varying vec3 modelLight;
  varying vec3 modelPoint;
  ${argusCrustShader}
  void main() {
    vec2 uv = modelArt.xy;
    float id = modelArt.z;
    float face = modelArt.w;
    float shade = max(0.0, dot(normalize(modelLight), normalize(light)));
    if (face > 2.5) {
      vec3 normal = normalize(modelLight);
      if ((face < 3.5 || abs(face - 6.0) < .4) && normal.z < 0.0) discard;
      vec3 source = face > 5.5 ? modelArt.xyz : modelPoint;
      vec3 stone = argusRock(source, normal, shade, abs(face - 4.0) < .4 ? 1.0 : 0.0);
      if (abs(face - 5.0) < .4 || face > 6.5) {
        float radius = length(modelPoint);
        float seams = crustNoise(source * 42.0);
        float bedding = .54 + .46 * sin(radius * 105.0 + seams * 7.0);
        float veins = 1.0 - smoothstep(.012, .056, abs(crustNoise(source * 34.0 + seams) - .51));
        vec3 basalt = mix(vec3(.085, .068, .103), stone, .32) * (.59 + shade * .64 + .35 * bedding);
        stone = basalt + vec3(.22, .46, .042) * veins * (.2 + .4 * bedding);
      }
      vec3 surface = normalize(modelPoint);
      vec2 mapUV = (vec2(surface.x, -surface.y) * ${artRadius}.0 + vec2(${origin[0]}.0, ${origin[1]}.0)) / vec2(${width}.0, ${height}.0);
      float fault = abs(mapUV.x - (.515 + .017 * sin(mapUV.y * 22.0) + .008 * sin(mapUV.y * 82.0)));
      float scar = (1.0 - smoothstep(.002, .021, fault)) * smoothstep(.13, .26, mapUV.y) *
        (1.0 - smoothstep(.65, .91, mapUV.y)) * smoothstep(.10, .42, surface.z);
      if (face < 3.5) stone = mix(stone, stone * .64 + vec3(.195, .238, .018), scar * .38);
      vec2 local = (mapUV - chart.xy) / chart.zw;
      float edge = min(min(local.x, local.y), 1.0 - max(local.x, local.y));
      if (face < 3.5 && zoom.x > 0.0 && surface.z > .065 && edge > 0.0) {
        vec4 inset = texture2D(detail, local);
        float blend = zoom.x * smoothstep(.0, .085, edge) * smoothstep(.08, .32, normal.z);
        stone = mix(stone, inset.rgb * (.76 + .24 * shade), inset.a * blend);
      }
      gl_FragColor = vec4(stone, 1.0);
      return;
    }
    float maskTolerance = outland > .5 ? .008 : .015;
    if (outland < .5 && abs(face - 1.0) > .1 && abs(texture2D(mask, uv).r - id) > maskTolerance) discard;
    vec3 color = texture2D(art, uv).rgb;
    if (face < 0.5) {
      vec2 tile = (uv - chart.xy) / chart.zw;
      vec2 inside = min(tile, 1.0 - tile);
      if (outland > .5) {
        if (slabPass.x > .5 && min(inside.x, inside.y) > 0.0) {
          vec4 localArt = texture2D(detail, tile);
          if (localArt.a > .02) color = localArt.rgb;
        }
      } else if (zoom.x > .01 && (zoom.y < 0.0 || abs(zoom.y - id) < .012) && min(inside.x, inside.y) > 0.0) {
        vec4 localArt = texture2D(detail, tile);
        float inset = zoom.y < 0.0 ? .025 : .085;
        color = mix(color, localArt.rgb,
          zoom.x * localArt.a * smoothstep(0.0, inset, min(inside.x, inside.y)));
      }
      color *= .57 + .57 * shade;
    } else {
      float strata = .6 + .4 * sin(110.0 * modelPoint.z + 18.0 * sin(38.0 * modelPoint.x));
      float crack = pow(max(0.0, sin(32.0 * modelPoint.x - 28.0 * modelPoint.y +
        sin(15.0 * modelPoint.z) * 2.0)), 11.0);
      color = mix(vec3(.135, .113, .125), color, face < 1.5 ? .38 : .17);
      color = color * (0.44 + .61 * shade + .26 * strata) + vec3(.27, .51, .046) * crack * (face < 1.5 ? .38 : .61);
      if (slab > .5) {
        float grain = .74 + .11 * sin(201.0 * modelPoint.x + 112.0 * modelPoint.y) +
          .15 * sin(37.0 * modelPoint.z + 11.0 * sin(24.0 * modelPoint.x + 16.0 * modelPoint.y));
        vec3 material = slab > 1.5 ? vec3(.16, .13, .19) : vec3(.30, .17, .09);
        vec3 emission = slab > 1.5 ? vec3(.40, .72, .10) : vec3(.31, .10, .41) * .38;
        vec3 stone = mix(material, texture2D(art, uv).rgb, .36);
        color = stone * (.48 + .48 * shade + .39 * grain) + emission * crack * .35;
        if (outland > .5 && face < 1.5) {
          float bedding = .5 + .5 * sin(76.0 * modelPoint.z +
            2.1 * sin(26.0 * modelPoint.x + 18.0 * modelPoint.y));
          float mineral = .5 + .5 * sin(107.0 * modelPoint.x + 93.0 * modelPoint.y + 36.0 * modelPoint.z) *
            cos(63.0 * modelPoint.x - 85.0 * modelPoint.y);
          vec3 ledge = mix(vec3(.20, .126, .078), vec3(.39, .266, .167), .44 + .18 * bedding + .15 * mineral);
          color = ledge * (.61 + .52 * shade + .10 * grain);
        } else if (outland > .5) {
          float strata = .5 + .5 * sin(49.0 * modelPoint.x + 31.0 * modelPoint.y +
            2.1 * sin(16.0 * modelPoint.y - 9.0 * modelPoint.x) + 21.0 * modelPoint.z);
          float fault = pow(max(0.0, 1.0 - abs(sin(19.0 * modelPoint.x +
            14.0 * modelPoint.y + sin(23.0 * modelPoint.y)))), 13.0);
          color = vec3(.205, .131, .122) * (.62 + .32 * shade + .32 * grain + .34 * strata) +
            vec3(.21, .33, .055) * fault * (.16 + .42 * strata);
        }
      }
    }
    gl_FragColor = vec4(color, slabPass.y);
  }
`;

function compileGlShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
  return shader;
}

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, pixelShader]]) {
    gl.attachShader(program, compileGlShader(gl, type, source));
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  return program;
}

function makeMask(model, customPaths) {
  const { width, height } = model;
  const paths = customPaths || model.paths;
  const scale = model.outland ? 2 : 1;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (scale !== 1) context.scale(scale, scale);
  paths.forEach((source, id) => {
    context.fillStyle = 'rgb(' + maskCode(id, model) + ', 0, 0)';
    context.fill(new Path2D(source));
  });
  return { canvas, scale, pixels: context.getImageData(0, 0, canvas.width, canvas.height).data };
}

function fragmentAt(pixels, u, v, model, scale = 1) {
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return -1;
  const { width, height, slab } = model;
  const w = width * scale;
  const h = height * scale;
  const i = (Math.floor(v * h) * w + Math.floor(u * w)) * 4;
  const index = Math.round(pixels[i] / maskStep(model)) - 1;
  return pixels[i + 3] < 128 || !slab && (index === 0 || index === 1) && shelfFade(u, v) < .30 ? -1 : index;
}

function makeTextures(gl, program) {
  return ['art', 'mask', 'detail', 'skin'].map((name, index) => {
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

function gpuRenderer(canvas, gl, mask, model, options = {}) {
  const { vertices, vertexWidth } = fragmentMesh(model);
  const zoneMesh = model.outland && model.zonePaths ? fragmentMesh(model, model.zonePaths) : null;
  let program;
  let buffer;
  let zoneBuffer;
  let attribs;
  let applyArtwork;
  let applyMask;
  let applyDetail;
  let applySkin;
  let uniforms;
  let monumentPass;
  let savedArtwork = null;
  let savedDetail = null;
  let savedSkin = null;
  let contextLost = false;
  let lostAt = 0;
  let disposed = false;

  const bindMesh = target => {
    gl.bindBuffer(gl.ARRAY_BUFFER, target);
    for (const [location, size, offset] of attribs) {
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, vertexWidth * 4, offset * 4);
    }
  };

  function initGl() {
    program = programFor(gl);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    zoneBuffer = zoneMesh ? gl.createBuffer() : null;
    if (zoneBuffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, zoneBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, zoneMesh.vertices, gl.STATIC_DRAW);
    }
    attribs = [['position', 3, 0], ['normal', 3, 3], ['material', 4, 6]].map(([name, size, offset]) => {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      return [location, size, offset];
    });
    bindMesh(buffer);
    [applyArtwork, applyMask, applyDetail, applySkin] = makeTextures(gl, program);
    uniforms = Object.fromEntries(['viewport', 'orient', 'light', 'chart', 'zoom', 'slab', 'outland', 'slabPass', 'hasSkin'].map(name =>
      [name, gl.getUniformLocation(program, name)]));
    if (mask) applyMask(mask);
    gl.uniform1f(uniforms.slab, model.fel ? 2 : Number(Boolean(model.slab)));
    gl.uniform1f(uniforms.outland, Number(Boolean(model.outland)));
    gl.uniform2f(uniforms.slabPass, 0, 1);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    monumentPass = null;
  }

  initGl();

  const onLost = event => {
    if (disposed) return;
    event.preventDefault();
    contextLost = true;
    lostAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    monumentPass = null;
    options.onContextLost?.();
  };

  const onRestored = () => {
    if (disposed) return;
    try {
      initGl();
      contextLost = false;
      lostAt = 0;
      if (savedArtwork) applyArtwork(savedArtwork);
      if (savedDetail) applyDetail(savedDetail);
      if (savedSkin) {
        applySkin(savedSkin);
        gl.uniform1f(uniforms.hasSkin, 1);
      }
      options.onContextRestored?.();
    } catch {
      contextLost = true;
    }
  };

  canvas.addEventListener?.('webglcontextlost', onLost, false);
  canvas.addEventListener?.('webglcontextrestored', onRestored, false);

  const drawDepthCrossfadePass = (target, count, mode, alpha, additive) => {
    bindMesh(target);
    gl.uniform2f(uniforms.slabPass, mode, alpha);
    gl.colorMask(false, false, false, false);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.colorMask(true, true, true, true);
    gl.depthFunc(gl.EQUAL);
    gl.depthMask(false);
    if (additive) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
    else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
  };
  return {
    artwork(image) {
      savedArtwork = image;
      if (contextLost || gl.isContextLost()) return;
      applyArtwork(image);
    },
    detail(image) {
      savedDetail = image;
      if (contextLost || gl.isContextLost()) return;
      applyDetail(image);
    },
    skin(image) {
      savedSkin = image;
      if (contextLost || gl.isContextLost()) return;
      applySkin(image);
      gl.uniform1f(uniforms.hasSkin, 1);
    },
    isLost: () => contextLost || gl.isContextLost(),
    lostSince: () => lostAt,
    dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener?.('webglcontextlost', onLost, false);
      canvas.removeEventListener?.('webglcontextrestored', onRestored, false);
      monumentPass = null;
      try {
        if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        /* ignore */
      }
    },
    draw(w, h, [cx, cy], radius, view, light, tile, drawMonuments = null, monumentOptions = null) {
      if (contextLost || gl.isContextLost()) return null;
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
      const [start, end] = tile?.reveal || [1.65, 2.37];
      const mix = tile ? clamp((view.scale - start) / (end - start), 0, 1) : 0;
      gl.uniform2f(uniforms.zoom, mix, tile?.id || 0);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (zoneBuffer && mix > .001) {
        const contCount = vertices.length / vertexWidth;
        const zoneCount = zoneMesh.vertices.length / vertexWidth;
        if (mix >= .999) {
          bindMesh(zoneBuffer);
          gl.uniform2f(uniforms.slabPass, 1, 1);
          gl.drawArrays(gl.TRIANGLES, 0, zoneCount);
        } else {
          // Two-pass depth pre-pass crossfade with additive premultiplied composition
          // keeps overlapping terrain 100% opaque while smoothly fading differing rims.
          drawDepthCrossfadePass(buffer, contCount, 0, 1 - mix, false);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          drawDepthCrossfadePass(zoneBuffer, zoneCount, 1, mix, true);
          gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        }
      } else {
        bindMesh(buffer);
        gl.uniform2f(uniforms.slabPass, 0, 1);
        gl.drawArrays(gl.TRIANGLES, 0, vertices.length / vertexWidth);
      }
      if (drawMonuments && drawMonuments.length) {
        monumentPass ??= createMonumentPass(gl, compileGlShader, { sphereClip: false, zScale: 0.55, premultiplied: true });
        const nowMs = monumentOptions?.nowMs ?? (typeof performance !== 'undefined' ? performance.now() : 0);
        const res = monumentPass(
          drawMonuments,
          [cx * ratio, cy * ratio],
          radius * ratio,
          px,
          py,
          light,
          nowMs,
          monumentOptions?.hoveredId || null,
          monumentOptions?.onReady || null,
        );
        gl.useProgram(program);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.depthFunc(gl.LESS);
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        for (const [location] of attribs) gl.enableVertexAttribArray(location);
        bindMesh(buffer);
        return res;
      }
      return null;
    },
  };
}

function softwareRenderer(canvas) {
  const context = canvas.getContext('2d');
  let tileImage;
  let skin;
  return {
    detail(image) { tileImage = image; },
    skin(image) { skin = image; },
    draw(w, h, [cx, cy], radius, view, _light, tile) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      context.clearRect(0, 0, w, h);
      const crustRadius = radius * argusCrustRadius;
      const rock = context.createRadialGradient(cx - .28 * crustRadius, cy - .30 * crustRadius, crustRadius * .1,
        cx, cy, crustRadius);
      rock.addColorStop(0, '#40354e');
      rock.addColorStop(.77, '#222331');
      rock.addColorStop(.96, '#29402a');
      rock.addColorStop(1, '#182924');
      context.fillStyle = rock;
      context.beginPath();
      context.arc(cx, cy, crustRadius, 0, Math.PI * 2);
      context.fill();
      const facing = Math.cos(view.yaw) * Math.cos(view.pitch);
      if (skin && facing > .04) {
        context.save();
        context.clip();
        context.globalAlpha = clamp((facing - .04) / .42, 0, 1);
        context.translate(cx, cy);
        context.scale(-1, 1);
        context.drawImage(skin, 44, 44, 934, 934, -crustRadius, -crustRadius, crustRadius * 2, crustRadius * 2);
        context.restore();
      }
      if (facing <= .04) return;
      if (tile && tileImage && view.scale > 1.65) {
        const left = cx - crustRadius * (Math.sin(view.yaw) + origin[0] / artRadius);
        const top = cy - crustRadius * (origin[1] / artRadius - Math.sin(view.pitch));
        const span = crustRadius / artRadius;
        const [x, y, wide, tall] = tile.rect;
        context.save();
        context.clip();
        context.globalAlpha = clamp((view.scale - 1.65) / .72, 0, 1);
        context.drawImage(tileImage, left + x * width * span, top + y * height * span, wide * width * span, tall * height * span);
        context.restore();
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
  drawBlurredMask(context, mask, 7);
  return canvas;
}

let skyboxTexture;

function loadArgusSkybox() {
  skyboxTexture ??= new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = argusSkybox;
  }).catch(() => undefined);
  return skyboxTexture;
}

export function createArgusSurface(canvas, options) {
  const mask = makeMask(argusModel);
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true });
  const renderer = gl ? gpuRenderer(canvas, gl, null, argusModel, options) : softwareRenderer(canvas);
  const paintedFragment = (u, v) => fragmentAt(mask.pixels, u, v, argusModel);
  let tile;
  let savedZoneImage;
  let savedZonePlace;
  let activeMiniKey = '';
  let lastDraw;

  function buildZoneMinimapCanvas(img, placeId) {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 480;
    const ctx = c.getContext('2d');
    const cal = calibrateCascRegionRect(placeId, [0, 0, 1, 1]) || [0, 0, 1, 1];
    ctx.drawImage(img, cal[0] * c.width, cal[1] * c.height, cal[2] * c.width, cal[3] * c.height);
    const outline = zoneShorelines[placeId];
    if (outline) {
      const m = document.createElement('canvas');
      m.width = c.width;
      m.height = c.height;
      const shape = m.getContext('2d');
      shape.fill(new Path2D(outline));
      ctx.globalCompositeOperation = 'destination-in';
      drawBlurredMask(ctx, m, 6);
    }
    return c;
  }

  function zoneTileRect(place) {
    if (!place?.anchor || !place.detailAnchor || !place.bounds) return null;
    const span = Math.min(.38, (place.bounds[2] - place.bounds[0]) * 1.17);
    const vertical = span * (480 / 720) * width / height;
    const [u, v] = place.anchor;
    const [a, b] = place.detailAnchor;
    return [u - a * span, v - b * vertical, span, vertical];
  }

  function projectArt(u, v, view) {
    if (paintedFragment(u, v) < 0) return [0, 0, -1];
    const point = pointOnCrust(u, v);
    const shellRadius = gl ? argusRadiusAt(point) : argusCrustRadius;
    if (shellRadius === null) return [0, 0, -1];
    const [screenX, screenY, depth] = gl ? rotateCrustPoint(point, view) :
      [point[0] - Math.sin(view.yaw), point[1] - Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch)];
    if (depth < .065) return [0, 0, -1];
    return [screenX * shellRadius, screenY * shellRadius, depth];
  }
  loadArgusSkybox().then(image => {
    if (!image) return;
    renderer.skin(image);
    if (lastDraw) renderer.draw(...lastDraw);
  });
  return {
    zone(image, place) {
      tile = undefined;
      savedZoneImage = image || null;
      savedZonePlace = place || null;
      activeMiniKey = '';
      if (!image || !place?.anchor || !place.detailAnchor) return;
      const index = paintedFragment(...place.anchor);
      if (index < 0) return;
      const span = Math.min(.38, (place.bounds[2] - place.bounds[0]) * 1.17);
      const vertical = span * image.naturalHeight * width / image.naturalWidth / height;
      const [u, v] = place.anchor;
      const [a, b] = place.detailAnchor;
      tile = { rect: [u - a * span, v - b * vertical, span, vertical] };
      const outline = zoneShorelines[place.id];
      renderer.detail(outline ? cropZoneArt(image, outline) : image);
    },
    draw(w, h, center, radius, view, light = lightDirection, minimapOverlay = null) {
      let effectiveTile = tile;
      if (minimapOverlay?.activeZone?.image && savedZonePlace && tile) {
        const key = `z:${savedZonePlace.id}:${minimapOverlay.activeZone.image.src}`;
        if (activeMiniKey !== key) {
          renderer.detail(buildZoneMinimapCanvas(minimapOverlay.activeZone.image, savedZonePlace.id));
          activeMiniKey = key;
        }
        effectiveTile = { ...tile, reveal: [0.45, 0.85] };
      } else if (Array.isArray(minimapOverlay?.allZones) && minimapOverlay.allZones.length) {
        const key = `w:${minimapOverlay.allZones.map(z => z.id).join(',')}`;
        if (activeMiniKey !== key) {
          const atlas = document.createElement('canvas');
          atlas.width = width;
          atlas.height = height;
          const actx = atlas.getContext('2d');
          for (const z of minimapOverlay.allZones) {
            const rect = zoneTileRect(z.place);
            if (!rect || !z.image) continue;
            const zc = buildZoneMinimapCanvas(z.image, z.id);
            actx.drawImage(zc, rect[0] * width, rect[1] * height, rect[2] * width, rect[3] * height);
          }
          renderer.detail(atlas);
          activeMiniKey = key;
        }
        effectiveTile = { rect: [0, 0, 1, 1], reveal: [0.3, 0.7] };
      } else if (activeMiniKey !== '') {
        activeMiniKey = '';
        if (savedZoneImage && savedZonePlace) {
          const outline = zoneShorelines[savedZonePlace.id];
          renderer.detail(outline ? cropZoneArt(savedZoneImage, outline) : savedZoneImage);
        }
      }
      lastDraw = [w, h, center, radius, view, light, effectiveTile];
      renderer.draw(...lastDraw);
    },
    isLost: () => renderer.isLost?.() || false,
    lostSince: () => renderer.lostSince?.() || 0,
    dispose: () => renderer.dispose?.(),
    project(x, y, view) {
      return projectArt(...artPoint(x, y), view);
    },
    projectDetail(u, v, view) {
      if (!tile || view.scale < 2.1) return [0, 0, -1];
      const [x, y, w, h] = tile.rect;
      return projectArt(x + u * w, y + v * h, view);
    },
    pick(x, y, view) {
      const [sinYaw, cosYaw, sinPitch, cosPitch] = rotationFor(view);
      let localX = x / argusCrustRadius + sinYaw;
      let localY = y / argusCrustRadius + sinPitch;
      let localDepth = cosYaw * cosPitch;
      if (gl) {
        // Refine the ray against the relief used by the shell itself.
        let radius = argusCrustRadius;
        for (let pass = 0; pass < 4; pass++) {
          const screenX = x / radius;
          const screenY = y / radius;
          const depth = Math.sqrt(Math.max(0, 1 - screenX * screenX - screenY * screenY));
          if (depth < .065) return null;
          const ahead = depth * cosPitch - screenY * sinPitch;
          localX = screenX * cosYaw + ahead * sinYaw;
          localY = screenY * cosPitch + depth * sinPitch;
          localDepth = ahead * cosYaw - screenX * sinYaw;
          radius = argusRadiusAt([localX, localY, localDepth]);
          if (radius === null) return null;
        }
      } else if (Math.hypot(x, y) > argusCrustRadius) return null;
      if (localDepth < .065) return null;
      const uv = coordinatesOf(localX, localY);
      return paintedFragment(...uv) < 0 ? null : chartPoint(...uv);
    },
  };
}

function outlandSoftwareRenderer(canvas, model) {
  const context = canvas.getContext('2d');
  const { width, height, radius, elevations, origin } = model;
  const buildFragments = paths => paths.map((source, index) => {
    const path = new Path2D(source);
    const top = cleanPolygon(panelGeometry(source)).map(([x, y]) =>
      pointOnSlab(model, x / width, y / height, elevations[index] ?? 0));
    const bounds = [0, 1].map(axis => {
      const values = top.map(point => point[axis]);
      return [Math.min(...values), Math.max(...values)];
    });
    const boxCenter = bounds.map(([min, max]) => (min + max) / 2);
    const [wide, high] = bounds.map(([min, max]) => max - min);
    const depth = slabDepth(index, model, Math.sqrt(wide * high));
    return { path, top, boxCenter, elevation: elevations[index] ?? 0, depth, continent: index === 0 };
  });
  const continentFragments = buildFragments(model.paths);
  const zoneFragments = model.zonePaths ? buildFragments(model.zonePaths) : null;
  let art;
  let detailImage;
  return {
    artwork(image) { art = image; },
    detail(image) { detailImage = image; },
    draw(w, h, [cx, cy], density, view, _light, tile) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      context.clearRect(0, 0, w, h);
      const rotation = rotationFor(view);
      const [sy, cyAngle, sp, cp] = rotation;
      const paintedSide = cyAngle * cp >= 0;
      const basisX = [cyAngle, sy * sp];
      const basisY = [0, cp];
      const basisZ = [-sy, cyAngle * sp];
      const commands = [];
      const [start, end] = tile?.reveal || [1.65, 2.37];
      const mix = tile && detailImage ? clamp((view.scale - start) / (end - start), 0, 1) : 0;
      const fragments = zoneFragments && mix >= .5 ? zoneFragments : continentFragments;
      for (const { path, top, boxCenter, elevation, depth, continent } of fragments) {
        const bands = outlandWallBands.map(layer =>
          top.map(point => rotate(outlandRockPoint(point, boxCenter, depth, layer, continent), rotation)));
        const face = paintedSide ? bands[0] : bands.at(-1);
        commands.push({ z: face.reduce((sum, point) => sum + point[2], 0) / face.length,
          draw() {
            const factor = paintedSide ? 1 : 1 - outlandInset(1, continent);
            const z = paintedSide ? elevation : elevation - depth;
            const shift = boxCenter.map(value => value * (1 - factor));
            const x = shift[0] - origin[0] * factor / radius;
            const y = shift[1] + origin[1] * factor / radius;
            const unit = density * factor / radius;
            context.save();
            context.transform(unit * basisX[0], unit * basisX[1], 0, unit * basisY[1],
              cx + (basisX[0] * x + basisZ[0] * z) * density,
              cy + (basisX[1] * x - basisY[1] * y + basisZ[1] * z) * density);
            if (paintedSide) {
              context.clip(path);
              if (zoneFragments && mix >= .5) {
                const [u, v, spanX, spanY] = tile.rect;
                context.drawImage(art, 0, 0, width, height);
                context.drawImage(detailImage, u * width, v * height, spanX * width, spanY * height);
              } else {
                context.drawImage(art, 0, 0, width, height);
                if (tile && detailImage && mix > 0) {
                  const [u, v, spanX, spanY] = tile.rect;
                  context.globalAlpha = mix;
                  context.drawImage(detailImage, u * width, v * height, spanX * width, spanY * height);
                }
              }
            } else {
              const mineral = context.createLinearGradient(170, 100, 810, 630);
              mineral.addColorStop(0, '#3d2929');
              mineral.addColorStop(.29, '#694633');
              mineral.addColorStop(.44, '#443736');
              mineral.addColorStop(.58, '#69543d');
              mineral.addColorStop(.7, '#463532');
              mineral.addColorStop(1, '#2a2126');
              context.fillStyle = mineral;
              context.fill(path);
            }
            context.restore();
          } });
        for (let band = 1; band < bands.length; band++) {
          const [upper, lower] = [bands[band - 1], bands[band]];
          for (let index = 0; index < upper.length; index++) {
            const next = (index + 1) % upper.length;
            const wall = [upper[index], upper[next], lower[next], lower[index]];
            const outward = wall.reduce((sum, [x, y], i) => {
              const [a, b] = wall[(i + 1) % wall.length];
              return sum + x * b - y * a;
            }, 0);
            if (outward <= 0) continue;
            const [x, y] = top[index];
            const shade = 31 + 4 * Math.sin(12 * x + 9 * y) + 3 * Math.cos(7 * x - 11 * y) - band * 1.8;
            commands.push({ z: wall.reduce((sum, point) => sum + point[2], 0) / wall.length,
              draw() {
                context.beginPath();
                for (const [x, y] of wall) context.lineTo(cx + x * density, cy - y * density);
                context.fillStyle = `hsl(24 40% ${shade}%)`;
                context.fill();
              } });
          }
        }
      }
      commands.sort((a, b) => a.z - b.z);
      commands.forEach(command => command.draw());
    },
  };
}

export function createPlanarCrust(canvas, id, options) {
  const model = slabWorlds[id];
  const { width, height, radius, elevations, origin, frame } = model;
  const [left, top, chartWidth, chartHeight] = frame;
  const modelPoint = (worldX, worldY) => [(worldX - left) / chartWidth, (worldY - top) / chartHeight];
  const toChart = (u, v) => [left + u * chartWidth, top + v * chartHeight];
  const scale = density => density * radius * chartWidth / width;
  const mask = makeMask(model);
  const zoneMask = model.outland && model.zonePaths ? makeMask(model, model.zonePaths) : null;
  const paintedFragment = (u, v, view) => {
    const [start, end] = tile?.reveal || [1.65, 2.37];
    const activeMask = zoneMask && tile && view && (view.scale - start) / (end - start) >= .5 ? zoneMask : mask;
    return fragmentAt(activeMask.pixels, u, v, model, activeMask.scale);
  };
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true });
  const flatFallback = !gl && !model.outland;
  const renderer = gl ? gpuRenderer(canvas, gl, mask.canvas, model, options) :
    flatFallback ? createFlatMap(canvas) : outlandSoftwareRenderer(canvas, model);
  const cameraCenter = (center, focus, density, rotation) => {
    const [dx, dy] = rotate(pointOnSlab(model, ...modelPoint(...focus)), rotation);
    const k = scale(density);
    return [center[0] - dx * k, center[1] + dy * k];
  };
  let original;
  let flatArtwork;
  let tile;
  let activeBasemap = 'artwork';
  let minimapSource = null;
  let minimapCanvas = null;

  function buildMinimapCanvas(img) {
    if (!img || typeof document === 'undefined') return null;
    const cw = Math.max(1024, width || 1024);
    const ch = Math.max(683, height || 683);
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    // Deep Twisting Nether void under the floating crust, then calibrated CASC minimap
    ctx.fillStyle = '#090b14';
    ctx.fillRect(0, 0, cw, ch);
    const cal = calibrateCascRegionRect(id, [0, 0, cw, ch]);
    ctx.drawImage(img, cal[0], cal[1], cal[2], cal[3]);
    return c;
  }

  const toUV = ([x, y, z], [dx, dy, dz], depth) => {
    const t = (depth - z) / dz;
    const [u, v] = [(x + dx * t) * radius, (y + dy * t) * radius];
    return { uv: [(u + origin[0]) / width, (origin[1] - v) / height], t };
  };
  return {
    isLost: () => renderer.isLost?.() || false,
    lostSince: () => renderer.lostSince?.() || 0,
    dispose: () => renderer.dispose?.(),
    texture(layers) {
      if (flatFallback) {
        const [first, ...details] = layers;
        if (first?.image instanceof HTMLImageElement) {
          if (original !== first.image) flatArtwork = clipMapFragments(first.image, id);
          original = first.image;
          renderer.texture([{ ...first, image: flatArtwork }, ...details]);
        } else renderer.texture(layers);
        return;
      }
      const [art, detail] = layers;
      if (art?.image && original !== art.image) {
        original = art.image;
        if (activeBasemap !== 'minimap' || !minimapCanvas) renderer.artwork(original);
      }
      tile = undefined;
      if (!detail) return;
      const [x, y, w, h] = detail.rect;
      tile = { id: -1, rect: [...modelPoint(x, y), w / chartWidth, h / chartHeight], reveal: detail.reveal };
      renderer.detail(detail.image);
    },
    draw(w, h, center, focus, density, view, light = lightDirection, monuments = null, monumentOptions = null, minimapOverlay = null) {
      if (flatFallback) {
        renderer.draw(w, h, center, focus, density, view.scale, undefined, minimapOverlay);
        return null;
      }
      if (!original) return null;
      const wantMinimap = Boolean(minimapOverlay?.image);
      if (wantMinimap) {
        if (minimapSource !== minimapOverlay.image) {
          minimapSource = minimapOverlay.image;
          minimapCanvas = buildMinimapCanvas(minimapSource);
        }
        if (minimapCanvas && activeBasemap !== 'minimap') {
          activeBasemap = 'minimap';
          renderer.artwork(minimapCanvas);
        }
      } else if (activeBasemap !== 'artwork') {
        activeBasemap = 'artwork';
        renderer.artwork(original);
      }
      const rotation = rotationFor(view);
      const cam = cameraCenter(center, focus, density, rotation);
      const k = scale(density);
      let drawMonuments = null;
      if (gl && monuments && monuments.length) {
        const animTime = monumentOptions?.animTimeMs ?? 0;
        drawMonuments = [];
        for (let i = 0; i < monuments.length; i++) {
          const item = monuments[i];
          const uv = modelPoint(item.site[0], item.site[1]);
          const top = elevations[paintedFragment(...uv, view)] || 0;
          const pt = pointOnSlab(model, ...uv, top);
          const frame = monumentFrameOnSlab(pt, rotation, view.scale, item.placement, animTime);
          if (frame) drawMonuments.push({ ...item, frame });
        }
      }
      // Hide painted zone detail plate while satellite minimap is active so minimap stays crisp on zoom
      return renderer.draw(w, h, cam, k, view, light, activeBasemap === 'minimap' ? undefined : tile, drawMonuments, monumentOptions);
    },
    monumentHits(monuments, w, h, center, focus, density, view, animTimeMs = 0) {
      if (flatFallback || !gl || !monuments?.length) return null;
      const rotation = rotationFor(view);
      const cam = cameraCenter(center, focus, density, rotation);
      const k = scale(density);
      const hits = new Map();
      for (let i = 0; i < monuments.length; i++) {
        const item = monuments[i];
        const uv = modelPoint(item.site[0], item.site[1]);
        const top = elevations[paintedFragment(...uv, view)] || 0;
        const pt = pointOnSlab(model, ...uv, top);
        const frame = monumentFrameOnSlab(pt, rotation, view.scale, item.placement, animTimeMs);
        if (!frame) continue;
        const hit = projectMonumentHit(frame, cam, k, w, h, item.placement?.aspectX ?? 0.8);
        if (hit) hits.set(item.id, hit);
      }
      return hits;
    },
    project(worldX, worldY, focus, center, density, view) {
      if (flatFallback) return projectFlat(worldX, worldY, focus, center, density);
      const uv = modelPoint(worldX, worldY);
      const rotation = rotationFor(view);
      const [cx, cy] = cameraCenter(center, focus, density, rotation);
      const top = elevations[paintedFragment(...uv, view)] || 0;
      const [sx, sy] = rotate(pointOnSlab(model, ...uv, top), rotation);
      const k = scale(density);
      const face = model.outland && rotation[1] * rotation[3] <= .025 ? -1 : 1;
      return [cx + sx * k, cy - sy * k, face];
    },
    chartAt(screenX, screenY, focus, center, density, view, landOnly = false) {
      if (flatFallback) {
        const point = unprojectFlat(screenX, screenY, focus, center, density);
        return !landOnly || renderer.contains(...point) ? point : null;
      }
      const rotation = rotationFor(view);
      const [sy, cy, sp, cp] = rotation;
      const [cx, py] = cameraCenter(center, focus, density, rotation);
      const k = scale(density);
      const sx = (screenX - cx) / k;
      const syScreen = (py - screenY) / k;
      const direction = [sy * cp, sp, cy * cp];
      if (model.outland && (Math.abs(direction[2]) <= .08 || landOnly && direction[2] < 0)) return null;
      const base = [sx * cy - syScreen * sy * sp, syScreen * cp, -sx * sy - syScreen * cy * sp];
      if (!landOnly) return toChart(...toUV(base, direction, 0).uv);
      let nearest = null;
      let top = -Infinity;
      for (const [index, elevation] of elevations.entries()) {
        const { uv, t } = toUV(base, direction, elevation);
        if (t <= top || paintedFragment(...uv, view) !== index) continue;
        nearest = toChart(...uv);
        top = t;
      }
      return nearest;
    },
  };
}

export function drawCrustPreview(surface, image, width, height, view, light, id) {
  const { width: sourceWidth, height: sourceHeight, origin: [x, y],
    crop: [, , slabWidth, slabHeight], frame } = slabWorlds[id];
  const [left, top, spanX, spanY] = frame;
  const focus = [left + x / sourceWidth * spanX, top + y / sourceHeight * spanY];
  const density = .77 * Math.min(width / (spanX * slabWidth / sourceWidth), height / (spanY * slabHeight / sourceHeight));
  surface.texture([{ image, rect: frame }]);
  surface.draw(width, height, [width / 2, height * .47], focus, density, view, light);
}

export function argusFocus(point, scale, place) {
  if (!place) return { yaw: 0, pitch: 0, scale: Math.min(scale, .94) };
  const [x, y, z] = pointOnCrust(...(place.anchor || artPoint(...point)));
  return { yaw: Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z)), scale };
}

// Single shared offscreen WebGL context for all Worlds Scene crust previews
// (Argus, Outland, Mardum, Niskara, Dreadscar Rift) so opening Worlds never
// allocates a separate WebGL context per world card.
export function createCrustPreviewRenderer() {
  let offscreen;
  let gl;
  let program;
  let attribs;
  let uniforms;
  let placeholderTex;
  let worldEntries = new Map();
  let skinImage = null;
  let skinCallbacks = new Set();
  let softwareFallbacks = new WeakMap();
  let gpuUnavailable = false;

  const createTex = (nearest = false) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return tex;
  };

  function resetGl() {
    if (gl && !gl.isContextLost()) {
      try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* ignore */ }
    }
    gl = undefined;
    offscreen = undefined;
    program = undefined;
    attribs = undefined;
    uniforms = undefined;
    placeholderTex = undefined;
    worldEntries = new Map();
  }

  function ensureGl() {
    if (gpuUnavailable) return false;
    if (gl && !gl.isContextLost()) return true;
    resetGl();
    offscreen = document.createElement('canvas');
    gl = offscreen.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true });
    if (!gl) {
      gpuUnavailable = true;
      return false;
    }
    try {
      program = programFor(gl);
      attribs = [['position', 3, 0], ['normal', 3, 3], ['material', 4, 6]].map(([name, size, offset]) => {
        const location = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(location);
        return [location, size, offset];
      });
      ['art', 'mask', 'detail', 'skin'].forEach((name, index) => {
        gl.uniform1i(gl.getUniformLocation(program, name), index);
      });
      uniforms = Object.fromEntries(['viewport', 'orient', 'light', 'chart', 'zoom', 'slab', 'outland', 'slabPass', 'hasSkin'].map(name =>
        [name, gl.getUniformLocation(program, name)]));
      placeholderTex = createTex(false);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      offscreen.addEventListener?.('webglcontextlost', event => {
        event.preventDefault();
      }, false);
      return true;
    } catch {
      resetGl();
      gpuUnavailable = true;
      return false;
    }
  }

  function worldEntry(id) {
    if (worldEntries.has(id)) return worldEntries.get(id);
    const model = id === 'argus' ? argusModel : slabWorlds[id];
    const { vertices, vertexWidth } = fragmentMesh(model);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    const artTex = createTex(false);
    const maskTex = id === 'argus' ? placeholderTex : createTex(true);
    if (id !== 'argus') {
      const mask = makeMask(model);
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask.canvas);
    }
    const skinTex = id === 'argus' ? createTex(false) : placeholderTex;
    const entry = {
      model,
      buffer,
      vertexWidth,
      count: vertices.length / vertexWidth,
      artTex,
      maskTex,
      skinTex,
      lastArt: null,
      skinUploaded: false,
    };
    worldEntries.set(id, entry);
    return entry;
  }

  function blit(targetCanvas) {
    if (!offscreen || !offscreen.width || !offscreen.height) return;
    if (targetCanvas.width !== offscreen.width || targetCanvas.height !== offscreen.height) {
      targetCanvas.width = offscreen.width;
      targetCanvas.height = offscreen.height;
    }
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.drawImage(offscreen, 0, 0);
  }

  function renderWorld(targetCanvas, id, w, h, [cx, cy], radius, view, light, artImage = null) {
    const entry = worldEntry(id);
    const ratio = Math.min(1.6, window.devicePixelRatio || 1);
    const px = Math.max(1, Math.round(w * ratio));
    const py = Math.max(1, Math.round(h * ratio));
    if (offscreen.width !== px || offscreen.height !== py) {
      offscreen.width = px;
      offscreen.height = py;
    }
    gl.viewport(0, 0, px, py);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, entry.buffer);
    for (const [location, size, offset] of attribs) {
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, entry.vertexWidth * 4, offset * 4);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, entry.artTex);
    if (artImage && entry.lastArt !== artImage) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artImage);
      entry.lastArt = artImage;
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, entry.maskTex);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, placeholderTex);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, entry.skinTex);
    if (id === 'argus' && skinImage && !entry.skinUploaded) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skinImage);
      entry.skinUploaded = true;
    }
    gl.uniform1f(uniforms.slab, entry.model.fel ? 2 : Number(Boolean(entry.model.slab)));
    gl.uniform1f(uniforms.outland, Number(Boolean(entry.model.outland)));
    gl.uniform1f(uniforms.hasSkin, id === 'argus' && entry.skinUploaded ? 1 : 0);
    gl.uniform2f(uniforms.slabPass, 0, 1);
    gl.uniform4f(uniforms.viewport, 2 * cx / w - 1, 1 - 2 * cy / h, 2 * radius / w, 2 * radius / h);
    gl.uniform4fv(uniforms.orient, rotationFor(view));
    gl.uniform3fv(uniforms.light, light);
    gl.uniform4fv(uniforms.chart, [0, 0, 1, 1]);
    gl.uniform2f(uniforms.zoom, 0, 0);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, entry.count);
    blit(targetCanvas);
  }

  return {
    drawArgus(targetCanvas, w, h, center, radius, view, light = lightDirection, onSkinReady = null) {
      if (!skinImage) {
        if (onSkinReady) skinCallbacks.add(onSkinReady);
        loadArgusSkybox().then(image => {
          if (!image || skinImage) return;
          skinImage = image;
          for (const cb of skinCallbacks) {
            try { cb(); } catch { /* ignore */ }
          }
          skinCallbacks.clear();
        });
      }
      if (ensureGl()) {
        renderWorld(targetCanvas, 'argus', w, h, center, radius, view, light);
        return;
      }
      let fallback = softwareFallbacks.get(targetCanvas);
      if (!fallback) {
        fallback = softwareRenderer(targetCanvas);
        softwareFallbacks.set(targetCanvas, fallback);
        if (skinImage) fallback.skin(skinImage);
        else loadArgusSkybox().then(img => { if (img) { fallback.skin(img); onSkinReady?.(); } });
      }
      fallback.draw(w, h, center, radius, view, light);
    },
    drawCrust(targetCanvas, id, image, w, h, view, light = lightDirection) {
      const model = slabWorlds[id];
      const { width: sourceWidth, height: sourceHeight, radius, origin: [x, y],
        crop: [, , slabWidth, slabHeight], frame } = model;
      const [left, top, spanX, spanY] = frame;
      const focus = [left + x / sourceWidth * spanX, top + y / sourceHeight * spanY];
      const density = .77 * Math.min(w / (spanX * slabWidth / sourceWidth), h / (spanY * slabHeight / sourceHeight));
      if (ensureGl()) {
        const rotation = rotationFor(view);
        const [dx, dy] = rotate(pointOnSlab(model, x / sourceWidth, y / sourceHeight), rotation);
        const k = density * radius * spanX / sourceWidth;
        const cam = [w / 2 - dx * k, h * .47 + dy * k];
        renderWorld(targetCanvas, id, w, h, cam, k, view, light, image);
        return;
      }
      let fallback = softwareFallbacks.get(targetCanvas);
      if (!fallback) {
        fallback = createPlanarCrust(targetCanvas, id);
        softwareFallbacks.set(targetCanvas, fallback);
      }
      drawCrustPreview(fallback, image, w, h, view, light, id);
    },
    dispose() {
      resetGl();
      skinCallbacks.clear();
    },
  };
}
