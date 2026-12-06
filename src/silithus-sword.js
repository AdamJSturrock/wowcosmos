import { expansionById } from './expansion-timeline.js';
import { chartPoint, localZoneChart } from './map-projection.js';
import { projectSphere } from './sphere.js';

const height = .235; // In globe radii. Exaggerated so the landmark reads from orbit.
const iron = [53, 59, 67];
const bevel = [113, 135, 152];
const brass = [147, 118, 69];
const gilt = [178, 151, 93];
const darkBrass = [83, 64, 46];
const grip = [47, 34, 35];
const ember = [244, 87, 23];
const deepEmber = [124, 34, 18];
const triangles = [];

const subtract = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const cross = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
const unit = vector => {
  const length = Math.hypot(...vector);
  return vector.map(value => value / length);
};

function face(a, b, c, color, glow = false) {
  const normal = cross(subtract(b, a), subtract(c, a));
  if (Math.hypot(...normal) > 1e-8) triangles.push({ points: [a, b, c], normal: unit(normal), color, glow });
}

// Stack cross-sections with capped ends. Ring points wind around the shaft.
function loft(rings, colors) {
  for (let ring = 1; ring < rings.length; ring++) {
    const previous = rings[ring - 1];
    const current = rings[ring];
    for (let side = 0; side < current.length; side++) {
      const next = (side + 1) % current.length;
      const color = colors(side, ring);
      face(previous[side], current[side], current[next], color);
      face(previous[side], current[next], previous[next], color);
    }
  }
  for (let side = 1; side < rings[0].length - 1; side++) {
    const bottom = rings[0], top = rings.at(-1);
    face(bottom[0], bottom[side], bottom[side + 1], colors(side, 1));
    face(top[0], top[side + 1], top[side], colors(side, rings.length - 1));
  }
}

// Fine cutting edges and a thick central ridge rise from the buried point.
const blade = [
  [-.36, .002, .001], [-.17, .073, .023], [.015, .085, .029],
  [.14, .093, .031], [.25, .103, .035], [.31, .101, .036],
  [.38, .116, .039], [.43, .107, .043], [.50, .125, .043], [.57, .102, .042],
];
loft(blade.map(([y, w, d]) => [
  [w, y, 0], [w * .89, y, d * .45], [w * .69, y, d * .70], [w * .21, y, d * .96],
  [0, y, d], [-w * .21, y, d * .96], [-w * .69, y, d * .70], [-w * .89, y, d * .45],
  [-w, y, 0], [-w * .89, y, -d * .45], [-w * .69, y, -d * .70], [-w * .21, y, -d * .96],
  [0, y, -d], [w * .21, y, -d * .96], [w * .69, y, -d * .70], [w * .89, y, -d * .45],
]), side => side % 8 === 0 || side % 8 === 7 ? gilt :
  side % 8 === 1 || side % 8 === 6 ? bevel : iron);

function inlay(stations, color, glow) {
  for (const side of [-1, 1]) {
    for (let i = 1; i < stations.length; i++) {
      const [x, y, z, width] = stations[i - 1], [nx, ny, nz, nextWidth] = stations[i];
      const a = [x - width, y, side * z], b = [x + width, y, side * z];
      const c = [nx - nextWidth, ny, side * nz], d = [nx + nextWidth, ny, side * nz];
      face(a, b, c, color, glow);
      face(c, b, d, color, glow);
    }
  }
}
const fuller = [[0, .073, .031, .003], [0, .18, .035, .010], [-.004, .26, .038, .012],
  [.004, .36, .041, .013], [0, .44, .046, .020], [0, .54, .047, .022]];
inlay(fuller, darkBrass, false);
inlay(fuller.map(([x, y, z, w]) => [x, y, z + .001, w * .54]), deepEmber, true);
inlay(fuller.slice(1).map(([x, y, z, w]) => [x, y, z + .002, w * .22]), ember, true);

const cylinder = sections => sections.map(([y, w, d]) =>
  Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6) * w, y, Math.sin(i * Math.PI / 6) * d]));
loft(cylinder([[.51, .108, .053], [.55, .138, .070], [.58, .137, .075],
  [.613, .091, .064], [.646, .055, .038], [.665, .041, .033]]),
  (side, ring) => ring === 1 || ring === 4 ? gilt : ring === 3 ? darkBrass : brass);
loft(cylinder([[.650, .040, .032], [.683, .038, .031],
  [.728, .031, .027], [.804, .028, .023], [.850, .033, .026], [.885, .036, .030]]),
  (side, ring) => ring === 1 || ring > 4 ? brass : grip);
for (const y of [.713, .749, .785, .821]) {
  loft(cylinder([[y, .032, .027], [y + .009, .039, .030], [y + .014, .032, .026]]), () => darkBrass);
}
loft(cylinder([[.876, .036, .030], [.908, .046, .035], [.949, .052, .041],
  [.981, .039, .037], [1, .018, .022]]), (side, ring) => ring === 2 ? iron : ring === 3 ? gilt : brass);

// The quillons sweep into tapered points. Narrow raised edges enclose
// recessed faces, with a small lozenge set into either side of the hilt.
for (const side of [-1, 1]) {
  const bend = side === 1 ? .020 : -.014;
  const guard = [[.060, .569, .048, .063], [.106, .552, .045, .060], [.150, .536, .043, .052],
    [.184, .542, .041, .050], [.219, .565 + bend, .036, .043], [.250, .605 + bend, .027, .035],
    [.272, .647 + bend, .016, .025], [.281, .682 + bend, .005, .013], [.280, .708 + bend, .001, .003]];
  const rings = guard.map(([x, y, h, d]) => {
    const points = [[x * side, y - h, 0], [x * side, y - h * .78, d * .75],
      [x * side, y - h * .48, d], [x * side, y + h * .51, d],
      [x * side, y + h * .78, d * .74], [x * side, y + h, 0],
      [x * side, y + h * .78, -d * .74], [x * side, y + h * .51, -d],
      [x * side, y - h * .48, -d], [x * side, y - h * .78, -d * .75]];
    return side > 0 ? points : points.reverse();
  });
  loft(rings, (index, ring) => ring > 6 || [1, 3, 6, 8].includes(index) ? gilt :
    [2, 7].includes(index) ? darkBrass : brass);
  for (const facing of [-1, 1]) {
    const a = [side * .128, .544, facing * .057], b = [side * .187, .542, facing * .052];
    const c = [side * .247, .608 + bend, facing * .037], d = [side * .215, .565 + bend, facing * .046];
    face(a, b, d, deepEmber, true);
    face(d, b, c, deepEmber, true);
  }
}

for (const side of [-1, 1]) {
  const frame = [[0, .544, side * .074], [.040, .576, side * .077],
    [0, .621, side * .070], [-.040, .576, side * .077]];
  const inset = frame.map(([x, y, z]) => [x * .73, .58 + (y - .58) * .73, z + side * .003]);
  const core = [0, .590, side * .089];
  for (let i = 0; i < frame.length; i++) {
    const next = (i + 1) % frame.length;
    face(frame[i], frame[next], inset[i], gilt);
    face(inset[i], frame[next], inset[next], brass);
    face(inset[i], inset[next], core, i === 0 ? ember : deepEmber, true);
  }
}

const uniquePoints = [];
const uniquePointIndex = new Map();
const compiledTriangles = triangles.map(({ points, normal, color, glow }) => {
  const indices = points.map(point => {
    let idx = uniquePointIndex.get(point);
    if (idx === undefined) {
      idx = uniquePoints.length;
      uniquePoints.push(point);
      uniquePointIndex.set(point, idx);
    }
    return idx;
  });
  return { indices, points, normal, color, glow };
});

export function silithusSwordSite(catalog, expansion, zone) {
  if (catalog.id !== 'retail' || expansion.year < expansionById.get('legion').year ||
    zone === 'silithus-before-the-wound') return undefined;
  const kalimdor = catalog.regionById.get('kalimdor');
  const silithus = catalog.zoneById.get('silithus');
  if (kalimdor && silithus) return chartPoint(localZoneChart(kalimdor, silithus), .509, .464);
}

export function swordVisible(site, view, [cx, cy], radius, width, height) {
  if (!site) return false;
  const radial = projectSphere(site[0], site[1], view);
  if (radial[2] < -.72) return false;
  const sx = cx + radial[0] * radius;
  const sy = cy - radial[1] * radius;
  const pad = radius * .32;
  return sx + pad >= 0 && sx - pad <= width && sy + pad >= 0 && sy - pad <= height;
}

export function projectSilithusSword(site, view, sun) {
  if (!site) return [];
  const [x, y] = site;
  const radial = projectSphere(x, y, view);
  // Beyond this depth the tallest part is still hidden behind the globe.
  if (radial[2] < -.72) return [];
  const east = unit(subtract(projectSphere(x + .05, y, view), radial));
  const north = unit(cross(radial, east));
  const up = unit([
    radial[0] + .38 * north[0] + .14 * east[0],
    radial[1] + .38 * north[1] + .14 * east[1],
    radial[2] + .38 * north[2] + .14 * east[2],
  ]);
  const across = unit(cross(north, up));
  const side = cross(across, up);
  const right = [
    across[0] * .78 + side[0] * .626,
    across[1] * .78 + side[1] * .626,
    across[2] * .78 + side[2] * .626,
  ];
  const forward = cross(right, up);
  const light = unit(sun);
  const halfLight = unit([light[0], light[1], light[2] + 1]);
  const [rx, ry, rz] = radial;
  const [r0, r1, r2] = right;
  const [u0, u1, u2] = up;
  const [f0, f1, f2] = forward;
  const placed = new Array(uniquePoints.length);
  for (let i = 0; i < uniquePoints.length; i++) {
    const [a, b, d] = uniquePoints[i];
    placed[i] = [
      rx + height * (a * r0 + b * u0 + d * f0),
      ry + height * (a * r1 + b * u1 + d * f1),
      rz + height * (a * r2 + b * u2 + d * f2),
    ];
  }
  const [lx, ly, lz] = light;
  const [hx, hy, hz] = halfLight;
  const out = new Array(compiledTriangles.length);
  for (let i = 0; i < compiledTriangles.length; i++) {
    const { indices, points, normal, color, glow } = compiledTriangles[i];
    const [nx, ny, nz] = normal;
    const ox = r0 * nx + u0 * ny + f0 * nz;
    const oy = r1 * nx + u1 * ny + f1 * nz;
    const oz = r2 * nx + u2 * ny + f2 * nz;
    const diffuse = Math.max(0, ox * lx + oy * ly + oz * lz);
    const glint = glow ? 0 : .24 * Math.max(0, ox * hx + oy * hy + oz * hz) ** 16;
    const shade = glow ? 1 : .46 + .54 * diffuse + glint;
    out[i] = {
      points: [placed[indices[0]], placed[indices[1]], placed[indices[2]]],
      surface: points,
      glow,
      color: [color[0] * shade, color[1] * shade, color[2] * shade],
    };
  }
  return out;
}

export function createSwordPass(gl, compile) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, `
    attribute vec3 position;
    attribute vec4 color;
    attribute vec3 modelPoint;
    uniform vec2 screenOrigin;
    uniform vec2 screenScale;
    varying highp vec3 point;
    varying mediump vec4 pigment;
    varying highp vec3 materialPoint;
    void main() {
      point = position;
      pigment = color;
      materialPoint = modelPoint;
      gl_Position = vec4(screenOrigin + position.xy * screenScale, -position.z * .65, 1.0);
    }
  `));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec3 point;
    varying mediump vec4 pigment;
    varying vec3 materialPoint;
    uniform float textureStrength;

    float hash(vec3 p) {
      return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
    }

    float metalNoise(vec3 p) {
      vec3 cell = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash(cell), hash(cell + vec3(1,0,0)), f.x),
            mix(hash(cell + vec3(0,1,0)), hash(cell + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash(cell + vec3(0,0,1)), hash(cell + vec3(1,0,1)), f.x),
            mix(hash(cell + vec3(0,1,1)), hash(cell + vec3(1,1,1)), f.x), f.y), f.z);
    }

    void main() {
      float outside = dot(point.xy, point.xy);
      if (outside <= 1.0 && point.z <= sqrt(1.0 - outside)) discard;
      vec3 p = materialPoint;
      float patina = metalNoise(p * vec3(37.0, 29.0, 42.0));
      float grain = metalNoise(p * vec3(226.0, 190.0, 220.0));
      float brushing = sin(p.x * 315.0 + p.y * 49.0 + patina * 9.0);
      float variation = (patina - .5) * .54 + (grain - .5) * .23 + brushing * .08;
      vec3 metal = pigment.rgb * (1.0 + variation * textureStrength);
      vec3 fire = pigment.rgb * (.83 + .30 * patina + .15 * grain);
      gl_FragColor = vec4(mix(metal, fire, pigment.a), 1.0);
    }
  `));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Silithus landmark shader could not link');
  const buffer = gl.createBuffer();
  const position = gl.getAttribLocation(program, 'position');
  const color = gl.getAttribLocation(program, 'color');
  const material = gl.getAttribLocation(program, 'modelPoint');
  const origin = gl.getUniformLocation(program, 'screenOrigin');
  const scale = gl.getUniformLocation(program, 'screenScale');
  const detail = gl.getUniformLocation(program, 'textureStrength');
  const vertices = new Float32Array(triangles.length * 30);
  let vertexCount = 0;
  return (faces, [cx, cy], radius, width, height) => {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (faces) {
      let index = 0;
      for (let f = 0; f < faces.length; f++) {
        const face = faces[f];
        const cr = face.color[0] / 255;
        const cg = face.color[1] / 255;
        const cb = face.color[2] / 255;
        const glow = face.glow ? 1 : 0;
        const pts = face.points;
        const surf = face.surface;
        for (let v = 0; v < 3; v++) {
          const p = pts[v];
          const s = surf[v];
          vertices[index] = p[0];
          vertices[index + 1] = p[1];
          vertices[index + 2] = p[2];
          vertices[index + 3] = cr;
          vertices[index + 4] = cg;
          vertices[index + 5] = cb;
          vertices[index + 6] = glow;
          vertices[index + 7] = s[0];
          vertices[index + 8] = s[1];
          vertices[index + 9] = s[2];
          index += 10;
        }
      }
      vertexCount = index / 10;
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    }
    if (!vertexCount) return;
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(color);
    gl.enableVertexAttribArray(material);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 40, 0);
    gl.vertexAttribPointer(color, 4, gl.FLOAT, false, 40, 12);
    gl.vertexAttribPointer(material, 3, gl.FLOAT, false, 40, 28);
    gl.uniform2f(origin, 2 * cx / width - 1, 1 - 2 * cy / height);
    gl.uniform2f(scale, 2 * radius / width, 2 * radius / height);
    gl.uniform1f(detail, Math.min(1, radius / 700));
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    gl.disable(gl.DEPTH_TEST);
    gl.disableVertexAttribArray(position);
    gl.disableVertexAttribArray(color);
    gl.disableVertexAttribArray(material);
  };
}

// The software globe already draws into ImageData. Rasterize the same faces
// against its unit sphere and a local depth buffer before presenting that frame.
export function paintSwordPixels(frame, faces, [cx, cy], radius) {
  if (!faces.length) return;
  const { width, height, data } = frame;
  const depth = new Float32Array(width * height).fill(-Infinity);
  const edge = ([ax, ay], [bx, by], x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  for (const { points, surface, color, glow } of faces) {
    const [a, b, c] = points.map(([x, y, z]) => [cx + radius * x, cy - radius * y, z]);
    const area = edge(a, b, ...c);
    if (Math.abs(area) < 1e-8) continue;
    const left = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
    const right = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const top = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
    const bottom = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const u = edge(b, c, x, y) / area, v = edge(c, a, x, y) / area;
        const w = 1 - u - v;
        if (Math.min(u, v, w) < 0) continue;
        const z = u * a[2] + v * b[2] + w * c[2];
        const offset = y * width + x;
        const outside = ((x - cx) / radius) ** 2 + ((y - cy) / radius) ** 2;
        if (z <= depth[offset] || outside <= 1 && z <= Math.sqrt(1 - outside)) continue;
        depth[offset] = z;
        const brush = surface ? surface[0].map((value, axis) =>
          u * value + v * surface[1][axis] + w * surface[2][axis]) : null;
        const tone = brush && !glow ? 1 + Math.min(1, radius / 500) *
          (.15 * Math.sin(brush[0] * 212 + brush[1] * 95) * Math.cos(brush[1] * 84 + brush[2] * 92) +
            .10 * Math.sin(brush[0] * 49 + brush[1] * 22)) : 1;
        const rgba = offset * 4;
        data[rgba] = color[0] * tone;
        data[rgba + 1] = color[1] * tone;
        data[rgba + 2] = color[2] * tone;
        data[rgba + 3] = 255;
      }
    }
  }
}
