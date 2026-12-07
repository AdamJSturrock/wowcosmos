/**
 * Great Dark Beyond — EVE Online x Fel Hammer 3D Holographic Star Map
 * Interactive 3D WebGL holographic orrery + glowing jump-lane arcs + dark-glass telemetry drawer.
 * Receives `THREE` as a parameter (100% self-hosted ESM).
 */

const THREAT_LABELS = ['', 'Low · Secured', 'Moderate · Contested', 'Elevated · Frontier', 'Severe · Legion Hold', 'Critical · Cataclysmic'];
const THREAT_COLORS = ['', '#5ce6b8', '#78c8ff', '#ffd666', '#ff8c42', '#ff4d6d'];

const BODY_TYPE_LABELS = {
  pristine: 'World',
  'legion-corrupted': 'Legion World',
  'void-shattered': 'Void World',
  moon: 'Moon',
  titan: 'Titan Site',
  station: 'Orbital Station',
};

const STYLE_ID = 'gdb-holomap-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gdb-starmap-root {
      position: fixed;
      inset: 0;
      z-index: 950;
      display: none;
      background: radial-gradient(circle at 46% 52%, rgba(6, 26, 22, 0.92), rgba(2, 7, 14, 0.97));
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #e6f6f0;
      font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
      user-select: none;
      overflow: hidden;
    }
    .gdb-starmap-root.is-open {
      display: block;
    }
    .gdb-starmap-canvas-wrap {
      position: absolute;
      inset: 0;
      cursor: grab;
    }
    .gdb-starmap-canvas-wrap:active {
      cursor: grabbing;
    }
    .gdb-starmap-labels {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .gdb-starmap-label {
      position: absolute;
      transform: translate(-50%, -135%);
      padding: 4px 10px;
      border-radius: 6px;
      background: rgba(4, 15, 18, 0.78);
      border: 1px solid rgba(82, 240, 168, 0.35);
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.55);
      pointer-events: auto;
      cursor: pointer;
      white-space: nowrap;
      transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
    }
    .gdb-starmap-label:hover,
    .gdb-starmap-label.is-selected {
      background: rgba(10, 32, 28, 0.92);
      border-color: rgba(255, 218, 118, 0.85);
      transform: translate(-50%, -142%) scale(1.06);
    }
    .gdb-starmap-label.is-uncharted {
      border-color: rgba(130, 155, 175, 0.32);
      opacity: 0.78;
    }
    .gdb-starmap-label-name {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #eafbf4;
    }
    .gdb-starmap-label-badges {
      display: flex;
      gap: 4px;
      margin-top: 2px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .gdb-starmap-badge {
      padding: 1px 5px;
      border-radius: 3px;
    }
    .gdb-starmap-badge.current {
      background: rgba(255, 214, 102, 0.22);
      color: #ffe28a;
      border: 1px solid rgba(255, 214, 102, 0.55);
    }
    .gdb-starmap-badge.charted {
      background: rgba(62, 240, 154, 0.18);
      color: #7ef7bd;
      border: 1px solid rgba(62, 240, 154, 0.52);
    }
    .gdb-starmap-badge.mission {
      background: rgba(74, 240, 255, 0.2);
      color: #78f4ff;
      border: 1px solid rgba(74, 240, 255, 0.55);
    }
    .gdb-starmap-badge.uncharted {
      background: rgba(125, 145, 175, 0.14);
      color: #9cb0cc;
      border: 1px dashed rgba(145, 168, 200, 0.45);
    }
    .gdb-starmap-header {
      position: absolute;
      top: 18px;
      left: 22px;
      right: 390px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      pointer-events: none;
    }
    .gdb-starmap-title-box {
      pointer-events: auto;
      padding: 10px 16px;
      border-radius: 10px;
      background: rgba(4, 16, 18, 0.78);
      border: 1px solid rgba(78, 242, 162, 0.35);
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.45);
    }
    .gdb-starmap-kicker {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: #63f5ad;
    }
    .gdb-starmap-title {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #fff6dc;
      margin-top: 2px;
    }
    .gdb-starmap-hint {
      font-size: 11px;
      color: rgba(205, 232, 224, 0.72);
      margin-top: 3px;
    }
    .gdb-starmap-close {
      pointer-events: auto;
      padding: 9px 15px;
      border-radius: 8px;
      border: 1px solid rgba(255, 214, 118, 0.45);
      background: rgba(10, 22, 26, 0.85);
      color: #ffe7a8;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      cursor: pointer;
      transition: background 0.15s ease, transform 0.15s ease;
    }
    .gdb-starmap-close:hover {
      background: rgba(255, 214, 118, 0.18);
      transform: translateY(-1px);
    }
    .gdb-starmap-panel {
      position: absolute;
      top: 18px;
      right: 18px;
      bottom: 18px;
      width: 356px;
      max-width: calc(100vw - 36px);
      display: flex;
      flex-direction: column;
      border-radius: 14px;
      background: linear-gradient(180deg, rgba(6, 20, 22, 0.88), rgba(4, 11, 18, 0.94));
      border: 1px solid rgba(86, 240, 174, 0.34);
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 236, 170, 0.12);
      overflow: hidden;
    }
    .gdb-starmap-panel-head {
      padding: 18px 18px 14px;
      border-bottom: 1px solid rgba(90, 235, 170, 0.18);
      background: linear-gradient(135deg, rgba(38, 128, 92, 0.16), rgba(255, 210, 102, 0.06));
    }
    .gdb-starmap-sys-region {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #6df2b0;
    }
    .gdb-starmap-sys-name {
      font-size: 22px;
      font-weight: 800;
      color: #fff6dc;
      margin: 4px 0 8px;
      letter-spacing: 0.03em;
    }
    .gdb-starmap-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 11px;
      color: #bfe0d6;
      margin-top: 6px;
    }
    .gdb-starmap-threat-bars {
      display: inline-flex;
      gap: 3px;
      vertical-align: middle;
      margin-left: 6px;
    }
    .gdb-starmap-threat-pip {
      width: 10px;
      height: 5px;
      border-radius: 2px;
      background: rgba(255, 255, 255, 0.14);
    }
    .gdb-starmap-mission-box {
      margin: 12px 18px 0;
      padding: 10px 12px;
      border-radius: 8px;
      background: rgba(54, 224, 255, 0.1);
      border: 1px solid rgba(82, 235, 255, 0.42);
      font-size: 12px;
      line-height: 1.45;
      color: #d6f9ff;
    }
    .gdb-starmap-mission-tag {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #70f2ff;
      margin-bottom: 3px;
    }
    .gdb-starmap-body-list {
      flex: 1;
      overflow-y: auto;
      padding: 12px 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .gdb-starmap-section-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: rgba(190, 224, 214, 0.65);
      margin-bottom: 2px;
    }
    .gdb-starmap-body-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 11px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(110, 215, 180, 0.14);
    }
    .gdb-starmap-body-name {
      font-size: 13px;
      font-weight: 700;
      color: #f0faf6;
    }
    .gdb-starmap-body-sub {
      font-size: 11px;
      color: rgba(195, 222, 214, 0.68);
      margin-top: 2px;
    }
    .gdb-starmap-scan-pill {
      flex-shrink: 0;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      padding: 3px 7px;
      border-radius: 999px;
    }
    .gdb-starmap-scan-pill.scanned {
      background: rgba(82, 245, 165, 0.16);
      color: #74ffba;
      border: 1px solid rgba(82, 245, 165, 0.45);
    }
    .gdb-starmap-scan-pill.unscanned {
      background: rgba(255, 255, 255, 0.06);
      color: rgba(195, 210, 220, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .gdb-starmap-panel-foot {
      padding: 14px 18px 16px;
      border-top: 1px solid rgba(90, 235, 170, 0.18);
      background: rgba(3, 10, 14, 0.72);
    }
    .gdb-starmap-warp-btn {
      width: 100%;
      padding: 13px 16px;
      border-radius: 10px;
      border: 1px solid rgba(105, 255, 160, 0.72);
      background: linear-gradient(135deg, rgba(32, 168, 98, 0.88), rgba(18, 118, 92, 0.92));
      color: #f6fff9;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      cursor: pointer;
      box-shadow: 0 0 24px rgba(62, 240, 142, 0.34);
      transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
    }
    .gdb-starmap-warp-btn:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0 0 32px rgba(92, 255, 165, 0.55);
      filter: brightness(1.1);
    }
    .gdb-starmap-warp-btn:disabled {
      cursor: not-allowed;
      background: rgba(45, 62, 68, 0.45);
      border-color: rgba(150, 180, 185, 0.25);
      color: rgba(195, 215, 215, 0.55);
      box-shadow: none;
    }
    @media (max-width: 820px) {
      .gdb-starmap-header {
        right: 18px;
      }
      .gdb-starmap-panel {
        top: auto;
        height: 46vh;
        width: calc(100vw - 36px);
      }
    }
  `;
  document.head.appendChild(style);
}

function createGlowSpriteTexture(THREE, innerHex, outerHex) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  const grad = c.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.22, innerHex);
  grad.addColorStop(0.58, outerHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = grad;
  c.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createHoloStarMap({
  THREE,
  container,
  systems = [],
  currentSystemId = null,
  chartedSystems = null,
  discoveredBodies = null,
  activeMission = null,
  onSelectWarp = null,
  onClose = null,
  audio = null,
}) {
  ensureStyles();

  let stateCurrentSystemId = currentSystemId || (systems[0]?.id ?? null);
  let stateCharted = new Set(
    chartedSystems
      ? Array.from(chartedSystems)
      : systems.filter(s => s.chartedByDefault).map(s => s.id),
  );
  let stateDiscovered = new Set(discoveredBodies ? Array.from(discoveredBodies) : []);
  let stateMission = activeMission || null;
  let selectedSystemId = stateCurrentSystemId;
  let hoveredSystemId = null;
  let openFlag = false;
  let disposed = false;
  let rafId = 0;

  // Root DOM overlay
  const root = document.createElement('div');
  root.className = 'gdb-starmap-root';
  root.innerHTML = `
    <div class="gdb-starmap-canvas-wrap"></div>
    <div class="gdb-starmap-labels"></div>
    <div class="gdb-starmap-header">
      <div class="gdb-starmap-title-box">
        <div class="gdb-starmap-kicker">Great Dark Beyond · Astrometric Orrery</div>
        <div class="gdb-starmap-title">Holographic Star Map</div>
        <div class="gdb-starmap-hint">Drag to Orbit · Scroll to Zoom · Click any Star System to Plot Warp Rings</div>
      </div>
      <button type="button" class="gdb-starmap-close">Close [M / Esc]</button>
    </div>
    <aside class="gdb-starmap-panel">
      <div class="gdb-starmap-panel-head">
        <div class="gdb-starmap-sys-region"></div>
        <div class="gdb-starmap-sys-name"></div>
        <div class="gdb-starmap-meta-row">
          <span class="gdb-starmap-threat"></span>
          <span class="gdb-starmap-charted"></span>
        </div>
      </div>
      <div class="gdb-starmap-mission-box" style="display:none"></div>
      <div class="gdb-starmap-body-list"></div>
      <div class="gdb-starmap-panel-foot">
        <button type="button" class="gdb-starmap-warp-btn">Engage Warp Rings</button>
      </div>
    </aside>
  `;
  container.appendChild(root);

  const canvasWrap = root.querySelector('.gdb-starmap-canvas-wrap');
  const labelsLayer = root.querySelector('.gdb-starmap-labels');
  const closeBtn = root.querySelector('.gdb-starmap-close');
  const elRegion = root.querySelector('.gdb-starmap-sys-region');
  const elName = root.querySelector('.gdb-starmap-sys-name');
  const elThreat = root.querySelector('.gdb-starmap-threat');
  const elCharted = root.querySelector('.gdb-starmap-charted');
  const elMissionBox = root.querySelector('.gdb-starmap-mission-box');
  const elBodyList = root.querySelector('.gdb-starmap-body-list');
  const warpBtn = root.querySelector('.gdb-starmap-warp-btn');

  // WebGL Scene & Renderer
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 400);
  camera.position.set(8.5, 27, 43);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  canvasWrap.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 12;
  controls.maxDistance = 88;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.target.set(8.5, -1, -6);

  scene.add(new THREE.AmbientLight(0x88ffd0, 0.65));
  const keyLight = new THREE.PointLight(0x66ffaa, 2.2, 120);
  keyLight.position.set(0, 18, 12);
  scene.add(keyLight);
  const goldLight = new THREE.PointLight(0xffd778, 1.4, 110);
  goldLight.position.set(-18, -8, -14);
  scene.add(goldLight);

  // ---- Fel Hammer Holographic Projection Table Base ----
  const TABLE_Y = -10.5;
  const tableGroup = new THREE.Group();
  tableGroup.position.set(2, TABLE_Y, -7);
  scene.add(tableGroup);

  const disposableGeos = [];
  const disposableMats = [];
  const disposableTex = [];

  function trackGeo(g) { disposableGeos.push(g); return g; }
  function trackMat(m) { disposableMats.push(m); return m; }
  function trackTex(t) { disposableTex.push(t); return t; }

  // Concentric spinning emerald & gold arcane coordinate rings (dimmed cleanly so jump lanes dominate!)
  const ringSpecs = [
    { r1: 27.5, r2: 28.1, color: 0x3ef095, opacity: 0.18, speed: 0.08 },
    { r1: 22.8, r2: 23.1, color: 0xffd778, opacity: 0.16, speed: -0.11 },
    { r1: 16.5, r2: 16.8, color: 0x38e89e, opacity: 0.14, speed: 0.14 },
    { r1: 9.8, r2: 10.1, color: 0xffdc85, opacity: 0.18, speed: -0.18 },
  ];
  const spinningRings = [];
  for (const spec of ringSpecs) {
    const geo = trackGeo(new THREE.RingGeometry(spec.r1, spec.r2, 96));
    geo.rotateX(-Math.PI / 2);
    const mat = trackMat(new THREE.MeshBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: spec.opacity,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(geo, mat);
    tableGroup.add(ring);
    spinningRings.push({ mesh: ring, speed: spec.speed });
  }

  // Radial azimuth spokes + outer tick marks (subtle guide lines)
  const radialPts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const inner = i % 3 === 0 ? 5.5 : 23.4;
    radialPts.push(
      Math.cos(a) * inner, 0.02, Math.sin(a) * inner,
      Math.cos(a) * 28.1, 0.02, Math.sin(a) * 28.1,
    );
  }
  const radialGeo = trackGeo(new THREE.BufferGeometry());
  radialGeo.setAttribute('position', new THREE.Float32BufferAttribute(radialPts, 3));
  const radialLines = new THREE.LineSegments(
    radialGeo,
    trackMat(new THREE.LineBasicMaterial({
      color: 0x4ef5a8,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  tableGroup.add(radialLines);

  // Crisp glowing Astrolabe Pedestal Ring at center (replaces blurry green ghost prop!)
  const pedestalOuterGeo = trackGeo(new THREE.RingGeometry(4.4, 4.9, 64));
  pedestalOuterGeo.rotateX(-Math.PI / 2);
  const pedestalOuter = new THREE.Mesh(
    pedestalOuterGeo,
    trackMat(new THREE.MeshBasicMaterial({
      color: 0xffd778,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  pedestalOuter.position.y = 0.05;
  tableGroup.add(pedestalOuter);
  spinningRings.push({ mesh: pedestalOuter, speed: 0.22 });

  const pedestalInnerGeo = trackGeo(new THREE.RingGeometry(2.1, 2.35, 32));
  pedestalInnerGeo.rotateX(-Math.PI / 2);
  const pedestalInner = new THREE.Mesh(
    pedestalInnerGeo,
    trackMat(new THREE.MeshBasicMaterial({
      color: 0x4ef5a8,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  pedestalInner.position.y = 0.08;
  tableGroup.add(pedestalInner);
  spinningRings.push({ mesh: pedestalInner, speed: -0.28 });

  // Ambient floating holographic stardust motes
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = 4 + Math.random() * 36;
    const a = Math.random() * Math.PI * 2;
    dustPos[i * 3] = 2 + Math.cos(a) * r;
    dustPos[i * 3 + 1] = TABLE_Y + 1 + Math.random() * 22;
    dustPos[i * 3 + 2] = -7 + Math.sin(a) * r;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    trackMat(new THREE.PointsMaterial({
      color: 0x7ef7c8,
      size: 0.22,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  scene.add(dustPoints);

  // ---- Build Star System Nodes & Mini Orbiting Planets ----
  const systemById = new Map(systems.map(s => [s.id, s]));
  const nodeEntries = new Map();
  const pickTargets = [];

  const starGeo = trackGeo(new THREE.SphereGeometry(0.95, 24, 18));
  const hitGeo = trackGeo(new THREE.SphereGeometry(2.5, 12, 10));
  const miniPlanetGeo = trackGeo(new THREE.SphereGeometry(0.24, 12, 10));
  const selectRingGeo = trackGeo(new THREE.RingGeometry(1.75, 2.02, 48));
  selectRingGeo.rotateX(-Math.PI / 2);
  const currentRingGeo = trackGeo(new THREE.RingGeometry(2.18, 2.45, 48));
  currentRingGeo.rotateX(-Math.PI / 2);
  const missionRingGeo = trackGeo(new THREE.RingGeometry(2.55, 2.82, 4));
  missionRingGeo.rotateX(-Math.PI / 2);
  const shroudRingGeo = trackGeo(new THREE.RingGeometry(1.5, 1.66, 32));
  shroudRingGeo.rotateX(-Math.PI / 2);

  for (const sys of systems) {
    const pos = new THREE.Vector3(sys.starMapPos[0], sys.starMapPos[1], sys.starMapPos[2]);
    const group = new THREE.Group();
    group.position.copy(pos);
    scene.add(group);

    const sunColor = new THREE.Color(sys.sun?.color || '#ffe296');
    const starMat = trackMat(new THREE.MeshBasicMaterial({ color: sunColor }));
    const starMesh = new THREE.Mesh(starGeo, starMat);
    group.add(starMesh);

    // Glow halo sprite
    const haloTex = trackTex(createGlowSpriteTexture(THREE, `#${sunColor.getHexString()}`, 'rgba(30,180,120,0.22)'));
    const haloMat = trackMat(new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(5.4, 5.4, 1);
    group.add(haloSprite);

    // Invisible generous click/hover sphere
    const hitMesh = new THREE.Mesh(hitGeo, trackMat(new THREE.MeshBasicMaterial({ visible: false })));
    hitMesh.userData.systemId = sys.id;
    group.add(hitMesh);
    pickTargets.push(hitMesh);

    // Mini orbiting planets around this system's star
    const miniPlanets = [];
    const planetCount = Math.min(sys.bodies.length, 4);
    for (let i = 0; i < planetCount; i++) {
      const b = sys.bodies[i];
      const orbitR = 1.45 + i * 0.45;
      const pColor = new THREE.Color(b.atmosphereColor || '#88d8ff');
      const pMesh = new THREE.Mesh(miniPlanetGeo, trackMat(new THREE.MeshBasicMaterial({ color: pColor })));
      const pScale = i === 0 ? 1.1 : 0.72;
      pMesh.scale.setScalar(pScale);
      group.add(pMesh);
      miniPlanets.push({
        mesh: pMesh,
        radius: orbitR,
        speed: 0.55 + (planetCount - i) * 0.25,
        phase: (i * 1.9) + sys.id.length * 0.5,
        tilt: (i % 2 === 0 ? 1 : -1) * 0.18,
      });
    }

    // Selection reticle ring
    const selMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xffdf80,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const selectRing = new THREE.Mesh(selectRingGeo, selMat);
    group.add(selectRing);

    // Current-location golden beacon ring
    const curMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xffd25a,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const currentRing = new THREE.Mesh(currentRingGeo, curMat);
    currentRing.visible = false;
    group.add(currentRing);

    // Mission-objective diamond ring
    const misMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x52f2ff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const missionRing = new THREE.Mesh(missionRingGeo, misMat);
    missionRing.visible = false;
    group.add(missionRing);

    // Fog-of-war shroud ring for uncharted frontier systems
    const shroudMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x8da6c2,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const shroudRing = new THREE.Mesh(shroudRingGeo, shroudMat);
    shroudRing.visible = false;
    group.add(shroudRing);

    // EVE-Online Vertical Holographic Drop-Line + Glowing Base Plane Anchor Dot
    const dropY = TABLE_Y - pos.y;
    const dropGeo = trackGeo(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, dropY, 0),
    ]));
    const dropMat = trackMat(new THREE.LineBasicMaterial({
      color: 0x52f2b4,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const dropLine = new THREE.Line(dropGeo, dropMat);
    group.add(dropLine);

    const footDotGeo = trackGeo(new THREE.CircleGeometry(0.42, 20));
    footDotGeo.rotateX(-Math.PI / 2);
    const footDotMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x7ef7c8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const footDot = new THREE.Mesh(footDotGeo, footDotMat);
    footDot.position.y = dropY + 0.04;
    group.add(footDot);

    const footRingGeo = trackGeo(new THREE.RingGeometry(0.62, 0.78, 24));
    footRingGeo.rotateX(-Math.PI / 2);
    const footRingMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x52f2b4,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const footRing = new THREE.Mesh(footRingGeo, footRingMat);
    footRing.position.y = dropY + 0.04;
    group.add(footRing);

    // Projected HTML label
    const labelEl = document.createElement('div');
    labelEl.className = 'gdb-starmap-label';
    labelEl.innerHTML = `
      <div class="gdb-starmap-label-name">${sys.name}</div>
      <div class="gdb-starmap-label-badges"></div>
    `;
    labelEl.addEventListener('click', (e) => {
      e.stopPropagation();
      selectSystem(sys.id);
    });
    labelsLayer.appendChild(labelEl);

    nodeEntries.set(sys.id, {
      sys,
      pos,
      group,
      starMesh,
      starMat,
      haloSprite,
      haloMat,
      miniPlanets,
      selectRing,
      selMat,
      currentRing,
      missionRing,
      shroudRing,
      dropLine,
      labelEl,
      badgesEl: labelEl.querySelector('.gdb-starmap-label-badges'),
    });
  }

  // ---- Glowing Jump-Lane Arcs + Animated Energy Pulse Beads ----
  const laneEntries = [];
  const builtPairs = new Set();
  const pulseGeo = trackGeo(new THREE.SphereGeometry(0.18, 10, 8));

  for (const sys of systems) {
    for (const targetId of sys.connections || []) {
      const targetSys = systemById.get(targetId);
      if (!targetSys) continue;
      const pairKey = [sys.id, targetId].sort().join('::');
      if (builtPairs.has(pairKey)) continue;
      builtPairs.add(pairKey);

      const pA = new THREE.Vector3(...sys.starMapPos);
      const pB = new THREE.Vector3(...targetSys.starMapPos);
      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      const dist = pA.distanceTo(pB);
      mid.y += Math.min(4.2, dist * 0.14);

      const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
      const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 36, 0.065, 6, false));
      const tubeMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0x3ef09e,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      scene.add(tubeMesh);

      const pulseMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0xb8ffdf,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
      scene.add(pulseMesh);

      laneEntries.push({
        a: sys.id,
        b: targetId,
        curve,
        tubeMat,
        pulseMesh,
        pulseMat,
        t: Math.random(),
        speed: 0.16 + Math.random() * 0.1,
      });
    }
  }

  // ---- Telemetry Panel & Visual Sync ----
  function refreshVisualStates() {
    const missionTargetSys = stateMission?.targetSystemId || stateMission?.systemId || null;

    for (const [id, entry] of nodeEntries) {
      const isCurrent = id === stateCurrentSystemId;
      const isSelected = id === selectedSystemId;
      const isCharted = stateCharted.has(id);
      const isMission = Boolean(missionTargetSys && missionTargetSys === id);

      entry.currentRing.visible = isCurrent;
      entry.missionRing.visible = isMission;
      entry.shroudRing.visible = !isCharted;
      entry.haloMat.opacity = isCharted ? 0.92 : 0.42;
      entry.starMesh.scale.setScalar(isSelected ? 1.25 : isCharted ? 1.0 : 0.78);

      entry.labelEl.classList.toggle('is-selected', isSelected);
      entry.labelEl.classList.toggle('is-uncharted', !isCharted);

      const badges = [];
      if (isCurrent) {
        badges.push('<span class="gdb-starmap-badge current">Current</span>');
      } else if (isCharted) {
        badges.push('<span class="gdb-starmap-badge charted">Charted</span>');
      } else {
        badges.push('<span class="gdb-starmap-badge uncharted">Uncharted</span>');
      }
      if (isMission) badges.push('<span class="gdb-starmap-badge mission">Mission</span>');
      entry.badgesEl.innerHTML = badges.join('');
    }

    for (const lane of laneEntries) {
      const touchesSelected = lane.a === selectedSystemId || lane.b === selectedSystemId;
      lane.tubeMat.color.setHex(touchesSelected ? 0xffdf7e : 0x3ef09e);
      lane.tubeMat.opacity = touchesSelected ? 0.85 : 0.24;
      lane.pulseMat.color.setHex(touchesSelected ? 0xfff5c4 : 0x8ef5cb);
      lane.pulseMat.opacity = touchesSelected ? 0.96 : 0.35;
      lane.pulseMesh.scale.setScalar(touchesSelected ? 1.45 : 0.85);
    }

    renderTelemetryPanel();
  }

  function renderTelemetryPanel() {
    const sys = systemById.get(selectedSystemId) || systems[0];
    if (!sys) return;

    const isCurrent = sys.id === stateCurrentSystemId;
    const isCharted = stateCharted.has(sys.id);
    const threat = Math.max(1, Math.min(5, sys.threatLevel || 1));
    const threatColor = THREAT_COLORS[threat];

    elRegion.textContent = isCharted ? sys.regionTag : `${sys.regionTag} · Uncharted Frontier`;
    elName.textContent = sys.name;

    let pipsHtml = '';
    for (let i = 1; i <= 5; i++) {
      pipsHtml += `<span class="gdb-starmap-threat-pip" style="${i <= threat ? `background:${threatColor}` : ''}"></span>`;
    }
    elThreat.innerHTML = `Threat: <strong style="color:${threatColor}">${THREAT_LABELS[threat]}</strong><span class="gdb-starmap-threat-bars">${pipsHtml}</span>`;

    const scannedCount = sys.bodies.filter(b => stateDiscovered.has(b.id)).length;
    elCharted.textContent = `Charted: ${scannedCount} / ${sys.bodies.length}`;

    // Mission objective banner if active mission targets this system
    const missionSys = stateMission?.targetSystemId || stateMission?.systemId || null;
    if (stateMission && (!missionSys || missionSys === sys.id)) {
      elMissionBox.style.display = 'block';
      elMissionBox.innerHTML = `
        <div class="gdb-starmap-mission-tag">Active Mission · ${stateMission.title}</div>
        <div>${stateMission.briefing}</div>
      `;
    } else {
      elMissionBox.style.display = 'none';
    }

    // Bodies list
    const bodyRows = sys.bodies.map((b) => {
      const scanned = stateDiscovered.has(b.id);
      const typeLabel = BODY_TYPE_LABELS[b.type] || 'Celestial Body';
      return `
        <div class="gdb-starmap-body-row">
          <div>
            <div class="gdb-starmap-body-name">${b.name}</div>
            <div class="gdb-starmap-body-sub">${typeLabel} · ${b.subtitle || ''}</div>
          </div>
          <span class="gdb-starmap-scan-pill ${scanned ? 'scanned' : 'unscanned'}">
            ${scanned ? 'Lore Charted' : 'Unscanned'}
          </span>
        </div>
      `;
    }).join('');
    elBodyList.innerHTML = `<div class="gdb-starmap-section-label">Celestial Bodies (${sys.bodies.length})</div>${bodyRows}`;

    if (isCurrent) {
      warpBtn.disabled = true;
      warpBtn.textContent = 'Current Location';
      warpBtn.title = 'Your vessel is already stationed in this star system.';
    } else {
      warpBtn.disabled = false;
      warpBtn.textContent = `Engage Warp Rings → ${sys.name}`;
      warpBtn.title = `Open Burning Legion / Dimensional Warp Rings to ${sys.name}`;
    }
  }

  function selectSystem(systemId) {
    if (!systemById.has(systemId)) return;
    selectedSystemId = systemId;
    audio?.playUiClick?.();
    refreshVisualStates();
  }

  // ---- Raycasting (Hover & Click without colliding with OrbitControls drag) ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const projVec = new THREE.Vector3();
  let downX = 0;
  let downY = 0;

  function updatePointer(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  function onPointerDown(ev) {
    downX = ev.clientX;
    downY = ev.clientY;
  }

  function onPointerMove(ev) {
    if (!openFlag) return;
    updatePointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets, false);
    hoveredSystemId = hits.length > 0 ? hits[0].object.userData.systemId : null;
    renderer.domElement.style.cursor = hoveredSystemId ? 'pointer' : '';
  }

  function onPointerUp(ev) {
    if (!openFlag) return;
    const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY);
    if (moved > 6) return;
    updatePointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets, false);
    if (hits.length > 0) {
      selectSystem(hits[0].object.userData.systemId);
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  closeBtn.addEventListener('click', () => {
    audio?.playUiClick?.();
    close();
    onClose?.();
  });

  warpBtn.addEventListener('click', () => {
    if (!selectedSystemId || selectedSystemId === stateCurrentSystemId) return;
    const targetId = selectedSystemId;
    audio?.playUiClick?.();
    close();
    onSelectWarp?.(targetId);
  });

  // ---- Animation Loop (Only runs while Star Map is open) ----
  let lastTs = 0;
  let elapsed = 0;

  function resize() {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function animate(ts) {
    if (!openFlag || disposed) return;
    rafId = requestAnimationFrame(animate);

    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    elapsed += dt;

    controls.update();

    for (const r of spinningRings) {
      r.mesh.rotation.y += r.speed * dt;
    }

    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;

    const visibleLabels = [];
    for (const [id, entry] of nodeEntries) {
      // Orbit mini planets
      for (const mp of entry.miniPlanets) {
        const ang = elapsed * mp.speed + mp.phase;
        mp.mesh.position.set(
          Math.cos(ang) * mp.radius,
          Math.sin(ang) * mp.radius * mp.tilt,
          Math.sin(ang) * mp.radius,
        );
      }

      // Hover & selection reticle pulse
      const highlight = id === selectedSystemId || id === hoveredSystemId;
      const targetOp = id === selectedSystemId ? 0.92 : id === hoveredSystemId ? 0.55 : 0;
      entry.selMat.opacity += (targetOp - entry.selMat.opacity) * Math.min(1, dt * 10);
      if (highlight) {
        entry.selectRing.rotation.y += dt * 1.1;
        const s = 1 + Math.sin(elapsed * 4.0) * 0.06;
        entry.selectRing.scale.setScalar(s);
      }

      if (entry.currentRing.visible) {
        entry.currentRing.rotation.y -= dt * 0.7;
        entry.currentRing.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.08);
      }
      if (entry.missionRing.visible) {
        entry.missionRing.rotation.y += dt * 1.3;
        entry.missionRing.scale.setScalar(1 + Math.cos(elapsed * 4.2) * 0.1);
      }

      // Project 3D star position to 2D screen overlay label
      projVec.copy(entry.pos).project(camera);
      if (projVec.z < 1) {
        const sx = (projVec.x * 0.5 + 0.5) * w;
        const sy = (-projVec.y * 0.5 + 0.5) * h;
        visibleLabels.push({ entry, sx, sy });
      } else {
        entry.labelEl.style.display = 'none';
      }
    }

    // Iterative 2D label collision separation pass so no two system labels ever overlap!
    visibleLabels.sort((a, b) => a.sy - b.sy);
    const minW = 166;
    const minH = 48;
    const maxLabelX = Math.max(220, w - 410);
    for (let iter = 0; iter < 5; iter++) {
      for (let i = 0; i < visibleLabels.length; i++) {
        for (let j = i + 1; j < visibleLabels.length; j++) {
          const a = visibleLabels[i];
          const b = visibleLabels[j];
          const dx = Math.abs(a.sx - b.sx);
          const dy = b.sy - a.sy;
          if (dx < minW && dy < minH) {
            const push = (minH - dy) * 0.54;
            a.sy = Math.max(82, a.sy - push);
            b.sy = Math.min(h - 32, b.sy + push);
          }
        }
      }
    }
    for (const item of visibleLabels) {
      const clampedX = Math.max(92, Math.min(maxLabelX, item.sx));
      const clampedY = Math.max(82, Math.min(h - 32, item.sy));
      item.entry.labelEl.style.display = 'block';
      item.entry.labelEl.style.left = `${clampedX.toFixed(1)}px`;
      item.entry.labelEl.style.top = `${clampedY.toFixed(1)}px`;
    }

    // Animate jump-lane energy pulses
    for (const lane of laneEntries) {
      lane.t = (lane.t + lane.speed * dt) % 1;
      lane.curve.getPoint(lane.t, lane.pulseMesh.position);
    }

    renderer.render(scene, camera);
  }

  function updateState(patch = {}) {
    if (patch.currentSystemId) stateCurrentSystemId = patch.currentSystemId;
    if (patch.chartedSystems) {
      stateCharted = new Set([
        ...systems.filter(s => s.chartedByDefault).map(s => s.id),
        ...Array.from(patch.chartedSystems),
      ]);
    }
    if (patch.discoveredBodies) stateDiscovered = new Set(Array.from(patch.discoveredBodies));
    if ('activeMission' in patch) stateMission = patch.activeMission;
    if (!systemById.has(selectedSystemId)) {
      selectedSystemId = stateCurrentSystemId;
    }
    refreshVisualStates();
  }

  function open(statePatch = null) {
    if (disposed) return;
    if (statePatch) updateState(statePatch);
    if (!selectedSystemId) selectedSystemId = stateCurrentSystemId;
    openFlag = true;
    root.classList.add('is-open');
    resize();
    refreshVisualStates();
    lastTs = 0;
    if (!rafId) rafId = requestAnimationFrame(animate);
  }

  function close() {
    if (!openFlag) return;
    openFlag = false;
    root.classList.remove('is-open');
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function onWindowResize() {
    if (openFlag) resize();
  }
  window.addEventListener('resize', onWindowResize);

  function dispose() {
    disposed = true;
    close();
    window.removeEventListener('resize', onWindowResize);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    controls.dispose();
    for (const g of disposableGeos) g.dispose();
    for (const m of disposableMats) m.dispose();
    for (const t of disposableTex) t.dispose();
    renderer.dispose();
    root.remove();
  }

  refreshVisualStates();

  return {
    open,
    show: open,
    close,
    hide: close,
    isOpen: () => openFlag,
    updateState,
    selectSystem,
    resize,
    dispose,
  };
}
