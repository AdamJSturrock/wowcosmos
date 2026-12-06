// Builds the self-hosted, tree-shaken Three.js + GLTFLoader + OrbitControls + MeshoptDecoder
// ESM bundle at src/vendor/boss-3d-engine.min.js so initial atlas page load stays 0 KB.
// Usage: node scripts/build-3d-engine.mjs (requires three & esbuild installed in /tmp/three-build or node_modules)

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const buildDir = '/tmp/three-build';
mkdirSync(resolve(root, 'src/vendor'), { recursive: true });
mkdirSync(buildDir, { recursive: true });

writeFileSync(
  resolve(buildDir, 'entry.js'),
  `export {
  ACESFilmicToneMapping,
  AddEquation,
  AmbientLight,
  AnimationMixer,
  BackSide,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Clock,
  Color,
  CustomBlending,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  Group,
  HalfFloatType,
  HemisphereLight,
  LinearFilter,
  LoopOnce,
  LoopRepeat,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  Quaternion,
  RGBAFormat,
  RingGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
  SphereGeometry,
  SrcAlphaFactor,
  TextureLoader,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
  ZeroFactor,
} from 'three';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
`,
);

execFileSync(
  resolve(buildDir, 'node_modules/.bin/esbuild'),
  [
    resolve(buildDir, 'entry.js'),
    '--bundle',
    '--format=esm',
    '--minify',
    '--target=es2022',
    `--outfile=${resolve(root, 'src/vendor/boss-3d-engine.min.js')}`,
  ],
  { stdio: 'inherit' },
);
