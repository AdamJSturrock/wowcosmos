const longitudeSegments = 104;
const latitudeSegments = 62;
export const argusCrustRadius = .917;
export const argusSkybox = new URL('./argus-skybox.webp', import.meta.url).href;
const breachAxis = unit([.699, .711, .075]);
const tangent = unit([.711, -.699, 0]);
const bitangent = cross(breachAxis, tangent);
const turn = Math.PI * 2;

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function unit(point) {
  const length = Math.hypot(...point);
  return point.map(value => value / length);
}

function cross([x, y, z], [u, v, w]) {
  return [y * w - z * v, z * u - x * w, x * v - y * u];
}

function breachAngle(bearing) {
  return .59 + .054 * Math.sin(3 * bearing - .31) + .039 * Math.sin(5 * bearing + .78) +
    .021 * Math.sin(8 * bearing - .5) + .012 * Math.sin(13 * bearing + .91);
}

function breachDirection(bearing, angle) {
  return breachAxis.map((value, axis) => value * Math.cos(angle) +
    (tangent[axis] * Math.cos(bearing) + bitangent[axis] * Math.sin(bearing)) * Math.sin(angle));
}

function crustRadius([x, y, z]) {
  const ridge = Math.sin(x * 13 + z * 9) * Math.sin(y * 16 - z * 7) * .016;
  const grain = Math.sin(x * 33 + y * 21) * Math.cos(z * 28 - y * 11) * .008;
  return argusCrustRadius + ridge + grain;
}

function shellRadius(direction, bearing, distance) {
  const shore = Math.max(0, 1 - distance / .255) ** 2;
  return crustRadius(direction) - shore * (.055 + .021 * Math.sin(6 * bearing + .8));
}

export function argusRadiusAt(direction) {
  const bearing = Math.atan2(dot(direction, bitangent), dot(direction, tangent));
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(direction, breachAxis))));
  const distance = angle - breachAngle(bearing);
  return distance >= 0 ? shellRadius(direction, bearing, distance) : null;
}

function fracturePoint(bearing, angle, lip, band) {
  const depth = band * (.235 + .031 * Math.sin(4 * bearing + 1.4) + .015 * Math.cos(11 * bearing));
  const shear = band * (.044 + .025 * Math.sin(3 * bearing - .9));
  const direction = breachDirection(bearing, angle + shear);
  return direction.map(value => value * (Math.hypot(...lip) - depth));
}

function fragmentNoise(index) {
  const value = 12164.57 * Math.sin(index * 127.3);
  return value - Math.floor(value);
}

function addBreachDebris(vertices) {
  for (let index = 0; index < 14; index++) {
    const theta = index * 2.399963;
    const spread = .14 + .39 * fragmentNoise(index + 1);
    const radial = .995 + .125 * fragmentNoise(index + 28);
    const direction = unit(breachAxis.map((value, axis) =>
      value + spread * (tangent[axis] * Math.cos(theta) + bitangent[axis] * Math.sin(theta))));
    const center = [direction[0] * radial, direction[1] * radial * .89, direction[2] * radial];
    const size = .006 + .018 * fragmentNoise(index + 53);
    const width = .66 + .77 * fragmentNoise(index + 144);
    const transform = (x, y, z) => center.map((value, axis) => value + size *
      (tangent[axis] * (x * Math.cos(theta) - y * Math.sin(theta)) +
       bitangent[axis] * (x * Math.sin(theta) + y * Math.cos(theta)) + direction[axis] * z));
    const edge = Array.from({ length: 5 }, (_, corner) => {
      const angle = corner * Math.PI * 2 / 5 + .51 * fragmentNoise(index * 7 + corner + 79);
      const radius = .56 + .64 * fragmentNoise(index * 5 + corner + 163);
      return [radius * Math.cos(angle) * width, .74 * radius * Math.sin(angle)];
    });
    const tops = edge.map(([x, y], corner) =>
      transform(x + .13, y - .10, .32 + .43 * fragmentNoise(index * 5 + corner + 294)));
    const bases = edge.map(([x, y], corner) =>
      transform(x * .84 - .16, y * .80 + .13, -.25 - .42 * fragmentNoise(index * 5 + corner + 425)));
    const rockFace = (a, b, c) => triangle(vertices, a, b, c, 4, center);
    for (let i = 0; i < edge.length; i++) {
      const j = (i + 1) % edge.length;
      rockFace(tops[i], bases[i], bases[j]);
      rockFace(tops[i], bases[j], tops[j]);
      if (i > 1) {
        rockFace(tops[0], tops[i - 1], tops[i]);
        rockFace(bases[0], bases[i], bases[i - 1]);
      }
    }
  }
}

function addBreachPlate(vertices, { bearing, angle, width, length, offset, turnBy, phase }) {
  const crown = breachDirection(bearing, angle);
  const span = unit(cross(breachAxis, crown));
  const climb = cross(crown, span);
  const sides = 48;
  const rings = 7;
  const thickness = Math.max(width, length) * .61;
  const center = crown.map((value, axis) => value * (argusCrustRadius - thickness * .40) + offset[axis]);
  const point = (around, fromCenter, depth) => {
    const rim = 1 + .12 * Math.sin(3 * around + phase) + .095 * Math.cos(5 * around - phase) +
      .035 * Math.sin(9 * around);
    const u = Math.cos(around) * width * rim * fromCenter;
    const v = Math.sin(around) * length * rim * fromCenter;
    const inset = 1 - depth * (.16 + .07 * Math.sin(3 * around + phase));
    const worn = depth * thickness * (1 + .14 * Math.cos(around * 4 + phase));
    const source = unit(crown.map((axis, i) => axis + span[i] * u + climb[i] * v));
    const surface = unit(crown.map((axis, i) => axis + inset *
      (span[i] * (u * Math.cos(turnBy) - v * Math.sin(turnBy)) +
       climb[i] * (u * Math.sin(turnBy) + v * Math.cos(turnBy)))));
    const radius = crustRadius(source) - worn;
    return { position: surface.map((value, axis) => radius * value + offset[axis]), source, surface };
  };
  const face = (a, b, c, cap) => triangle(vertices, a.position, b.position, c.position,
    cap ? 6 : 7, center, cap ? [a.surface, b.surface, c.surface] : null, [a.source, b.source, c.source]);
  const around = Array.from({ length: sides }, (_, index) => turn * index / sides);
  const top = Array.from({ length: rings + 1 }, (_, ring) => around.map(value => point(value, ring / rings, 0)));
  const walls = [top[rings], ...[.34, .67, 1].map(depth => around.map(value => point(value, 1, depth)))];
  const keel = point(0, 0, 1.16);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    for (let ring = 0; ring < rings; ring++) {
      face(top[ring][i], top[ring + 1][i], top[ring + 1][j], true);
      face(top[ring][i], top[ring + 1][j], top[ring][j], true);
    }
    for (let band = 0; band < walls.length - 1; band++) {
      face(walls[band][i], walls[band + 1][i], walls[band + 1][j], false);
      face(walls[band][i], walls[band + 1][j], walls[band][j], false);
    }
    face(walls.at(-1)[i], keel, walls.at(-1)[j], false);
  }
}

function triangle(vertices, a, b, c, material = 3, center, normals, source) {
  const normal = cross(b.map((value, axis) => value - a[axis]), c.map((value, axis) => value - a[axis]));
  const length = Math.hypot(...normal);
  if (length < 1e-7) return;
  const direction = dot(normal, center ? a.map((value, axis) => value - center[axis]) : a) > 0 ? 1 : -1;
  const outward = normal.map(value => direction * value / length);
  for (const [index, position] of [a, b, c].entries()) {
    const normal = normals?.[index] ?? (center ? outward : unit(position));
    vertices.push(...position, ...normal, ...(source?.[index] ?? [0, 0, 0]), material);
  }
}

export function argusCrustMesh() {
  const vertices = [];
  const bands = [0, .25, .59, 1];
  const bearings = Array.from({ length: longitudeSegments }, (_, index) => index * turn / longitudeSegments);
  const edges = bearings.map(breachAngle);
  const shell = Array.from({ length: latitudeSegments + 1 }, (_, row) => bearings.map((bearing, index) => {
    const edge = edges[index];
    const distance = (Math.PI - edge) * row / latitudeSegments;
    const direction = breachDirection(bearing, edge + distance);
    const radius = shellRadius(direction, bearing, distance);
    return direction.map(value => value * radius);
  }));
  const fracture = bands.map(band => bearings.map((bearing, i) => fracturePoint(bearing, edges[i], shell[0][i], band)));
  const rockCenter = breachAxis.map(value => -value * .28);
  for (let y = 0; y < latitudeSegments; y++) {
    for (let x = 0; x < longitudeSegments; x++) {
      const next = (x + 1) % longitudeSegments;
      triangle(vertices, shell[y][x], shell[y][next], shell[y + 1][next]);
      triangle(vertices, shell[y][x], shell[y + 1][next], shell[y + 1][x]);
    }
  }
  for (let band = 0; band < bands.length - 1; band++) {
    for (let i = 0; i < longitudeSegments; i++) {
      const j = (i + 1) % longitudeSegments;
      triangle(vertices, fracture[band][i], fracture[band + 1][i], fracture[band + 1][j], 5, rockCenter);
      triangle(vertices, fracture[band][i], fracture[band + 1][j], fracture[band][j], 5, rockCenter);
    }
  }
  addBreachPlate(vertices, { bearing: 3.23, angle: .29, width: .166, length: .135, offset: [.066, .088, .024], turnBy: .27, phase: 1.2 });
  addBreachPlate(vertices, { bearing: .24, angle: .33, width: .119, length: .091, offset: [.087, .058, .049], turnBy: -.34, phase: 2.6 });
  addBreachPlate(vertices, { bearing: 1.89, angle: .20, width: .079, length: .065, offset: [.071, .071, -.094], turnBy: .53, phase: 3.9 });
  addBreachDebris(vertices);
  return vertices;
}

export const argusCrustShader = `
  uniform sampler2D skin;
  uniform float hasSkin;
  float crustRandom(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }
  float crustNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 low = mix(vec2(crustRandom(i), crustRandom(i + vec3(0, 1, 0))),
      vec2(crustRandom(i + vec3(1, 0, 0)), crustRandom(i + vec3(1, 1, 0))), f.x);
    vec2 high = mix(vec2(crustRandom(i + vec3(0, 0, 1)), crustRandom(i + vec3(0, 1, 1))),
      vec2(crustRandom(i + vec3(1, 0, 1)), crustRandom(i + vec3(1, 1, 1))), f.x);
    return mix(mix(low.x, low.y, f.y), mix(high.x, high.y, f.y), f.z);
  }
  vec3 felRock(vec3 point, vec3 normal, float shade) {
    vec3 p = normalize(point);
    float base = crustNoise(p * 7.0);
    float rubble = crustNoise(p * 25.0);
    float grain = crustNoise(p * 76.0);
    float warp = crustNoise(p * 12.0 + base);
    float veins = abs(crustNoise(p * 8.0 + vec3(warp * 2.0, rubble * 0.7, base)) - 0.49);
    float sparks = abs(crustNoise(p * 31.0 + warp) - 0.43);
    float core = (1.0 - smoothstep(0.002, 0.017, veins)) *
      (0.10 + 0.90 * smoothstep(0.44, 0.69, rubble));
    float glow = (1.0 - smoothstep(0.01, 0.09, veins)) *
      (0.17 + 0.56 * smoothstep(0.36, 0.71, base));
    float tendrils = (1.0 - smoothstep(0.004, 0.022, sparks)) * glow * 0.44;
    float crater = pow(max(0.0, dot(p, vec3(-0.32, 0.29, -0.90))), 11.0);
    vec3 basalt = mix(vec3(0.055, 0.045, 0.084), vec3(0.27, 0.25, 0.29), base * 0.61 + rubble * 0.39);
    basalt *= (0.48 + 0.68 * shade) * (0.76 + 0.49 * grain);
    float rim = pow(1.0 - abs(normal.z), 3.2) * (0.19 + 0.25 * warp);
    return basalt + vec3(0.038, 0.17, 0.080) * rim + vec3(0.115, 0.31, 0.055) * (glow + crater * 0.32) +
      vec3(0.39, 0.62, 0.085) * (core + tendrils) * (0.31 + 0.52 * base + crater * 0.34);
  }
  vec3 argusRock(vec3 point, vec3 normal, float shade, float fragment) {
    if (hasSkin < .5) return felRock(point, normal, shade);
    vec3 p = normalize(point);
    // The supplied skybox shows an orthographic hemisphere. Unproject that disk
    // onto the 3D shell and blend the far side at the source limb.
    vec3 incident = vec3(.985 * p.x - .173 * p.z, p.y, .173 * p.x + .985 * p.z);
    vec2 skyUV = vec2(.500, .498) + incident.xy * vec2(-.456, -.454);
    vec3 authored = texture2D(skin, skyUV).rgb * (.79 + .24 * shade);
    float sourceCoverage = smoothstep(.04, .37, incident.z);
    vec3 rock = sourceCoverage > .996 ? authored : mix(felRock(point, normal, shade), authored, sourceCoverage);
    float edge = smoothstep(.686, .816, dot(p, vec3(.699, .711, .075)));
    rock += vec3(.39, .64, .09) * edge * (.13 + .32 * crustNoise(p * 33.0));
    float grain = crustNoise(point * 210.0);
    vec3 debris = mix(rock, vec3(.15, .13, .17), .38) * (.49 + .45 * shade + .25 * grain);
    return mix(rock, debris, fragment);
  }
`;
