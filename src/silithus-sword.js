import { expansionById } from './expansion-timeline.js';
import { chartPoint, localZoneChart } from './map-projection.js';
import { projectSphere } from './sphere.js';

export const SWORD_SHOWCASE_ID = 'sword-of-sargeras';

const swordHeight = .242; // In globe radii. Exaggerated so Gorribal reads dramatically from orbit.

// Authentic Gorribal palette: volcanic obsidian-iron, crimson-tempered bevels,
// burnished titan-gold trim, and blazing molten Azerite/fel magma veins.
const obsidian = [30, 27, 36];
const darkSteel = [58, 52, 66];
const crimsonEdge = [142, 68, 58];
const burnishedBronze = [158, 114, 62];
const titanGold = [220, 176, 98];
const darkBronze = [68, 48, 38];
const gripLeather = [42, 24, 29];
const craterAsh = [48, 30, 27];
const deepCrimson = [164, 28, 18];
const emberGlow = [248, 88, 24];
const moltenCore = [255, 188, 72];

const triangles = [];

const subtract = (a, b) => a.map((value, index) => value - b[index]);
const cross = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
const unit = vector => {
  const length = Math.hypot(...vector) || 1;
  return vector.map(value => value / length);
};

function face(a, b, c, color, glow = false) {
  const normal = cross(subtract(b, a), subtract(c, a));
  if (Math.hypot(...normal) > 1e-8) triangles.push({ points: [a, b, c], normal: unit(normal), color, glow });
}

// Stack cross-sections with capped ends. Ring points wind around the shaft.
function loft(rings, colors, glowFn = null) {
  for (let ring = 1; ring < rings.length; ring++) {
    const previous = rings[ring - 1];
    const current = rings[ring];
    for (let side = 0; side < current.length; side++) {
      const next = (side + 1) % current.length;
      const color = colors(side, ring);
      const glow = glowFn ? glowFn(side, ring) : false;
      face(previous[side], current[side], current[next], color, glow);
      face(previous[side], current[next], previous[next], color, glow);
    }
  }
  for (let side = 1; side < rings[0].length - 1; side++) {
    const bottom = rings[0], top = rings.at(-1);
    const glowBottom = glowFn ? glowFn(side, 1) : false;
    const glowTop = glowFn ? glowFn(side, rings.length - 1) : false;
    face(bottom[0], bottom[side], bottom[side + 1], colors(side, 1), glowBottom);
    face(top[0], top[side + 1], top[side], colors(side, rings.length - 1), glowTop);
  }
}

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

const cylinder = sections => sections.map(([y, w, d]) =>
  Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6) * w, y, Math.sin(i * Math.PI / 6) * d]));

// 1. Jagged demonic greatsword blade rising from the buried point in Silithus
//    with iconic Gorribal serration barbs and broad ricasso shoulders.
const blade = [
  [-.35, .002, .001],
  [-.16, .068, .022],
  [-.01, .088, .029],
  [.08,  .095, .032],
  [.15,  .114, .035], // lower demonic barb flare
  [.195, .092, .034], // serrated notch
  [.27,  .108, .038],
  [.345, .130, .042], // mid demonic barb flare
  [.39,  .104, .040], // upper serrated notch
  [.475, .138, .046], // broad ricasso shoulder
  [.545, .118, .046], // seat into crossguard collar
];
loft(blade.map(([y, w, d]) => [
  [w, y, 0], [w * .88, y, d * .44], [w * .66, y, d * .72], [w * .22, y, d * .96],
  [0, y, d], [-w * .22, y, d * .96], [-w * .66, y, d * .72], [-w * .88, y, d * .44],
  [-w, y, 0], [-w * .88, y, -d * .44], [-w * .66, y, -d * .72], [-w * .22, y, -d * .96],
  [0, y, -d], [w * .22, y, -d * .96], [w * .66, y, -d * .72], [w * .88, y, -d * .44],
]), (side, ring) => {
  const m = side % 8;
  if (m === 0 || m === 7) return ring === 4 || ring === 7 || ring === 9 ? titanGold : crimsonEdge;
  if (m === 1 || m === 6) return crimsonEdge;
  if (m === 3 || m === 4) return darkSteel;
  return obsidian;
});

// 2. Tapered central blood-groove fuller with blazing molten Azerite/fel rune spine
//    and branching fissure veins along both faces of the blade.
const fuller = [
  [0, .045, .030, .005],
  [0, .145, .036, .012],
  [-.004, .24, .039, .014],
  [.004, .34, .043, .017],
  [0, .43, .046, .022],
  [0, .52, .048, .025],
];
inlay(fuller, darkBronze, false);
inlay(fuller.map(([x, y, z, w]) => [x, y, z + .0012, w * .62]), deepCrimson, true);
inlay(fuller.map(([x, y, z, w]) => [x, y, z + .0022, w * .34]), emberGlow, true);
inlay(fuller.slice(1).map(([x, y, z, w]) => [x, y, z + .0030, w * .15]), moltenCore, true);

// Diagonal molten demonic rune fissures branching toward the serrated barbs.
const runeBranches = [
  [[.008, .12, .036, .004], [.058, .155, .029, .0025]],
  [[.008, .28, .041, .0045], [.072, .335, .032, .003]],
  [[.010, .41, .045, .005], [.082, .465, .035, .003]],
];
for (const side of [-1, 1]) {
  for (const branch of runeBranches) {
    inlay(branch.map(([x, y, z, w]) => [x * side, y, z + .002, w]), emberGlow, true);
    inlay(branch.map(([x, y, z, w]) => [x * side, y, z + .0028, w * .45]), moltenCore, true);
  }
}

// 3. Sculpted crossguard collar, ribbed demonic grip, and horned twin-crescent pommel.
loft(cylinder([
  [.50, .112, .054], [.545, .144, .074], [.582, .142, .079],
  [.618, .094, .066], [.648, .056, .040], [.668, .042, .034],
]), (_side, ring) => ring === 1 || ring === 4 ? titanGold : ring === 3 ? darkBronze : burnishedBronze);

loft(cylinder([
  [.654, .041, .033], [.686, .038, .031],
  [.732, .031, .027], [.806, .028, .023], [.852, .034, .027], [.886, .038, .031],
]), (_side, ring) => ring === 1 || ring > 4 ? burnishedBronze : gripLeather);

for (const y of [.710, .748, .786, .824]) {
  loft(cylinder([
    [y, .033, .028], [y + .009, .042, .033], [y + .016, .033, .027],
  ]), (_side, ring) => ring === 1 ? titanGold : darkBronze);
}

// Central armored pommel orb
loft(cylinder([
  [.878, .038, .031], [.912, .052, .039], [.952, .058, .044],
  [.982, .042, .038], [1.004, .020, .022],
]), (_side, ring) => ring === 2 ? obsidian : ring === 3 ? titanGold : burnishedBronze);

// Horned twin-crescent pommel prongs cradling a blazing molten crown core
for (const side of [-1, 1]) {
  const horn = [
    [.036, .936, .020, .022],
    [.064, .958, .018, .020],
    [.084, .992, .014, .016],
    [.088, 1.028, .008, .010],
    [.074, 1.052, .002, .003],
  ];
  const rings = horn.map(([x, y, h, d]) => {
    const pts = [
      [x * side, y - h, 0], [x * side, y, d],
      [x * side, y + h, 0], [x * side, y, -d],
    ];
    return side > 0 ? pts : pts.reverse();
  });
  loft(rings, (idx, ring) => ring > 2 || idx === 0 ? titanGold : burnishedBronze);
}

// Glowing molten crown crystal nestled inside the horned pommel
loft(cylinder([
  [.968, .008, .008], [.995, .024, .022], [1.026, .006, .006],
]), (_side, ring) => ring === 1 ? moltenCore : emberGlow, () => true);

// 4. Twin sweeping demonic crossguard wings + downward fang spurs.
for (const side of [-1, 1]) {
  const bend = side === 1 ? .024 : -.015;
  const guard = [
    [.058, .568, .050, .064],
    [.108, .550, .047, .060],
    [.158, .534, .045, .053],
    [.202, .544, .043, .049],
    [.248, .576 + bend, .038, .042],
    [.288, .626 + bend, .029, .034],
    [.318, .678 + bend, .019, .024],
    [.336, .722 + bend, .009, .014],
    [.330, .752 + bend, .002, .004],
  ];
  const rings = guard.map(([x, y, h, d]) => {
    const points = [
      [x * side, y - h, 0], [x * side, y - h * .78, d * .76],
      [x * side, y - h * .46, d], [x * side, y + h * .52, d],
      [x * side, y + h * .78, d * .74], [x * side, y + h, 0],
      [x * side, y + h * .78, -d * .74], [x * side, y + h * .52, -d],
      [x * side, y - h * .46, -d], [x * side, y - h * .78, -d * .76],
    ];
    return side > 0 ? points : points.reverse();
  });
  loft(rings, (index, ring) => ring > 6 || [0, 1, 4, 5, 6, 9].includes(index) ? titanGold :
    [2, 7].includes(index) ? obsidian : burnishedBronze);

  // Molten furnace vents glowing along both faces of each sweeping wing
  for (const facing of [-1, 1]) {
    const a = [side * .126, .544, facing * .058], b = [side * .198, .542, facing * .052];
    const c = [side * .282, .626 + bend, facing * .036], d = [side * .240, .574 + bend, facing * .045];
    face(a, b, d, emberGlow, true);
    face(d, b, c, moltenCore, true);
  }

  // Downward blade-catching fang spurs framing the ricasso shoulders
  const spur = [
    [.132, .534, .020, .026],
    [.166, .498, .015, .019],
    [.188, .462, .009, .012],
    [.194, .432, .002, .004],
  ];
  const spurRings = spur.map(([x, y, h, d]) => {
    const pts = [
      [x * side, y - h, 0], [x * side, y, d],
      [x * side, y + h, 0], [x * side, y, -d],
    ];
    return side > 0 ? pts : pts.reverse();
  });
  loft(spurRings, (idx, ring) => ring > 1 || idx === 0 ? titanGold : darkBronze);
}

// 5. Blazing central heart-crystal lozenge set into both faces of the hilt
for (const side of [-1, 1]) {
  const frame = [
    [0, .540, side * .076], [.046, .578, side * .080],
    [0, .628, side * .072], [-.046, .578, side * .080],
  ];
  const inset = frame.map(([x, y, z]) => [x * .68, .582 + (y - .582) * .68, z + side * .004]);
  const core = [0, .586, side * .094];
  for (let i = 0; i < frame.length; i++) {
    const next = (i + 1) % frame.length;
    face(frame[i], frame[next], inset[i], titanGold);
    face(inset[i], frame[next], inset[next], burnishedBronze);
    face(inset[i], inset[next], core, i === 0 || i === 3 ? moltenCore : emberGlow, true);
  }
}

// 6. Silithus impact crater collar & pulsing molten Wound fissures hugging y ≈ 0
const craterSegs = 12;
for (let i = 0; i < craterSegs; i++) {
  const a0 = (i / craterSegs) * Math.PI * 2;
  const a1 = ((i + 1) / craterSegs) * Math.PI * 2;
  const mid = (a0 + a1) * .5;
  const rIn = .102;
  const rMid = .148 + (i % 2 === 0 ? .018 : -.006);
  const rOut = .212 + (i % 3 === 0 ? .020 : 0);
  const peakY = .028 + (i % 2 === 0 ? .010 : 0);

  const pIn0 = [Math.cos(a0) * rIn, .012, Math.sin(a0) * rIn];
  const pIn1 = [Math.cos(a1) * rIn, .012, Math.sin(a1) * rIn];
  const pMid0 = [Math.cos(a0) * rMid, peakY, Math.sin(a0) * rMid];
  const pMid1 = [Math.cos(a1) * rMid, peakY * .85, Math.sin(a1) * rMid];
  const pOut0 = [Math.cos(a0) * rOut, -.004, Math.sin(a0) * rOut];
  const pOut1 = [Math.cos(a1) * rOut, -.004, Math.sin(a1) * rOut];

  // Glowing inner magma ring hugging the blade entry wound
  const glowCol = i % 2 === 0 ? emberGlow : deepCrimson;
  face(pIn0, pMid0, pIn1, glowCol, true);
  face(pIn1, pMid0, pMid1, i % 3 === 0 ? moltenCore : emberGlow, true);
  // Scorched upturned obsidian crater outer slope
  face(pMid0, pOut0, pMid1, craterAsh, false);
  face(pMid1, pOut0, pOut1, obsidian, false);
  // Radial glowing magma crack every other segment
  if (i % 2 === 0) {
    const f0 = [Math.cos(mid - .06) * rIn, .015, Math.sin(mid - .06) * rIn];
    const f1 = [Math.cos(mid + .06) * rIn, .015, Math.sin(mid + .06) * rIn];
    const fTip = [Math.cos(mid) * (rOut * .95), .010, Math.sin(mid) * (rOut * .95)];
    face(f0, fTip, f1, moltenCore, true);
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

function swordFrame(site, view) {
  const [x, y] = site;
  const radial = projectSphere(x, y, view);
  if (radial[2] < -.72) return null;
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
  return { radial, right, up, forward };
}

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
  const pad = radius * .34;
  return sx + pad >= 0 && sx - pad <= width && sy + pad >= 0 && sy - pad <= height;
}

/**
 * Project key 3D anchor points of Gorribal (base crater, crossguard hilt, wings, pommel)
 * into 2D viewport pixel coordinates so the interactive SVG overlay wraps the actual blade.
 */
export function projectSwordAnchor(site, view, [cx, cy], radius, width, height) {
  if (!site || !swordVisible(site, view, [cx, cy], radius, width, height)) return null;
  const frame = swordFrame(site, view);
  if (!frame) return null;
  const { radial: [rx, ry, rz], right: [r0, r1, r2], up: [u0, u1, u2], forward: [f0, f1, f2] } = frame;
  const toScreen = ([a, b, d]) => {
    const px = rx + swordHeight * (a * r0 + b * u0 + d * f0);
    const py = ry + swordHeight * (a * r1 + b * u1 + d * f1);
    const pz = rz + swordHeight * (a * r2 + b * u2 + d * f2);
    return [cx + px * radius, cy - py * radius, pz];
  };
  const base = toScreen([0, .02, 0]);
  const mid = toScreen([0, .44, 0]);
  const hilt = toScreen([0, .58, 0]);
  const pommel = toScreen([0, 1.03, 0]);
  const leftWing = toScreen([-.32, .68, 0]);
  const rightWing = toScreen([.32, .68, 0]);
  const visible = base[2] > -.15 || pommel[2] > 0;
  if (!visible) return null;
  const onScreen = [base, hilt, pommel].some(([sx, sy]) =>
    sx >= -40 && sx <= width + 40 && sy >= -40 && sy <= height + 40);
  if (!onScreen) return null;
  return {
    visible: true,
    depth: rz,
    base,
    mid,
    hilt,
    pommel,
    leftWing,
    rightWing,
    lengthPx: Math.hypot(pommel[0] - base[0], pommel[1] - base[1]),
  };
}

export function projectSilithusSword(site, view, sun) {
  if (!site) return [];
  const frame = swordFrame(site, view);
  if (!frame) return [];
  const { radial, right, up, forward } = frame;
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
      rx + swordHeight * (a * r0 + b * u0 + d * f0),
      ry + swordHeight * (a * r1 + b * u1 + d * f1),
      rz + swordHeight * (a * r2 + b * u2 + d * f2),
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
    let shaded;
    if (glow) {
      shaded = [color[0], color[1], color[2]];
    } else {
      const sunDot = ox * lx + oy * ly + oz * lz;
      const diffuse = Math.max(0, sunDot);
      const woundBounce = Math.max(0, -sunDot) * .18;
      const spec = Math.max(0, ox * hx + oy * hy + oz * hz) ** 20;
      const rim = (1 - Math.min(1, Math.abs(oz))) ** 2.4;
      const shade = .40 + .64 * diffuse;
      shaded = [
        Math.min(255, color[0] * shade + 104 * spec + 74 * rim + 42 * woundBounce),
        Math.min(255, color[1] * shade + 88 * spec + 52 * rim + 18 * woundBounce),
        Math.min(255, color[2] * shade + 66 * spec + 44 * rim + 8 * woundBounce),
      ];
    }
    out[i] = {
      points: [placed[indices[0]], placed[indices[1]], placed[indices[2]]],
      surface: points,
      glow,
      color: shaded,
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
      float patina = metalNoise(p * vec3(42.0, 32.0, 46.0));
      float grain = metalNoise(p * vec3(240.0, 196.0, 224.0));
      float damascus = sin(p.x * 290.0 + p.y * 58.0 + patina * 11.0);
      float variation = (patina - .5) * .48 + (grain - .5) * .20 + damascus * .09;
      // Subtle molten underglow warming the lower blade near the Silithus crater
      float baseHeat = (1.0 - smoothstep(.0, .38, p.y)) * .22;
      vec3 metal = pigment.rgb * (1.0 + variation * textureStrength) + vec3(.95, .28, .06) * baseHeat;
      // Incandescent molten Azerite/fel magma veins
      float hotCore = smoothstep(.32, .85, patina * .65 + grain * .35);
      vec3 fire = mix(pigment.rgb * (.88 + .28 * patina), vec3(1.0, .86, .42), hotCore * .42);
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
    gl.uniform1f(detail, Math.min(1, radius / 650));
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
        data[rgba] = Math.min(255, color[0] * tone);
        data[rgba + 1] = Math.min(255, color[1] * tone);
        data[rgba + 2] = Math.min(255, color[2] * tone);
        data[rgba + 3] = 255;
      }
    }
  }
}
