import { expansionById } from './expansion-timeline.js';
import { chartPoint, localZoneChart } from './map-projection.js';
import { projectSphere } from './sphere.js';

const height = .235; // In globe radii. Exaggerated so the landmark reads from orbit.
const iron = [48, 50, 57];
const bevel = [110, 118, 127];
const brass = [146, 113, 70];
const darkBrass = [90, 65, 46];
const grip = [55, 42, 43];
const ember = [237, 94, 42];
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

// The whole blade has a point. The sphere occludes the part below the crater.
const blade = [
  [-.34, .002, .002], [-.13, .102, .027], [.19, .129, .035],
  [.38, .143, .043], [.51, .119, .040], [.57, .116, .037],
];
loft(blade.map(([y, w, d]) => [
  [w, y, 0], [w * .72, y, d * .78], [0, y, d], [-w * .72, y, d * .78],
  [-w, y, 0], [-w * .72, y, -d * .78], [0, y, -d], [w * .72, y, -d * .78],
]), side => side % 4 === 0 || side % 4 === 3 ? bevel : iron);
for (const side of [-1, 1]) {
  const seam = [[-.013, .06, .033], [.008, .19, .036], [-.012, .38, .044], [.012, .52, .041]];
  for (let i = 1; i < seam.length; i++) {
    const [x, y, z] = seam[i - 1], [nx, ny, nz] = seam[i];
    const a = [x - .007, y, side * z], b = [x + .007, y, side * z];
    const c = [nx - .007, ny, side * nz], d = [nx + .007, ny, side * nz];
    face(a, b, c, ember, true);
    face(c, b, d, ember, true);
  }
}

const cylinder = sections => sections.map(([y, w, d]) =>
  Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * w, y, Math.sin(i * Math.PI / 4) * d]));
loft(cylinder([[.51, .13, .061], [.57, .151, .083], [.64, .071, .056], [.66, .049, .036]]),
  (side, ring) => ring === 2 ? darkBrass : brass);
loft(cylinder([[.65, .045, .034], [.70, .039, .032], [.84, .034, .031], [.88, .046, .036], [.90, .043, .034]]),
  (side, ring) => ring === 1 || ring > 2 ? brass : grip);
for (const y of [.724, .768, .812]) {
  loft(cylinder([[y, .042, .035], [y + .015, .041, .035]]), () => darkBrass);
}
loft(cylinder([[.885, .041, .035], [.914, .061, .050], [.970, .053, .048], [1, .022, .024]]),
  (side, ring) => ring === 2 ? iron : brass);

// Twin swept quillons and inset metal rivets, with a slightly unequal sweep.
for (const side of [-1, 1]) {
  const bend = side === 1 ? .018 : -.016;
  const guard = [[.07, .559, .056, .063], [.167, .553, .045, .053],
    [.234, .583 + bend, .029, .042], [.279, .631 + bend, .014, .027], [.289, .669 + bend, .003, .009]];
  const rings = guard.map(([x, y, halfHeight, d]) => {
    const points = [[x * side, y - halfHeight, 0], [x * side, y, d],
      [x * side, y + halfHeight, 0], [x * side, y, -d]];
    return side > 0 ? points : points.reverse();
  });
  loft(rings, (faceIndex, ring) => ring === 1 ? darkBrass : brass);
}
for (const side of [-1, 1]) {
  face([-.023, .565, side * .083], [.023, .565, side * .083], [0, .617, side * .075], ember, true);
}

export function silithusSwordSite(catalog, expansion, zone) {
  if (catalog.id !== 'retail' || expansion.year < expansionById.get('legion').year ||
    zone === 'silithus-before-the-wound') return undefined;
  const kalimdor = catalog.regionById.get('kalimdor');
  const silithus = catalog.zoneById.get('silithus');
  if (kalimdor && silithus) return chartPoint(localZoneChart(kalimdor, silithus), .509, .464);
}

export function projectSilithusSword(site, view, sun) {
  if (!site) return [];
  const [x, y] = site;
  const radial = projectSphere(x, y, view);
  // Beyond this depth the tallest part is still hidden behind the globe.
  if (radial[2] < -.72) return [];
  const east = unit(subtract(projectSphere(x + .05, y, view), radial));
  const north = unit(cross(radial, east));
  const up = unit(radial.map((value, i) => value + .38 * north[i] + .14 * east[i]));
  const across = unit(cross(north, up));
  const side = cross(across, up);
  const right = across.map((value, i) => value * .78 + side[i] * .626);
  const forward = cross(right, up);
  const light = unit(sun);
  const poses = new Map();
  function place(point) {
    if (!poses.has(point)) {
      const [across, above, depth] = point;
      poses.set(point, radial.map((value, i) =>
        value + height * (across * right[i] + above * up[i] + depth * forward[i])));
    }
    return poses.get(point);
  }
  return triangles.map(({ points, normal, color, glow }) => {
    const orientation = right.map((value, i) => value * normal[0] + up[i] * normal[1] + forward[i] * normal[2]);
    const shade = glow ? 1 : .49 + .51 * Math.max(0, dot(orientation, light));
    return { points: points.map(place), color: color.map(value => value * shade) };
  });
}

export function createSwordPass(gl, compile) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, `
    attribute vec3 position;
    attribute vec3 color;
    uniform vec2 screenOrigin;
    uniform vec2 screenScale;
    varying highp vec3 point;
    varying mediump vec3 pigment;
    void main() {
      point = position;
      pigment = color;
      gl_Position = vec4(screenOrigin + position.xy * screenScale, -position.z * .65, 1.0);
    }
  `));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec3 point;
    varying mediump vec3 pigment;
    void main() {
      float outside = dot(point.xy, point.xy);
      if (outside <= 1.0 && point.z <= sqrt(1.0 - outside)) discard;
      gl_FragColor = vec4(pigment, 1.0);
    }
  `));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Silithus landmark shader could not link');
  const buffer = gl.createBuffer();
  const position = gl.getAttribLocation(program, 'position');
  const color = gl.getAttribLocation(program, 'color');
  const origin = gl.getUniformLocation(program, 'screenOrigin');
  const scale = gl.getUniformLocation(program, 'screenScale');
  const vertices = new Float32Array(triangles.length * 18);
  return (faces, [cx, cy], radius, width, height) => {
    let index = 0;
    for (const face of faces) {
      for (const point of face.points) {
        vertices.set(point, index);
        vertices.set(face.color.map(channel => channel / 255), index + 3);
        index += 6;
      }
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(color);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 24, 12);
    gl.uniform2f(origin, 2 * cx / width - 1, 1 - 2 * cy / height);
    gl.uniform2f(scale, 2 * radius / width, 2 * radius / height);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, index / 6);
    gl.disable(gl.DEPTH_TEST);
    gl.disableVertexAttribArray(position);
    gl.disableVertexAttribArray(color);
  };
}

// The software globe already draws into ImageData. Rasterize the same faces
// against its unit sphere and a local depth buffer before presenting that frame.
export function paintSwordPixels(frame, faces, [cx, cy], radius) {
  if (!faces.length) return;
  const { width, height, data } = frame;
  const depth = new Float32Array(width * height).fill(-Infinity);
  const edge = ([ax, ay], [bx, by], x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  for (const { points, color } of faces) {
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
        data.set(color, offset * 4);
        data[offset * 4 + 3] = 255;
      }
    }
  }
}
