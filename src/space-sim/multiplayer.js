/**
 * Great Dark Beyond — Online Space Dogfighting Multiplayer Client
 *
 * Features:
 *   - WebSocket-first connection (`/api/space-mp/ws?room=<slug>`) with automatic,
 *     zero-error fallback to fast 180ms HTTP JSON Relay (`/api/space-mp/sync`)
 *     and offline Ace Bot Arena continuity with background reconnect.
 *   - Distinct, crisp 60fps procedural 3D Warcraft starships per shipId with
 *     dynamic engine plumes, additive shield hit flashes, and smooth lerp/slerp
 *     interpolation + velocity dead reckoning.
 *   - Named Warcraft Ace Pilot Bot Squadron backfill (gracefully warps out as
 *     real human pilots join the arena).
 *   - Full combat integration: synced plasma bolts/missiles/ultimates, hit/kill
 *     feed, authoritative scoreboard, radio quick-comms, and 2D projected HUD
 *     target markers with lead indicators.
 */

export const MP_ARENAS = [
  {
    id: 'azeroth-orbit',
    roomId: 'azeroth-system',
    systemId: 'azeroth-system',
    name: 'Azeroth Orbit',
    subtitle: 'High-orbit skirmish above Dalaran Spire & Vindicaar Beacon',
    accent: '#6be5ff',
  },
  {
    id: 'argus-siege',
    roomId: 'argus-system',
    systemId: 'argus-system',
    name: 'Argus Siege',
    subtitle: 'Fel-storm dogfight over the shattered Legion homeworld',
    accent: '#56ff72',
  },
  {
    id: 'karesh-void',
    roomId: 'void-reach',
    systemId: 'void-reach',
    name: "K'aresh Void",
    subtitle: 'Dimensional rift combat along the Void Horizon',
    accent: '#c078ff',
  },
  {
    id: 'mardum-abyss',
    roomId: 'mardum-front',
    systemId: 'mardum-front',
    name: 'Mardum Abyss',
    subtitle: 'Illidari vanguard clash across the Shattered Abyss',
    accent: '#4eff8a',
  },
  {
    id: 'outland-nether',
    roomId: 'outland-nether',
    systemId: 'outland-nether',
    name: 'Outland Nether',
    subtitle: 'Twisting Nether dogfight around Tempest Keep',
    accent: '#ff9c4a',
  },
];

export const MP_QUICK_COMMS = [
  'For Azeroth!',
  'Incoming Hostile!',
  'Wingman Needed!',
  'Good Fight!',
];

const MP_API_PREFIX = '/api/space-mp';
const WS_FALLBACK_TIMEOUT_MS = 1800;
const RELAY_REQUEST_TIMEOUT_MS = 8000;
const WS_HEARTBEAT_MS = 8000;
const WS_RETRY_BASE_MS = 30000;
const HTTP_SYNC_ACTIVE_MS = 450; // ~2.2 Hz when human pilots are present
const HTTP_SYNC_IDLE_MS = 3000; // 0.33 Hz heartbeat when flying solo vs bots
const HTTP_SYNC_HIDDEN_MS = 10000; // Pause rapid polling when tab is hidden
const WS_STATE_SEND_INTERVAL_MS = 65; // ~15 Hz
const OFFLINE_RETRY_BASE_MS = 15000;
const OFFLINE_RETRY_MAX_MS = 60000;
const MAX_DAMAGE_CAP = 450;
const KILL_SCORE_AWARD = 250;
const MAX_EXTRAPOLATION_SEC = 0.55;

const SHIP_CATALOG = {
  'the-vindicaar': {
    name: 'The Vindicaar',
    hullColor: 0xd9c28a,
    trimColor: 0x3a4d6b,
    glowColor: 0x6be5ff,
    accentHex: '#ffdc7a',
    weaponColor: '#ffe285',
    hitRadius: 21,
    maxHp: 1200,
    maxShield: 1000,
    style: 'vindicaar',
  },
  'immortal-squadron-fighter': {
    name: 'Immortal Interceptor',
    hullColor: 0x262e2a,
    trimColor: 0x455849,
    glowColor: 0x56ff72,
    accentHex: '#56ff72',
    weaponColor: '#63ff6e',
    hitRadius: 17,
    maxHp: 820,
    maxShield: 680,
    style: 'interceptor',
  },
  'the-fel-hammer': {
    name: 'The Fel Hammer',
    hullColor: 0x242830,
    trimColor: 0x583670,
    glowColor: 0x4eff8a,
    accentHex: '#4eff8a',
    weaponColor: '#4dff80',
    hitRadius: 25,
    maxHp: 1550,
    maxShield: 950,
    style: 'dreadnought',
  },
  micronax: {
    name: 'Micronax Skiff',
    hullColor: 0xc8d8e6,
    trimColor: 0x4b7496,
    glowColor: 0x78f2ff,
    accentHex: '#78f2ff',
    weaponColor: '#80f5ff',
    hitRadius: 16,
    maxHp: 720,
    maxShield: 860,
    style: 'skiff',
  },
  'the-xenedar': {
    name: 'The Xenedar',
    hullColor: 0xe8d08e,
    trimColor: 0x6c5830,
    glowColor: 0xffe68c,
    accentHex: '#ffe68c',
    weaponColor: '#ffea94',
    hitRadius: 26,
    maxHp: 1750,
    maxShield: 1550,
    style: 'xenedar',
  },
  'the-exodar': {
    name: 'The Exodar',
    hullColor: 0xc2b0e8,
    trimColor: 0x4d3f75,
    glowColor: 0xa28bff,
    accentHex: '#b99cff',
    weaponColor: '#c29eff',
    hitRadius: 25,
    maxHp: 1650,
    maxShield: 1450,
    style: 'citadel',
  },
  'tempest-keep': {
    name: 'Tempest Keep',
    hullColor: 0xd9a8d0,
    trimColor: 0x6e3660,
    glowColor: 0xff8fe6,
    accentHex: '#ff9de8',
    weaponColor: '#ffa6ec',
    hitRadius: 25,
    maxHp: 1600,
    maxShield: 1500,
    style: 'citadel',
  },
  'the-genedar': {
    name: 'The Genedar',
    hullColor: 0xe0d2a8,
    trimColor: 0x5c5340,
    glowColor: 0x9cf0ff,
    accentHex: '#9cf0ff',
    weaponColor: '#b0f4ff',
    hitRadius: 24,
    maxHp: 1500,
    maxShield: 1350,
    style: 'xenedar',
  },
};

const ACE_BOT_ROSTER = [
  {
    id: 'bot_turalyon',
    callsign: 'Exarch Turalyon',
    shipId: 'the-vindicaar',
    speed: 255,
    aggressiveness: 0.72,
    fireRate: 1.45,
    preferredRange: 340,
    taunts: ['Light guide our wings!', 'Target acquired!'],
  },
  {
    id: 'bot_alleria',
    callsign: 'Alleria Windrunner',
    shipId: 'micronax',
    speed: 315,
    aggressiveness: 0.84,
    fireRate: 1.2,
    preferredRange: 290,
    taunts: ['The Void sees your vector.', 'On your six!'],
  },
  {
    id: 'bot_liadrin',
    callsign: 'Lady Liadrin',
    shipId: 'the-xenedar',
    speed: 235,
    aggressiveness: 0.68,
    fireRate: 1.6,
    preferredRange: 380,
    taunts: ['For the Sunwell!', 'Shields holding strong!'],
  },
  {
    id: 'bot_kayn',
    callsign: 'Kayn Sunfury',
    shipId: 'the-fel-hammer',
    speed: 265,
    aggressiveness: 0.82,
    fireRate: 1.35,
    preferredRange: 310,
    taunts: ['We have sacrificed everything!', 'Engaging hostile craft!'],
  },
  {
    id: 'bot_khadgar',
    callsign: "Khadgar's Wing",
    shipId: 'tempest-keep',
    speed: 250,
    aggressiveness: 0.65,
    fireRate: 1.55,
    preferredRange: 360,
    taunts: ['Arcane bearings locked!', 'Keep your shields up, champion!'],
  },
];

function getShipMeta(shipId) {
  return SHIP_CATALOG[shipId] || SHIP_CATALOG['the-vindicaar'];
}

function sanitizeLocalCallsign(raw) {
  const cleaned = String(raw ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
  return cleaned || 'Azeroth Pilot';
}

function sanitizeLocalEmote(raw) {
  return String(raw ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
}

function createClientPlayerId() {
  // Duplicated tabs inherit sessionStorage. Give each new membership its own
  // identity, retaining it across retries and transport changes only.
  if (globalThis.crypto?.randomUUID) return `pilot_${globalThis.crypto.randomUUID()}`;
  return `pilot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function createSessionKey() {
  if (!globalThis.crypto?.getRandomValues) return null;
  return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2, '0')).join('');
}

function resolveWsUrl(roomId) {
  if (typeof window === 'undefined' || !window.location) return null;
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${MP_API_PREFIX}/ws?room=${encodeURIComponent(roomId)}`;
}

// ── PROCEDURAL 3D WARCRAFT STARSHIP BUILDER (60FPS, ZERO GLB STALLS) ──────

function buildRemoteShipMesh(THREE, shipId, isBot = false) {
  const meta = getShipMeta(shipId);
  const root = new THREE.Group();
  root.userData.shipId = shipId;
  root.userData.isBot = isBot;

  const disposableGeos = [];
  const disposableMats = [];
  const trackGeo = (g) => { disposableGeos.push(g); return g; };
  const trackMat = (m) => { disposableMats.push(m); return m; };

  const hullMat = trackMat(new THREE.MeshStandardMaterial({
    color: meta.hullColor,
    metalness: 0.72,
    roughness: 0.28,
    emissive: meta.trimColor,
    emissiveIntensity: 0.12,
  }));

  const trimMat = trackMat(new THREE.MeshStandardMaterial({
    color: meta.trimColor,
    metalness: 0.82,
    roughness: 0.24,
    emissive: meta.glowColor,
    emissiveIntensity: 0.16,
  }));

  const glowMat = trackMat(new THREE.MeshBasicMaterial({
    color: meta.glowColor,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const cockpitMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x101824,
    emissive: meta.glowColor,
    emissiveIntensity: 0.55,
    metalness: 0.92,
    roughness: 0.12,
  }));

  const enginePlumes = [];
  const plumeGeo = trackGeo(new THREE.ConeGeometry(1.0, 6.2, 8));
  plumeGeo.rotateX(Math.PI / 2); // Tip points +Z (aft)

  function addEngine(x, y, z, radius = 1.0, length = 1.0) {
    const nozzle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.85, radius * 1.05, 1.8, 10)),
      trimMat,
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(x, y, z - 0.8);
    root.add(nozzle);

    const plumeMat = trackMat(new THREE.MeshBasicMaterial({
      color: meta.glowColor,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const plume = new THREE.Mesh(plumeGeo, plumeMat);
    plume.position.set(x, y, z + 2.8 * length);
    plume.scale.set(radius, radius, length);
    plume.userData.baseScaleZ = length;
    plume.userData.baseZ = z;
    root.add(plume);
    enginePlumes.push(plume);
  }

  // Build faction-distinct hull silhouette (forward along -Z)
  if (meta.style === 'interceptor') {
    // Sleek swept-forward Burning Legion fel interceptor
    const body = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 13.5, 6)), hullMat);
    body.rotation.x = -Math.PI / 2;
    body.scale.set(1.15, 0.55, 1.0);
    root.add(body);

    const canopy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.5, 10, 8)), cockpitMat);
    canopy.scale.set(0.85, 0.48, 1.9);
    canopy.position.set(0, 0.9, -1.6);
    root.add(canopy);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.42, 4.4)), hullMat);
      wing.position.set(side * 4.5, -0.1, 0.4);
      wing.rotation.y = side * -0.45;
      wing.rotation.z = side * -0.14;
      root.add(wing);

      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.5, 7.6)), trimMat);
      blade.position.set(side * 7.6, -0.45, -1.6);
      root.add(blade);

      const felStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.35, 6.4)), glowMat);
      felStrip.position.set(side * 7.6, -0.2, -1.8);
      root.add(felStrip);

      addEngine(side * 1.9, 0, 6.2, 0.85, 1.05);
    }
  } else if (meta.style === 'dreadnought') {
    // Heavy Illidari Fel Hammer command dreadnought
    const coreHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 3.6, 17.5)), hullMat);
    root.add(coreHull);

    const prow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.4, 8.0, 4)), trimMat);
    prow.rotation.x = -Math.PI / 2;
    prow.rotation.z = Math.PI / 4;
    prow.position.set(0, 0, -12.2);
    root.add(prow);

    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 2.2, 5.5)), cockpitMat);
    bridge.position.set(0, 2.3, 1.5);
    root.add(bridge);

    const felCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(2.1, 0)), glowMat);
    felCore.position.set(0, 0.8, -5.2);
    root.add(felCore);

    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 1.4, 10.2)), trimMat);
      pylon.position.set(side * 6.8, -0.3, 1.0);
      pylon.rotation.z = side * -0.1;
      root.add(pylon);

      const cannon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.72, 9.0, 8)), hullMat);
      cannon.rotation.x = Math.PI / 2;
      cannon.position.set(side * 9.8, -0.6, -3.5);
      root.add(cannon);

      addEngine(side * 4.4, -0.2, 9.0, 1.35, 1.3);
    }
    addEngine(0, 0.6, 9.4, 1.55, 1.45);
  } else if (meta.style === 'skiff') {
    // Agile Micronax dart-like crystalline recon skiff
    const fuselage = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.0, 12.2, 5)), hullMat);
    fuselage.rotation.x = -Math.PI / 2;
    fuselage.scale.set(1.0, 0.55, 1.0);
    root.add(fuselage);

    const canopy = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.3, 1)), cockpitMat);
    canopy.scale.set(0.85, 0.55, 1.8);
    canopy.position.set(0, 0.7, -1.2);
    root.add(canopy);

    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.25, 3.2)), trimMat);
      fin.position.set(side * 3.4, 0, 1.6);
      fin.rotation.y = side * 0.5;
      root.add(fin);

      const tip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.25, 0.25, 4.4)), glowMat);
      tip.position.set(side * 5.7, 0.05, 0.6);
      root.add(tip);

      addEngine(side * 1.3, 0, 5.6, 0.72, 1.15);
    }
  } else if (meta.style === 'xenedar' || meta.style === 'citadel') {
    // Regal Army of the Light flagship / Naaru dimensional fortress
    const mainBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.8, 21.0, 6)), hullMat);
    mainBody.rotation.x = -Math.PI / 2;
    mainBody.scale.set(1.1, 0.68, 1.0);
    root.add(mainBody);

    const crystalSpire = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(3.4, 0)), glowMat);
    crystalSpire.scale.set(0.65, 2.0, 0.85);
    crystalSpire.position.set(0, 3.6, 2.0);
    root.add(crystalSpire);

    const haloRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(6.4, 0.36, 8, 28)), glowMat);
    haloRing.rotation.x = Math.PI * 0.42;
    haloRing.position.set(0, 0.6, 1.0);
    root.add(haloRing);

    const bridge = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.1, 12, 8)), cockpitMat);
    bridge.scale.set(1.0, 0.65, 1.6);
    bridge.position.set(0, 1.8, -3.5);
    root.add(bridge);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.75, 6.2)), trimMat);
      wing.position.set(side * 6.8, -0.3, 1.8);
      wing.rotation.y = side * 0.32;
      root.add(wing);

      addEngine(side * 3.6, -0.2, 9.8, 1.25, 1.35);
    }
    addEngine(0, 0.4, 10.6, 1.5, 1.5);
  } else {
    // Default: The Vindicaar — iconic golden & crystalline Lightforged battlecruiser
    const hull = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.6, 16.5, 6)), hullMat);
    hull.rotation.x = -Math.PI / 2;
    hull.scale.set(1.15, 0.58, 1.0);
    root.add(hull);

    const dorsalCrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.2, 10.0)), trimMat);
    dorsalCrest.position.set(0, 1.6, 0.8);
    root.add(dorsalCrest);

    const crystalCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.75, 0)), glowMat);
    crystalCore.scale.set(0.85, 1.25, 1.8);
    crystalCore.position.set(0, 2.2, -1.2);
    root.add(crystalCore);

    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.1, 3.8)), cockpitMat);
    bridge.position.set(0, 1.1, -3.8);
    root.add(bridge);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.55, 5.2)), hullMat);
      wing.position.set(side * 5.2, -0.2, 1.2);
      wing.rotation.y = side * 0.35;
      wing.rotation.z = side * 0.08;
      root.add(wing);

      const wingGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.28, 0.5)), glowMat);
      wingGlow.position.set(side * 5.4, 0.1, -0.6);
      wingGlow.rotation.y = side * 0.35;
      root.add(wingGlow);

      addEngine(side * 2.4, -0.2, 7.6, 1.05, 1.2);
    }
    addEngine(0, 0.3, 8.2, 1.2, 1.35);
  }

  // Additive Shield Hit Flash Bubble (flares brightly when hit, invisible at rest)
  const shieldMat = trackMat(new THREE.MeshBasicMaterial({
    color: meta.glowColor,
    transparent: true,
    opacity: 0,
    wireframe: false,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const shieldSphere = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(meta.hitRadius * 0.62, 16, 12)),
    shieldMat,
  );
  shieldSphere.visible = false;
  root.add(shieldSphere);

  return {
    root,
    enginePlumes,
    shieldSphere,
    shieldMat,
    dispose() {
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
    },
  };
}

// ── MULTIPLAYER MANAGER ───────────────────────────────────────────────────

export function createMultiplayerManager({
  THREE,
  scene,
  combat,
  audio,
  onStateChange,
  onKillFeed,
  onHitByPlayer,
  onEmote,
} = {}) {
  let localPlayerId = null;
  let sessionKey = null;

  let active = false;
  let connected = false;
  let transport = 'idle'; // 'idle' | 'connecting' | 'websocket' | 'http-relay' | 'offline-arena'
  let roomId = null;
  let systemId = null;
  let localCallsign = 'Azeroth Pilot';
  let localShipId = 'the-vindicaar';
  let fillBotsEnabled = true;

  let matchScore = 0;
  let localKills = 0;
  let localDeaths = 0;
  let lastRespawnSeq = 0;
  let serverScoreboard = [];

  // Transport state
  let ws = null;
  let wsHandshakeTimer = null;
  let wsHeartbeatTimer = null;
  let nextWsAttempt = 0;
  let wsFailures = 0;
  let httpSyncTimer = null;
  let syncRequest = null;
  let syncAfterVisibilityChange = false;
  let discoveryRequest = null;
  let lastStateSendAt = 0;
  let lastSeenEventSeq = 0;
  let eventSince = null;
  const eventIds = new Set();
  let lastOfflineRetryAt = 0;
  let pendingOutboxEvents = [];

  // Remote entities
  const remotePlayers = new Map(); // playerId -> RemoteCraft
  const remoteMisses = new Set();
  const aceBots = new Map(); // botId -> BotCraft
  const remoteProjectiles = []; // synced plasma bolts / missiles fired by remote players & bots

  // Arena anchor center (stays anchored near player's entry area so dogfights stay action-packed!)
  const arenaAnchor = THREE ? new THREE.Vector3() : { x: 0, y: 0, z: 0 };
  let anchorInitialized = false;

  // Scratch vectors & shared projectile geometries
  const tmpV1 = THREE ? new THREE.Vector3() : null;
  const tmpV2 = THREE ? new THREE.Vector3() : null;
  const tmpV3 = THREE ? new THREE.Vector3() : null;
  const tmpForward = THREE ? new THREE.Vector3(0, 0, -1) : null;
  const tmpUp = THREE ? new THREE.Vector3(0, 1, 0) : null;
  const tmpQuat = THREE ? new THREE.Quaternion() : null;
  const tmpMat4 = THREE ? new THREE.Matrix4() : null;
  const latestLocalState = {
    pos: [0, 0, 0],
    quat: [0, 0, 0, 1],
    vel: [0, 0, 0],
    hp: 1200,
    maxHp: 1200,
    shield: 1000,
    maxShield: 1000,
    boosting: false,
    throttle: 0.4,
  };

  let boltCoreGeo = null;
  let boltHaloGeo = null;
  let missileConeGeo = null;
  if (THREE) {
    boltCoreGeo = new THREE.CylinderGeometry(0.32, 0.32, 13, 6);
    boltCoreGeo.rotateX(Math.PI / 2);
    boltHaloGeo = new THREE.CylinderGeometry(0.85, 0.85, 15, 6);
    boltHaloGeo.rotateX(Math.PI / 2);
    missileConeGeo = new THREE.ConeGeometry(0.75, 5.2, 6);
    missileConeGeo.rotateX(-Math.PI / 2);
  }

  function emitStateChange() {
    onStateChange?.(getPublicState());
  }

  function getPublicState() {
    const humanCount = active ? 1 + remotePlayers.size : 0;
    const botCount = active ? aceBots.size : 0;
    return {
      active,
      connected,
      transport,
      roomId,
      systemId,
      playerId: localPlayerId,
      callsign: localCallsign,
      shipId: localShipId,
      humanCount,
      botCount,
      pilotCount: humanCount + botCount,
      matchScore,
      kills: localKills,
      deaths: localDeaths,
      scoreboard: active ? buildCombinedScoreboard() : [],
    };
  }

  function buildCombinedScoreboard() {
    const byId = new Map();

    // Start from server scoreboard rows
    for (const row of serverScoreboard) {
      if (!row || !row.id) continue;
      const meta = getShipMeta(row.shipId);
      byId.set(row.id, {
        id: row.id,
        callsign: row.callsign,
        shipId: row.shipId,
        shipName: meta.name,
        isBot: false,
        isLocal: row.id === localPlayerId,
        kills: row.kills || 0,
        deaths: row.deaths || 0,
        score: row.score || 0,
      });
    }

    // Ensure local player is always present with highest of local/server score (includes bot kills!)
    const localMeta = getShipMeta(localShipId);
    const existingLocal = byId.get(localPlayerId);
    byId.set(localPlayerId, {
      id: localPlayerId,
      callsign: localCallsign,
      shipId: localShipId,
      shipName: localMeta.name,
      isBot: false,
      isLocal: true,
      kills: Math.max(localKills, existingLocal?.kills || 0),
      deaths: Math.max(localDeaths, existingLocal?.deaths || 0),
      score: Math.max(matchScore, existingLocal?.score || 0),
    });

    // Ensure every tracked remote human is present
    for (const rp of remotePlayers.values()) {
      if (!byId.has(rp.id)) {
        const meta = getShipMeta(rp.shipId);
        byId.set(rp.id, {
          id: rp.id,
          callsign: rp.callsign,
          shipId: rp.shipId,
          shipName: meta.name,
          isBot: false,
          isLocal: false,
          kills: rp.kills || 0,
          deaths: rp.deaths || 0,
          score: rp.score || 0,
        });
      }
    }

    // Add active Ace Pilot Bots
    for (const bot of aceBots.values()) {
      const meta = getShipMeta(bot.shipId);
      byId.set(bot.id, {
        id: bot.id,
        callsign: bot.callsign,
        shipId: bot.shipId,
        shipName: meta.name,
        isBot: true,
        isLocal: false,
        kills: bot.kills || 0,
        deaths: bot.deaths || 0,
        score: bot.score || 0,
      });
    }

    const rows = Array.from(byId.values());
    rows.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.kills !== a.kills) return b.kills - a.kills;
      if (a.deaths !== b.deaths) return a.deaths - b.deaths;
      return a.callsign.localeCompare(b.callsign);
    });
    return rows;
  }

  // ── REMOTE PLAYER CRAFT MANAGEMENT ─────────────────────────────────────

  function upsertRemotePlayer(data, now = performance.now()) {
    if (!data || !data.id || data.id === localPlayerId) return;
    let rp = remotePlayers.get(data.id);
    const meta = getShipMeta(data.shipId);

    if (!rp) {
      const visual = THREE && scene ? buildRemoteShipMesh(THREE, data.shipId, false) : null;
      const startPos = Array.isArray(data.pos) && data.pos.length >= 3
        ? new THREE.Vector3(data.pos[0], data.pos[1], data.pos[2])
        : arenaAnchor.clone().add(new THREE.Vector3((Math.random() - 0.5) * 600, (Math.random() - 0.5) * 180, (Math.random() - 0.5) * 600));
      const startQuat = Array.isArray(data.quat) && data.quat.length >= 4
        ? new THREE.Quaternion(data.quat[0], data.quat[1], data.quat[2], data.quat[3]).normalize()
        : new THREE.Quaternion();

      if (visual) {
        visual.root.position.copy(startPos);
        visual.root.quaternion.copy(startQuat);
        scene.add(visual.root);
        combat?.spawnWarpRing?.(startPos, meta.glowColor, 1.3);
      }

      rp = {
        id: data.id,
        callsign: sanitizeLocalCallsign(data.callsign),
        shipId: data.shipId || 'the-vindicaar',
        shipName: meta.name,
        isBot: false,
        alive: true,
        visual,
        position: startPos.clone(),
        quaternion: startQuat.clone(),
        velocity: new THREE.Vector3(),
        targetPos: startPos.clone(),
        targetQuat: startQuat.clone(),
        targetVel: new THREE.Vector3(),
        hp: data.hp ?? meta.maxHp,
        maxHp: data.maxHp ?? meta.maxHp,
        shield: data.shield ?? meta.maxShield,
        maxShield: data.maxShield ?? meta.maxShield,
        kills: data.kills || 0,
        deaths: data.deaths || 0,
        score: data.score || 0,
        boosting: Boolean(data.boosting),
        hitRadius: meta.hitRadius,
        shieldFlash: 0,
        lastPacketAt: now,
        respawnSeq: data.respawnSeq || 0,
        lastOptimisticKillAt: 0,
      };
      remotePlayers.set(data.id, rp);
      reconcileBotBackfill();
    } else {
      // Rebuild visual if pilot switched ships
      if (data.shipId && data.shipId !== rp.shipId && THREE && scene) {
        if (rp.visual) {
          scene.remove(rp.visual.root);
          rp.visual.dispose();
        }
        const nextMeta = getShipMeta(data.shipId);
        const visual = buildRemoteShipMesh(THREE, data.shipId, false);
        visual.root.position.copy(rp.position);
        visual.root.quaternion.copy(rp.quaternion);
        scene.add(visual.root);
        rp.visual = visual;
        rp.shipId = data.shipId;
        rp.shipName = nextMeta.name;
        rp.hitRadius = nextMeta.hitRadius;
      }

      if (data.callsign) rp.callsign = sanitizeLocalCallsign(data.callsign);
      if (Array.isArray(data.pos) && data.pos.length >= 3) {
        rp.targetPos.set(data.pos[0], data.pos[1], data.pos[2]);
        // Warp-snap if player respawned or jumped a large distance
        if (rp.position.distanceTo(rp.targetPos) > 1200 || (data.respawnSeq && data.respawnSeq !== rp.respawnSeq)) {
          rp.position.copy(rp.targetPos);
          if (rp.visual) rp.visual.root.position.copy(rp.position);
          combat?.spawnWarpRing?.(rp.position, getShipMeta(rp.shipId).glowColor, 1.25);
        }
      }
      if (Array.isArray(data.quat) && data.quat.length >= 4) {
        rp.targetQuat.set(data.quat[0], data.quat[1], data.quat[2], data.quat[3]).normalize();
      }
      if (Array.isArray(data.vel) && data.vel.length >= 3) {
        rp.targetVel.set(data.vel[0], data.vel[1], data.vel[2]);
      }
      if (typeof data.hp === 'number') rp.hp = data.hp;
      if (typeof data.maxHp === 'number') rp.maxHp = data.maxHp;
      if (typeof data.shield === 'number') rp.shield = data.shield;
      if (typeof data.maxShield === 'number') rp.maxShield = data.maxShield;
      if (typeof data.kills === 'number') rp.kills = data.kills;
      if (typeof data.deaths === 'number') rp.deaths = data.deaths;
      if (typeof data.score === 'number') rp.score = data.score;
      if (typeof data.boosting === 'boolean') rp.boosting = data.boosting;
      if (typeof data.respawnSeq === 'number') rp.respawnSeq = data.respawnSeq;
      rp.lastPacketAt = now;
      rp.alive = true;
    }
  }

  function removeRemotePlayer(playerId) {
    remoteMisses.delete(playerId);
    const rp = remotePlayers.get(playerId);
    if (!rp) return;
    if (rp.visual && scene) {
      combat?.spawnWarpRing?.(rp.position, getShipMeta(rp.shipId).glowColor, 1.1);
      scene.remove(rp.visual.root);
      rp.visual.dispose();
    }
    remotePlayers.delete(playerId);
    reconcileBotBackfill();
  }

  function syncRemotePlayersList(playersArr, allowOneMiss = false) {
    if (!Array.isArray(playersArr)) return;
    const now = performance.now();
    const seen = new Set();
    for (const p of playersArr) {
      if (!p || !p.id) continue;
      if (p.id === localPlayerId) {
        applySelfServerUpdate(p);
        continue;
      }
      seen.add(p.id);
      remoteMisses.delete(p.id);
      upsertRemotePlayer(p, now);
    }
    for (const id of Array.from(remotePlayers.keys())) {
      if (seen.has(id)) continue;
      if (!allowOneMiss || remoteMisses.has(id)) removeRemotePlayer(id);
      else remoteMisses.add(id);
    }
  }

  function applySelfServerUpdate(selfData) {
    if (!selfData) return;
    if (typeof selfData.kills === 'number' && selfData.kills > localKills) {
      localKills = selfData.kills;
    }
    if (typeof selfData.deaths === 'number' && selfData.deaths > localDeaths) {
      localDeaths = selfData.deaths;
    }
    if (typeof selfData.score === 'number' && selfData.score > matchScore) {
      matchScore = selfData.score;
    }
    if (typeof selfData.respawnSeq === 'number' && selfData.respawnSeq > lastRespawnSeq) {
      lastRespawnSeq = selfData.respawnSeq;
    }
  }

  // ── ACE PILOT BOT SQUADRON BACKFILL ────────────────────────────────────

  function spawnAceBot(spec, index = 0) {
    if (!THREE || !scene || aceBots.has(spec.id)) return;
    const meta = getShipMeta(spec.shipId);
    const visual = buildRemoteShipMesh(THREE, spec.shipId, true);

    const angle = (index / 3) * Math.PI * 2 + Math.random() * 0.9;
    const dist = 340 + Math.random() * 240;
    const startPos = arenaAnchor.clone().add(new THREE.Vector3(
      Math.cos(angle) * dist,
      (Math.random() - 0.5) * 160,
      Math.sin(angle) * dist,
    ));

    visual.root.position.copy(startPos);
    scene.add(visual.root);
    combat?.spawnWarpRing?.(startPos, meta.glowColor, 1.35);

    const bot = {
      id: spec.id,
      callsign: spec.callsign,
      shipId: spec.shipId,
      shipName: meta.name,
      isBot: true,
      alive: true,
      respawnTimer: 0,
      visual,
      position: startPos.clone(),
      quaternion: new THREE.Quaternion(),
      velocity: new THREE.Vector3(0, 0, -spec.speed * 0.6),
      hp: meta.maxHp,
      maxHp: meta.maxHp,
      shield: meta.maxShield,
      maxShield: meta.maxShield,
      kills: 0,
      deaths: 0,
      score: 0,
      boosting: false,
      hitRadius: meta.hitRadius,
      shieldFlash: 0,
      speed: spec.speed,
      aggressiveness: spec.aggressiveness,
      fireCooldown: 1.5 + Math.random() * 1.5,
      fireInterval: spec.fireRate,
      preferredRange: spec.preferredRange,
      maneuverPhase: Math.random() * Math.PI * 2,
      evadeTimer: 0,
      strafeSign: Math.random() < 0.5 ? 1 : -1,
      taunts: spec.taunts,
      lastTauntAt: 0,
    };
    aceBots.set(spec.id, bot);
  }

  function removeAceBot(botId, withWarpVfx = true) {
    const bot = aceBots.get(botId);
    if (!bot) return;
    if (withWarpVfx && bot.alive) {
      combat?.spawnWarpRing?.(bot.position, getShipMeta(bot.shipId).glowColor, 1.25);
    }
    if (bot.visual && scene) {
      scene.remove(bot.visual.root);
      bot.visual.dispose();
    }
    aceBots.delete(botId);
  }

  function reconcileBotBackfill() {
    if (!active) return;
    const humanCount = 1 + remotePlayers.size;
    // Maintain 3 bots solo, scaling down to 0 once 4 real human pilots are in the arena
    const desiredBots = fillBotsEnabled ? Math.max(0, Math.min(3, 4 - humanCount)) : 0;

    // Gracefully warp out excess bots when human players join
    while (aceBots.size > desiredBots) {
      const lastKey = Array.from(aceBots.keys()).pop();
      removeAceBot(lastKey, true);
    }

    // Spawn Ace Bots if room needs rivals
    if (aceBots.size < desiredBots) {
      for (let i = 0; i < ACE_BOT_ROSTER.length && aceBots.size < desiredBots; i++) {
        const spec = ACE_BOT_ROSTER[i];
        if (!aceBots.has(spec.id)) {
          spawnAceBot(spec, i);
        }
      }
    }
  }

  // ── REMOTE & BOT PROJECTILE POOL ───────────────────────────────────────

  function spawnSyncedProjectile({ fromId, fromName, isBot = false, kind = 'cannon', pos, dir, color }) {
    if (!THREE || !scene || !pos || !dir) return;
    const origin = Array.isArray(pos) ? new THREE.Vector3(pos[0], pos[1], pos[2]) : pos.clone();
    const direction = (Array.isArray(dir) ? new THREE.Vector3(dir[0], dir[1], dir[2]) : dir.clone()).normalize();
    if (direction.lengthSq() < 1e-4) direction.set(0, 0, -1);

    const parsedColor = new THREE.Color(color || '#ffdc7a');
    const group = new THREE.Group();
    group.position.copy(origin);

    const isMissile = kind === 'missile';
    const isUltimate = kind === 'ultimate';

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const haloMat = new THREE.MeshBasicMaterial({
      color: parsedColor,
      transparent: true,
      opacity: isUltimate ? 0.92 : 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    if (isMissile) {
      const body = new THREE.Mesh(missileConeGeo, coreMat);
      const glow = new THREE.Mesh(boltHaloGeo, haloMat);
      glow.scale.set(1.2, 1.2, 0.55);
      group.add(body, glow);
    } else {
      const core = new THREE.Mesh(boltCoreGeo, coreMat);
      const halo = new THREE.Mesh(boltHaloGeo, haloMat);
      if (isUltimate) {
        core.scale.set(2.4, 2.4, 2.8);
        halo.scale.set(3.2, 3.2, 3.0);
      }
      group.add(core, halo);
    }

    group.lookAt(tmpV1.copy(origin).add(direction));
    scene.add(group);

    const speed = isMissile ? 390 : isUltimate ? 740 : 540;
    const damage = isUltimate ? 110 : isMissile ? 65 : (isBot ? 26 : 36);

    remoteProjectiles.push({
      group,
      coreMat,
      haloMat,
      fromId,
      fromName: fromName || 'Hostile Pilot',
      isBot,
      kind,
      weapon: isUltimate ? 'Orbital Beam' : isMissile ? 'Seeker Torpedo' : 'Plasma Cannon',
      velocity: direction.multiplyScalar(speed),
      damage,
      color: parsedColor.getHex(),
      age: 0,
      maxAge: isMissile ? 3.8 : 2.5,
    });

    // Cap pool for steady 60fps
    if (remoteProjectiles.length > 90) {
      const oldest = remoteProjectiles.shift();
      scene.remove(oldest.group);
      oldest.coreMat.dispose();
      oldest.haloMat.dispose();
    }
  }

  function clearRemoteProjectiles() {
    for (const p of remoteProjectiles) {
      if (scene) scene.remove(p.group);
      p.coreMat?.dispose();
      p.haloMat?.dispose();
    }
    remoteProjectiles.length = 0;
  }

  // ── INCOMING SERVER EVENT HANDLER ──────────────────────────────────────

  function handleServerEvent(ev) {
    if (!ev || typeof ev !== 'object') return;
    if (ev.eventId) {
      if (eventIds.has(ev.eventId)) return;
      eventIds.add(ev.eventId);
      if (eventIds.size > 256) eventIds.delete(eventIds.values().next().value);
    }
    const type = ev.type;

    if (type === 'fire') {
      if (ev.fromId === localPlayerId) return;
      spawnSyncedProjectile({
        fromId: ev.fromId,
        fromName: ev.callsign,
        isBot: false,
        kind: ev.kind || 'cannon',
        pos: ev.pos,
        dir: ev.dir,
        color: ev.color,
      });
      return;
    }

    if (type === 'hit') {
      if (ev.targetId === localPlayerId) {
        onHitByPlayer?.({
          fromId: ev.fromId,
          fromName: ev.fromName || 'Hostile Pilot',
          damage: ev.damage || 30,
          weapon: ev.weapon || 'Plasma Cannon',
          isBot: false,
          targetHp: ev.targetHp,
          targetShield: ev.targetShield,
        });
      } else {
        const rp = remotePlayers.get(ev.targetId);
        if (rp) {
          rp.shieldFlash = 1.0;
          if (typeof ev.targetHp === 'number') rp.hp = ev.targetHp;
          if (typeof ev.targetShield === 'number') rp.shield = ev.targetShield;
        }
      }
      return;
    }

    if (type === 'kill') {
      if (ev.killerId === localPlayerId) {
        if (typeof ev.killerScore === 'number') {
          matchScore = Math.max(matchScore, ev.killerScore);
        }
      }
      if (ev.victimId === localPlayerId) {
        localDeaths += 1;
      }

      const victim = remotePlayers.get(ev.victimId);
      if (victim) {
        const now = performance.now();
        // Avoid double explosion if we already played optimistic explosion < 900ms ago
        if (now - (victim.lastOptimisticKillAt || 0) > 900) {
          const meta = getShipMeta(victim.shipId);
          combat?.spawnExplosion?.({
            position: victim.position.clone(),
            scale: 1.55,
            isCapital: false,
            debrisCount: 10,
            innerColor: 0xfff5c2,
            outerColor: meta.glowColor,
            ringColor: meta.glowColor,
          });
          audio?.playExplosion?.(false, 0.85);
        }
        if (Array.isArray(ev.respawnPos) && ev.respawnPos.length >= 3) {
          victim.position.set(ev.respawnPos[0], ev.respawnPos[1], ev.respawnPos[2]);
          victim.targetPos.copy(victim.position);
          if (victim.visual) victim.visual.root.position.copy(victim.position);
        }
        victim.hp = victim.maxHp;
        victim.shield = victim.maxShield;
      }

      onKillFeed?.({
        killerId: ev.killerId,
        killerName: ev.killerName || 'Pilot',
        victimId: ev.victimId,
        victimName: ev.victimName || 'Pilot',
        weapon: ev.weapon || 'Plasma Cannon',
        isLocalKill: ev.killerId === localPlayerId,
        isLocalDeath: ev.victimId === localPlayerId,
        ts: ev.ts || Date.now(),
      });
      emitStateChange();
      return;
    }

    if (type === 'emote' || type === 'chat') {
      if (ev.fromId === localPlayerId) return;
      onEmote?.({
        fromId: ev.fromId,
        callsign: ev.callsign || 'Pilot',
        text: ev.text || '',
        isLocal: false,
        ts: ev.ts || Date.now(),
      });
      return;
    }

    if (type === 'player-joined' && ev.player) {
      upsertRemotePlayer(ev.player);
      if (Array.isArray(ev.scoreboard)) serverScoreboard = ev.scoreboard;
      emitStateChange();
      return;
    }

    if (type === 'player-left' && ev.playerId) {
      removeRemotePlayer(ev.playerId);
      if (Array.isArray(ev.scoreboard)) serverScoreboard = ev.scoreboard;
      emitStateChange();
    }
  }

  // ── TRANSPORT LAYER (WEBSOCKET + AUTOMATIC 180MS HTTP RELAY FALLBACK) ──

  function stopTimersAndSocket() {
    syncRequest?.abort();
    syncRequest = null;
    syncAfterVisibilityChange = false;
    discoveryRequest?.abort();
    discoveryRequest = null;
    if (wsHeartbeatTimer) {
      clearInterval(wsHeartbeatTimer);
      wsHeartbeatTimer = null;
    }
    if (wsHandshakeTimer) {
      clearTimeout(wsHandshakeTimer);
      wsHandshakeTimer = null;
    }
    if (httpSyncTimer) {
      clearTimeout(httpSyncTimer);
      httpSyncTimer = null;
    }
    if (ws) {
      try {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        ws.close();
      } catch {
        // Ignore close errors
      }
      ws = null;
    }
  }

  function sendWsJson(payload) {
    if (ws && ws.readyState === 1) {
      try {
        ws.send(JSON.stringify(payload));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  let offlineRetryFailures = 0;

  function computeHttpSyncDelayMs() {
    if (typeof document !== 'undefined' && document.hidden) {
      return HTTP_SYNC_HIDDEN_MS;
    }
    if (transport === 'offline-arena') {
      const exp = Math.min(offlineRetryFailures, 3);
      return Math.min(OFFLINE_RETRY_MAX_MS, OFFLINE_RETRY_BASE_MS * (2 ** exp));
    }
    if (remotePlayers.size > 0 || pendingOutboxEvents.length > 0) {
      return HTTP_SYNC_ACTIVE_MS;
    }
    return HTTP_SYNC_IDLE_MS;
  }

  function scheduleNextHttpSync() {
    if (!active || (transport !== 'http-relay' && transport !== 'offline-arena')) return;
    if (httpSyncTimer) {
      clearTimeout(httpSyncTimer);
      httpSyncTimer = null;
    }
    httpSyncTimer = setTimeout(() => {
      httpSyncTimer = null;
      if (serverWsEnabled !== false && Date.now() >= nextWsAttempt && !documentHidden()) {
        connectTransportForRoom(roomId);
      } else {
        performHttpSync();
      }
    }, computeHttpSyncDelayMs());
  }

  function switchToHttpRelay() {
    if (!active) return;
    stopTimersAndSocket();
    connected = false;
    transport = 'http-relay';
    offlineRetryFailures = 0;
    emitStateChange();
    // Kick off immediate sync + adaptive polling loop (450ms active / 3s solo)
    performHttpSync();
  }

  function rejectRoom() {
    stopTimersAndSocket();
    connected = false;
    transport = 'full';
    emitStateChange();
  }

  const documentHidden = () => typeof document !== 'undefined' && document.hidden;

  function resumeSync() {
    if (!active) return;
    if (transport === 'websocket') {
      sendWsJson({ type: 'ping', background: documentHidden() });
    } else if (transport === 'http-relay' || transport === 'offline-arena') {
      if (syncRequest) {
        syncAfterVisibilityChange = true;
        return;
      }
      clearTimeout(httpSyncTimer);
      httpSyncTimer = null;
      lastOfflineRetryAt = 0;
      performHttpSync();
    }
  }

  async function performHttpSync() {
    if (!active || syncRequest || !roomId) return;
    if (transport === 'offline-arena') {
      const now = Date.now();
      const backoffMs = computeHttpSyncDelayMs();
      if (now - lastOfflineRetryAt < backoffMs) {
        scheduleNextHttpSync();
        return;
      }
      lastOfflineRetryAt = now;
    }

    const request = new AbortController();
    syncRequest = request;
    const timeout = setTimeout(() => request.abort(), RELAY_REQUEST_TIMEOUT_MS);
    const eventsToSend = pendingOutboxEvents.splice(0, 14);

    try {
      const res = await fetch(`${MP_API_PREFIX}/sync`, {
        method: 'POST',
        signal: request.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: roomId,
          playerId: localPlayerId,
          sessionKey,
          callsign: localCallsign,
          shipId: localShipId,
          state: latestLocalState,
          background: documentHidden(),
          events: eventsToSend,
          sinceEventSeq: lastSeenEventSeq,
          eventSince,
        }),
      });

      if (request !== syncRequest) return;
      if (res.status === 409) {
        rejectRoom();
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (request !== syncRequest) return;
      if (!data || !data.ok) {
        throw new Error(data?.error || 'Relay rejected sync');
      }

      const wasConnected = connected;
      connected = true;
      transport = 'http-relay';
      offlineRetryFailures = 0;

      if (data.self) applySelfServerUpdate(data.self);
      if (Array.isArray(data.scoreboard)) serverScoreboard = data.scoreboard;
      if (Array.isArray(data.players)) {
        for (const ev of data.events || []) {
          if (ev?.type === 'player-left' && !data.players.some(p => p.id === ev.playerId)) {
            removeRemotePlayer(ev.playerId);
          }
        }
        syncRemotePlayersList(data.players, data.authoritative !== true);
      }

      if (typeof data.eventSeq === 'number') {
        lastSeenEventSeq = data.eventSeq;
      }
      if (Array.isArray(data.events)) {
        for (const ev of data.events) {
          // The peer snapshot is newer than join/leave history in the relay.
          if (ev?.type === 'player-left' || ev?.type === 'player-joined') continue;
          handleServerEvent(ev);
        }
      }
      if (eventSince === null && Number.isFinite(data.serverTime)) eventSince = data.serverTime;

      if (!wasConnected) {
        emitStateChange();
      }
    } catch {
      if (request !== syncRequest) return;
      // Network offline or API rate-limited — keep Ace Bot Arena running seamlessly
      const changed = transport !== 'offline-arena';
      connected = false;
      transport = 'offline-arena';
      serverScoreboard = [];
      syncRemotePlayersList([]);
      offlineRetryFailures = Math.min(offlineRetryFailures + 1, 6);
      lastOfflineRetryAt = Date.now();
      if (changed) emitStateChange();
    } finally {
      clearTimeout(timeout);
      if (syncRequest === request) {
        syncRequest = null;
        if (syncAfterVisibilityChange) {
          syncAfterVisibilityChange = false;
          resumeSync();
        } else {
          scheduleNextHttpSync();
        }
      }
    }
  }

  function attemptWebSocketConnection(targetRoomId) {
    if (!active || roomId !== targetRoomId) return;
    const wsUrl = resolveWsUrl(targetRoomId);
    if (typeof WebSocket === 'undefined' || !wsUrl) {
      nextWsAttempt = Date.now() + WS_RETRY_BASE_MS;
      switchToHttpRelay();
      return;
    }

    stopTimersAndSocket();
    let socket;
    connected = false;
    transport = 'connecting';
    emitStateChange();

    const fallbackToRelay = () => {
      if (!active || socket !== ws) return;
      nextWsAttempt = Date.now() + WS_RETRY_BASE_MS * 2 ** Math.min(wsFailures++, 3);
      switchToHttpRelay();
    };
    const sendJoin = () => sendWsJson({
      type: 'join',
      playerId: localPlayerId,
      sessionKey,
      callsign: localCallsign,
      shipId: localShipId,
      maxHp: latestLocalState.maxHp,
      maxShield: latestLocalState.maxShield,
      state: latestLocalState,
      background: documentHidden(),
    });

    wsHandshakeTimer = setTimeout(fallbackToRelay, WS_FALLBACK_TIMEOUT_MS);

    try {
      socket = new WebSocket(wsUrl);
      ws = socket;

      socket.onopen = () => {
        if (!active || socket !== ws) return;
        if (!sendJoin()) fallbackToRelay();
      };

      socket.onmessage = (event) => {
        if (!active || socket !== ws || typeof event.data !== 'string') return;
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'error' && msg.code === 'room-full') {
          rejectRoom();
          return;
        }
        if (msg.type === 'rejoin') {
          sendJoin();
          return;
        }
        if (msg.type === 'welcome') {
          clearTimeout(wsHandshakeTimer);
          wsHandshakeTimer = null;
          if (typeof msg.playerId === 'string') localPlayerId = msg.playerId;
          if (eventSince === null && Number.isFinite(msg.serverTime)) eventSince = msg.serverTime;
          connected = true;
          transport = 'websocket';
          wsFailures = 0;
          clearInterval(wsHeartbeatTimer);
          wsHeartbeatTimer = setInterval(resumeSync, WS_HEARTBEAT_MS);
          for (const queued of pendingOutboxEvents.splice(0)) sendWsJson(queued);
        }

        if (msg.type === 'welcome' || msg.type === 'snapshot') {
          if (msg.self) applySelfServerUpdate(msg.self);
          if (Array.isArray(msg.scoreboard)) serverScoreboard = msg.scoreboard;
          if (Array.isArray(msg.players)) syncRemotePlayersList(msg.players);
          if (msg.type === 'welcome') emitStateChange();
          return;
        }
        handleServerEvent(msg);
      };

      socket.onerror = fallbackToRelay;
      socket.onclose = fallbackToRelay;
    } catch {
      socket = ws;
      fallbackToRelay();
    }
  }

  // ── PUBLIC ROOM LIFECYCLE ──────────────────────────────────────────────

  let serverWsEnabled = null;

  async function fetchRooms() {
    try {
      const res = await fetch(`${MP_API_PREFIX}/rooms`, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data.wsEnabled === 'boolean') {
        serverWsEnabled = data.wsEnabled;
      }
      if (data && data.ok && Array.isArray(data.rooms)) {
        return data.rooms;
      }
    } catch {
      // Fallback static arena list with 0 live counts
    }
    return MP_ARENAS.map((a) => ({
      roomId: a.roomId,
      sector: a.systemId,
      pilotCount: 0,
      maxPlayers: 16,
      active: false,
      topPilot: null,
    }));
  }

  async function connectTransportForRoom(targetRoomId) {
    if (!active || roomId !== targetRoomId || discoveryRequest) return;
    if (serverWsEnabled === null && typeof fetch === 'function') {
      const request = new AbortController();
      discoveryRequest = request;
      const timeout = setTimeout(() => request.abort(), WS_FALLBACK_TIMEOUT_MS);
      try {
        const res = await fetch(`${MP_API_PREFIX}/rooms`, { signal: request.signal });
        if (res.ok) {
          const data = await res.json();
          if (request !== discoveryRequest) return;
          if (data && typeof data.wsEnabled === 'boolean') {
            serverWsEnabled = data.wsEnabled;
          }
        }
      } catch {
        // A network failure says nothing about server transport support.
      } finally {
        clearTimeout(timeout);
      }
      if (request !== discoveryRequest) return;
      discoveryRequest = null;
    }
    if (!active || roomId !== targetRoomId) return;
    if (serverWsEnabled === true) {
      attemptWebSocketConnection(targetRoomId);
    } else {
      nextWsAttempt = Date.now() + WS_RETRY_BASE_MS;
      switchToHttpRelay();
    }
  }

  function joinRoom({
    roomId: targetRoom = 'azeroth-system',
    systemId: targetSystem = null,
    callsign = 'Azeroth Pilot',
    shipId = 'the-vindicaar',
    fillBots = true,
  } = {}) {
    if (active) {
      leaveRoom();
    }

    const matchedArena = MP_ARENAS.find((a) => a.roomId === targetRoom || a.id === targetRoom);
    roomId = matchedArena?.roomId || String(targetRoom || 'azeroth-system').toLowerCase().trim()
      .replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'azeroth-system';
    systemId = targetSystem || matchedArena?.systemId || roomId;
    localCallsign = sanitizeLocalCallsign(callsign);
    localShipId = SHIP_CATALOG[shipId] ? shipId : 'the-vindicaar';
    fillBotsEnabled = Boolean(fillBots);
    localPlayerId = createClientPlayerId();
    sessionKey = createSessionKey();

    active = true;
    connected = false;
    transport = 'connecting';
    matchScore = 0;
    localKills = 0;
    localDeaths = 0;
    lastSeenEventSeq = 0;
    eventSince = null;
    eventIds.clear();
    nextWsAttempt = 0;
    wsFailures = 0;
    lastOfflineRetryAt = 0;
    lastRespawnSeq = 0;
    serverScoreboard = [];
    pendingOutboxEvents = [];
    anchorInitialized = false;

    const meta = getShipMeta(localShipId);
    latestLocalState.maxHp = meta.maxHp;
    latestLocalState.hp = meta.maxHp;
    latestLocalState.maxShield = meta.maxShield;
    latestLocalState.shield = meta.maxShield;

    // Spawn Ace Bot Squadron right away for instant dogfighting
    reconcileBotBackfill();
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', resumeSync);
    connectTransportForRoom(roomId);
    emitStateChange();

    return getPublicState();
  }

  function leaveRoom() {
    if (!active) return;

    const departingRoom = roomId;
    if (transport === 'websocket') {
      sendWsJson({ type: 'leave' });
    } else if (departingRoom && typeof fetch === 'function') {
      try {
        fetch(`${MP_API_PREFIX}/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            room: departingRoom,
            playerId: localPlayerId,
            sessionKey,
            leave: true,
          }),
        }).catch(() => {});
      } catch {
        // Ignore unload/leave error
      }
    }

    stopTimersAndSocket();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', resumeSync);

    for (const id of Array.from(remotePlayers.keys())) {
      const rp = remotePlayers.get(id);
      if (rp?.visual && scene) {
        scene.remove(rp.visual.root);
        rp.visual.dispose();
      }
    }
    remotePlayers.clear();
    remoteMisses.clear();

    for (const id of Array.from(aceBots.keys())) {
      removeAceBot(id, false);
    }
    aceBots.clear();

    clearRemoteProjectiles();

    active = false;
    connected = false;
    transport = 'idle';
    roomId = null;
    systemId = null;
    localPlayerId = null;
    sessionKey = null;
    matchScore = localKills = localDeaths = 0;
    serverScoreboard = [];
    pendingOutboxEvents = [];
    anchorInitialized = false;

    emitStateChange();
  }

  // ── COMBAT & RADIO API ─────────────────────────────────────────────────

  function queueOrSendEvent(ev) {
    if (!active) return;
    if (transport === 'websocket' && sendWsJson(ev)) {
      return;
    }
    pendingOutboxEvents.push(ev);
    if (pendingOutboxEvents.length > 24) {
      pendingOutboxEvents.shift();
    }
  }

  function reportFire({ kind = 'cannon', pos, dir, color } = {}) {
    if (!active) return;
    const p = Array.isArray(pos) ? pos : pos ? [pos.x, pos.y, pos.z] : latestLocalState.pos;
    const d = Array.isArray(dir) ? dir : dir ? [dir.x, dir.y, dir.z] : [0, 0, -1];
    queueOrSendEvent({
      type: 'fire',
      kind,
      pos: p,
      dir: d,
      color: color || getShipMeta(localShipId).weaponColor,
    });
  }

  function sendEmote(text) {
    if (!active) return;
    const clean = sanitizeLocalEmote(text);
    if (!clean) return;
    queueOrSendEvent({
      type: 'emote',
      text: clean,
    });
    onEmote?.({
      fromId: localPlayerId,
      callsign: localCallsign,
      text: clean,
      isLocal: true,
      ts: Date.now(),
    });
  }

  function applyLocalDamageToRemote(remoteId, rawDamage, weapon = 'Plasma Cannon', attackerName = localCallsign) {
    if (!active || !remoteId) return null;
    const damage = Math.max(1, Math.min(MAX_DAMAGE_CAP, Math.round(Number(rawDamage) || 0)));
    if (damage <= 0) return null;

    // 1. Check Ace Pilot Bots first
    const bot = aceBots.get(remoteId);
    if (bot) {
      if (!bot.alive) return null;
      const hitShield = bot.shield > 0;
      let rem = damage;
      if (bot.shield > 0) {
        const absorbed = Math.min(bot.shield, rem);
        bot.shield = Math.max(0, bot.shield - absorbed);
        rem -= absorbed;
      }
      if (rem > 0) {
        bot.hp = Math.max(0, bot.hp - rem);
      }
      bot.shieldFlash = 1.0;

      if (hitShield) audio?.playShieldHit?.();
      else audio?.playHullHit?.();

      const meta = getShipMeta(bot.shipId);
      let killed = false;
      if (bot.hp <= 0) {
        killed = true;
        bot.alive = false;
        bot.deaths += 1;
        bot.respawnTimer = 4.6;
        if (bot.visual) bot.visual.root.visible = false;

        localKills += 1;
        matchScore += KILL_SCORE_AWARD;

        combat?.spawnExplosion?.({
          position: bot.position.clone(),
          scale: 1.55,
          isCapital: false,
          debrisCount: 10,
          innerColor: 0xfff5c2,
          outerColor: meta.glowColor,
          ringColor: meta.glowColor,
        });
        audio?.playExplosion?.(false, 0.9);

        onKillFeed?.({
          killerId: localPlayerId,
          killerName: attackerName || localCallsign,
          victimId: bot.id,
          victimName: bot.callsign,
          weapon,
          isLocalKill: true,
          isLocalDeath: false,
          isBot: true,
          ts: Date.now(),
        });
        emitStateChange();
      } else {
        combat?.spawnExplosion?.({
          position: bot.position.clone(),
          scale: 0.38,
          isCapital: false,
          debrisCount: 0,
          innerColor: 0xffffff,
          outerColor: meta.glowColor,
          ringColor: meta.glowColor,
          silent: true,
        });
      }

      return { targetId: bot.id, callsign: bot.callsign, damage, killed, isBot: true };
    }

    // 2. Check Online Human Remote Players
    const rp = remotePlayers.get(remoteId);
    if (!rp || !rp.alive) return null;

    const hitShield = rp.shield > 0;
    let rem = damage;
    if (rp.shield > 0) {
      const absorbed = Math.min(rp.shield, rem);
      rp.shield = Math.max(0, rp.shield - absorbed);
      rem -= absorbed;
    }
    if (rem > 0) {
      rp.hp = Math.max(0, rp.hp - rem);
    }
    rp.shieldFlash = 1.0;

    if (hitShield) audio?.playShieldHit?.();
    else audio?.playHullHit?.();

    queueOrSendEvent({
      type: 'hit',
      targetId: rp.id,
      damage,
      weapon,
    });

    const meta = getShipMeta(rp.shipId);
    let killed = false;
    if (rp.hp <= 0) {
      killed = true;
      rp.lastOptimisticKillAt = performance.now();
      localKills += 1;
      matchScore += KILL_SCORE_AWARD;

      combat?.spawnExplosion?.({
        position: rp.position.clone(),
        scale: 1.6,
        isCapital: false,
        debrisCount: 10,
        innerColor: 0xfff5c2,
        outerColor: meta.glowColor,
        ringColor: meta.glowColor,
      });
      audio?.playExplosion?.(false, 0.92);
      emitStateChange();
    } else {
      combat?.spawnExplosion?.({
        position: rp.position.clone(),
        scale: 0.36,
        isCapital: false,
        debrisCount: 0,
        innerColor: 0xffffff,
        outerColor: meta.glowColor,
        ringColor: meta.glowColor,
        silent: true,
      });
    }

    return { targetId: rp.id, callsign: rp.callsign, damage, killed, isBot: false };
  }

  function applyAreaDamageToRemotes(center, radius, damage, weapon = 'Orbital Ultimate') {
    if (!active || !center || !radius) return [];
    const hits = [];
    for (const bot of aceBots.values()) {
      if (!bot.alive) continue;
      if (bot.position.distanceTo(center) <= radius + bot.hitRadius) {
        const res = applyLocalDamageToRemote(bot.id, damage, weapon);
        if (res) hits.push(res);
      }
    }
    for (const rp of remotePlayers.values()) {
      if (!rp.alive) continue;
      if (rp.position.distanceTo(center) <= radius + rp.hitRadius) {
        const res = applyLocalDamageToRemote(rp.id, damage, weapon);
        if (res) hits.push(res);
      }
    }
    return hits;
  }

  function checkPlayerProjectileHits(projectiles, localPlayerName = localCallsign) {
    if (!active || !Array.isArray(projectiles) || projectiles.length === 0) return [];
    const hits = [];

    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (!p) continue;
      if (p.fromPlayer === false) continue;
      if (p.alive === false) continue;
      if (typeof p.age === 'number' && typeof p.maxAge === 'number' && p.age >= p.maxAge) continue;

      const pos = p.group?.position || p.position;
      if (!pos) continue;

      let hitTarget = null;
      // Check online human opponents
      for (const rp of remotePlayers.values()) {
        if (!rp.alive) continue;
        const r = rp.hitRadius + 4;
        if (pos.distanceToSquared(rp.position) <= r * r) {
          hitTarget = rp;
          break;
        }
      }
      // Check Ace Pilot Bots
      if (!hitTarget) {
        for (const bot of aceBots.values()) {
          if (!bot.alive) continue;
          const r = bot.hitRadius + 4;
          if (pos.distanceToSquared(bot.position) <= r * r) {
            hitTarget = bot;
            break;
          }
        }
      }

      if (hitTarget) {
        // Expire projectile cleanly without mutating array indices mid-loop
        p.alive = false;
        if (typeof p.maxAge === 'number') {
          p.age = p.maxAge + 1;
        }
        if (p.group) {
          p.group.visible = false;
        }
        const weaponLabel = p.weapon || (p.target ? 'Seeker Torpedo' : 'Plasma Cannon');
        const result = applyLocalDamageToRemote(
          hitTarget.id,
          p.damage || 38,
          weaponLabel,
          localPlayerName || localCallsign,
        );
        if (result) hits.push(result);
      }
    }

    return hits;
  }

  function getRemoteTargets() {
    if (!active) return [];
    const targets = [];
    for (const rp of remotePlayers.values()) {
      if (!rp.alive) continue;
      targets.push({
        id: rp.id,
        name: rp.callsign,
        callsign: rp.callsign,
        shipId: rp.shipId,
        shipName: rp.shipName,
        isBot: false,
        alive: true,
        position: rp.position,
        velocity: rp.velocity,
        radius: rp.hitRadius,
        hp: rp.hp,
        maxHp: rp.maxHp,
        shield: rp.shield,
        maxShield: rp.maxShield,
      });
    }
    for (const bot of aceBots.values()) {
      if (!bot.alive) continue;
      targets.push({
        id: bot.id,
        name: bot.callsign,
        callsign: bot.callsign,
        shipId: bot.shipId,
        shipName: bot.shipName,
        isBot: true,
        alive: true,
        position: bot.position,
        velocity: bot.velocity,
        radius: bot.hitRadius,
        hp: bot.hp,
        maxHp: bot.maxHp,
        shield: bot.shield,
        maxShield: bot.maxShield,
      });
    }
    return targets;
  }

  // ── BOT AI DOGFIGHTING & VISUAL UPDATE ─────────────────────────────────

  function updateCraftVisual(craft, dt) {
    if (!craft.visual) return;
    const { root, enginePlumes, shieldSphere, shieldMat } = craft.visual;
    root.position.copy(craft.position);
    root.quaternion.copy(craft.quaternion);

    // Engine plume pulse & boost flare
    const speedFactor = craft.boosting ? 1.85 : 0.95 + Math.min(0.45, craft.velocity.length() / 550);
    const flicker = 0.92 + Math.sin(performance.now() * 0.025 + craft.position.x) * 0.08;
    for (let i = 0; i < enginePlumes.length; i++) {
      const plume = enginePlumes[i];
      const baseScaleZ = plume.userData.baseScaleZ || 1.0;
      const sz = baseScaleZ * speedFactor * flicker;
      plume.scale.z = sz;
      plume.position.z = (plume.userData.baseZ || 6.0) + 2.8 * sz;
    }

    // Shield hit flash decay
    if (craft.shieldFlash > 0) {
      craft.shieldFlash = Math.max(0, craft.shieldFlash - dt * 3.4);
      shieldSphere.visible = craft.shieldFlash > 0.01;
      shieldMat.opacity = craft.shieldFlash * 0.55;
      shieldSphere.scale.setScalar(1.0 + (1 - craft.shieldFlash) * 0.12);
    } else if (shieldSphere.visible) {
      shieldSphere.visible = false;
    }
  }

  function updateAceBots(dt, playerPos, obstacles) {
    if (!THREE) return;
    const botList = Array.from(aceBots.values());

    for (let i = 0; i < botList.length; i++) {
      const bot = botList[i];

      if (!bot.alive) {
        bot.respawnTimer -= dt;
        if (bot.respawnTimer <= 0) {
          bot.alive = true;
          bot.hp = bot.maxHp;
          bot.shield = bot.maxShield;
          const angle = Math.random() * Math.PI * 2;
          const dist = 460 + Math.random() * 240;
          bot.position.copy(arenaAnchor).add(new THREE.Vector3(
            Math.cos(angle) * dist,
            (Math.random() - 0.5) * 180,
            Math.sin(angle) * dist,
          ));
          if (bot.visual) {
            bot.visual.root.position.copy(bot.position);
            bot.visual.root.visible = true;
          }
          combat?.spawnWarpRing?.(bot.position, getShipMeta(bot.shipId).glowColor, 1.35);
        }
        continue;
      }

      // Gentle shield regeneration when not hit recently
      if (bot.shieldFlash <= 0 && bot.shield < bot.maxShield) {
        bot.shield = Math.min(bot.maxShield, bot.shield + 22 * dt);
      }

      // Pick nearest combatant (player, remote player, or rival bot)
      let targetPos = playerPos || arenaAnchor;
      let targetVel = tmpV2.set(0, 0, 0);
      let targetDist = playerPos ? bot.position.distanceTo(playerPos) : 99999;

      for (const rp of remotePlayers.values()) {
        if (!rp.alive) continue;
        const d = bot.position.distanceTo(rp.position);
        if (d < targetDist * 0.9) {
          targetDist = d;
          targetPos = rp.position;
          targetVel = rp.velocity;
        }
      }
      for (let j = 0; j < botList.length; j++) {
        const other = botList[j];
        if (other === bot || !other.alive) continue;
        const d = bot.position.distanceTo(other.position);
        if (d < targetDist * 0.78) {
          targetDist = d;
          targetPos = other.position;
          targetVel = other.velocity;
        }
      }

      bot.maneuverPhase += dt * 0.85;
      const toTarget = tmpV1.copy(targetPos).sub(bot.position);
      const dist = Math.max(1, toTarget.length());
      const desiredDir = toTarget.clone().divideScalar(dist);

      // Orbit / weave when too close so bots perform crisp dogfight passes instead of ramming
      if (dist < bot.preferredRange * 0.65) {
        bot.evadeTimer = Math.max(bot.evadeTimer, 1.8);
      }
      if (bot.evadeTimer > 0) {
        bot.evadeTimer -= dt;
        const side = new THREE.Vector3(-desiredDir.z, 0.25 * Math.sin(bot.maneuverPhase), desiredDir.x).normalize();
        desiredDir.multiplyScalar(-0.35).addScaledVector(side, bot.strafeSign * 0.95).normalize();
        bot.boosting = true;
      } else {
        // Subtle lateral weave during pursuit
        const side = new THREE.Vector3(-desiredDir.z, 0, desiredDir.x).normalize();
        desiredDir.addScaledVector(side, Math.sin(bot.maneuverPhase) * 0.28 * bot.strafeSign);
        desiredDir.y += Math.cos(bot.maneuverPhase * 0.7) * 0.14;
        desiredDir.normalize();
        bot.boosting = dist > 650;
      }

      // Soft leash back toward arena anchor so dogfights stay intense
      const fromAnchor = tmpV3.copy(bot.position).sub(arenaAnchor);
      if (fromAnchor.length() > 1450) {
        desiredDir.addScaledVector(fromAnchor.normalize(), -0.85).normalize();
      }

      // Obstacle avoidance (planets/moons)
      if (Array.isArray(obstacles)) {
        for (let k = 0; k < obstacles.length; k++) {
          const obs = obstacles[k];
          const center = obs?.position || obs?.mesh?.position || obs?.group?.position;
          if (!center || typeof obs.radius !== 'number') continue;
          const away = tmpV3.copy(bot.position).sub(center);
          const dObs = away.length();
          const safeR = obs.radius * 1.25 + 110;
          if (dObs < safeR && dObs > 0.01) {
            desiredDir.addScaledVector(away.divideScalar(dObs), 1.8).normalize();
          }
        }
      }

      // Smoothly steer velocity & bank into turns
      const desiredSpeed = bot.speed * (bot.boosting ? 1.42 : 1.0);
      const desiredVel = desiredDir.clone().multiplyScalar(desiredSpeed);
      const turnAlpha = 1 - Math.exp(-3.2 * dt);
      bot.velocity.lerp(desiredVel, turnAlpha);
      bot.position.addScaledVector(bot.velocity, dt);

      // Compute oriented quaternion facing velocity direction (-Z forward) with graceful roll bank
      if (bot.velocity.lengthSq() > 1) {
        const fwd = bot.velocity.clone().normalize();
        tmpMat4.lookAt(bot.position, tmpV3.copy(bot.position).add(fwd), tmpUp);
        tmpQuat.setFromRotationMatrix(tmpMat4);
        bot.quaternion.slerp(tmpQuat, 1 - Math.exp(-6.5 * dt));
      }

      updateCraftVisual(bot, dt);

      // Fire plasma bolts when aligned and within combat range
      bot.fireCooldown -= dt;
      if (bot.fireCooldown <= 0 && dist < 820 && dist > 80) {
        const shipFwd = tmpForward.clone().applyQuaternion(bot.quaternion);
        const leadTime = Math.min(1.1, dist / 540);
        const aimPoint = targetPos.clone().addScaledVector(targetVel, leadTime);
        const toAim = aimPoint.sub(bot.position).normalize();
        const alignment = shipFwd.dot(toAim);

        if (alignment > 0.84) {
          bot.fireCooldown = bot.fireInterval * (0.75 + Math.random() * 0.55);
          const meta = getShipMeta(bot.shipId);
          // Slight fair spread so agile pilots can dodge
          toAim.x += (Math.random() - 0.5) * 0.045;
          toAim.y += (Math.random() - 0.5) * 0.045;
          toAim.z += (Math.random() - 0.5) * 0.045;
          toAim.normalize();

          spawnSyncedProjectile({
            fromId: bot.id,
            fromName: bot.callsign,
            isBot: true,
            kind: 'cannon',
            pos: bot.position.clone().addScaledVector(shipFwd, 12),
            dir: toAim,
            color: meta.weaponColor,
          });
        }
      }
    }
  }

  function updateRemoteProjectiles(dt, playerPos) {
    if (!THREE) return;
    for (let i = remoteProjectiles.length - 1; i >= 0; i--) {
      const p = remoteProjectiles[i];
      p.age += dt;
      p.group.position.addScaledVector(p.velocity, dt);

      let expired = p.age >= p.maxAge;

      // Check hit against local player
      if (!expired && playerPos && p.fromId !== localPlayerId) {
        if (p.group.position.distanceToSquared(playerPos) <= 22 * 22) {
          expired = true;
          onHitByPlayer?.({
            fromId: p.fromId,
            fromName: p.fromName,
            damage: p.damage,
            weapon: p.weapon,
            isBot: p.isBot,
          });
        }
      }

      // Allow bots to dogfight each other cleanly
      if (!expired && p.isBot) {
        for (const bot of aceBots.values()) {
          if (!bot.alive || bot.id === p.fromId) continue;
          const r = bot.hitRadius;
          if (p.group.position.distanceToSquared(bot.position) <= r * r) {
            expired = true;
            bot.shieldFlash = 1.0;
            let rem = p.damage;
            if (bot.shield > 0) {
              const abs = Math.min(bot.shield, rem);
              bot.shield -= abs;
              rem -= abs;
            }
            if (rem > 0) bot.hp = Math.max(0, bot.hp - rem);
            if (bot.hp <= 0) {
              bot.alive = false;
              bot.deaths += 1;
              bot.respawnTimer = 4.6;
              if (bot.visual) bot.visual.root.visible = false;
              const killerBot = aceBots.get(p.fromId);
              if (killerBot) {
                killerBot.kills += 1;
                killerBot.score += KILL_SCORE_AWARD;
              }
              const meta = getShipMeta(bot.shipId);
              combat?.spawnExplosion?.({
                position: bot.position.clone(),
                scale: 1.35,
                isCapital: false,
                debrisCount: 6,
                innerColor: 0xfff0b0,
                outerColor: meta.glowColor,
                ringColor: meta.glowColor,
              });
              onKillFeed?.({
                killerId: p.fromId,
                killerName: p.fromName,
                victimId: bot.id,
                victimName: bot.callsign,
                weapon: p.weapon,
                isLocalKill: false,
                isLocalDeath: false,
                isBot: true,
                ts: Date.now(),
              });
            }
            break;
          }
        }
      }

      if (expired) {
        if (scene) scene.remove(p.group);
        p.coreMat.dispose();
        p.haloMat.dispose();
        remoteProjectiles.splice(i, 1);
      }
    }
  }

  // ── HUD SCREEN PROJECTION ──────────────────────────────────────────────

  function projectToScreen(worldPos, camera, width, height) {
    if (!camera || !width || !height || !tmpV3) {
      return { x: 0, y: 0, inFront: false, onScreen: false };
    }
    tmpV3.copy(worldPos).project(camera);
    const inFront = tmpV3.z < 1.0;
    const x = (tmpV3.x * 0.5 + 0.5) * width;
    const y = (-tmpV3.y * 0.5 + 0.5) * height;
    return {
      x,
      y,
      inFront,
      onScreen: inFront && x >= 16 && x <= width - 16 && y >= 16 && y <= height - 16,
    };
  }

  // ── MAIN PER-FRAME UPDATE ──────────────────────────────────────────────

  function update(dt, {
    playerPos,
    playerQuat,
    playerVel,
    hull,
    maxHull,
    shield,
    maxShield,
    boosting = false,
    throttle = 0.4,
    camera,
    width,
    height,
    obstacles = null,
  } = {}) {
    if (!active) {
      return {
        active: false,
        connected: false,
        transport: 'idle',
        roomId: null,
        systemId: null,
        playerId: localPlayerId,
        callsign: localCallsign,
        pilotCount: 0,
        humanCount: 0,
        botCount: 0,
        matchScore: 0,
        kills: 0,
        deaths: 0,
        scoreboard: [],
        remoteMarkers: [],
      };
    }

    const safeDt = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
    const nowPerf = performance.now();

    // Anchor arena around player's initial position on first frame
    if (playerPos && !anchorInitialized && THREE) {
      arenaAnchor.copy(playerPos);
      anchorInitialized = true;
      // Reposition newly spawned bots around real player entry anchor
      let idx = 0;
      for (const bot of aceBots.values()) {
        const angle = (idx / Math.max(1, aceBots.size)) * Math.PI * 2 + 0.6;
        const dist = 360 + idx * 70;
        bot.position.copy(arenaAnchor).add(new THREE.Vector3(
          Math.cos(angle) * dist,
          (idx - 1) * 65,
          Math.sin(angle) * dist,
        ));
        if (bot.visual) bot.visual.root.position.copy(bot.position);
        idx += 1;
      }
    }

    // Update cached local telemetry for WS/HTTP sync
    if (playerPos) latestLocalState.pos = [playerPos.x, playerPos.y, playerPos.z];
    if (playerQuat) latestLocalState.quat = [playerQuat.x, playerQuat.y, playerQuat.z, playerQuat.w];
    if (playerVel) latestLocalState.vel = [playerVel.x, playerVel.y, playerVel.z];
    if (typeof hull === 'number') latestLocalState.hp = Math.max(0, Math.round(hull));
    if (typeof maxHull === 'number') latestLocalState.maxHp = Math.max(1, Math.round(maxHull));
    if (typeof shield === 'number') latestLocalState.shield = Math.max(0, Math.round(shield));
    if (typeof maxShield === 'number') latestLocalState.maxShield = Math.max(1, Math.round(maxShield));
    latestLocalState.boosting = Boolean(boosting);
    latestLocalState.throttle = throttle;

    // Send throttled local state packets over WebSocket (~15 Hz)
    if (transport === 'websocket' && nowPerf - lastStateSendAt >= WS_STATE_SEND_INTERVAL_MS) {
      lastStateSendAt = nowPerf;
      sendWsJson({
        type: 'state',
        ...latestLocalState,
      });
    }

    // Smooth lerp/slerp interpolation + dead reckoning for remote human starships
    const posAlpha = 1 - Math.exp(-12 * safeDt);
    const rotAlpha = 1 - Math.exp(-14 * safeDt);
    for (const rp of remotePlayers.values()) {
      const elapsedSec = Math.min(MAX_EXTRAPOLATION_SEC, Math.max(0, (nowPerf - rp.lastPacketAt) / 1000));
      const extrapolated = tmpV1.copy(rp.targetPos).addScaledVector(rp.targetVel, elapsedSec);
      rp.position.lerp(extrapolated, posAlpha);
      rp.quaternion.slerp(rp.targetQuat, rotAlpha);
      rp.velocity.lerp(rp.targetVel, posAlpha);
      updateCraftVisual(rp, safeDt);
    }

    // Update Ace Pilot Bot AI & synced weapon bolts
    updateAceBots(safeDt, playerPos, obstacles);
    updateRemoteProjectiles(safeDt, playerPos);

    // Build 2D HUD markers with velocity lead pip for all alive remote players & bots
    const remoteMarkers = [];
    const appendMarker = (craft) => {
      if (!craft.alive) return;
      const screen = projectToScreen(craft.position, camera, width, height);
      const dist = playerPos ? craft.position.distanceTo(playerPos) : 0;
      const flightTime = Math.min(1.6, dist / 580);
      const leadWorld = tmpV2.copy(craft.position).addScaledVector(craft.velocity, flightTime);
      const lead = projectToScreen(leadWorld, camera, width, height);
      const meta = getShipMeta(craft.shipId);

      remoteMarkers.push({
        id: craft.id,
        callsign: craft.callsign,
        shipId: craft.shipId,
        shipName: craft.shipName,
        isBot: craft.isBot,
        hpPct: craft.maxHp > 0 ? Math.max(0, Math.min(1, craft.hp / craft.maxHp)) : 0,
        shieldPct: craft.maxShield > 0 ? Math.max(0, Math.min(1, craft.shield / craft.maxShield)) : 0,
        dist,
        screen,
        lead,
        color: meta.accentHex,
      });
    };

    for (const rp of remotePlayers.values()) appendMarker(rp);
    for (const bot of aceBots.values()) appendMarker(bot);

    const humanCount = 1 + remotePlayers.size;
    const botCount = aceBots.size;

    return {
      active,
      connected,
      transport,
      roomId,
      systemId,
      playerId: localPlayerId,
      callsign: localCallsign,
      pilotCount: humanCount + botCount,
      humanCount,
      botCount,
      matchScore,
      kills: localKills,
      deaths: localDeaths,
      scoreboard: buildCombinedScoreboard(),
      remoteMarkers,
    };
  }

  function dispose() {
    leaveRoom();
    boltCoreGeo?.dispose();
    boltHaloGeo?.dispose();
    missileConeGeo?.dispose();
  }

  return {
    joinRoom,
    leaveRoom,
    fetchRooms,
    reportFire,
    sendEmote,
    applyLocalDamageToRemote,
    applyAreaDamageToRemotes,
    checkPlayerProjectileHits,
    getRemoteTargets,
    getState: getPublicState,
    update,
    dispose,
  };
}
