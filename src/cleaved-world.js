import { randomFrom } from './geometry.js';
import { valueNoise3D } from './moon-surface.js';

const tau = Math.PI * 2;
const stride = 10;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const unit = ([x, y, z]) => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const minus = ([a, b, c], [x, y, z]) => [a - x, b - y, c - z];
const turn = ([x, y, z], sine, cosine) => [x * cosine + z * sine, y, z * cosine - x * sine];
const rockNoise = ([x, y, z], frequency, seed) => valueNoise3D(x, y, z, frequency, seed);
const light = unit([-.55, .64, .68]);

function smooth(a, b, value) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function craterField(random) {
  const craters = Array.from({ length: 95 }, () => {
    const x = random() * 2 - 1;
    const angle = random() * tau;
    const ring = Math.sqrt(1 - x * x);
    return [x, ring * Math.cos(angle), ring * Math.sin(angle), .021 + random() ** 3 * .17];
  });
  craters.push([-.58, .38, .72, .18], [-.82, -.31, .48, .13], [.50, -.40, .77, .145],
    [-.42, -.22, .88, .081], [.68, .38, .62, .118], [.84, .06, -.54, .17]);
  return ([x, y, z]) => {
    let height = 0;
    for (const [cx, cy, cz, radius] of craters) {
      const distance = (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2;
      if (distance > radius * radius * 1.55) continue;
      const d = Math.sqrt(distance) / radius;
      height += radius * (.23 * (1 - smooth(0, .25, Math.abs(d - .83))) -
        .44 * (1 - smooth(.27, .88, d)));
    }
    return height;
  };
}

function fracture(side, angle) {
  const y = Math.cos(angle), z = Math.sin(angle);
  const rough = rockNoise([side * .13, y, z], 7.5, 221);
  const shelves = rockNoise([side * .16, y, z], 3, 447);
  return .016 + .33 * (shelves - .5) + .22 * (rough - .5) +
    .056 * Math.sin(angle * 5 + side * 1.5) + .033 * Math.sin(angle * 17 - side);
}

function makeModel(segments, bands) {
  const vertices = [];
  const indices = [];
  const random = randomFrom('cleaved-world');
  const craters = craterField(random);
  const rootRoll = -.735;
  const rollCos = Math.cos(rootRoll), rollSin = Math.sin(rootRoll);
  const roll = ([x, y, z]) => [x * rollCos - y * rollSin, x * rollSin + y * rollCos, z];
  const addPatch = (pointAt, place, sideSteps, ringSteps, reversed) => {
    const start = vertices.length / stride;
    for (let row = 0; row <= sideSteps; row++) {
      for (let column = 0; column <= ringSteps; column++) {
        const u = row / sideSteps;
        const angle = column % ringSteps / ringSteps * tau;
        const { point, interior } = pointAt(u, angle);
        const [position, normal] = place(point, unit(cross(
          minus(pointAt(Math.min(.9999, u + .002), angle).point, pointAt(Math.max(.0001, u - .002), angle).point),
          minus(pointAt(clamp(u, .0001, .9999), angle + .007).point, pointAt(clamp(u, .0001, .9999), angle - .007).point),
        ).map(value => value * (reversed ? -1 : 1))));
        vertices.push(...position, ...normal, ...point, interior);
      }
    }
    const width = ringSteps + 1;
    for (let row = 0; row < sideSteps; row++) {
      for (let column = 0; column < ringSteps; column++) {
        const a = start + row * width + column;
        const b = a + 1;
        const c = a + width;
        const d = c + 1;
        indices.push(...(reversed ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
      }
    }
  };

  for (const side of [-1, 1]) {
    const angle = side * .248 - .024;
    const openSin = Math.sin(angle), openCos = Math.cos(angle);
    const hinge = side * .64;
    const place = ([x, y, z], normal) => {
      const shifted = turn([x - hinge, y, z], openSin, openCos);
      shifted[0] += hinge + side * .349;
      shifted[1] += side * .025;
      shifted[2] += side * .033;
      return [roll(shifted), roll(turn(normal, openSin, openCos))];
    };

    const crust = (u, a) => {
      const slope = Math.asin(fracture(side, a)) * (1 - u) + Math.PI / 2 * u;
      const radius = Math.cos(slope);
      const direction = [side * Math.sin(slope), radius * Math.cos(a), radius * Math.sin(a)];
      const rough = rockNoise(direction, 24, 87) - .5;
      const plates = rockNoise(direction, 6.3, 195) - .5;
      const broad = rockNoise(direction, 3.4, 487) - .5;
      const surface = 1 + .065 * broad + .088 * plates + .031 * rough + craters(direction);
      return { point: direction.map(value => value * surface), interior: 0 };
    };
    const inner = (u, a) => {
      const [rimX, rimY, rimZ] = crust(0, a).point;
      const y = rimY * u, z = rimZ * u;
      const anchor = [side * .2, y, z];
      const rock = rockNoise(anchor, 8, 122);
      const large = rockNoise(anchor, 3.7, 558);
      const shale = rockNoise(anchor, 20, 336);
      const bowl = (1 - u * u) * .31;
      const gullies = (.24 * (large - .33) + .15 * (rock - .56) +
        .053 * (shale - .5)) * smooth(0, .24, 1 - u);
      const layering = .019 * Math.sin((1 - u) * 49 + large * 11 + rock * 5) * smooth(0, .12, 1 - u);
      // The perimeter joins the crust exactly. Deeper rings form an irregular recessed cut face.
      const x = rimX * u ** 3 + side * (bowl + gullies + layering);
      return { point: [x, y, z], interior: .18 + .82 * smooth(.985, .82, u) };
    };
    addPatch(crust, place, bands, segments, side > 0);
    addPatch(inner, place, bands, segments, side > 0);
  }

  for (let index = 0; index < 27; index++) {
    const y = (random() - .5) * 2.13;
    const x = (random() - .5) * (.32 + Math.abs(y) * .23);
    const z = (random() - .5) * 1.62;
    const size = .012 + random() ** 2.6 * .083;
    const skew = random() * .9 + .6;
    const tilt = (random() - .5) * 2.6;
    const place = (point, normal) => {
      const [px, py, pz] = turn(point, Math.sin(tilt), Math.cos(tilt));
      return [roll([x + px * size, y + py * size, z + pz * size]),
        roll(turn(normal, Math.sin(tilt), Math.cos(tilt)))];
    };
    const pointAt = (u, a) => {
      const t = (u - .5) * Math.PI;
      const direction = [Math.sin(t), Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a)];
      const radius = .74 + .55 * rockNoise(direction, 2.2, 71 + index);
      const point = [direction[0] * radius, direction[1] * radius * skew, direction[2] * radius * .77];
      return { point, interior: .5 * smooth(-.14, -.80, point[2]) };
    };
    addPatch(pointAt, place, 7, 10, true);
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

const vert = `
  attribute vec3 position, normal, local;
  attribute float interior;
  uniform vec2 yaw, pitch;
  uniform float scale;
  varying vec3 vNormal, vLocal;
  varying float vInterior;
  vec3 spin(vec3 p) {
    p = vec3(p.x * yaw.x - p.z * yaw.y, p.y, p.z * yaw.x + p.x * yaw.y);
    return vec3(p.x, p.y * pitch.x - p.z * pitch.y, p.z * pitch.x + p.y * pitch.y);
  }
  void main() {
    vec3 p = spin(position);
    gl_Position = vec4(p.xy * scale, -p.z * .62, 1.0);
    vNormal = spin(normal);
    vLocal = local;
    vInterior = interior;
  }
`;

const frag = `
  precision highp float;
  uniform vec3 light;
  uniform sampler2D crustTex;
  uniform sampler2D coreTex;
  uniform float hasTextures;
  varying vec3 vNormal, vLocal;
  varying float vInterior;
  float hash(vec3 p) {
    p = fract(p * .3183099 + vec3(.71, .37, .11)) * 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float rock(vec3 p) {
    return noise(p * 25.0) * .50 + noise(p * 66.0) * .31 + noise(p * 153.0) * .19;
  }
  vec3 triplanar(sampler2D tex, vec3 p, vec3 dir, float freq) {
    vec3 w = pow(abs(dir), vec3(4.0));
    w /= max(w.x + w.y + w.z, 0.0001);
    return texture2D(tex, p.yz * freq + 0.5).rgb * w.x
         + texture2D(tex, p.xz * freq + 0.5).rgb * w.y
         + texture2D(tex, p.xy * freq + 0.5).rgb * w.z;
  }
  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }
  void main() {
    vec3 p = vLocal;
    vec3 dir = normalize(p + vec3(0.0001));
    float grit = rock(p);
    vec3 micro = vec3(rock(p + vec3(.012,0,0)), rock(p + vec3(0,.012,0)), rock(p + vec3(0,0,.012))) - grit;
    vec3 n = normalize(vNormal + micro * .22);
    float diffuse = max(dot(n, light), 0.0);
    float rim = pow(1.0 - max(n.z, 0.0), 2.4);

    if (hasTextures > 0.5) {
      float freq = 0.62;
      vec3 crustAlbedo = triplanar(crustTex, p, dir, freq);
      float c0 = luma(crustAlbedo);
      float cx = luma(triplanar(crustTex, p + vec3(0.015, 0.0, 0.0), dir, freq));
      float cy = luma(triplanar(crustTex, p + vec3(0.0, 0.015, 0.0), dir, freq));
      float cz = luma(triplanar(crustTex, p + vec3(0.0, 0.0, 0.015), dir, freq));
      vec3 texBump = vec3(cx - c0, cy - c0, cz - c0);
      vec3 nStone = normalize(n + texBump * 1.35);
      float stoneDiff = max(dot(nStone, light), 0.0);

      vec3 stone = crustAlbedo * (0.46 + stoneDiff * 1.18);
      stone += vec3(0.14, 0.13, 0.17) * rim * (0.35 + stoneDiff * 0.55);

      // Subtle purple Void glow leaking through deep cracks near the cleaved seam
      float crack = 1.0 - smoothstep(0.09, 0.24, c0);
      float nearSeam = 1.0 - smoothstep(0.03, 0.34, abs(p.x));
      stone += vec3(0.44, 0.14, 0.68) * crack * nearSeam * 0.85;

      // Void-corrupted planetary core mapped across the cleaved interior face
      float sideSign = p.x < 0.0 ? -1.0 : 1.0;
      vec2 coreUv = clamp(vec2(p.y * sideSign, p.z) * 0.44 + 0.5, 0.002, 0.998);
      vec3 coreAlbedo = texture2D(coreTex, coreUv).rgb;
      float coreGlow = smoothstep(0.30, 0.82, max(coreAlbedo.r, coreAlbedo.b) * 0.8 + coreAlbedo.r * 0.25);
      vec3 coreLit = coreAlbedo * (0.44 + diffuse * 0.84);
      vec3 core = mix(coreLit, coreAlbedo * 1.16 + vec3(0.08, 0.02, 0.14), coreGlow * 0.72);

      vec3 color = mix(stone, core, smoothstep(0.06, 0.74, vInterior));
      gl_FragColor = vec4(color, 1.0);
      return;
    }

    float wide = noise(p * 5.3 + 8.0);
    float ripple = noise(p * 12.5);
    float chips = noise(p * 240.0);
    float rough = smoothstep(.21, .76, wide * .37 + ripple * .18 + grit * .31 + chips * .14);
    vec3 stone = mix(vec3(.21,.203,.22), vec3(.62,.592,.565), rough);
    stone *= .42 + diffuse * .77;
    float fault = abs(noise(p * 8.3 + vec3(ripple * .7, grit * .16, ripple * .8)) - .485);
    float breakLine = (1.0 - smoothstep(.012, .030, fault)) * smoothstep(.41,.66, wide);
    stone *= 1.0 - breakLine * (.37 + .28 * ripple);
    float leaked = (1.0 - smoothstep(.025,.145,abs(p.x))) * breakLine * ripple;
    stone += vec3(.35,.13,.50) * leaked;
    float curved = abs(p.x) * 30.0 + length(p.yz) * 17.0 - wide * 6.5 + ripple * 1.4;
    float strata = .50 + .50 * sin(curved);
    float laminae = .50 + .50 * sin(curved * 3.6 + grit * 1.8);
    float threads = pow(.50 + .50 * sin(curved * 1.7 + grit), 12.0);
    float lightPocket = smoothstep(.27, .76, wide * .75 + ripple * .25);
    float purple = clamp(.10 + .31 * lightPocket + .27 * strata + .12 * laminae + grit * .29, 0.0, 1.0);
    vec3 core = mix(vec3(.057,.027,.086), vec3(.49,.286,.551), purple);
    core *= .54 + diffuse * .74 + .28 * lightPocket;
    core += vec3(.28,.123,.38) * threads * lightPocket * (.38 + diffuse * .4);
    vec3 color = mix(stone, core, smoothstep(.05,.89,vInterior));
    gl_FragColor = vec4(color, 1.0);
  }
`;

function shader(gl, type, source) {
  const handle = gl.createShader(type);
  gl.shaderSource(handle, source);
  gl.compileShader(handle);
  if (!gl.getShaderParameter(handle, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(handle));
  return handle;
}

function loadTextureImage(url) {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function loadCleavedTextures() {
  return Promise.all([
    loadTextureImage(new URL('./cleaved-world-crust.webp', import.meta.url).href),
    loadTextureImage(new URL('./cleaved-world-core.webp', import.meta.url).href),
  ]).then(([crust, core]) => (crust && core ? { crust, core } : null));
}

function uploadTexture(gl, unitIndex, image, wrap) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unitIndex);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}

function createGpuPainter(textures) {
  const buffer = document.createElement('canvas');
  const gl = buffer.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return;
  const program = gl.createProgram();
  const vertex = shader(gl, gl.VERTEX_SHADER, vert);
  const fragment = shader(gl, gl.FRAGMENT_SHADER, frag);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

  const { vertices, indices } = makeModel(152, 38);
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  for (const [name, offset, size] of [['position', 0, 3], ['normal', 3, 3], ['local', 6, 3], ['interior', 9, 1]]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, stride * 4, offset * 4);
  }
  const uniforms = Object.fromEntries(
    ['yaw', 'pitch', 'scale', 'light', 'crustTex', 'coreTex', 'hasTextures']
      .map(name => [name, gl.getUniformLocation(program, name)]),
  );
  gl.uniform3fv(uniforms.light, light);
  if (textures) {
    uploadTexture(gl, 0, textures.crust, gl.REPEAT);
    uploadTexture(gl, 1, textures.core, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniforms.crustTex, 0);
    gl.uniform1i(uniforms.coreTex, 1);
    gl.uniform1f(uniforms.hasTextures, 1);
  } else {
    gl.uniform1f(uniforms.hasTextures, 0);
  }

  return (canvas, { yaw, pitch, zoom }) => {
    if (gl.isContextLost()) return false;
    if (buffer.width !== canvas.width || buffer.height !== canvas.height) {
      buffer.width = canvas.width;
      buffer.height = canvas.height;
      gl.viewport(0, 0, buffer.width, buffer.height);
    }
    gl.uniform2f(uniforms.yaw, Math.cos(yaw), Math.sin(yaw));
    gl.uniform2f(uniforms.pitch, Math.cos(pitch), Math.sin(pitch));
    gl.uniform1f(uniforms.scale, viewScale * zoom);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(buffer, 0, 0);
    return true;
  };
}

const viewScale = .742;

function readTexturePixels(image, size = 256) {
  const scratch = document.createElement('canvas');
  scratch.width = scratch.height = size;
  const ctx = scratch.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, size, size);
  return { data: ctx.getImageData(0, 0, size, size).data, size };
}

function samplePixel(tex, u, v, repeat) {
  const uu = repeat ? ((u % 1) + 1) % 1 : clamp(u, 0, .9999);
  const vv = repeat ? ((v % 1) + 1) % 1 : clamp(v, 0, .9999);
  const idx = (Math.floor(vv * tex.size) * tex.size + Math.floor(uu * tex.size)) * 4;
  return [tex.data[idx], tex.data[idx + 1], tex.data[idx + 2]];
}

function createSoftwarePainter(textures) {
  const { vertices, indices } = makeModel(84, 24);
  const projected = new Float32Array(vertices.length / stride * 6);
  const pigment = new Float32Array(vertices.length / stride * 3);
  const crustPixels = textures ? readTexturePixels(textures.crust) : null;
  const corePixels = textures ? readTexturePixels(textures.core) : null;
  for (let offset = 0, color = 0; offset < vertices.length; offset += stride, color += 3) {
    const p = [vertices[offset + 6], vertices[offset + 7], vertices[offset + 8]];
    const v = vertices[offset + 9];
    if (crustPixels && corePixels) {
      const dir = unit(p);
      const wx = Math.abs(dir[0]) ** 4, wy = Math.abs(dir[1]) ** 4, wz = Math.abs(dir[2]) ** 4;
      const wSum = wx + wy + wz || 1;
      const sx = samplePixel(crustPixels, p[1] * .62 + .5, p[2] * .62 + .5, true);
      const sy = samplePixel(crustPixels, p[0] * .62 + .5, p[2] * .62 + .5, true);
      const sz = samplePixel(crustPixels, p[0] * .62 + .5, p[1] * .62 + .5, true);
      const sideSign = p[0] < 0 ? -1 : 1;
      const coreSample = samplePixel(corePixels, p[1] * sideSign * .44 + .5, p[2] * .44 + .5, false);
      const blend = smooth(.06, .74, v);
      for (let channel = 0; channel < 3; channel++) {
        const stone = (sx[channel] * wx + sy[channel] * wy + sz[channel] * wz) / wSum;
        pigment[color + channel] = stone * (1 - blend) + coreSample[channel] * blend;
      }
    } else {
      const stone = .27 + .31 * rockNoise(p, 11, 731) + .12 * rockNoise(p, 49, 474);
      const layers = .5 + .5 * Math.sin(Math.abs(p[0]) * 45 + Math.hypot(p[1], p[2]) * 12 - 12 * rockNoise(p, 7, 482));
      const core = [.19 + .24 * layers, .075 + .116 * layers, .26 + .30 * layers];
      for (let channel = 0; channel < 3; channel++) {
        pigment[color + channel] = ((stone - channel * .008) * (1 - v) + core[channel] * v) * 255;
      }
    }
  }
  const buffer = document.createElement('canvas');
  const ink = buffer.getContext('2d');
  let frame, depth;
  return (canvas, { yaw, pitch, zoom }) => {
    const size = Math.min(390, canvas.width);
    if (buffer.width !== size || !frame) {
      buffer.width = buffer.height = size;
      frame = ink.createImageData(size, size);
      depth = new Float32Array(size * size);
    }
    const { data } = frame;
    depth.fill(-Infinity);
    data.fill(0);
    const half = size / 2;
    const scale = half * viewScale * zoom;
    const sy = Math.sin(-yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    for (let source = 0, target = 0, color = 0; source < vertices.length; source += stride, target += 6, color += 3) {
      const [x, y, z] = turn(vertices.subarray(source, source + 3), sy, cy);
      const [nx, ny, nz] = turn(vertices.subarray(source + 3, source + 6), sy, cy);
      projected[target] = half + x * scale;
      projected[target + 1] = half - (y * cp - z * sp) * scale;
      projected[target + 2] = y * sp + z * cp;
      const shade = .42 + .81 * Math.max(0, nx * light[0] + (ny * cp - nz * sp) * light[1] + (ny * sp + nz * cp) * light[2]);
      for (let i = 0; i < 3; i++) projected[target + 3 + i] = pigment[color + i] * (shade + .21 * vertices[source + 9]);
    }
    for (let face = 0; face < indices.length; face += 3) {
      const a = indices[face] * 6, b = indices[face + 1] * 6, c = indices[face + 2] * 6;
      const ax = projected[a], ay = projected[a + 1];
      const bx = projected[b], by = projected[b + 1];
      const cx = projected[c], cy = projected[c + 1];
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < .0001) continue;
      const left = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
      const right = Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx)));
      const top = Math.max(0, Math.floor(Math.min(ay, by, cy)));
      const bottom = Math.min(size - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const dx = x + .5 - ax, dy = y + .5 - ay;
          const v = (dx * (cy - ay) - dy * (cx - ax)) / area;
          const w = ((bx - ax) * dy - (by - ay) * dx) / area;
          const u = 1 - v - w;
          if (u < 0 || v < 0 || w < 0) continue;
          const pixel = y * size + x;
          const z = u * projected[a + 2] + v * projected[b + 2] + w * projected[c + 2];
          if (z <= depth[pixel]) continue;
          depth[pixel] = z;
          for (let i = 0; i < 3; i++) data[pixel * 4 + i] = u * projected[a + 3 + i] + v * projected[b + 3 + i] + w * projected[c + 3 + i];
          data[pixel * 4 + 3] = 255;
        }
      }
    }
    ink.putImageData(frame, 0, 0);
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(buffer, 0, 0, canvas.width, canvas.height);
  };
}

export async function createCleavedWorldPainter() {
  const textures = await loadCleavedTextures();
  let gpu;
  try {
    gpu = createGpuPainter(textures);
  } catch {
    // Keep the same geometry and controls when hardware acceleration is unavailable.
  }
  let software;
  return (canvas, view) => {
    if (gpu?.(canvas, view)) return;
    software ??= createSoftwarePainter(textures);
    software(canvas, view);
  };
}
