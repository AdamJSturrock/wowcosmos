const longitudeSegments = 72;
const latitudeSegments = 42;
export const argusCrustRadius = .917;

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function point(latitude, longitude) {
  const pitch = latitude / latitudeSegments * Math.PI - Math.PI / 2;
  const yaw = longitude / longitudeSegments * Math.PI * 2;
  const normal = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const [x, y, z] = normal;
  const ridge = Math.sin(x * 13 + z * 9) * Math.sin(y * 16 - z * 7) * .016;
  const grain = Math.sin(x * 33 + y * 21) * Math.cos(z * 28 - y * 11) * .008;
  const impact = Math.max(0, (dot(normal, [-.32, .29, -.90]) - .65) / .30);
  const fracture = Math.min(1, impact) ** 1.8 * (.17 + grain * 3);
  return normal.map(value => value * (argusCrustRadius + ridge + grain - fracture));
}

function triangle(vertices, a, b, c) {
  const [x, y, z] = b.map((value, axis) => value - a[axis]);
  const [u, v, w] = c.map((value, axis) => value - a[axis]);
  const normal = [y * w - z * v, z * u - x * w, x * v - y * u];
  const length = Math.hypot(...normal);
  if (length < 1e-7) return;
  const direction = dot(normal, a) > 0 ? 1 : -1;
  const outward = normal.map(value => direction * value / length);
  for (const position of [a, b, c]) vertices.push(...position, ...outward, 0, 0, 0, 3);
}

export function argusCrustMesh() {
  const vertices = [];
  for (let y = 0; y < latitudeSegments; y++) {
    for (let x = 0; x < longitudeSegments; x++) {
      const a = point(y, x);
      const b = point(y, x + 1);
      const c = point(y + 1, x + 1);
      const d = point(y + 1, x);
      triangle(vertices, a, b, c);
      triangle(vertices, a, c, d);
    }
  }
  return vertices;
}

export const argusCrustShader = `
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
    return basalt + vec3(0.06, 0.23, 0.07) * rim + vec3(0.17, 0.39, 0.035) * (glow + crater * 0.32) +
      vec3(0.64, 0.89, 0.085) * (core + tendrils) * (0.31 + 0.52 * base + crater * 0.34);
  }
`;
