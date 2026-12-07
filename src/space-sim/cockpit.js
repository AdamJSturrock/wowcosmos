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
    archetype: 'draenei',
    hullColor: 0x222736,
    hullEmissive: 0x090c14,
    trimColor: 0xcfa44e,
    trimEmissive: 0x52370b,
    accentHex: '#ffd76e',
    accentSoft: 'rgba(255, 215, 110, 0.26)',
    secondaryHex: '#6ce2ff',
    glowColor: 0xffd56b,
    indicatorColor: 0x6ce2ff,
    metalness: 0.40,
    roughness: 0.70,
    talisman: 'naaru-gold',
    mfdBg: '#0c101a',
  },
  naaru: {
    id: 'naaru',
    archetype: 'draenei',
    hullColor: 0x252042,
    hullEmissive: 0x100b26,
    trimColor: 0x9b82e0,
    trimEmissive: 0x24466b,
    accentHex: '#76e8ff',
    accentSoft: 'rgba(118, 232, 255, 0.24)',
    secondaryHex: '#ffd76e',
    glowColor: 0x72e6ff,
    indicatorColor: 0x72e6ff,
    metalness: 0.38,
    roughness: 0.70,
    talisman: 'naaru-cyan',
    mfdBg: '#0b0c1c',
  },
  legion: {
    id: 'legion',
    archetype: 'legion',
    hullColor: 0x151920,
    hullEmissive: 0x040b07,
    trimColor: 0x2c353e,
    trimEmissive: 0x104521,
    accentHex: '#42e878',
    accentSoft: 'rgba(66, 232, 120, 0.24)',
    secondaryHex: '#ff9a3e',
    glowColor: 0x42e878,
    indicatorColor: 0x42e878,
    metalness: 0.42,
    roughness: 0.72,
    talisman: 'fel-rune',
    mfdBg: '#07110d',
  },
  illidari: {
    id: 'illidari',
    archetype: 'legion',
    hullColor: 0x141820,
    hullEmissive: 0x040d08,
    trimColor: 0x352e42,
    trimEmissive: 0x124a24,
    accentHex: '#42e878',
    accentSoft: 'rgba(66, 232, 120, 0.24)',
    secondaryHex: '#ff9e42',
    glowColor: 0x42e878,
    indicatorColor: 0x42e878,
    metalness: 0.42,
    roughness: 0.72,
    talisman: 'fel-rune',
    mfdBg: '#081012',
  },
  gunship: {
    id: 'gunship',
    archetype: 'gunship',
    hullColor: 0x23272f,
    hullEmissive: 0x090a0d,
    trimColor: 0x9b7944,
    trimEmissive: 0x2b1d08,
    accentHex: '#e6be66',
    accentSoft: 'rgba(230, 190, 102, 0.24)',
    secondaryHex: '#e8554d',
    glowColor: 0xe86c42,
    indicatorColor: 0xe85a3c,
    metalness: 0.42,
    roughness: 0.72,
    talisman: 'gunship-crest',
    mfdBg: '#12100f',
  },
  gunshipAlliance: {
    id: 'gunshipAlliance',
    archetype: 'gunship',
    hullColor: 0x212733,
    hullEmissive: 0x080c14,
    trimColor: 0xa6844b,
    trimEmissive: 0x261c0a,
    accentHex: '#e6be66',
    accentSoft: 'rgba(230, 190, 102, 0.24)',
    secondaryHex: '#e8554d',
    glowColor: 0x5ca6ff,
    indicatorColor: 0x4c9cff,
    metalness: 0.42,
    roughness: 0.71,
    talisman: 'gunship-crest',
    mfdBg: '#0d111a',
  },
};

function resolveArchetype(shipOrFaction = 'lightforged') {
  const id = typeof shipOrFaction === 'object' && shipOrFaction
    ? String(shipOrFaction.id || '').toLowerCase()
    : '';
  const faction = typeof shipOrFaction === 'object' && shipOrFaction
    ? String(shipOrFaction.faction || shipOrFaction.name || '').toLowerCase()
    : String(shipOrFaction || '').toLowerCase();

  if (
    id.includes('fel-hammer') ||
    id.includes('legion-cruiser') ||
    id.includes('immortal-squadron') ||
    faction.includes('legion') ||
    faction.includes('illidari') ||
    faction.includes('fel') ||
    faction.includes('demon')
  ) {
    return 'legion';
  }
  if (
    id.includes('skybreaker') ||
    id.includes('orgrims-hammer') ||
    id.includes('orgrim') ||
    id.includes('gunship') ||
    faction.includes('alliance') ||
    faction.includes('horde') ||
    faction.includes('gunship')
  ) {
    return 'gunship';
  }
  return 'draenei';
}

function resolveTheme(shipOrFaction = 'lightforged') {
  const id = typeof shipOrFaction === 'object' && shipOrFaction
    ? String(shipOrFaction.id || '').toLowerCase()
    : '';
  const faction = typeof shipOrFaction === 'object' && shipOrFaction
    ? String(shipOrFaction.faction || shipOrFaction.name || '').toLowerCase()
    : String(shipOrFaction || '').toLowerCase();
  const archetype = resolveArchetype(shipOrFaction);

  if (archetype === 'legion') {
    if (id.includes('fel-hammer') || faction.includes('illidari') || faction.includes('demon')) {
      return FACTION_THEMES.illidari;
    }
    return FACTION_THEMES.legion;
  }
  if (archetype === 'gunship') {
    if (id.includes('skybreaker') || faction.includes('alliance')) {
      return FACTION_THEMES.gunshipAlliance;
    }
    return FACTION_THEMES.gunship;
  }
  if (
    id.includes('exodar') ||
    id.includes('tempest-keep') ||
    id.includes('genedar') ||
    faction.includes('naaru') ||
    faction.includes('arcane')
  ) {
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
  let canopyArchetype = 'draenei'; // 'draenei' | 'legion' | 'gunship'

  // Camera rig state
  let shipRadius = 5.2;
  const chasePos = new THREE.Vector3(0, 3.2, 13);
  const chaseLook = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const photoPos = new THREE.Vector3();
  const photoLook = new THREE.Vector3();
  let wasPhotoMode = false;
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

  // Dedicated anti-glare matte/satin PBR materials for modular faction canopy frames
  // (roughness 0.64-0.74, metalness 0.22-0.44, low emissiveIntensity <= 0.26 for zero bloom glare)
  const draeneiBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc89e48,
    emissive: 0x3b2808,
    emissiveIntensity: 0.14,
    metalness: 0.44,
    roughness: 0.64,
  });
  const draeneiCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x5ab8d8,
    emissive: 0x6cd8ff,
    emissiveIntensity: 0.24,
    metalness: 0.22,
    roughness: 0.65,
  });
  const legionObsidianMat = new THREE.MeshStandardMaterial({
    color: 0x13171d,
    emissive: 0x040a06,
    emissiveIntensity: 0.12,
    metalness: 0.38,
    roughness: 0.72,
  });
  const legionGunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x2a333c,
    emissive: 0x06100a,
    emissiveIntensity: 0.10,
    metalness: 0.44,
    roughness: 0.66,
  });
  const legionFelAccentMat = new THREE.MeshStandardMaterial({
    color: 0x2b6e44,
    emissive: 0x42e878,
    emissiveIntensity: 0.25,
    metalness: 0.22,
    roughness: 0.68,
  });
  const gunshipIronMat = new THREE.MeshStandardMaterial({
    color: 0x252a32,
    emissive: 0x07090d,
    emissiveIntensity: 0.08,
    metalness: 0.42,
    roughness: 0.73,
  });
  const gunshipBrassMat = new THREE.MeshStandardMaterial({
    color: 0x9b7944,
    emissive: 0x221708,
    emissiveIntensity: 0.10,
    metalness: 0.44,
    roughness: 0.64,
  });
  const gunshipRivetMat = new THREE.MeshStandardMaterial({
    color: 0x4e545e,
    metalness: 0.40,
    roughness: 0.70,
  });
  const gunshipIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0xc2683e,
    emissive: 0xe85a3c,
    emissiveIntensity: 0.26,
    metalness: 0.22,
    roughness: 0.66,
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
  }

  // ── 1B. MODULAR FACTION-UNIQUE CANOPY FRAME VARIANTS (ZERO REALLOC ON SWAP) ──
  const draeneiCanopyGroup = new THREE.Group();
  draeneiCanopyGroup.name = 'CanopyFrame_draenei';
  structureGroup.add(draeneiCanopyGroup);

  const legionCanopyGroup = new THREE.Group();
  legionCanopyGroup.name = 'CanopyFrame_legion';
  legionCanopyGroup.visible = false;
  structureGroup.add(legionCanopyGroup);

  const gunshipCanopyGroup = new THREE.Group();
  gunshipCanopyGroup.name = 'CanopyFrame_gunship';
  gunshipCanopyGroup.visible = false;
  structureGroup.add(gunshipCanopyGroup);

  const canopyFrames = {
    draenei: draeneiCanopyGroup,
    legion: legionCanopyGroup,
    gunship: gunshipCanopyGroup,
  };

  // Variant A: Draenei / Lightforged / Naaru — Refined golden-bronze arched crystalline struts
  for (const side of [-1, 1]) {
    const pillarLower = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.056, 0.72, 6), darkMetalMat);
    pillarLower.position.set(side * 1.07, -0.22, -1.05);
    pillarLower.rotation.set(0.08, -side * 0.18, side * 0.14);
    draeneiCanopyGroup.add(pillarLower);

    const pillarUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.68, 6), hullMat);
    pillarUpper.position.set(side * 0.99, 0.34, -1.06);
    pillarUpper.rotation.set(0.11, -side * 0.16, side * 0.16);
    draeneiCanopyGroup.add(pillarUpper);

    // Beveled golden-bronze inner trim rib along A-pillar
    addBox(draeneiCanopyGroup, 0.018, 1.24, 0.022, draeneiBronzeMat, [side * 1.015, 0.06, -1.02], [0.09, -side * 0.17, side * 0.15]);

    // Recessed crystalline structural joint notches
    addBox(draeneiCanopyGroup, 0.044, 0.034, 0.052, darkMetalMat, [side * 1.03, 0.08, -1.045], [0.09, -side * 0.17, side * 0.15]);
    addBox(draeneiCanopyGroup, 0.014, 0.022, 0.016, draeneiCrystalMat, [side * 1.005, 0.08, -1.018], [0.09, -side * 0.17, side * 0.15]);
    addBox(draeneiCanopyGroup, 0.014, 0.018, 0.016, draeneiCrystalMat, [side * 0.96, 0.50, -1.02], [0.11, -side * 0.16, side * 0.16]);

    // Lower diagonal side-sill brace connecting A-pillar to console
    addBox(draeneiCanopyGroup, 0.058, 0.44, 0.075, darkMetalMat, [side * 0.96, -0.48, -0.92], [0.48, -side * 0.24, side * 0.36]);

    // Arched upper Naaru canopy corner gussets & golden arch ribs
    addBox(draeneiCanopyGroup, 0.36, 0.048, 0.07, darkMetalMat, [side * 0.78, 0.615, -1.04], [0.12, -side * 0.15, -side * 0.16]);
    addBox(draeneiCanopyGroup, 0.42, 0.018, 0.032, draeneiBronzeMat, [side * 0.66, 0.625, -1.01], [0.13, -side * 0.10, -side * 0.11]);

    // Swept crystalline chevron fins along upper brow
    const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.040, 0), draeneiBronzeMat);
    fin.scale.set(2.3, 0.34, 0.48);
    fin.position.set(side * 0.54, 0.628, -1.005);
    fin.rotation.z = -side * 0.16;
    draeneiCanopyGroup.add(fin);
  }
  addBox(draeneiCanopyGroup, 1.88, 0.062, 0.092, darkMetalMat, [0, 0.668, -1.05], [0.15, 0, 0]);
  addBox(draeneiCanopyGroup, 1.46, 0.016, 0.030, draeneiBronzeMat, [0, 0.635, -1.01], [0.15, 0, 0]);
  const apexGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), draeneiCrystalMat);
  apexGem.scale.set(1.6, 0.48, 0.42);
  apexGem.position.set(0, 0.638, -0.995);
  draeneiCanopyGroup.add(apexGem);

  // Variant B: Legion / Illidari — Jagged dark obsidian-iron struts + angled upper mandibles/spikes + crisp low-emissive emerald-fel accents
  for (const side of [-1, 1]) {
    const obsLower = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.064, 0.74, 4), legionObsidianMat);
    obsLower.position.set(side * 1.06, -0.22, -1.04);
    obsLower.rotation.set(0.08, -side * 0.18 + Math.PI / 4, side * 0.15);
    legionCanopyGroup.add(obsLower);

    const obsUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.68, 4), legionObsidianMat);
    obsUpper.position.set(side * 0.98, 0.34, -1.05);
    obsUpper.rotation.set(0.11, -side * 0.16 + Math.PI / 4, side * 0.17);
    legionCanopyGroup.add(obsUpper);

    // Chiseled dark gunmetal spine trim + serrated outer blade plates
    addBox(legionCanopyGroup, 0.022, 1.24, 0.028, legionGunmetalMat, [side * 1.005, 0.06, -1.015], [0.09, -side * 0.17, side * 0.16]);
    addBox(legionCanopyGroup, 0.056, 0.16, 0.028, legionGunmetalMat, [side * 1.02, -0.04, -1.02], [0.09, -side * 0.18, side * 0.34]);
    addBox(legionCanopyGroup, 0.052, 0.15, 0.028, legionGunmetalMat, [side * 0.97, 0.32, -1.02], [0.11, -side * 0.16, side * 0.36]);

    // Low-emissive emerald-fel recessed rune slits (emissiveIntensity 0.25 -> zero bloom glare)
    addBox(legionCanopyGroup, 0.011, 0.044, 0.014, legionFelAccentMat, [side * 0.992, 0.08, -1.005], [0.09, -side * 0.17, side * 0.16]);
    addBox(legionCanopyGroup, 0.011, 0.032, 0.014, legionFelAccentMat, [side * 0.948, 0.46, -1.01], [0.11, -side * 0.16, side * 0.17]);

    // Angular lower side-sill armor brace
    addBox(legionCanopyGroup, 0.064, 0.45, 0.078, legionObsidianMat, [side * 0.95, -0.48, -0.92], [0.48, -side * 0.24, side * 0.38]);

    // Angled upper canopy mandibles & secondary spikes
    const outerMandible = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.24, 4), legionObsidianMat);
    outerMandible.position.set(side * 0.88, 0.56, -1.01);
    outerMandible.rotation.set(0.14, 0, side * 0.92);
    legionCanopyGroup.add(outerMandible);

    const innerSpike = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.15, 4), legionGunmetalMat);
    innerSpike.position.set(side * 0.62, 0.608, -1.00);
    innerSpike.rotation.set(0.12, 0, side * 0.64);
    legionCanopyGroup.add(innerSpike);

    addBox(legionCanopyGroup, 0.022, 0.012, 0.014, legionFelAccentMat, [side * 0.78, 0.605, -0.995], [0.12, -side * 0.14, -side * 0.16]);

    // Fierce chevron brow armor plates meeting at center
    addBox(legionCanopyGroup, 0.98, 0.070, 0.098, legionObsidianMat, [side * 0.46, 0.665, -1.05], [0.15, -side * 0.06, -side * 0.07]);
    addBox(legionCanopyGroup, 0.76, 0.018, 0.032, legionGunmetalMat, [side * 0.42, 0.628, -1.01], [0.15, -side * 0.06, -side * 0.07]);
  }
  const legionBeak = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.095, 4), legionGunmetalMat);
  legionBeak.position.set(0, 0.624, -1.01);
  legionBeak.rotation.z = Math.PI;
  legionCanopyGroup.add(legionBeak);
  addBox(legionCanopyGroup, 0.14, 0.009, 0.014, legionFelAccentMat, [0, 0.635, -0.996], [0.14, 0, 0]);

  // Variant C: Gunship (Skybreaker / Orgrim's Hammer) — Riveted heavy iron & weathered brass airship helm frame
  addBox(gunshipCanopyGroup, 1.96, 0.094, 0.124, gunshipIronMat, [0, 0.672, -1.05], [0.12, 0, 0]);
  addBox(gunshipCanopyGroup, 1.86, 0.022, 0.044, gunshipBrassMat, [0, 0.622, -1.005], [0.12, 0, 0]);
  // Rivet line across chunky overhead girder
  for (let i = -4; i <= 4; i++) {
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 6), gunshipRivetMat);
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(i * 0.20, 0.674, -0.986);
    gunshipCanopyGroup.add(rivet);
  }
  for (const side of [-1, 1]) {
    // Overhead gusset brackets & recessed indicator lamps
    addBox(gunshipCanopyGroup, 0.048, 0.088, 0.086, gunshipIronMat, [side * 0.46, 0.652, -1.02], [0.12, 0, 0]);
    addBox(gunshipCanopyGroup, 0.082, 0.022, 0.022, gunshipIronMat, [side * 0.34, 0.622, -0.996], [0.12, 0, 0]);
    addBox(gunshipCanopyGroup, 0.064, 0.011, 0.016, gunshipIndicatorMat, [side * 0.34, 0.622, -0.988], [0.12, 0, 0]);

    // Heavy weathered brass side stanchions
    const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.24, 10), gunshipBrassMat);
    stanchion.position.set(side * 0.99, 0.04, -1.02);
    stanchion.rotation.set(0.08, -side * 0.14, side * 0.09);
    gunshipCanopyGroup.add(stanchion);

    // Heavy riveted iron outer reinforcement channel behind stanchion
    addBox(gunshipCanopyGroup, 0.064, 1.28, 0.082, gunshipIronMat, [side * 1.06, 0.04, -1.06], [0.08, -side * 0.14, side * 0.09]);

    // 3 Iron mounting collar bands + rivets along each brass stanchion
    for (const cy of [-0.34, 0.08, 0.48]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.038, 10), gunshipIronMat);
      collar.position.set(side * (1.025 - (cy + 0.34) * 0.085), cy, -1.02);
      collar.rotation.set(0.08, -side * 0.14, side * 0.09);
      gunshipCanopyGroup.add(collar);
    }
    for (let r = 0; r < 4; r++) {
      const sRivet = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 6), gunshipRivetMat);
      sRivet.rotation.x = Math.PI / 2;
      sRivet.position.set(side * (1.05 - r * 0.025), -0.32 + r * 0.26, -1.015);
      gunshipCanopyGroup.add(sRivet);
    }

    // Side stanchion indicator trim lamp
    addBox(gunshipCanopyGroup, 0.015, 0.036, 0.016, gunshipIndicatorMat, [side * 0.962, 0.08, -0.992], [0.08, -side * 0.14, side * 0.09]);

    // Chunky iron corner elbow gusset + brass bracket
    addBox(gunshipCanopyGroup, 0.32, 0.086, 0.082, gunshipIronMat, [side * 0.80, 0.602, -1.03], [0.12, -side * 0.12, -side * 0.12]);
    addBox(gunshipCanopyGroup, 0.28, 0.018, 0.036, gunshipBrassMat, [side * 0.78, 0.562, -1.005], [0.12, -side * 0.12, -side * 0.12]);

    // Heavy iron lower deck brace
    addBox(gunshipCanopyGroup, 0.068, 0.44, 0.082, gunshipIronMat, [side * 0.96, -0.48, -0.92], [0.48, -side * 0.24, side * 0.34]);
  }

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

  // Pre-allocated modular talisman charm variants (zero geometry reallocation on ship swaps)
  function buildNaaruTalisman(primaryColor, secondaryColor) {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.026, 0),
      new THREE.MeshBasicMaterial({ color: secondaryColor }),
    );
    core.scale.set(0.65, 1.6, 0.65);
    grp.add(core);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.018, 0),
        new THREE.MeshBasicMaterial({ color: primaryColor }),
      );
      wing.scale.set(0.42, 1.35, 0.42);
      wing.position.set(side * 0.034, 0.005, 0);
      wing.rotation.z = -side * 0.32;
      grp.add(wing);
    }
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.036, 0.043, 24),
      new THREE.MeshBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    grp.add(aura);
    return grp;
  }

  function buildFelTalisman() {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.028, 0),
      new THREE.MeshBasicMaterial({ color: 0x42e878 }),
    );
    core.scale.set(0.75, 1.55, 0.75);
    grp.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 6, 6), legionGunmetalMat);
    ring.rotation.y = Math.PI / 6;
    grp.add(ring);
    const halo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.038, 0),
      new THREE.MeshBasicMaterial({
        color: 0x42e878,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(0.95, 1.65, 0.95);
    grp.add(halo);
    return grp;
  }

  function buildGunshipTalisman() {
    const grp = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 16), gunshipBrassMat);
    grp.add(ring);
    addBox(grp, 0.056, 0.012, 0.012, gunshipIronMat, [0, 0, 0]);
    addBox(grp, 0.012, 0.056, 0.012, gunshipIronMat, [0, 0, 0]);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), gunshipIndicatorMat);
    grp.add(core);
    return grp;
  }

  const talismanVariants = {
    'naaru-gold': buildNaaruTalisman(0xffe07d, 0xfff5cc),
    'naaru-cyan': buildNaaruTalisman(0x8df0ff, 0xcfa3ff),
    'fel-rune': buildFelTalisman(),
    'gunship-crest': buildGunshipTalisman(),
  };
  for (const [key, grp] of Object.entries(talismanVariants)) {
    grp.visible = key === theme.talisman;
    talismanCharmGroup.add(grp);
  }

  function syncTalismanAndCanopy() {
    for (const [key, grp] of Object.entries(canopyFrames)) {
      grp.visible = key === canopyArchetype;
    }
    for (const [key, grp] of Object.entries(talismanVariants)) {
      grp.visible = key === theme.talisman;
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

  function resolveBossPhase(boss) {
    if (boss.phaseLabel) return String(boss.phaseLabel).toUpperCase().slice(0, 24);
    const p = boss.phase;
    if (typeof p === 'string' && p.trim()) return p.toUpperCase().slice(0, 24);
    const num = Number(p) || 1;
    if (num >= 3) return 'PHASE 3: MELTDOWN';
    if (num === 2) return 'PHASE 2: CORE EXPOSED';
    return 'PHASE 1: SHIELDS';
  }

  function drawLeftShipMFD(data) {
    const { ctx, canvas } = leftMFD;
    const w = canvas.width;
    const h = canvas.height;
    const shieldPct = Math.max(0, Math.min(1, data.shieldPct ?? 1));
    const hullPct = Math.max(0, Math.min(1, data.hullPct ?? 1));

    ctx.fillStyle = theme.mfdBg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Top Header OR Crisp Proximity / Solar Heat Warning Strip
    const prox = data.proximityWarning;
    if (prox && prox.active) {
      const proxType = String(prox.type || prox.kind || '').toLowerCase();
      const rawMsg = prox.message || prox.label || '';
      const isSolar = proxType.includes('solar') || proxType.includes('heat') || Boolean(prox.solarHeat) || String(rawMsg).toUpperCase().includes('SOLAR');
      const isCritical = isSolar || prox.severity === 'critical' || Boolean(prox.critical);
      let warnText = '';
      if (rawMsg) {
        warnText = String(rawMsg).toUpperCase().slice(0, 26);
      } else if (isSolar) {
        warnText = 'SOLAR HEAT';
      } else {
        const bodyLabel = String(prox.bodyName || prox.name || 'PROXIMITY').toUpperCase().slice(0, 14);
        warnText = `PULL UP · ${bodyLabel}`;
      }
      const pulse = 0.84 + 0.16 * Math.sin(radarSweep * 4);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = isCritical ? 'rgba(218, 42, 52, 0.90)' : 'rgba(218, 132, 22, 0.90)';
      ctx.fillRect(16, 14, w - 32, 42);
      ctx.strokeStyle = isCritical ? '#ff8a92' : '#ffe082';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(16, 14, w - 32, 42);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px "DM Sans", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`▲  ${warnText}  ▲`, w * 0.5, 43);
      ctx.restore();
    } else {
      ctx.fillStyle = theme.accentHex;
      ctx.font = 'bold 24px "DM Sans", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('VESSEL INTEGRITY', 26, 44);
    }

    // Holographic wireframe ship silhouette + Shield & Hull arc meters
    const cx = w * 0.31;
    const cy = h * 0.54;

    // Outer shield arc
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(85, 190, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, 116, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();

    ctx.strokeStyle = shieldPct < 0.25 ? '#ff5566' : '#58d2ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 116, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * shieldPct);
    ctx.stroke();

    // Inner hull arc
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255, 210, 110, 0.15)';
    ctx.beginPath();
    ctx.arc(cx, cy, 92, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();

    ctx.strokeStyle = hullPct < 0.35 ? '#ff4444' : theme.accentHex;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * hullPct);
    ctx.stroke();

    // Wireframe ship silhouette
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = theme.accentHex;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(24, -12);
    ctx.lineTo(60, 30);
    ctx.lineTo(26, 26);
    ctx.lineTo(17, 52);
    ctx.lineTo(0, 38);
    ctx.lineTo(-17, 52);
    ctx.lineTo(-26, 26);
    ctx.lineTo(-60, 30);
    ctx.lineTo(-24, -12);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(0, 38);
    ctx.moveTo(-24, -12);
    ctx.lineTo(24, -12);
    ctx.stroke();
    ctx.restore();

    // Right column: Shield/Hull Readouts + Interactive 8-Pip Power Triangle (WEP / ENG / SHD)
    const rx = 408;
    const colW = 276;
    ctx.textAlign = 'left';
    ctx.font = 'bold 23px monospace';
    ctx.fillStyle = '#7adfff';
    ctx.fillText(`SHD  ${Math.round(shieldPct * 100)}%`, rx, 102);
    ctx.fillStyle = theme.accentHex;
    ctx.fillText(`HULL ${Math.round(hullPct * 100)}%`, rx, 136);

    ctx.strokeStyle = 'rgba(180, 210, 255, 0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx, 154);
    ctx.lineTo(rx + colW, 154);
    ctx.stroke();

    const powerState = data.powerState || null;
    const activePowerMode = String(powerState?.mode || 'balanced').toLowerCase();
    const rawPips = powerState?.pips || null;
    const pipCounts = rawPips
      ? {
          wep: Math.max(0, Math.min(8, Math.round(rawPips.wep ?? 4))),
          eng: Math.max(0, Math.min(8, Math.round(rawPips.eng ?? 4))),
          shd: Math.max(0, Math.min(8, Math.round(rawPips.shd ?? 4))),
        }
      : {
          wep: data.firing ? 6 : 4,
          eng: data.boosting ? 7 : Math.max(2, Math.min(6, Math.round(3 + (data.throttle || 0) * 3))),
          shd: Math.max(2, Math.min(6, Math.round(2 + shieldPct * 4))),
        };

    // Power distribution header + active mode tag
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = 'rgba(210, 228, 252, 0.78)';
    ctx.textAlign = 'left';
    ctx.fillText('POWER DIST', rx, 182);
    ctx.textAlign = 'right';
    ctx.fillStyle = activePowerMode === 'balanced' ? theme.accentHex : '#ffffff';
    ctx.fillText(activePowerMode.toUpperCase(), rx + colW, 182);
    ctx.textAlign = 'left';

    const channels = [
      { key: 'wep', label: 'WEP', pips: pipCounts.wep, color: '#ff8e47', soft: 'rgba(255, 142, 71, 0.16)' },
      { key: 'eng', label: 'ENG', pips: pipCounts.eng, color: theme.accentHex, soft: theme.accentSoft },
      { key: 'shd', label: 'SHD', pips: pipCounts.shd, color: '#58d2ff', soft: 'rgba(88, 210, 255, 0.16)' },
    ];

    const pipCountMax = 8;
    const pipGap = 6;
    const pipW = Math.floor((colW - pipGap * (pipCountMax - 1)) / pipCountMax);

    channels.forEach((ch, idx) => {
      const rowTop = 198 + idx * 72;
      const isFocused = activePowerMode === ch.key;

      // Glowing focus bracket around active power channel
      if (isFocused) {
        const bx = rx - 10;
        const bw = colW + 20;
        const bh = 60;
        ctx.fillStyle = ch.soft;
        ctx.fillRect(bx, rowTop, bw, bh);
        ctx.strokeStyle = ch.color;
        ctx.lineWidth = 3;
        const corner = 12;
        ctx.beginPath();
        // Left bracket
        ctx.moveTo(bx + corner, rowTop);
        ctx.lineTo(bx, rowTop);
        ctx.lineTo(bx, rowTop + bh);
        ctx.lineTo(bx + corner, rowTop + bh);
        // Right bracket
        ctx.moveTo(bx + bw - corner, rowTop);
        ctx.lineTo(bx + bw, rowTop);
        ctx.lineTo(bx + bw, rowTop + bh);
        ctx.lineTo(bx + bw - corner, rowTop + bh);
        ctx.stroke();
      }

      ctx.font = 'bold 19px monospace';
      ctx.fillStyle = isFocused ? '#ffffff' : '#d4e2fa';
      ctx.textAlign = 'left';
      ctx.fillText(isFocused ? `▸ ${ch.label}` : ch.label, rx, rowTop + 22);
      ctx.textAlign = 'right';
      ctx.fillStyle = isFocused ? ch.color : 'rgba(205, 222, 248, 0.78)';
      ctx.fillText(`${ch.pips}/8`, rx + colW, rowTop + 22);
      ctx.textAlign = 'left';

      // Segmented 8-pip power bar
      const barY = rowTop + 32;
      for (let i = 0; i < pipCountMax; i++) {
        const px = rx + i * (pipW + pipGap);
        if (i < ch.pips) {
          ctx.fillStyle = ch.color;
          ctx.fillRect(px, barY, pipW, 18);
          if (isFocused) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.fillRect(px, barY, pipW, 4);
          }
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.fillRect(px, barY, pipW, 18);
          ctx.strokeStyle = 'rgba(200, 220, 255, 0.16)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, barY + 0.5, pipW - 1, 17);
        }
      }
    });

    // Bottom footer: ship name (left) + subtle [1/2/3/4] power hotkey tag (right)
    ctx.fillStyle = 'rgba(220, 236, 255, 0.85)';
    ctx.font = 'bold 19px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(String(data.shipName || 'STARSHIP').toUpperCase().slice(0, 18), 26, h - 22);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(200, 224, 255, 0.68)';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('[1/2/3/4] PWR', w - 26, h - 22);
    ctx.textAlign = 'left';

    leftMFD.texture.needsUpdate = true;
  }

  function drawRightTargetMFD(data) {
    const { ctx, canvas } = rightMFD;
    const w = canvas.width;
    const h = canvas.height;
    const rightEdge = w - 42;
    const barW = w - 68;

    ctx.fillStyle = theme.mfdBg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = theme.accentSoft;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    const boss = data.boss && data.boss.alive !== false ? data.boss : null;

    if (boss) {
      // Compact CAPITAL BOSS telemetry block (respecting w - 42 right margin!)
      ctx.fillStyle = '#ff6b6b';
      ctx.font = 'bold 22px "DM Sans", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('CAPITAL BOSS', 26, 40);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe17a';
      ctx.font = 'bold 19px monospace';
      const bossDistText = boss.distance != null ? formatMfdDist(boss.distance) : 'DREADNOUGHT';
      ctx.fillText(bossDistText, rightEdge, 40);
      ctx.textAlign = 'left';

      // Boss name + overall hull percentage
      const bShd = Number.isFinite(boss.shieldPct)
        ? Math.max(0, Math.min(1, boss.shieldPct))
        : (boss.maxShield > 0 ? Math.max(0, Math.min(1, (boss.shield ?? 0) / boss.maxShield)) : 0);
      const bHull = Number.isFinite(boss.hullPct)
        ? Math.max(0, Math.min(1, boss.hullPct))
        : Number.isFinite(boss.hpPct)
          ? Math.max(0, Math.min(1, boss.hpPct))
          : (boss.maxHp > 0 ? Math.max(0, Math.min(1, (boss.hp ?? 0) / boss.maxHp)) : 0);

      ctx.fillStyle = '#ffd580';
      ctx.font = 'bold 23px "DM Sans", sans-serif';
      ctx.fillText(String(boss.name || 'LEGION DREADNOUGHT').toUpperCase().slice(0, 20), 26, 74);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ff7b82';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`${Math.round(bHull * 100)}%`, rightEdge, 74);
      ctx.textAlign = 'left';

      // Phase readout (PHASE 1: SHIELDS / PHASE 2: CORE EXPOSED / PHASE 3: MELTDOWN)
      const phaseText = resolveBossPhase(boss);
      const phaseNum = Number(boss.phase) || (phaseText.includes('3') || phaseText.includes('MELT') ? 3 : phaseText.includes('2') || phaseText.includes('CORE') ? 2 : 1);
      ctx.fillStyle = phaseNum >= 3 ? '#ff5263' : phaseNum === 2 ? '#ffbe55' : '#6ce2ff';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(phaseText, 26, 100);

      // Boss Shield & Hull bars
      ctx.fillStyle = 'rgba(90, 200, 255, 0.16)';
      ctx.fillRect(26, 112, barW, 14);
      ctx.fillStyle = '#58d2ff';
      ctx.fillRect(26, 112, barW * bShd, 14);

      ctx.fillStyle = 'rgba(255, 85, 85, 0.18)';
      ctx.fillRect(26, 134, barW, 18);
      ctx.fillStyle = '#ff4f5e';
      ctx.fillRect(26, 134, barW * bHull, 18);

      // 3 Live Sub-System mini status dots & bars across 26..rightEdge
      const rawSubs = boss.subsystems || boss.subSystems || boss.systems;
      const defaultSubs = [
        { name: 'SHIELD GEN', hpPct: bShd, alive: bShd > 0.01 },
        { name: 'TURRET BAY', hpPct: bHull, alive: bHull > 0.01 },
        { name: 'FEL CORE', hpPct: bHull, alive: bHull > 0.01 },
      ];
      const subs = Array.isArray(rawSubs) && rawSubs.length > 0 ? rawSubs.slice(0, 3) : defaultSubs;
      while (subs.length < 3) {
        subs.push({ name: `SUB-${subs.length + 1}`, hpPct: 0, alive: false });
      }

      const subGap = 14;
      const colW = Math.floor((barW - subGap * 2) / 3);
      const subY = 162;
      const subH = 64;

      subs.forEach((sub, idx) => {
        const sx = 26 + idx * (colW + subGap);
        const subPct = Number.isFinite(sub?.hpPct)
          ? Math.max(0, Math.min(1, sub.hpPct))
          : (sub?.maxHp > 0 ? Math.max(0, Math.min(1, (sub.hp ?? 0) / sub.maxHp)) : (sub?.alive === false || sub?.destroyed ? 0 : 1));
        const online = sub?.alive !== false && !sub?.destroyed && subPct > 0.001;

        ctx.fillStyle = online ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 50, 65, 0.08)';
        ctx.fillRect(sx, subY, colW, subH);
        ctx.strokeStyle = online ? 'rgba(180, 210, 255, 0.24)' : 'rgba(255, 75, 90, 0.34)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx, subY, colW, subH);

        // Live status dot
        const dotColor = !online ? '#525866' : subPct > 0.5 ? '#42e878' : subPct > 0.2 ? '#ffbe44' : '#ff4b5c';
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(sx + 16, subY + 21, 6, 0, Math.PI * 2);
        ctx.fill();

        // Sub-system short name
        const subLabel = String(sub?.shortName || sub?.label || sub?.name || `SYS-${idx + 1}`).toUpperCase().slice(0, 11);
        ctx.fillStyle = online ? '#e6eefc' : 'rgba(255, 135, 145, 0.72)';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(subLabel, sx + 28, subY + 26);

        // Mini integrity bar
        const mbX = sx + 12;
        const mbY = subY + 40;
        const mbW = colW - 24;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fillRect(mbX, mbY, mbW, 12);
        if (online) {
          ctx.fillStyle = dotColor;
          ctx.fillRect(mbX, mbY, mbW * subPct, 12);
        } else {
          ctx.fillStyle = 'rgba(255, 110, 120, 0.78)';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('OFFLINE', sx + colW * 0.5, mbY + 10);
          ctx.textAlign = 'left';
        }
      });
    } else {
      ctx.fillStyle = theme.accentHex;
      ctx.font = 'bold 24px "DM Sans", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('TARGET & WEAPONS', 26, 44);

      const target = data.target;
      if (target && target.alive) {
        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 26px "DM Sans", sans-serif';
        // Crisp short class title that NEVER truncates with ellipsis!
        ctx.fillText(formatShortTargetName(target), 26, 92);

        ctx.fillStyle = '#c8d6ee';
        ctx.font = 'bold 21px monospace';
        const dist = formatMfdDist(data.targetDistance);
        ctx.fillText(`LOCK: ${String(target.type || 'FIGHTER').toUpperCase()}`, 26, 130);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffe17a';
        ctx.fillText(dist, rightEdge, 130);
        ctx.textAlign = 'left';

        // Target Shield & Hull bars
        const tShd = target.maxShield > 0 ? Math.max(0, target.shield / target.maxShield) : 0;
        const tHull = target.maxHp > 0 ? Math.max(0, target.hp / target.maxHp) : 0;

        ctx.fillStyle = 'rgba(90, 200, 255, 0.16)';
        ctx.fillRect(26, 152, barW, 20);
        ctx.fillStyle = '#58d2ff';
        ctx.fillRect(26, 152, barW * tShd, 20);

        ctx.fillStyle = 'rgba(255, 85, 85, 0.18)';
        ctx.fillRect(26, 184, barW, 24);
        ctx.fillStyle = '#ff4f5e';
        ctx.fillRect(26, 184, barW * tHull, 24);
      } else {
        ctx.fillStyle = 'rgba(200, 218, 245, 0.72)';
        ctx.font = 'bold 24px monospace';
        ctx.fillText('NO HOSTILE LOCK [T]', 26, 124);
        ctx.fillStyle = 'rgba(180, 200, 235, 0.45)';
        ctx.font = '20px monospace';
        ctx.fillText('SCANNING SECTOR...', 26, 166);
      }
    }

    // Divider
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 238);
    ctx.lineTo(rightEdge, 238);
    ctx.stroke();

    // Throttle, Boost & Weapon Heat Gauges (2x crisp bold, preserving w - 42 right padding!)
    const gauges = [
      { label: 'THROTTLE', val: data.throttle ?? 0.3, color: theme.accentHex },
      { label: 'BOOST CAP', val: data.boostEnergy ?? 1, color: '#5be2ff' },
      { label: 'WPN HEAT', val: data.weaponHeat ?? 0, color: (data.weaponHeat || 0) > 0.78 ? '#ff4444' : '#ffad4d' },
    ];
    gauges.forEach((g, idx) => {
      const y = 278 + idx * 62;
      ctx.fillStyle = '#d4e2fa';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(g.label, 26, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(Math.max(0, Math.min(1, g.val)) * 100)}%`, rightEdge, y);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(26, y + 10, barW, 16);
      ctx.fillStyle = g.color;
      ctx.fillRect(26, y + 10, barW * Math.max(0, Math.min(1, g.val)), 16);
    });

    rightMFD.texture.needsUpdate = true;
  }

  function setShipStyle(ship) {
    const input = ship || 'lightforged';
    shipFaction = typeof input === 'object' ? (input.faction || input.id || 'lightforged') : String(input);
    canopyArchetype = resolveArchetype(input);
    theme = resolveTheme(input);

    // Update shared matte/satin PBR materials (strictly preserving anti-glare roughness/metalness bounds)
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

    // Tune variant accent materials cleanly (low emissiveIntensity <= 0.26)
    if (canopyArchetype === 'gunship') {
      const indColor = theme.indicatorColor ?? 0xe85a3c;
      gunshipIndicatorMat.color.setHex(indColor);
      gunshipIndicatorMat.emissive.setHex(indColor);
    } else if (canopyArchetype === 'draenei') {
      const crystalColor = theme.id === 'naaru' ? 0x76e8ff : 0x6cd8ff;
      draeneiCrystalMat.emissive.setHex(crystalColor);
      draeneiBronzeMat.color.setHex(theme.id === 'naaru' ? 0x9b82e0 : 0xc89e48);
    }

    syncTalismanAndCanopy();
    mfdTimer = 0.05;
    return canopyArchetype;
  }

  function setFaction(faction) {
    return setShipStyle(faction || 'lightforged');
  }

  setShipStyle('lightforged');

  function setMode(nextMode) {
    mode = nextMode === 'first' ? 'first' : 'third';
    cockpitRoot.visible = !wasPhotoMode && mode === 'first';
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
    const photoMode = state.photoMode;

    // Cinematic Free-Orbit Photo Mode Camera
    if (photoMode?.active) {
      cockpitRoot.visible = false;
      const photoFov = Number.isFinite(photoMode.fov)
        ? THREE.MathUtils.clamp(photoMode.fov, 20, 110)
        : 58;
      if (Math.abs(camera.fov - photoFov) > 0.01) {
        camera.fov = photoFov;
        camera.updateProjectionMatrix();
      }
      if (shipPos) {
        const yaw = Number.isFinite(photoMode.yaw) ? photoMode.yaw : 0;
        const pitch = THREE.MathUtils.clamp(
          Number.isFinite(photoMode.pitch) ? photoMode.pitch : 0.22,
          -Math.PI * 0.48,
          Math.PI * 0.48,
        );
        const dist = Number.isFinite(photoMode.distance) && photoMode.distance > 0.5
          ? photoMode.distance
          : shipRadius * 2.8;
        const roll = Number.isFinite(photoMode.roll) ? photoMode.roll : 0;

        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        tmpOffset.set(
          sinY * cosP * dist,
          sinP * dist,
          cosY * cosP * dist,
        );
        desiredPos.copy(shipPos).add(tmpOffset);
        desiredLook.copy(shipPos);

        if (!wasPhotoMode) {
          photoPos.copy(camera.position);
          photoLook.copy(shipPos);
          wasPhotoMode = true;
        }
        const kPhoto = 1 - Math.exp(-12 * safeDt);
        photoPos.lerp(desiredPos, kPhoto);
        photoLook.lerp(desiredLook, kPhoto);

        camera.position.copy(photoPos);
        camera.up.set(0, 1, 0);
        camera.lookAt(photoLook);
        if (Math.abs(roll) > 1e-5) {
          camera.rotateZ(roll);
        }
      } else {
        wasPhotoMode = true;
      }
      return;
    }

    // Seamless transition when exiting Photo Mode
    const exitingPhotoMode = wasPhotoMode;
    if (exitingPhotoMode) {
      wasPhotoMode = false;
      cockpitRoot.visible = mode === 'first';
      if (shipPos && shipQuat) {
        tmpUp.set(0, 1, 0).applyQuaternion(shipQuat);
        camera.up.copy(tmpUp);
        if (mode === 'third') {
          chasePos.copy(camera.position);
          chaseLook.copy(shipPos);
        }
      }
    }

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
    if (exitingPhotoMode && Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    } else if (Math.abs(camera.fov - targetFov) > 0.04) {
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
    get archetype() { return canopyArchetype; },
    cockpitRoot,
    setMode,
    toggleMode() { return setMode(mode === 'first' ? 'third' : 'first'); },
    setShipStyle,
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
