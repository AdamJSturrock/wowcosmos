// Builds the self-hosted, tree-shaken Three.js + Postprocessing + GLTFLoader + OrbitControls
// + MeshoptDecoder ESM bundle at src/vendor/space-3d-engine.min.js for the 3D Space Explorer.
// Usage: node scripts/build-space-engine.mjs (requires three & esbuild installed in /tmp/three-build)

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const buildDir = '/tmp/three-build';
mkdirSync(resolve(root, 'src/vendor'), { recursive: true });
mkdirSync(buildDir, { recursive: true });

writeFileSync(
  resolve(buildDir, 'entry-space.js'),
  `export {
  ACESFilmicToneMapping,
  AddEquation,
  AdditiveBlending,
  AmbientLight,
  AnimationMixer,
  BackSide,
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  ClampToEdgeWrapping,
  Clock,
  Color,
  ConeGeometry,
  CustomBlending,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DodecahedronGeometry,
  DoubleSide,
  DynamicDrawUsage,
  EdgesGeometry,
  Euler,
  Float32BufferAttribute,
  FogExp2,
  FrontSide,
  Group,
  HalfFloatType,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  LinearFilter,
  LinearMipmapLinearFilter,
  LoopOnce,
  LoopRepeat,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  NearestFilter,
  NormalBlending,
  Object3D,
  OctahedronGeometry,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  RGBAFormat,
  Raycaster,
  RepeatWrapping,
  RingGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SrcAlphaFactor,
  TextureLoader,
  TorusGeometry,
  TubeGeometry,
  Uint16BufferAttribute,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
  WireframeGeometry,
  ZeroFactor,
} from 'three';
export { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
export { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
export { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
export { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
`,
);

execFileSync(
  resolve(buildDir, 'node_modules/.bin/esbuild'),
  [
    resolve(buildDir, 'entry-space.js'),
    '--bundle',
    '--format=esm',
    '--minify',
    '--target=es2022',
    `--outfile=${resolve(root, 'src/vendor/space-3d-engine.min.js')}`,
  ],
  { stdio: 'inherit' },
);
