const longitudeSegments = 104;
const latitudeSegments = 62;
export const argusCrustRadius = .917;
export const argusSkybox = new URL('./argus-skybox.webp', import.meta.url).href;
const breachAxis = [.699, .711, .075];

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function unit(point) {
  const length = Math.hypot(...point);
  return point.map(value => value / length);
}

function breakAt([x, y, z]) {
  return dot([x, y, z], breachAxis) + .035 * Math.sin(17 * x + 8 * z) * Math.cos(21 * y - 6 * z);
}

function point(latitude, longitude) {
  const pitch = latitude / latitudeSegments * Math.PI - Math.PI / 2;
  const yaw = longitude / longitudeSegments * Math.PI * 2;
  const normal = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const [x, y, z] = normal;
  const ridge = Math.sin(x * 13 + z * 9) * Math.sin(y * 16 - z * 7) * .016;
  const grain = Math.sin(x * 33 + y * 21) * Math.cos(z * 28 - y * 11) * .008;
  const impact = Math.max(0, (breakAt(normal) - .695) / .14);
  const fracture = Math.min(1, impact) ** 2.25 * (.13 + grain * 3);
  return normal.map(value => value * (argusCrustRadius + ridge + grain - fracture));
}

function fragmentNoise(index) {
  const value = 12164.57 * Math.sin(index * 127.3);
  return value - Math.floor(value);
}

function addBreachDebris(vertices) {
  const tangent = [.713, -.701, 0];
  const bitangent = [.053, .054, -.997];
  for (let index = 0; index < 17; index++) {
    const theta = index * 2.399963;
    const spread = .14 + .39 * fragmentNoise(index + 1);
    const radial = .995 + .125 * fragmentNoise(index + 28);
    const direction = unit(breachAxis.map((value, axis) =>
      value + spread * (tangent[axis] * Math.cos(theta) + bitangent[axis] * Math.sin(theta))));
    const center = [direction[0] * radial, direction[1] * radial * .89, direction[2] * radial];
    const size = index < 3 ? .027 + .021 * fragmentNoise(index + 51) : .006 + .016 * fragmentNoise(index + 53);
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

function triangle(vertices, a, b, c, material = 3, center) {
  const [x, y, z] = b.map((value, axis) => value - a[axis]);
  const [u, v, w] = c.map((value, axis) => value - a[axis]);
  const normal = [y * w - z * v, z * u - x * w, x * v - y * u];
  const length = Math.hypot(...normal);
  if (length < 1e-7) return;
  const direction = dot(normal, center ? a.map((value, axis) => value - center[axis]) : a) > 0 ? 1 : -1;
  const outward = normal.map(value => direction * value / length);
  for (const position of [a, b, c]) {
    const normal = center ? outward : unit(position);
    vertices.push(...position, ...normal, 0, 0, 0, material);
  }
}

export function argusCrustMesh() {
  const vertices = [];
  for (let y = 0; y < latitudeSegments; y++) {
    for (let x = 0; x < longitudeSegments; x++) {
      const a = point(y, x);
      const b = point(y, x + 1);
      const c = point(y + 1, x + 1);
      const d = point(y + 1, x);
      if ([a, b, c].every(vertex => breakAt(unit(vertex)) < .835)) triangle(vertices, a, b, c);
      if ([a, c, d].every(vertex => breakAt(unit(vertex)) < .835)) triangle(vertices, a, c, d);
    }
  }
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
