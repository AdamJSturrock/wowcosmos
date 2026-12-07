// Diegetic 3D Interior Cockpit & Dynamic Camera System for Great Dark Beyond.
// Inspired by Elite Dangerous + Star Citizen + physics windscreen talisman charm:
// - Sculpted faction-themed 3D cockpit rig (legion/illidari, lightforged, naaru)
// - Animated 3D HOTAS flight stick (right) & sliding throttle lever (left)
// - 3D physics-swinging faction talisman hanging from upper canopy brow
// - 3 High-DPI live 20 Hz Canvas MFDs (3D Holographic Radar, Ship Telemetry, Target Lock)
// - Reactive interior lighting that flashes with weapon fire & nearby explosions
// - Spring-damped 3rd-person chase camera with boost FOV & right-click orbit inspection

const FACTION_THEMES = {
  lightforged: {
    id: 'lightforged',
    hullColor: 0x222736,
    hullEmissive: 0x090c14,
    trimColor: 0xf4c453,
    trimEmissive: 0x704c0f,
    accentHex: '#ffd76e',
    accentSoft: 'rgba(255, 215, 110, 0.28)',
    secondaryHex: '#7be3ff',
    glowColor: 0xffd56b,
    metalness: 0.76,
    roughness: 0.42,
    talisman: 'naaru-gold',
    mfdBg: '#0c101a',
  },
  legion: {
    id: 'legion',
    hullColor: 0x171b22,
    hullEmissive: 0x050e08,
    trimColor: 0x2e3940,
    trimEmissive: 0x145a28,
    accentHex: '#4eff7d',
    accentSoft: 'rgba(78, 255, 125, 0.25)',
    secondaryHex: '#ff8a3d',
    glowColor: 0x42ff74,
    metalness: 0.85,
    roughness: 0.34,
    talisman: 'fel-rune',
    mfdBg: '#07110d',
  },
  illidari: {
    id: 'illidari',
    hullColor: 0x141920,
    hullEmissive: 0x04120a,
    trimColor: 0x3b2f4a,
    trimEmissive: 0x1e6e35,
    accentHex: '#5dff8f',
    accentSoft: 'rgba(93, 255, 143, 0.26)',
    secondaryHex: '#c87cff',
    glowColor: 0x52ff88,
    metalness: 0.84,
    roughness: 0.32,
    talisman: 'fel-rune',
    mfdBg: '#081012',
  },
  naaru: {
    id: 'naaru',
    hullColor: 0x261f47,
    hullEmissive: 0x120b2e,
    trimColor: 0x9b82f2,
    trimEmissive: 0x274e78,
    accentHex: '#76e8ff',
    accentSoft: 'rgba(118, 232, 255, 0.26)',
    secondaryHex: '#d5a8ff',
    glowColor: 0x72e6ff,
    metalness: 0.65,
    roughness: 0.24,
    talisman: 'naaru-cyan',
    mfdBg: '#0b0c1c',
  },
};

function resolveTheme(faction = 'lightforged') {
  const key = String(faction || '').toLowerCase();
  if (key.includes('illidari') || key.includes('demon')) return FACTION_THEMES.illidari;
  if (key.includes('legion') || key.includes('fel')) return FACTION_THEMES.legion;
  if (key.includes('naaru') || key.includes('tempest') || key.includes('draenei') || key.includes('exodar') || key.includes('arcane')) {
    return FACTION_THEMES.naaru;
  }
  return FACTION_THEMES.lightforged;
}

function createGlassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  // Ultra-clean subtle diagonal specular corner sheen only (zero lines/grids/moiré!)
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, 'rgba(185, 222, 255, 0.055)');
  grad.addColorStop(0.24, 'rgba(255, 255, 255, 0.01)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.76, 'rgba(255, 255, 255, 0.01)');
  grad.addColorStop(1, 'rgba(180, 220, 255, 0.05)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  return canvas;
}

export function createCockpitAndCamera({ THREE, scene, camera }) {
  let mode = 'third'; // 'third' | 'first'
  let theme = FACTION_THEMES.lightforged;
  let shipFaction = 'lightforged';

  // Camera rig state
  let shipRadius = 5.2;
  const chasePos = new THREE.Vector3(0, 3.2, 13);
  const chaseLook = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const tmpForward = new THREE.Vector3();
  const tmpUp = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpOffset = new THREE.Vector3();
  const tmpVec = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const invShipQuat = new THREE.Quaternion();

  // Mouse-drag tactical camera orbit (3rd-person) & cockpit head-look (1st-person)
  let orbitActive = false;
  let orbitHoldTimer = 0;
  let orbitYaw = 0;
  let orbitPitch = 0.22;
  let orbitDistanceScale = 1.0;
  let headYaw = 0;
  let headPitch = 0;
  const headEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const headQuat = new THREE.Quaternion();

  // Camera trauma / screen shake
  let trauma = 0;
  let shakeTime = 0;

  // Inertial cockpit sway + weapon recoil
  const swayPos = new THREE.Vector3();
  const swayRot = new THREE.Vector3();
  let recoilZ = 0;
  let damageFlash = 0;
  let weaponFlash = 0;
  let explosionFlash = 0;
  const explosionFlashColor = new THREE.Color(0x55ff88);

  // 2-axis damped pendulum state for the hanging faction talisman
  let talismanAngleX = 0;
  let talismanAngleZ = 0;
  let talismanVelX = 0;
  let talismanVelZ = 0;
  let talismanSpin = 0;

  // Root cockpit group attached to camera
  const cockpitRoot = new THREE.Group();
  cockpitRoot.name = 'CockpitInteriorRig';
  cockpitRoot.visible = false;
  camera.add(cockpitRoot);
  if (!camera.parent) {
    scene.add(camera);
  }

  // Sub-groups for inertial sway & dynamic parts
  const rigSwayGroup = new THREE.Group();
  cockpitRoot.add(rigSwayGroup);

  const structureGroup = new THREE.Group();
  rigSwayGroup.add(structureGroup);

  // Dynamic interior lights (controlled intensity so bloom never washes out the throttle or MFDs)
  const ambientDashLight = new THREE.PointLight(theme.glowColor, 0.78, 3.0, 1.8);
  ambientDashLight.position.set(0, -0.14, -0.68);
  rigSwayGroup.add(ambientDashLight);

  const rimFillLight = new THREE.PointLight(0xa6c8ff, 0.42, 3.8, 1.7);
  rimFillLight.position.set(0, 0.45, -0.35);
  rigSwayGroup.add(rimFillLight);

  const reactiveFlashLight = new THREE.PointLight(0xffd56b, 0, 5.5, 1.2);
  reactiveFlashLight.position.set(0, 0.18, -0.42);
  rigSwayGroup.add(reactiveFlashLight);

  // Shared anti-glare tactical PBR materials (satin/matte roughness prevents blinding orbital sun specular bloom!)
  const hullMat = new THREE.MeshStandardMaterial({
    color: theme.hullColor,
    emissive: theme.hullEmissive,
    metalness: Math.min(0.42, theme.metalness),
    roughness: Math.max(0.70, theme.roughness),
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x121620,
    metalness: 0.40,
    roughness: 0.74,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: theme.trimColor,
    emissive: theme.trimEmissive,
    emissiveIntensity: 0.14,
    metalness: 0.46,
    roughness: 0.62,
  });
  const glowStripMat = new THREE.MeshStandardMaterial({
    color: theme.trimColor,
    emissive: theme.glowColor,
    emissiveIntensity: 0.24,
    metalness: 0.20,
    roughness: 0.68,
  });
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0x8ef5ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // ── 1. SCULPTED 3D INTERIOR COCKPIT GEOMETRY ──────────────────────────
  function addBox(parent, w, h, d, mat, pos, rot) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(mesh);
    return mesh;
  }

  // Main angled lower dashboard deck + glare-shield cowling (recessed cleanly below all 3 MFDs so ZERO rows clip!)
  addBox(structureGroup, 1.56, 0.20, 0.36, hullMat, [0, -0.61, -1.16], [-0.22, 0, 0]);
  addBox(structureGroup, 1.42, 0.036, 0.32, darkMetalMat, [0, -0.50, -1.18], [-0.14, 0, 0]);
  // Beveled gold/runic cowl brow ridge along dashboard top edge
  addBox(structureGroup, 0.52, 0.016, 0.032, trimMat, [0, -0.172, -1.03], [0, 0, 0]);
  addBox(structureGroup, 0.44, 0.006, 0.016, glowStripMat, [0, -0.166, -1.01], [0, 0, 0]);

  // Left & Right Wing Side Consoles (matte anti-glare deck + slim beveled edge trim)
  for (const side of [-1, 1]) {
    addBox(structureGroup, 0.46, 0.18, 0.72, hullMat, [side * 0.76, -0.56, -0.78], [-0.14, -side * 0.26, side * 0.12]);
    addBox(structureGroup, 0.42, 0.022, 0.64, darkMetalMat, [side * 0.74, -0.46, -0.77], [-0.14, -side * 0.26, side * 0.12]);
    addBox(structureGroup, 0.022, 0.024, 0.64, trimMat, [side * 0.54, -0.455, -0.77], [-0.14, -side * 0.26, side * 0.12]);
    // Illuminated keypad strip on wing consoles
    for (let k = 0; k < 4; k++) {
      addBox(
        structureGroup,
        0.045,
        0.012,
        0.032,
        glowStripMat,
        [side * (0.64 + (k % 2) * 0.07), -0.455 - k * 0.008, -0.84 + Math.floor(k / 2) * 0.06],
        [-0.14, -side * 0.26, side * 0.12],
      );
    }

    // Tapered, dark beveled obsidian/titanium PBR A-Pillar struts (no flat bright ladders!)
    const pillarLower = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.056, 0.72, 6), darkMetalMat);
    pillarLower.position.set(side * 1.07, -0.22, -1.05);
    pillarLower.rotation.set(0.08, -side * 0.18, side * 0.14);
    structureGroup.add(pillarLower);

    const pillarUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.68, 6), hullMat);
    pillarUpper.position.set(side * 0.99, 0.34, -1.06);
    pillarUpper.rotation.set(0.11, -side * 0.16, side * 0.16);
    structureGroup.add(pillarUpper);

    // Beveled metallic inner trim rib along A-pillar
    addBox(structureGroup, 0.018, 1.24, 0.022, trimMat, [side * 1.015, 0.06, -1.02], [0.09, -side * 0.17, side * 0.15]);

    // Confine subtle glowing runic accents strictly to 2 recessed structural joint notches
    addBox(structureGroup, 0.044, 0.034, 0.052, darkMetalMat, [side * 1.03, 0.08, -1.045], [0.09, -side * 0.17, side * 0.15]);
    addBox(structureGroup, 0.014, 0.022, 0.016, glowStripMat, [side * 1.005, 0.08, -1.018], [0.09, -side * 0.17, side * 0.15]);
    addBox(structureGroup, 0.014, 0.018, 0.016, glowStripMat, [side * 0.96, 0.50, -1.02], [0.11, -side * 0.16, side * 0.16]);

    // Lower diagonal side-sill brace connecting A-pillar to console
    addBox(structureGroup, 0.058, 0.44, 0.075, darkMetalMat, [side * 0.96, -0.48, -0.92], [0.48, -side * 0.24, side * 0.36]);

    // Upper angled canopy corner gussets
    addBox(structureGroup, 0.34, 0.05, 0.07, darkMetalMat, [side * 0.78, 0.615, -1.04], [0.12, -side * 0.15, -side * 0.14]);
  }

  // Upper Canopy Brow Crossbar (dark beveled titanium + subtle recessed gold/trim edge)
  addBox(structureGroup, 1.88, 0.064, 0.095, darkMetalMat, [0, 0.665, -1.05], [0.15, 0, 0]);
  addBox(structureGroup, 1.48, 0.016, 0.032, trimMat, [0, 0.632, -1.01], [0.15, 0, 0]);

  // Subtle Canopy Glass Glint Plane + Shield Damage Spark Plane
  const glassTex = new THREE.CanvasTexture(createGlassTexture());
  glassTex.colorSpace = THREE.SRGBColorSpace;
  const glassPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 1.25),
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glassPlane.position.set(0, 0.06, -1.02);
  structureGroup.add(glassPlane);

  const sparkArcLeft = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.15, 6), sparkMat);
  sparkArcLeft.position.set(-0.74, 0.24, -0.98);
  structureGroup.add(sparkArcLeft);
  const sparkArcRight = new THREE.Mesh(new THREE.RingGeometry(0.10, 0.13, 6), sparkMat);
  sparkArcRight.position.set(0.76, -0.14, -0.98);
  structureGroup.add(sparkArcRight);

  // Faction-specific architectural accents (rebuilt cleanly on setFaction)
  const factionOrnamentsGroup = new THREE.Group();
  structureGroup.add(factionOrnamentsGroup);

  // ── 2. ANIMATED 3D HOTAS CONTROLS (RIGHT STICK + LEFT THROTTLE) ───────
  // Right-hand Flight Stick framed clearly in lower-right foreground (clear of Right MFD!)
  const stickBase = new THREE.Group();
  stickBase.position.set(0.565, -0.44, -0.66);
  stickBase.scale.setScalar(1.12);
  rigSwayGroup.add(stickBase);

  const gimbalRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013, 10, 22), trimMat);
  gimbalRing.rotation.x = Math.PI / 2;
  stickBase.add(gimbalRing);

  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.062, 0.056, 12), darkMetalMat);
  boot.position.y = 0.022;
  stickBase.add(boot);

  const stickPivot = new THREE.Group();
  stickPivot.position.y = 0.038;
  stickBase.add(stickPivot);

  // Sculpted ergonomic tapered grip shaft + palm rest
  const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.026, 0.155, 10), darkMetalMat);
  stickShaft.position.y = 0.078;
  stickShaft.rotation.x = 0.14;
  stickPivot.add(stickShaft);

  const palmRest = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.016, 0.046), trimMat);
  palmRest.position.set(0.008, 0.042, 0.012);
  stickPivot.add(palmRest);

  const stickHead = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.068, 8), darkMetalMat);
  stickHead.position.set(0, 0.162, 0.016);
  stickHead.rotation.x = 0.2;
  stickPivot.add(stickHead);

  const stickCollar = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 8, 16), trimMat);
  stickCollar.position.set(0, 0.132, 0.011);
  stickCollar.rotation.x = Math.PI / 2 + 0.2;
  stickPivot.add(stickCollar);

  // Top thumb hat switch + collar ring
  const stickHat = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.018, 8), trimMat);
  stickHat.position.set(-0.006, 0.198, 0.012);
  stickPivot.add(stickHat);

  // Distinct red/gold trigger guard & illuminated trigger LED
  const stickTriggerMat = new THREE.MeshBasicMaterial({ color: 0xff5544 });
  const stickTriggerLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.016), stickTriggerMat);
  stickTriggerLed.position.set(0, 0.152, -0.018);
  stickPivot.add(stickTriggerLed);

  // Left-hand Throttle Lever framed clearly in lower-left foreground (clear of Left MFD!)
  const throttleBase = new THREE.Group();
  throttleBase.position.set(-0.555, -0.44, -0.66);
  throttleBase.rotation.y = 0.22;
  throttleBase.scale.setScalar(1.12);
  rigSwayGroup.add(throttleBase);

  addBox(throttleBase, 0.12, 0.032, 0.24, darkMetalMat, [0, 0, 0]);
  addBox(throttleBase, 0.016, 0.012, 0.21, trimMat, [-0.038, 0.018, 0]);
  addBox(throttleBase, 0.016, 0.012, 0.21, trimMat, [0.038, 0.018, 0]);

  const throttlePips = [];
  for (let i = 0; i < 6; i++) {
    const pipMat = new THREE.MeshStandardMaterial({
      color: theme.trimColor,
      emissive: theme.glowColor,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.28,
      roughness: 0.68,
      metalness: 0.20,
    });
    const pip = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.008, 0.016), pipMat);
    pip.position.set(0.058, 0.022, 0.085 - i * 0.034);
    throttleBase.add(pip);
    throttlePips.push(pipMat);
  }

  const throttleSlider = new THREE.Group();
  throttleSlider.position.set(0, 0.025, 0);
  throttleBase.add(throttleSlider);

  // Sculpted twin-arm throttle levers & dual ergonomic handles
  addBox(throttleSlider, 0.020, 0.092, 0.032, hullMat, [-0.028, 0.045, 0], [-0.22, 0, 0]);
  addBox(throttleSlider, 0.020, 0.092, 0.032, hullMat, [0.028, 0.045, 0], [-0.22, 0, 0]);
  const throttleGripL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.056, 12), darkMetalMat);
  throttleGripL.rotation.z = Math.PI / 2;
  throttleGripL.position.set(-0.032, 0.092, -0.012);
  throttleSlider.add(throttleGripL);
  const throttleGripR = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.056, 12), darkMetalMat);
  throttleGripR.rotation.z = Math.PI / 2;
  throttleGripR.position.set(0.032, 0.092, -0.012);
  throttleSlider.add(throttleGripR);
  addBox(throttleSlider, 0.115, 0.012, 0.014, trimMat, [0, 0.112, -0.016]);
  addBox(throttleSlider, 0.088, 0.008, 0.010, glowStripMat, [0, 0.116, -0.010]);

  // ── 3. 3D PHYSICS-SWINGING FACTION TALISMAN (COMPACT & BELOW COMPASS) ─
  const talismanAnchor = new THREE.Group();
  talismanAnchor.position.set(0, 0.625, -0.99);
  rigSwayGroup.add(talismanAnchor);

  // Visible sculpted metallic ceiling mount bracket + collar
  addBox(talismanAnchor, 0.065, 0.022, 0.042, darkMetalMat, [0, 0.012, 0]);
  const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.020, 8), trimMat);
  talismanAnchor.add(clasp);

  const talismanPendulum = new THREE.Group();
  talismanAnchor.add(talismanPendulum);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.082, 6), trimMat);
  cord.position.y = -0.042;
  talismanPendulum.add(cord);

  const talismanCharmGroup = new THREE.Group();
  talismanCharmGroup.position.y = -0.094;
  talismanCharmGroup.scale.setScalar(0.72);
  talismanPendulum.add(talismanCharmGroup);

  function rebuildTalismanAndOrnaments() {
    while (talismanCharmGroup.children.length) {
      const c = talismanCharmGroup.children.pop();
      c.geometry?.dispose?.();
      c.material?.dispose?.();
    }
    while (factionOrnamentsGroup.children.length) {
      const c = factionOrnamentsGroup.children.pop();
      c.geometry?.dispose?.();
      c.material?.dispose?.();
    }

    if (theme.talisman === 'fel-rune') {
      // Jagged obsidian-framed glowing emerald Fel Rune Crystal
      const coreMat = new THREE.MeshBasicMaterial({ color: 0x6dff93 });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), coreMat);
      core.scale.set(0.75, 1.55, 0.75);
      talismanCharmGroup.add(core);

      const cageMat = new THREE.MeshStandardMaterial({
        color: 0x1a1e24,
        metalness: 0.9,
        roughness: 0.25,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 6, 6), cageMat);
      ring.rotation.y = Math.PI / 6;
      talismanCharmGroup.add(ring);

      const halo = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.038, 0),
        new THREE.MeshBasicMaterial({
          color: 0x3eff70,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      halo.scale.set(0.95, 1.65, 0.95);
      talismanCharmGroup.add(halo);

      // Jagged Legion/Illidari spikes on upper brow corners
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 5), hullMat);
        horn.position.set(side * 0.88, 0.56, -1.01);
        horn.rotation.z = side * 0.85;
        factionOrnamentsGroup.add(horn);
      }
    } else {
      // Radiant miniature Naaru Crystal Prism (Lightforged gold or Naaru cyan)
      const isCyan = theme.talisman === 'naaru-cyan';
      const primaryColor = isCyan ? 0x8df0ff : 0xffe07d;
      const secondaryColor = isCyan ? 0xcfa3ff : 0xfff5cc;

      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.026, 0),
        new THREE.MeshBasicMaterial({ color: secondaryColor }),
      );
      core.scale.set(0.65, 1.6, 0.65);
      talismanCharmGroup.add(core);

      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.018, 0),
          new THREE.MeshBasicMaterial({ color: primaryColor }),
        );
        wing.scale.set(0.42, 1.35, 0.42);
        wing.position.set(side * 0.034, 0.005, 0);
        wing.rotation.z = -side * 0.32;
        talismanCharmGroup.add(wing);
      }

      const aura = new THREE.Mesh(
        new THREE.RingGeometry(0.036, 0.043, 24),
        new THREE.MeshBasicMaterial({
          color: primaryColor,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      talismanCharmGroup.add(aura);

      // Swept crystalline chevron fins along upper brow
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), trimMat);
        fin.scale.set(2.4, 0.35, 0.5);
        fin.position.set(side * 0.56, 0.62, -1.01);
        fin.rotation.z = -side * 0.16;
        factionOrnamentsGroup.add(fin);
      }
    }
  }

  // ── 4. THREE LIVE HIGH-DPI 20 HZ CANVAS MFD MONITORS ──────────────────
  function createMFD(width3D, height3D, canvasW, canvasH, pos, rot) {
    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    const group = new THREE.Group();
    group.position.set(pos[0], pos[1], pos[2]);
    group.rotation.set(rot[0], rot[1], rot[2]);
    rigSwayGroup.add(group);

    // Sculpted bezel housing
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(width3D + 0.034, height3D + 0.034, 0.026),
      darkMetalMat,
    );
    bezel.position.z = -0.015;
    group.add(bezel);

    const trimFrame = new THREE.Mesh(
      new THREE.BoxGeometry(width3D + 0.042, height3D + 0.042, 0.012),
      trimMat,
    );
    trimFrame.position.z = -0.022;
    group.add(trimFrame);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(width3D, height3D),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    group.add(screen);

    return { canvas, ctx, texture, group };
  }

  // 2x High-DPI crisp Canvas MFDs angled cleanly toward the pilot & lifted fully clear of dash lip
  const centerMFD = createMFD(0.43, 0.28, 896, 584, [0, -0.315, -0.90], [-0.22, 0, 0]);
  const leftMFD = createMFD(0.36, 0.25, 720, 520, [-0.415, -0.305, -0.84], [-0.20, 0.34, 0.04]);
  const rightMFD = createMFD(0.36, 0.25, 720, 520, [0.415, -0.305, -0.84], [-0.20, -0.34, -0.04]);

  let mfdTimer = 0;
  let radarSweep = 0;

  function formatShortTargetName(target) {
    if (!target) return 'HOSTILE';
    const type = String(target.type || '').toLowerCase();
    if (type === 'battleship') return 'LEGION CRUISER';
    if (type === 'corvette') return 'LEGION CORVETTE';
    if (type === 'fighter') return 'LEGION FIGHTER';
    return String(target.name || 'HOSTILE').toUpperCase().slice(0, 18);
  }

  function formatMfdDist(m) {
    if (m == null) return '---';
    return m >= 1000 ? `${(m / 1000).toFixed(1)} KM` : `${Math.round(m)} M`;
  }

  function drawCenterRadar(state) {
    const { ctx, canvas } = centerMFD;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.54;
    const rx = w * 0.41;
    const ry = h * 0.32;

    ctx.fillStyle = theme.mfdBg;
    ctx.fillRect(0, 0, w, h);

    // Subtle holographic radial glow
    const bg = ctx.createRadialGradient(cx, cy, 16, cx, cy, rx * 1.15);
    bg.addColorStop(0, theme.accentSoft);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Crisp 2x Header bar
    ctx.fillStyle = theme.accentHex;
    ctx.font = 'bold 24px "DM Sans", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TACTICAL HOLO-RADAR', 24, 38);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d8e4f8';
    ctx.fillText(String(state.systemName || 'GREAT DARK').toUpperCase().slice(0, 18), w - 24, 38);

    // Concentric tilted perspective range rings
    ctx.save();
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, (rx * i) / 3, (ry * i) / 3, 0, 0, Math.PI * 2);
      ctx.strokeStyle = i === 3 ? theme.accentHex : 'rgba(180, 210, 255, 0.26)';
      ctx.lineWidth = i === 3 ? 3 : 2;
      ctx.stroke();
    }

    // Crosshairs & forward FOV cone
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy);
    ctx.lineTo(cx + rx, cy);
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx, cy + ry);
    ctx.stroke();

    // Forward firing arc cone
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - rx * 0.44, cy - ry * 0.9);
    ctx.lineTo(cx + rx * 0.44, cy - ry * 0.9);
    ctx.closePath();
    ctx.fillStyle = theme.accentSoft;
    ctx.fill();

    // Sweeping scanner spoke
    const sx = cx + Math.cos(radarSweep) * rx;
    const sy = cy + Math.sin(radarSweep) * ry;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(sx, sy);
    ctx.strokeStyle = theme.accentHex;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Plot 3D-projected radar contacts relative to player ship orientation
    const shipPos = state.shipPosition;
    const shipQuat = state.shipQuaternion;
    const radarRange = 1200;

    if (shipPos && shipQuat) {
      invShipQuat.copy(shipQuat).invert();

      const plotContact = (worldPos, color, shape, size = 8, isTarget = false) => {
        tmpVec.copy(worldPos).sub(shipPos).applyQuaternion(invShipQuat);
        const nx = Math.max(-1, Math.min(1, tmpVec.x / radarRange));
        const nz = Math.max(-1, Math.min(1, tmpVec.z / radarRange));
        const ny = Math.max(-1, Math.min(1, tmpVec.y / (radarRange * 0.65)));
        const r2 = nx * nx + nz * nz;
        const clampR = r2 > 0.94 ? Math.sqrt(0.94 / r2) : 1;
        const px = cx + nx * clampR * rx;
        const baseY = cy + nz * clampR * ry;
        const elev = ny * 68;
        const py = baseY - elev;

        // Elevation stalk (Elite Dangerous style!)
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(px, baseY);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, baseY, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (isTarget) {
          ctx.strokeStyle = '#fff5b8';
          ctx.lineWidth = 3.2;
          ctx.strokeRect(px - size - 6, py - size - 6, (size + 6) * 2, (size + 6) * 2);
        }

        ctx.fillStyle = color;
        if (shape === 'planet') {
          ctx.beginPath();
          ctx.arc(px, py, size, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (shape === 'capital') {
          ctx.beginPath();
          ctx.moveTo(px, py - size * 1.4);
          ctx.lineTo(px + size * 1.3, py);
          ctx.lineTo(px, py + size * 1.4);
          ctx.lineTo(px - size * 1.3, py);
          ctx.closePath();
          ctx.fill();
        } else if (shape === 'beacon') {
          ctx.beginPath();
          ctx.moveTo(px, py - size * 1.2);
          ctx.lineTo(px + size, py + size);
          ctx.lineTo(px - size, py + size);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(px - size * 0.75, py - size * 0.75, size * 1.5, size * 1.5);
        }
      };

      if (Array.isArray(state.planets)) {
        for (const p of state.planets) {
          if (!p?.position) continue;
          tmpVec.copy(p.position).sub(shipPos).multiplyScalar(0.15).add(shipPos);
          plotContact(tmpVec, p.color || '#68b8ff', 'planet', 9, false);
        }
      }
      if (state.missionBeacon) {
        plotContact(state.missionBeacon, '#ffe156', 'beacon', 9, false);
      }
      if (Array.isArray(state.enemies)) {
        for (const enemy of state.enemies) {
          if (!enemy?.alive || !enemy.position) continue;
          const isCap = enemy.type === 'battleship';
          const isLocked = state.target && state.target.id === enemy.id;
          plotContact(
            enemy.position,
            isCap ? '#ff3b57' : '#ff6b4a',
            isCap ? 'capital' : 'fighter',
            isCap ? 11 : 7,
            isLocked,
          );
        }
      }
    }

    // Center player ship chevron
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx + 12, cy + 10);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx - 12, cy + 10);
    ctx.closePath();
    ctx.fill();

    // Footer status (2x bold)
    ctx.fillStyle = 'rgba(220, 236, 255, 0.88)';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'left';
    const hostiles = state.enemies ? state.enemies.filter(e => e.alive).length : 0;
    ctx.fillText(`HOSTILES: ${hostiles}`, 24, h - 20);
    ctx.textAlign = 'right';
    ctx.fillText(`SPD ${Math.round(state.speed || 0)} M/S`, w - 24, h - 20);
    ctx.restore();

    centerMFD.texture.needsUpdate = true;
  }

  function drawLeftShipMFD(state) {
    const { ctx, canvas } = leftMFD;
    const w = canvas.width;
    const h = canvas.height;
    const shieldPct = Math.max(0, Math.min(1, state.shieldPct ?? 1));
    const hullPct = Math.max(0, Math.min(1, state.hullPct ?? 1));

    ctx.fillStyle = theme.mfdBg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = theme.accentHex;
    ctx.font = 'bold 24px "DM Sans", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('VESSEL INTEGRITY', 26, 44);

    // Holographic wireframe ship silhouette + Shield & Hull arc meters
    const cx = w * 0.35;
    const cy = h * 0.54;

    // Outer shield arc
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(85, 190, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, 122, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();

    ctx.strokeStyle = shieldPct < 0.25 ? '#ff5566' : '#58d2ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 122, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * shieldPct);
    ctx.stroke();

    // Inner hull arc
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255, 210, 110, 0.15)';
    ctx.beginPath();
    ctx.arc(cx, cy, 98, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();

    ctx.strokeStyle = hullPct < 0.35 ? '#ff4444' : theme.accentHex;
    ctx.beginPath();
    ctx.arc(cx, cy, 98, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * hullPct);
    ctx.stroke();

    // Wireframe ship silhouette
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = theme.accentHex;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(26, -12);
    ctx.lineTo(64, 32);
    ctx.lineTo(28, 28);
    ctx.lineTo(18, 56);
    ctx.lineTo(0, 40);
    ctx.lineTo(-18, 56);
    ctx.lineTo(-28, 28);
    ctx.lineTo(-64, 32);
    ctx.lineTo(-26, -12);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(0, 40);
    ctx.moveTo(-26, -12);
    ctx.lineTo(26, -12);
    ctx.stroke();
    ctx.restore();

    // Right column: Enlarged 2x Shield/Hull readouts + Power Distribution Bars
    const rx = w * 0.62;
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = '#7adfff';
    ctx.fillText(`SHD  ${Math.round(shieldPct * 100)}%`, rx, 112);
    ctx.fillStyle = theme.accentHex;
    ctx.fillText(`HULL ${Math.round(hullPct * 100)}%`, rx, 152);

    const bars = [
      { label: 'WEP', val: state.firing ? 0.95 : 0.72, color: '#ff9452' },
      { label: 'ENG', val: state.boosting ? 1.0 : 0.45 + (state.throttle || 0) * 0.45, color: theme.accentHex },
      { label: 'SHD', val: 0.4 + shieldPct * 0.55, color: '#64d2ff' },
    ];
    bars.forEach((b, idx) => {
      const y = 212 + idx * 72;
      ctx.fillStyle = '#d4e2fa';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(b.label, rx, y);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(rx, y + 12, 204, 20);
      ctx.fillStyle = b.color;
      ctx.fillRect(rx, y + 12, 204 * Math.min(1, b.val), 20);
    });

    ctx.fillStyle = 'rgba(220,236,255,0.85)';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(String(state.shipName || 'STARSHIP').toUpperCase().slice(0, 20), 26, h - 22);

    leftMFD.texture.needsUpdate = true;
  }

  function drawRightTargetMFD(state) {
    const { ctx, canvas } = rightMFD;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = theme.mfdBg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = theme.accentHex;
    ctx.font = 'bold 24px "DM Sans", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TARGET & WEAPONS', 26, 44);

    const target = state.target;
    if (target && target.alive) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = 'bold 26px "DM Sans", sans-serif';
      // Crisp short class title that NEVER truncates with ellipsis!
      ctx.fillText(formatShortTargetName(target), 26, 92);

      ctx.fillStyle = '#c8d6ee';
      ctx.font = 'bold 21px monospace';
      const dist = formatMfdDist(state.targetDistance);
      ctx.fillText(`LOCK: ${String(target.type || 'FIGHTER').toUpperCase()}`, 26, 130);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe17a';
      ctx.fillText(dist, w - 42, 130);
      ctx.textAlign = 'left';

      // Target Shield & Hull bars
      const tShd = target.maxShield > 0 ? Math.max(0, target.shield / target.maxShield) : 0;
      const tHull = target.maxHp > 0 ? Math.max(0, target.hp / target.maxHp) : 0;

      ctx.fillStyle = 'rgba(90, 200, 255, 0.16)';
      ctx.fillRect(26, 152, w - 68, 20);
      ctx.fillStyle = '#58d2ff';
      ctx.fillRect(26, 152, (w - 68) * tShd, 20);

      ctx.fillStyle = 'rgba(255, 85, 85, 0.18)';
      ctx.fillRect(26, 184, w - 68, 24);
      ctx.fillStyle = '#ff4f5e';
      ctx.fillRect(26, 184, (w - 68) * tHull, 24);
    } else {
      ctx.fillStyle = 'rgba(200, 218, 245, 0.72)';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('NO HOSTILE LOCK [T]', 26, 124);
      ctx.fillStyle = 'rgba(180, 200, 235, 0.45)';
      ctx.font = '20px monospace';
      ctx.fillText('SCANNING SECTOR...', 26, 166);
    }

    // Divider
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 238);
    ctx.lineTo(w - 42, 238);
    ctx.stroke();

    // Throttle, Boost & Weapon Heat Gauges (2x crisp bold)
    const gauges = [
      { label: 'THROTTLE', val: state.throttle ?? 0.3, color: theme.accentHex },
      { label: 'BOOST CAP', val: state.boostEnergy ?? 1, color: '#5be2ff' },
      { label: 'WPN HEAT', val: state.weaponHeat ?? 0, color: (state.weaponHeat || 0) > 0.78 ? '#ff4444' : '#ffad4d' },
    ];
    gauges.forEach((g, idx) => {
      const y = 278 + idx * 62;
      ctx.fillStyle = '#d4e2fa';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(g.label, 26, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(Math.max(0, Math.min(1, g.val)) * 100)}%`, w - 42, y);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(26, y + 10, w - 68, 16);
      ctx.fillStyle = g.color;
      ctx.fillRect(26, y + 10, (w - 68) * Math.max(0, Math.min(1, g.val)), 16);
    });

    rightMFD.texture.needsUpdate = true;
  }

  function setFaction(faction) {
    shipFaction = faction || 'lightforged';
    theme = resolveTheme(shipFaction);
    hullMat.color.setHex(theme.hullColor);
    hullMat.emissive.setHex(theme.hullEmissive);
    hullMat.metalness = Math.min(0.42, theme.metalness);
    hullMat.roughness = Math.max(0.70, theme.roughness);
    trimMat.color.setHex(theme.trimColor);
    trimMat.emissive.setHex(theme.trimEmissive);
    glowStripMat.color.setHex(theme.trimColor);
    glowStripMat.emissive.setHex(theme.glowColor);
    stickTriggerMat.color.setHex(theme.glowColor);
    for (const p of throttlePips) {
      p.color.setHex(theme.trimColor);
      p.emissive.setHex(theme.glowColor);
    }
    ambientDashLight.color.setHex(theme.glowColor);
    rebuildTalismanAndOrnaments();
  }

  setFaction('lightforged');

  function setMode(nextMode) {
    mode = nextMode === 'first' ? 'first' : 'third';
    cockpitRoot.visible = mode === 'first';
    return mode;
  }

  function addTrauma(amount) {
    trauma = Math.min(1.0, trauma + amount);
  }

  function triggerRecoil(strength = 0.035) {
    recoilZ = Math.min(0.08, recoilZ + strength);
    weaponFlash = Math.min(1.0, weaponFlash + 0.65);
    talismanVelX += strength * 12;
  }

  function triggerDamageFlash(intensity = 0.85) {
    damageFlash = Math.min(1.0, damageFlash + intensity);
    addTrauma(0.32 * intensity);
    talismanVelZ += (Math.random() - 0.5) * 14 * intensity;
    talismanVelX += (Math.random() - 0.5) * 10 * intensity;
  }

  function triggerExplosionFlash(colorHex = 0x62ff88, intensity = 1.0) {
    explosionFlashColor.setHex(colorHex);
    explosionFlash = Math.min(1.4, Math.max(explosionFlash, intensity));
  }

  function handleOrbitPointer(dx, dy, active) {
    orbitActive = Boolean(active);
    if (orbitActive) {
      orbitHoldTimer = 2.8;
      if (mode === 'third') {
        orbitYaw -= dx * 0.0068;
        orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.0055, -0.55, 0.95);
      } else {
        headYaw = THREE.MathUtils.clamp(headYaw - dx * 0.0045, -0.34, 0.34);
        headPitch = THREE.MathUtils.clamp(headPitch - dy * 0.0038, -0.22, 0.24);
      }
    }
  }

  function handleOrbitZoom(deltaY) {
    if (mode === 'third') {
      orbitDistanceScale = THREE.MathUtils.clamp(orbitDistanceScale + deltaY * 0.0008, 0.62, 1.85);
    }
  }

  function setShipRadius(r) {
    if (Number.isFinite(r) && r > 0.5) {
      shipRadius = THREE.MathUtils.clamp(r, 2.8, 12.0);
    }
  }

  function snapToShip(shipPos, shipQuat) {
    if (!shipPos || !shipQuat) return;
    tmpForward.set(0, 0, -1).applyQuaternion(shipQuat);
    tmpUp.set(0, 1, 0).applyQuaternion(shipQuat);
    const dist = shipRadius * 2.45;
    const height = shipRadius * 0.54;
    chasePos.copy(shipPos).addScaledVector(tmpForward, -dist).addScaledVector(tmpUp, height);
    chaseLook.copy(shipPos).addScaledVector(tmpForward, 32).addScaledVector(tmpUp, 0.7);
    camera.position.copy(chasePos);
    camera.up.copy(tmpUp);
    camera.lookAt(chaseLook);
  }

  function update(dt, state = {}) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const shipPos = state.shipPosition;
    const shipQuat = state.shipQuaternion;
    const pitchIn = state.pitchInput || 0;
    const yawIn = state.yawInput || 0;
    const rollIn = state.rollInput || 0;
    const throttle = state.throttle ?? 0.35;
    const boosting = Boolean(state.boosting);
    const firing = Boolean(state.firing);

    // Decay trauma & flashes
    trauma = Math.max(0, trauma - safeDt * 1.45);
    shakeTime += safeDt * 38;
    recoilZ = THREE.MathUtils.lerp(recoilZ, 0, 1 - Math.exp(-14 * safeDt));
    damageFlash = Math.max(0, damageFlash - safeDt * 2.4);
    weaponFlash = Math.max(0, weaponFlash - safeDt * 9.5);
    explosionFlash = Math.max(0, explosionFlash - safeDt * 3.2);

    // Dynamic FOV widening on afterburner boost (preserve hero starship presence at full speed!)
    const targetFov = mode === 'first'
      ? (boosting ? 73 : 66)
      : (boosting ? 70 : 64);
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6.5 * safeDt));
      camera.updateProjectionMatrix();
    }

    if (shipPos && shipQuat) {
      tmpForward.set(0, 0, -1).applyQuaternion(shipQuat);
      tmpUp.set(0, 1, 0).applyQuaternion(shipQuat);
      tmpRight.set(1, 0, 0).applyQuaternion(shipQuat);

      if (mode === 'first') {
        cockpitRoot.visible = true;
        // Smooth head-look decay when mouse isn't dragging inside cockpit
        if (!orbitActive) {
          orbitHoldTimer = Math.max(0, orbitHoldTimer - safeDt);
          if (orbitHoldTimer <= 0) {
            const kHead = 1 - Math.exp(-4.0 * safeDt);
            headYaw = THREE.MathUtils.lerp(headYaw, 0, kHead);
            headPitch = THREE.MathUtils.lerp(headPitch, 0, kHead);
          }
        }
        // Position camera cleanly inside the vessel cockpit brow + optional head-look pan
        camera.position.copy(shipPos)
          .addScaledVector(tmpUp, 1.15)
          .addScaledVector(tmpForward, 1.85);
        headEuler.set(headPitch, headYaw, 0, 'YXZ');
        headQuat.setFromEuler(headEuler);
        camera.quaternion.copy(shipQuat).multiply(headQuat);

        // Apply camera trauma shake
        if (trauma > 0.002) {
          const shake = trauma * trauma;
          camera.position.addScaledVector(tmpRight, Math.sin(shakeTime * 1.3) * 0.22 * shake);
          camera.position.addScaledVector(tmpUp, Math.cos(shakeTime * 1.7) * 0.22 * shake);
        }

        // Inertial cockpit G-force sway & recoil
        const targetSwayX = -yawIn * 0.045 - rollIn * 0.032;
        const targetSwayY = -pitchIn * 0.035;
        const targetSwayZ = (boosting ? 0.048 : 0) + recoilZ;
        const kSway = 1 - Math.exp(-8.5 * safeDt);
        swayPos.x = THREE.MathUtils.lerp(swayPos.x, targetSwayX, kSway);
        swayPos.y = THREE.MathUtils.lerp(swayPos.y, targetSwayY, kSway);
        swayPos.z = THREE.MathUtils.lerp(swayPos.z, targetSwayZ, kSway);

        swayRot.x = THREE.MathUtils.lerp(swayRot.x, pitchIn * 0.042, kSway);
        swayRot.y = THREE.MathUtils.lerp(swayRot.y, -yawIn * 0.052, kSway);
        swayRot.z = THREE.MathUtils.lerp(swayRot.z, rollIn * 0.068, kSway);

        rigSwayGroup.position.copy(swayPos);
        rigSwayGroup.rotation.set(swayRot.x, swayRot.y, swayRot.z);

        // Animate 3D HOTAS right-hand Flight Stick
        const kHotas = 1 - Math.exp(-15 * safeDt);
        stickPivot.rotation.x = THREE.MathUtils.lerp(stickPivot.rotation.x, -pitchIn * 0.38, kHotas);
        stickPivot.rotation.z = THREE.MathUtils.lerp(stickPivot.rotation.z, -(rollIn * 0.34 + yawIn * 0.24), kHotas);
        stickTriggerMat.color.setHex(firing ? 0xffffff : theme.glowColor);

        // Animate 3D HOTAS left-hand Throttle Lever
        const effThrottle = boosting ? 1.15 : throttle;
        const targetSliderZ = 0.085 - effThrottle * 0.165;
        throttleSlider.position.z = THREE.MathUtils.lerp(throttleSlider.position.z, targetSliderZ, kHotas);
        throttleSlider.rotation.x = THREE.MathUtils.lerp(throttleSlider.rotation.x, -effThrottle * 0.22, kHotas);
        throttlePips.forEach((pipMat, idx) => {
          const active = effThrottle >= (idx + 0.5) / throttlePips.length;
          pipMat.opacity = active ? (boosting ? 1.0 : 0.85) : 0.15;
        });

        // Animate 3D Physics-Swinging Faction Talisman (restrained swing so it stays cleanly clear of HUD!)
        const accelZ = -yawIn * 2.8 - rollIn * 3.4;
        const accelX = pitchIn * 2.4 + (boosting ? 2.6 : 0);
        const stiffness = 28;
        const damping = 5.2;
        talismanVelZ += (accelZ - stiffness * talismanAngleZ - damping * talismanVelZ) * safeDt;
        talismanVelX += (accelX - stiffness * talismanAngleX - damping * talismanVelX) * safeDt;
        talismanAngleZ = THREE.MathUtils.clamp(talismanAngleZ + talismanVelZ * safeDt, -0.28, 0.28);
        talismanAngleX = THREE.MathUtils.clamp(talismanAngleX + talismanVelX * safeDt, -0.22, 0.24);
        talismanPendulum.rotation.z = talismanAngleZ;
        talismanPendulum.rotation.x = talismanAngleX;
        talismanSpin += safeDt * (1.1 + (boosting ? 1.8 : 0));
        talismanCharmGroup.rotation.y = talismanSpin;

        // Reactive cockpit interior flash lighting (weapons, explosions, shield damage)
        if (explosionFlash > 0.05) {
          reactiveFlashLight.color.copy(explosionFlashColor);
          reactiveFlashLight.intensity = explosionFlash * 3.8;
        } else if (damageFlash > 0.05) {
          reactiveFlashLight.color.setHex(0xff384c);
          reactiveFlashLight.intensity = damageFlash * 3.2;
        } else if (weaponFlash > 0.02) {
          reactiveFlashLight.color.setHex(theme.glowColor);
          reactiveFlashLight.intensity = weaponFlash * 1.9;
        } else {
          reactiveFlashLight.intensity = 0;
        }

        // Shield drop / damage spark crackle on canopy
        const lowShieldFlicker = (state.shieldPct ?? 1) < 0.18 && Math.random() < 0.22 ? 0.45 : 0;
        const sparkAlpha = Math.max(damageFlash * (0.4 + Math.random() * 0.6), lowShieldFlicker);
        sparkMat.opacity = sparkAlpha;
        if (sparkAlpha > 0.05) {
          sparkArcLeft.rotation.z = Math.random() * Math.PI * 2;
          sparkArcRight.rotation.z = Math.random() * Math.PI * 2;
        }

        // Refresh 3 Canvas MFDs at ~20 Hz
        mfdTimer += safeDt;
        radarSweep = (radarSweep + safeDt * 2.1) % (Math.PI * 2);
        if (mfdTimer >= 0.05) {
          mfdTimer = 0;
          drawCenterRadar(state);
          drawLeftShipMFD(state);
          drawRightTargetMFD(state);
        }
      } else {
        // 3rd-Person Dynamic Spring-Damped Chase Camera
        cockpitRoot.visible = false;
        if (!orbitActive) {
          orbitHoldTimer = Math.max(0, orbitHoldTimer - safeDt);
          if (orbitHoldTimer <= 0) {
            const kReturn = 1 - Math.exp(-2.6 * safeDt);
            orbitYaw = THREE.MathUtils.lerp(orbitYaw, 0, kReturn);
            orbitPitch = THREE.MathUtils.lerp(orbitPitch, 0.22, kReturn);
          }
        }

        const isOrbiting = orbitActive || orbitHoldTimer > 0.05 || Math.abs(orbitYaw) > 0.04;
        const isPortrait = camera.aspect < 0.85;
        const portraitScale = isPortrait ? 1.25 : 1.0;
        const baseDist = shipRadius * (boosting ? 2.58 : 2.42) * orbitDistanceScale * portraitScale;
        const baseHeight = shipRadius * 0.54 * orbitDistanceScale;

        // Apply tactical orbit offset + subtle Everspace-style turn lead so sleek ship carves cleanly against colossal worlds!
        const sinY = Math.sin(orbitYaw);
        const cosY = Math.cos(orbitYaw);
        const cosP = Math.cos(orbitPitch);
        const sinP = Math.sin(orbitPitch);

        const leadScale = shipRadius / 7.8;
        tmpOffset.set(
          sinY * cosP * baseDist + yawIn * 2.1 * leadScale - rollIn * 1.4 * leadScale,
          sinP * baseDist + baseHeight * (isPortrait ? 0.42 : 0.24) - pitchIn * 1.35 * leadScale,
          cosY * cosP * baseDist,
        );
        tmpOffset.applyQuaternion(shipQuat);
        desiredPos.copy(shipPos).add(tmpOffset);

        desiredLook.copy(shipPos)
          .addScaledVector(tmpForward, isOrbiting ? 1.2 : 34.0)
          .addScaledVector(tmpRight, isOrbiting ? 0 : -yawIn * 2.0 * leadScale)
          .addScaledVector(tmpUp, isOrbiting ? 0.45 : ((isPortrait ? 1.7 : 0.78) + pitchIn * 1.3 * leadScale));

        const kPos = 1 - Math.exp(-(orbitActive ? 15 : 10.5) * safeDt);
        const kLook = 1 - Math.exp(-14.5 * safeDt);
        chasePos.lerp(desiredPos, kPos);
        chaseLook.lerp(desiredLook, kLook);

        camera.position.copy(chasePos);
        if (trauma > 0.002) {
          const shake = trauma * trauma;
          camera.position.addScaledVector(tmpRight, Math.sin(shakeTime * 1.2) * 0.85 * shake);
          camera.position.addScaledVector(tmpUp, Math.cos(shakeTime * 1.6) * 0.85 * shake);
        }

        // Gentle roll banking following the ship's up vector
        camera.up.lerp(tmpUp, 1 - Math.exp(-6.5 * safeDt)).normalize();
        camera.lookAt(chaseLook);
      }
    }
  }

  return {
    get mode() { return mode; },
    cockpitRoot,
    setMode,
    toggleMode() { return setMode(mode === 'first' ? 'third' : 'first'); },
    setFaction,
    addTrauma,
    triggerRecoil,
    triggerDamageFlash,
    triggerExplosionFlash,
    handleOrbitPointer,
    handleOrbitZoom,
    setShipRadius,
    snapToShip,
    update,
  };
}
