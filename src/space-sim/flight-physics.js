/**
 * Great Dark Beyond — 6DOF Quaternion Space Flight Physics
 * Dependency-light (receives THREE as a parameter). Supports:
 * - True 6DOF pitch/yaw/roll quaternion attitude without gimbal lock
 * - Mouse-aim deadzone steering with non-linear precision curve (Freelancer / Elite feel)
 * - Flight Assist ON (inertial dampeners + auto-aligned vector) / OFF (pure Newtonian drift)
 * - Throttle target (-0.35 reverse .. 1.0 full), 6-axis strafe thrusters, afterburner Boost
 * - Floating-origin recenter support
 * - Exact quadratic intercept lead-target solver
 */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const SLAB_RENDER_STYLES = new Set([
  'slab-outland',
  'slab-fel',
  'slab-void',
  'titan-dais',
  'sanctuary-isle',
]);

const POWER_PRESETS = {
  balanced: { wep: 4, eng: 4, shd: 4 },
  wep: { wep: 8, eng: 2, shd: 2 },
  eng: { wep: 2, eng: 8, shd: 2 },
  shd: { wep: 2, eng: 2, shd: 8 },
};

function computePowerMultipliers(pips, target) {
  target.wepDamage = 0.86 + (pips.wep / 8) * 0.34;
  target.wepCooling = 0.72 + (pips.wep / 8) * 0.72;
  target.engSpeed = 0.88 + (pips.eng / 8) * 0.30;
  target.engBoostRegen = 0.62 + (pips.eng / 8) * 0.96;
  target.shdRegen = 0.65 + (pips.shd / 8) * 0.95;
  target.shdResist = 0.85 + (pips.shd / 8) * 0.35;
  return target;
}

/**
 * Resolve solid collisions & proximity warnings against planets, moons, suns,
 * stations, and planar continental slab worlds without heap allocations in the
 * obstacle loop.
 *
 * @param {object} THREE Three.js namespace (optional if using plain vectors)
 * @param {object} state Flight state containing `position` and `velocity`
 * @param {Array<object>} obstacles Celestial bodies / stations
 * @param {number} shipRadius Player vessel collision radius
 * @param {object} [out] Optional pre-allocated result object for zero-GC calls
 */
export function resolveCelestialCollisions(THREE, state, obstacles = [], shipRadius = 8, out = null) {
  const result = out || {
    collided: false,
    body: null,
    impactSpeed: 0,
    normal: THREE && typeof THREE.Vector3 === 'function' ? new THREE.Vector3(0, 1, 0) : { x: 0, y: 1, z: 0 },
    isSun: false,
    proximityWarning: false,
    warningType: null,
    warningBody: null,
    minClearance: Infinity,
  };

  result.collided = false;
  result.body = null;
  result.impactSpeed = 0;
  result.isSun = false;
  result.proximityWarning = false;
  result.warningType = null;
  result.warningBody = null;
  result.minClearance = Infinity;
  if (result.normal) {
    result.normal.x = 0;
    result.normal.y = 1;
    result.normal.z = 0;
  }

  if (!state || !state.position || !state.velocity || !obstacles || obstacles.length === 0) {
    return result;
  }

  let px = state.position.x || 0;
  let py = state.position.y || 0;
  let pz = state.position.z || 0;
  let vx = state.velocity.x || 0;
  let vy = state.velocity.y || 0;
  let vz = state.velocity.z || 0;

  let warnClearance = Infinity;
  let modified = false;

  for (let i = 0; i < obstacles.length; i++) {
    const body = obstacles[i];
    if (!body || !body.position || !(body.radius > 0)) continue;

    const pos = body.position;
    const bx = Array.isArray(pos) ? (pos[0] || 0) : (pos.x || 0);
    const by = Array.isArray(pos) ? (pos[1] || 0) : (pos.y || 0);
    const bz = Array.isArray(pos) ? (pos[2] || 0) : (pos.z || 0);
    const radius = body.radius;
    const isSlab = SLAB_RENDER_STYLES.has(body.renderStyle);
    const isSun = body.type === 'sun';

    const dx = px - bx;
    const dy = py - by;
    const dz = pz - bz;

    if (isSlab) {
      const rx = radius * 0.96 + shipRadius + 12;
      const ry = radius * 0.34 + shipRadius + 14;
      const rz = rx;
      const rx2 = rx * rx;
      const ry2 = ry * ry;
      const rz2 = rz * rz;

      const nd = Math.hypot(dx / rx, dy / ry, dz / rz);
      const radialDist = Math.hypot(dx, dy, dz);
      const clearance = nd >= 1.0 && nd > 1e-6 ? radialDist * (1 - 1 / nd) : 0;

      if (clearance < result.minClearance) {
        result.minClearance = clearance;
      }

      if (nd < 1.24 && (!result.proximityWarning || clearance < warnClearance)) {
        result.proximityWarning = true;
        result.warningType = 'slab';
        result.warningBody = body;
        warnClearance = clearance;
      }

      if (nd < 1.0) {
        let nx = 0;
        let ny = 1;
        let nz = 0;
        if (nd >= 1e-4) {
          const gx = dx / rx2;
          const gy = dy / ry2;
          const gz = dz / rz2;
          const gLen = Math.hypot(gx, gy, gz);
          if (gLen > 1e-8) {
            nx = gx / gLen;
            ny = gy / gLen;
            nz = gz / gLen;
          }
        }

        // Advance along the ellipsoid gradient normal so the ship sits cleanly at nd = 1.005
        const targetNd = 1.005;
        const a = (nx * nx) / rx2 + (ny * ny) / ry2 + (nz * nz) / rz2;
        const b = (dx * nx) / rx2 + (dy * ny) / ry2 + (dz * nz) / rz2;
        const c = nd * nd - targetNd * targetNd;
        const disc = Math.max(0, b * b - a * c);
        const step = a > 1e-12 ? (-b + Math.sqrt(disc)) / a : ry * targetNd;

        px = bx + dx + nx * step;
        py = by + dy + ny * step;
        pz = bz + dz + nz * step;

        const vDotN = vx * nx + vy * ny + vz * nz;
        const impactSpeed = vDotN < 0 ? -vDotN : 0;

        if (vDotN < 0) {
          // Cancel inward component for tangential slide, then apply gentle deflection bounce
          vx -= vDotN * nx;
          vy -= vDotN * ny;
          vz -= vDotN * nz;
          const bounce = Math.min(85, Math.max(18, impactSpeed * 0.35));
          vx += nx * bounce;
          vy += ny * bounce;
          vz += nz * bounce;
        } else if (vDotN < 18) {
          const push = 18 - vDotN;
          vx += nx * push;
          vy += ny * push;
          vz += nz * push;
        }

        modified = true;
        result.minClearance = 0;
        if (!result.collided || impactSpeed >= result.impactSpeed) {
          result.collided = true;
          result.body = body;
          result.impactSpeed = impactSpeed;
          result.isSun = false;
          result.normal.x = nx;
          result.normal.y = ny;
          result.normal.z = nz;
          result.proximityWarning = true;
          result.warningType = 'slab';
          result.warningBody = body;
          warnClearance = 0;
        }
      }
    } else {
      const exclR = radius + shipRadius + (isSun ? radius * 0.16 : Math.max(14, radius * 0.04));
      const warnR = exclR + Math.max(75, radius * 0.22);
      const dist = Math.hypot(dx, dy, dz);
      const clearance = dist > exclR ? dist - exclR : 0;

      if (clearance < result.minClearance) {
        result.minClearance = clearance;
      }

      if (dist < warnR && (!result.proximityWarning || clearance < warnClearance || (isSun && result.warningType !== 'sun'))) {
        result.proximityWarning = true;
        result.warningType = isSun ? 'sun' : (body.type || 'proximity');
        result.warningBody = body;
        warnClearance = clearance;
      }

      if (dist < exclR) {
        let nx = 0;
        let ny = 1;
        let nz = 0;
        if (dist >= 1e-4) {
          const invDist = 1 / dist;
          nx = dx * invDist;
          ny = dy * invDist;
          nz = dz * invDist;
        }

        px = bx + nx * exclR;
        py = by + ny * exclR;
        pz = bz + nz * exclR;

        const vDotN = vx * nx + vy * ny + vz * nz;
        const impactSpeed = vDotN < 0 ? -vDotN : 0;

        if (vDotN < 0) {
          vx -= vDotN * nx;
          vy -= vDotN * ny;
          vz -= vDotN * nz;
          const bounce = Math.min(85, Math.max(18, impactSpeed * 0.35));
          vx += nx * bounce;
          vy += ny * bounce;
          vz += nz * bounce;
        } else if (vDotN < 18) {
          const push = 18 - vDotN;
          vx += nx * push;
          vy += ny * push;
          vz += nz * push;
        }

        modified = true;
        result.minClearance = 0;
        if (!result.collided || impactSpeed >= result.impactSpeed || (isSun && !result.isSun)) {
          result.collided = true;
          result.body = body;
          result.impactSpeed = impactSpeed;
          result.isSun = isSun;
          result.normal.x = nx;
          result.normal.y = ny;
          result.normal.z = nz;
          result.proximityWarning = true;
          result.warningType = isSun ? 'sun' : (body.type || 'proximity');
          result.warningBody = body;
          warnClearance = 0;
        }
      }
    }
  }

  if (modified) {
    state.position.x = px;
    state.position.y = py;
    state.position.z = pz;
    state.velocity.x = vx;
    state.velocity.y = vy;
    state.velocity.z = vz;
    if (typeof state.speed === 'number') {
      state.speed = Math.hypot(vx, vy, vz);
    }
  }

  return result;
}

/**
 * Compute predictive lead-target intercept point for a projectile of speed `projSpeed`.
 * Works with THREE.Vector3 or plain { x, y, z } vectors.
 * Returns a vector of the same type as `targetPos` (cloned if `.clone()` exists).
 *
 * Solves |(P_t + V_t * t) - P_s|^2 = (s * t)^2 for smallest positive real root t.
 */
export function computeLeadPosition(shooterPos, projSpeed, targetPos, targetVel = null) {
  const sx = shooterPos.x ?? 0;
  const sy = shooterPos.y ?? 0;
  const sz = shooterPos.z ?? 0;

  const tx = targetPos.x ?? 0;
  const ty = targetPos.y ?? 0;
  const tz = targetPos.z ?? 0;

  const vx = targetVel ? (targetVel.x ?? 0) : 0;
  const vy = targetVel ? (targetVel.y ?? 0) : 0;
  const vz = targetVel ? (targetVel.z ?? 0) : 0;

  const rx = tx - sx;
  const ry = ty - sy;
  const rz = tz - sz;

  const s = Math.max(1e-3, projSpeed || 1000);
  const a = vx * vx + vy * vy + vz * vz - s * s;
  const b = 2 * (rx * vx + ry * vy + rz * vz);
  const c = rx * rx + ry * ry + rz * rz;

  let t = 0;
  if (Math.abs(a) < 1e-5) {
    if (Math.abs(b) > 1e-5) {
      t = -c / b;
    }
  } else {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const sqrtD = Math.sqrt(disc);
      const t1 = (-b - sqrtD) / (2 * a);
      const t2 = (-b + sqrtD) / (2 * a);
      if (t1 > 0 && t2 > 0) t = Math.min(t1, t2);
      else if (t1 > 0) t = t1;
      else if (t2 > 0) t = t2;
    }
  }

  // Fallback linear time-of-flight if target outruns projectile
  if (t <= 0 || !Number.isFinite(t)) {
    t = Math.sqrt(c) / s;
  }
  t = clamp(t, 0, 6.0);

  const lx = tx + vx * t;
  const ly = ty + vy * t;
  const lz = tz + vz * t;

  if (typeof targetPos.clone === 'function') {
    return targetPos.clone().set(lx, ly, lz);
  }
  return { x: lx, y: ly, z: lz };
}

/**
 * Apply deadzone and smooth power response curve for mouse steering.
 */
function shapeAxis(value, deadzone = 0.055, exponent = 1.65) {
  const abs = Math.abs(value);
  if (abs <= deadzone) return 0;
  const normalized = clamp((abs - deadzone) / (1 - deadzone), 0, 1);
  return Math.sign(value) * Math.pow(normalized, exponent);
}

/**
 * Create a 6DOF space flight controller for the player ship.
 *
 * @param {object} THREE Three.js namespace
 * @param {object} shipConfig Entry from PLAYABLE_SHIPS
 */
export function createFlightController(THREE, shipConfig = {}) {
  const defaults = {
    maxSpeed: 290,
    boostSpeed: 540,
    accel: 175,
    turnRate: 1.85,
  };

  const BARREL_ROLL_DURATION = 0.58;
  const BARREL_ROLL_COOLDOWN = 2.4;
  const FLARE_MAX_CHARGES = 3;
  const FLARE_RECHARGE_SEC = 8.5;

  let ship = { ...defaults, ...shipConfig };

  const state = {
    position: new THREE.Vector3(0, 0, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    quaternion: new THREE.Quaternion(),
    angularVelocity: new THREE.Vector3(0, 0, 0), // local pitch(x), yaw(y), roll(z) rad/s
    throttle: 0.25, // -0.35 .. 1.0
    flightAssist: true,
    boostEnergy: 100, // 0 .. 100
    maxBoostEnergy: 100,
    isBoosting: false,
    boostIntensity: 0, // 0 .. 1 smoothed
    boostCooldown: 0,
    speed: 0,
    forwardSpeed: 0,
    gForce: 0,
    lateralG: 0, // smoothed local +right G-load for cockpit head-inertia & audio
    verticalG: 0, // smoothed local +up G-load for cockpit head-inertia & glass stress
    bankAngle: 0, // visual roll cue for tactile Everspace-style ship banking
    pitchAngle: 0, // subtle visual pitch lead cue for crisp directional readability
    turnIntensity: 0, // normalized angular maneuvering intensity for RCS thruster audio
    barrelRollTimer: 0, // remaining seconds of active aileron barrel-roll evade
    barrelRollDir: 0, // -1 left, +1 right, 0 idle
    barrelRollCooldown: 0, // remaining cooldown in seconds
    barrelRollCooldownPct: 0, // 0..1 remaining cooldown ratio (0 = ready)
    barrelRollAngle: 0, // smooth 360-degree visual roll offset during evade
    evading: false, // true during barrel roll so missiles can be broken
    flareCharges: FLARE_MAX_CHARGES, // current countermeasure charges
    flareMaxCharges: FLARE_MAX_CHARGES,
    flareRechargeTimer: 0, // elapsed recharge progress in seconds
    flareRechargePct: 1, // 0..1 progress toward next charge (1 when full)
    flareJustFired: false, // brief flag cleared on next update
    superBoostTimer: 0, // remaining Ley-Line Gate super-boost duration (sec)
    superBoostBonus: 0, // active speed bonus from Ley-Line Gate
    superBoostIntensity: 0, // 0..1 smoothed super-boost intensity
    mouseDeadzone: 0.045,
    powerMode: 'balanced',
    powerPips: { wep: 4, eng: 4, shd: 4 },
  };

  // Pre-allocated scratch math objects (zero GC pressure in update loop)
  const _forward = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _worldUp = new THREE.Vector3(0, 1, 0);
  const _horizRight = new THREE.Vector3();
  const _desiredVel = new THREE.Vector3();
  const _velDelta = new THREE.Vector3();
  const _prevVel = new THREE.Vector3();
  const _qPitch = new THREE.Quaternion();
  const _qYaw = new THREE.Quaternion();
  const _qRoll = new THREE.Quaternion();
  const _qDelta = new THREE.Quaternion();
  const _axisX = new THREE.Vector3(1, 0, 0);
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisZ = new THREE.Vector3(0, 0, 1);

  const _powerMultipliers = computePowerMultipliers(state.powerPips, {
    wepDamage: 1,
    wepCooling: 1,
    engSpeed: 1,
    engBoostRegen: 1,
    shdRegen: 1,
    shdResist: 1,
  });

  const _collisionOut = {
    collided: false,
    body: null,
    impactSpeed: 0,
    normal: new THREE.Vector3(0, 1, 0),
    isSun: false,
    proximityWarning: false,
    warningType: null,
    warningBody: null,
    minClearance: Infinity,
  };

  let prevAssistToggle = false;

  function syncPowerModeFromPips(preferredChannel = null) {
    const { wep, eng, shd } = state.powerPips;
    if (wep === 4 && eng === 4 && shd === 4) {
      state.powerMode = 'balanced';
    } else if (wep > eng && wep > shd) {
      state.powerMode = 'wep';
    } else if (eng > wep && eng > shd) {
      state.powerMode = 'eng';
    } else if (shd > wep && shd > eng) {
      state.powerMode = 'shd';
    } else if (preferredChannel === 'wep' || preferredChannel === 'eng' || preferredChannel === 'shd') {
      state.powerMode = preferredChannel;
    } else {
      state.powerMode = 'balanced';
    }
    computePowerMultipliers(state.powerPips, _powerMultipliers);
  }

  function setPowerMode(mode = 'balanced') {
    const preset = POWER_PRESETS[mode];
    if (!preset) return getPowerState();
    state.powerPips.wep = preset.wep;
    state.powerPips.eng = preset.eng;
    state.powerPips.shd = preset.shd;
    state.powerMode = mode;
    computePowerMultipliers(state.powerPips, _powerMultipliers);
    return getPowerState();
  }

  function divertPower(channel) {
    if (channel !== 'wep' && channel !== 'eng' && channel !== 'shd') {
      return getPowerState();
    }
    const pips = state.powerPips;
    const maxGain = Math.min(2, 8 - pips[channel]);
    if (maxGain <= 0) {
      syncPowerModeFromPips(channel);
      return getPowerState();
    }

    const otherA = channel === 'wep' ? 'eng' : 'wep';
    const otherB = channel === 'shd' ? 'eng' : 'shd';
    let gained = 0;

    // First draw 1 pip from each of the other two channels (down to min 2)
    if (gained < maxGain && pips[otherA] > 2) {
      pips[otherA] -= 1;
      gained += 1;
    }
    if (gained < maxGain && pips[otherB] > 2) {
      pips[otherB] -= 1;
      gained += 1;
    }
    // If one sibling was already at floor (2), draw remaining pip from the other sibling
    if (gained < maxGain) {
      const donor = pips[otherA] >= pips[otherB] ? otherA : otherB;
      if (pips[donor] > 2) {
        const extra = Math.min(maxGain - gained, pips[donor] - 2);
        pips[donor] -= extra;
        gained += extra;
      }
    }

    pips[channel] += gained;
    syncPowerModeFromPips(channel);
    return getPowerState();
  }

  function getPowerState() {
    computePowerMultipliers(state.powerPips, _powerMultipliers);
    return {
      mode: state.powerMode,
      pips: {
        wep: state.powerPips.wep,
        eng: state.powerPips.eng,
        shd: state.powerPips.shd,
      },
      multipliers: {
        wepDamage: _powerMultipliers.wepDamage,
        wepCooling: _powerMultipliers.wepCooling,
        engSpeed: _powerMultipliers.engSpeed,
        engBoostRegen: _powerMultipliers.engBoostRegen,
        shdRegen: _powerMultipliers.shdRegen,
        shdResist: _powerMultipliers.shdResist,
      },
    };
  }

  function resolveCollisions(obstacles = [], shipRadius = 8) {
    return resolveCelestialCollisions(THREE, state, obstacles, shipRadius, _collisionOut);
  }

  function getForward(target = new THREE.Vector3()) {
    return target.set(0, 0, -1).applyQuaternion(state.quaternion).normalize();
  }

  function getUp(target = new THREE.Vector3()) {
    return target.set(0, 1, 0).applyQuaternion(state.quaternion).normalize();
  }

  function getRight(target = new THREE.Vector3()) {
    return target.set(1, 0, 0).applyQuaternion(state.quaternion).normalize();
  }

  function setShip(newConfig) {
    ship = { ...defaults, ...newConfig };
  }

  function reset(pos = [0, 0, 0], lookAtTarget = null) {
    if (Array.isArray(pos)) {
      state.position.set(pos[0] || 0, pos[1] || 0, pos[2] || 0);
    } else if (pos && typeof pos.x === 'number') {
      state.position.set(pos.x, pos.y, pos.z);
    } else {
      state.position.set(0, 0, 0);
    }
    state.velocity.set(0, 0, 0);
    state.angularVelocity.set(0, 0, 0);
    state.quaternion.identity();
    if (lookAtTarget) {
      const targetVec = Array.isArray(lookAtTarget)
        ? new THREE.Vector3(lookAtTarget[0], lookAtTarget[1], lookAtTarget[2])
        : new THREE.Vector3(lookAtTarget.x, lookAtTarget.y, lookAtTarget.z);
      const m = new THREE.Matrix4().lookAt(state.position, targetVec, _axisY);
      state.quaternion.setFromRotationMatrix(m);
    }
    state.throttle = 0.32;
    state.boostEnergy = state.maxBoostEnergy;
    state.isBoosting = false;
    state.boostIntensity = 0;
    state.boostCooldown = 0;
    state.speed = 0;
    state.forwardSpeed = 0;
    state.gForce = 0;
    state.lateralG = 0;
    state.verticalG = 0;
    state.bankAngle = 0;
    state.pitchAngle = 0;
    state.turnIntensity = 0;
    state.barrelRollTimer = 0;
    state.barrelRollDir = 0;
    state.barrelRollCooldown = 0;
    state.barrelRollCooldownPct = 0;
    state.barrelRollAngle = 0;
    state.evading = false;
    state.flareCharges = FLARE_MAX_CHARGES;
    state.flareMaxCharges = FLARE_MAX_CHARGES;
    state.flareRechargeTimer = 0;
    state.flareRechargePct = 1;
    state.flareJustFired = false;
    state.superBoostTimer = 0;
    state.superBoostBonus = 0;
    state.superBoostIntensity = 0;
    state.powerMode = 'balanced';
    state.powerPips.wep = 4;
    state.powerPips.eng = 4;
    state.powerPips.shd = 4;
    computePowerMultipliers(state.powerPips, _powerMultipliers);
  }

  function applyImpulse(impulseVec) {
    if (!impulseVec) return;
    state.velocity.x += impulseVec.x || 0;
    state.velocity.y += impulseVec.y || 0;
    state.velocity.z += impulseVec.z || 0;
  }

  /**
   * Trigger a snappy 360-degree aileron barrel-roll evade maneuver.
   * @param {number} dir -1 for left roll, +1 for right roll
   * @returns {boolean} true if triggered, false if already rolling or on cooldown
   */
  function triggerBarrelRoll(dir = 1) {
    if (state.barrelRollTimer > 0 || state.barrelRollCooldown > 0) return false;
    const rollDir = dir < 0 ? -1 : 1;
    state.barrelRollDir = rollDir;
    state.barrelRollTimer = BARREL_ROLL_DURATION;
    state.barrelRollCooldown = BARREL_ROLL_COOLDOWN;
    state.barrelRollCooldownPct = 1;
    state.barrelRollAngle = 0;
    state.evading = true;

    const engSpeedMult = 0.88 + (state.powerPips.eng / 8) * 0.30;
    const evadeImpulse = Math.max(150, ship.maxSpeed * engSpeedMult * 0.62);
    getRight(_right);
    getUp(_up);
    state.velocity.addScaledVector(_right, rollDir * evadeImpulse);
    state.velocity.addScaledVector(_up, evadeImpulse * 0.14);
    state.speed = state.velocity.length();
    return true;
  }

  /**
   * Consume one countermeasure flare charge to spoof incoming missiles.
   * Sets brief `state.flareJustFired = true` flag (cleared on next update).
   * @returns {boolean} true if a charge was consumed
   */
  function triggerFlare() {
    if (state.flareCharges <= 0) return false;
    if (state.flareCharges >= state.flareMaxCharges) {
      state.flareRechargeTimer = 0;
    }
    state.flareCharges -= 1;
    state.flareRechargePct = clamp(state.flareRechargeTimer / FLARE_RECHARGE_SEC, 0, 1);
    state.flareJustFired = true;
    return true;
  }

  /**
   * Grant a temporary Ley-Line Gate super-boost that raises effective max speed
   * and applies an immediate forward thrust surge.
   * @param {number} [speedBonus=260] Additional speed units/sec above boost/cruise speed
   * @param {number} [durationSec=2.6] Duration in seconds
   */
  function applyImpulseBoost(speedBonus = 260, durationSec = 2.6) {
    const bonus = Math.max(0, Number(speedBonus) || 0);
    const dur = Math.max(0.1, Number(durationSec) || 2.2);
    state.superBoostTimer = Math.max(state.superBoostTimer, dur);
    state.superBoostBonus = Math.max(state.superBoostBonus, bonus);
    state.superBoostIntensity = 1;
    state.boostIntensity = Math.max(state.boostIntensity, 0.95);
    state.throttle = Math.max(state.throttle, 0.9);
    getForward(_forward);
    state.velocity.addScaledVector(_forward, bonus * 0.85);
    state.speed = state.velocity.length();
    state.forwardSpeed = state.velocity.dot(_forward);
  }

  function recenterOrigin(offset) {
    if (!offset) return;
    state.position.x -= offset.x || 0;
    state.position.y -= offset.y || 0;
    state.position.z -= offset.z || 0;
  }

  function getSpeedRatio() {
    const engSpeedMult = 0.88 + (state.powerPips.eng / 8) * 0.30;
    const maxRef = Math.max(1, ship.maxSpeed * engSpeedMult);
    return clamp(state.speed / maxRef, 0, 2.8);
  }

  /**
   * Advance flight simulation by `dt` seconds.
   *
   * Supported `input` fields (all optional):
   * - mouseX, mouseY: normalized [-1..1] cursor offset from screen center
   * - pitch, yaw, roll: direct keyboard/gamepad [-1..1]
   * - throttleDelta: continuous throttle change (e.g. +1 W / -1 S)
   * - throttleSet: explicit throttle target override (e.g. X = 0 full stop)
   * - strafeX, strafeY, strafeZ: 6-axis thrusters [-1..1]
   * - boost: boolean (Shift afterburner)
   * - brake: boolean (Space/X inertial brake)
   * - toggleFlightAssist: boolean edge trigger (Z)
   * - mouseSteerEnabled: boolean (default true)
   * - powerModeEdge: optional preset ('balanced'|'wep'|'eng'|'shd')
   */
  function update(rawDt, input = {}) {
    const dt = clamp(rawDt || 0.016, 0.0005, 0.05);

    // Clear one-frame flare trigger flag from previous step
    state.flareJustFired = false;

    // Optional reactor power mode edge (e.g., from gamepad D-Pad)
    if (input.powerModeEdge && POWER_PRESETS[input.powerModeEdge]) {
      setPowerMode(input.powerModeEdge);
    }

    // Optional direct barrel-roll trigger from input
    if (input.barrelRoll) {
      triggerBarrelRoll(input.barrelRoll);
    }

    // Countermeasure flare charge regeneration (1 charge every 8.5s up to 3)
    if (state.flareCharges < state.flareMaxCharges) {
      state.flareRechargeTimer += dt;
      while (state.flareRechargeTimer >= FLARE_RECHARGE_SEC && state.flareCharges < state.flareMaxCharges) {
        state.flareRechargeTimer -= FLARE_RECHARGE_SEC;
        state.flareCharges += 1;
      }
      if (state.flareCharges >= state.flareMaxCharges) {
        state.flareRechargeTimer = 0;
        state.flareRechargePct = 1;
      } else {
        state.flareRechargePct = clamp(state.flareRechargeTimer / FLARE_RECHARGE_SEC, 0, 1);
      }
    } else {
      state.flareRechargeTimer = 0;
      state.flareRechargePct = 1;
    }

    // Aileron barrel-roll evade state & cooldown
    if (state.barrelRollCooldown > 0) {
      state.barrelRollCooldown = Math.max(0, state.barrelRollCooldown - dt);
    }
    state.barrelRollCooldownPct = clamp(state.barrelRollCooldown / BARREL_ROLL_COOLDOWN, 0, 1);

    let barrelRollArc = 0;
    if (state.barrelRollTimer > 0) {
      state.barrelRollTimer = Math.max(0, state.barrelRollTimer - dt);
      const progress = clamp(1 - state.barrelRollTimer / BARREL_ROLL_DURATION, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      state.barrelRollAngle = -state.barrelRollDir * Math.PI * 2 * eased;
      barrelRollArc = Math.sin(progress * Math.PI);
      if (state.barrelRollTimer <= 0) {
        state.evading = false;
        state.barrelRollAngle = 0;
        state.barrelRollDir = 0;
      } else {
        state.evading = true;
      }
    } else {
      state.evading = false;
      state.barrelRollAngle = 0;
    }

    // Live ENG reactor multipliers (zero allocation)
    const engSpeedMult = 0.88 + (state.powerPips.eng / 8) * 0.30;
    const engBoostRegenMult = 0.62 + (state.powerPips.eng / 8) * 0.96;

    // Handle Flight Assist toggle edge
    if (input.toggleFlightAssist && !prevAssistToggle) {
      state.flightAssist = !state.flightAssist;
    }
    prevAssistToggle = Boolean(input.toggleFlightAssist);

    // 1. Throttle management (supports continuous delta, boolean throttleUp/Down, and brake)
    const rawThrDelta = (input.throttleDelta || 0) + (input.throttleUp ? 1 : 0) - (input.throttleDown ? 1 : 0);
    if (typeof input.throttleSet === 'number') {
      state.throttle = clamp(input.throttleSet, -0.35, 1.0);
    } else if (rawThrDelta) {
      const rate = 0.96;
      state.throttle = clamp(state.throttle + rawThrDelta * rate * dt, -0.35, 1.0);
      // Soft detent near zero when passing from reverse to forward
      if (Math.abs(state.throttle) < 0.015 && Math.sign(rawThrDelta) !== Math.sign(state.throttle)) {
        state.throttle = 0;
      }
    }
    if (input.brake) {
      state.throttle = THREE.MathUtils.lerp(state.throttle, 0, clamp(dt * 5.2, 0, 1));
    }

    // 2. Angular inputs (Responsive Mouse Aim-Follow steering + keyboard overrides)
    const steerEnabled = input.mouseSteerEnabled !== false;
    const mYaw = steerEnabled ? -shapeAxis(input.mouseX || 0, state.mouseDeadzone, 1.45) : 0;
    const mPitch = steerEnabled ? -shapeAxis(input.mouseY || 0, state.mouseDeadzone, 1.45) : 0;

    const pitchCmd = clamp((input.pitch || 0) + mPitch, -1, 1);
    const yawCmd = clamp((input.yaw || 0) + mYaw, -1, 1);

    // Roll input + smooth auto-horizon leveling (keeps spatial orientation intuitive while ship banks visually!)
    const manualRoll = clamp((input.roll || 0) + (input.rollLeft ? 1 : 0) - (input.rollRight ? 1 : 0), -1, 1);
    let autoLevelRoll = 0;
    if (state.flightAssist && Math.abs(manualRoll) < 0.05) {
      getForward(_forward);
      getUp(_up);
      getRight(_right);
      // Only level when not flying straight up/down near the vertical poles
      if (Math.abs(_forward.y) < 0.84) {
        _horizRight.crossVectors(_forward, _worldUp);
        if (_horizRight.lengthSq() > 1e-4) {
          _horizRight.normalize();
          const rollSin = clamp(_up.dot(_horizRight), -1, 1);
          const rollCos = clamp(_up.dot(_worldUp), -1, 1);
          const currentRoll = Math.atan2(rollSin, Math.max(0.15, rollCos));
          autoLevelRoll = clamp(currentRoll * 1.15, -0.75, 0.75);
        }
      }
    }
    const rollCmd = clamp(manualRoll + autoLevelRoll, -1, 1);

    // 3. Angular physics (snappy Everspace 2 torque + zero-slop damping, scaled by ENG power)
    const effectiveTurnRate = ship.turnRate * engSpeedMult;
    const maxPitchRate = effectiveTurnRate * 0.96;
    const maxYawRate = effectiveTurnRate * 0.94;
    const maxRollRate = effectiveTurnRate * 1.5;

    const angularResponse = state.flightAssist ? 9.5 : 3.4;
    const angularDamp = state.flightAssist ? 7.8 : 0.45;

    const targetAngX = pitchCmd * maxPitchRate;
    const targetAngY = yawCmd * maxYawRate;
    const targetAngZ = rollCmd * maxRollRate;

    if (state.flightAssist) {
      const k = clamp(1 - Math.exp(-angularResponse * dt), 0, 1);
      state.angularVelocity.x += (targetAngX - state.angularVelocity.x) * k;
      state.angularVelocity.y += (targetAngY - state.angularVelocity.y) * k;
      state.angularVelocity.z += (targetAngZ - state.angularVelocity.z) * k;
    } else {
      // Pure Newtonian rotational torque with gentle micro-stabilization
      state.angularVelocity.x += pitchCmd * maxPitchRate * angularResponse * dt;
      state.angularVelocity.y += yawCmd * maxYawRate * angularResponse * dt;
      state.angularVelocity.z += rollCmd * maxRollRate * angularResponse * dt;

      const dampFactor = Math.exp(-angularDamp * dt);
      if (Math.abs(pitchCmd) < 0.01) state.angularVelocity.x *= dampFactor;
      if (Math.abs(yawCmd) < 0.01) state.angularVelocity.y *= dampFactor;
      if (Math.abs(rollCmd) < 0.01) state.angularVelocity.z *= dampFactor;

      state.angularVelocity.x = clamp(state.angularVelocity.x, -maxPitchRate * 1.3, maxPitchRate * 1.3);
      state.angularVelocity.y = clamp(state.angularVelocity.y, -maxYawRate * 1.3, maxYawRate * 1.3);
      state.angularVelocity.z = clamp(state.angularVelocity.z, -maxRollRate * 1.4, maxRollRate * 1.4);
    }

    // Integrate quaternion in ship-local axes (no gimbal lock!)
    _qPitch.setFromAxisAngle(_axisX, state.angularVelocity.x * dt);
    _qYaw.setFromAxisAngle(_axisY, state.angularVelocity.y * dt);
    _qRoll.setFromAxisAngle(_axisZ, state.angularVelocity.z * dt);

    _qDelta.copy(_qYaw).multiply(_qPitch).multiply(_qRoll);
    state.quaternion.multiply(_qDelta).normalize();

    // Update smooth tactile visual bank & pitch lead cues (makes turns feel effortlessly dynamic!)
    const targetBank = clamp(yawCmd * 0.44 + manualRoll * 0.32, -0.52, 0.52);
    const targetPitchVisual = clamp(pitchCmd * 0.16, -0.22, 0.22);
    const kVis = 1 - Math.exp(-7.5 * dt);
    state.bankAngle = THREE.MathUtils.lerp(state.bankAngle, targetBank, kVis);
    state.pitchAngle = THREE.MathUtils.lerp(state.pitchAngle, targetPitchVisual, kVis);
    state.turnIntensity = clamp(
      Math.hypot(state.angularVelocity.x, state.angularVelocity.y, state.angularVelocity.z) / Math.max(0.5, ship.turnRate),
      0,
      1.5,
    );

    // Local basis vectors
    getForward(_forward);
    getUp(_up);
    getRight(_right);

    // 4. Afterburner Boost, Ley-Line Gate Super-Boost & energy pool (recharge scaled by ENG power)
    if (state.boostCooldown > 0) {
      state.boostCooldown = Math.max(0, state.boostCooldown - dt);
    }

    if (state.superBoostTimer > 0) {
      state.superBoostTimer = Math.max(0, state.superBoostTimer - dt);
    }
    const superBoostFactor = state.superBoostTimer > 0 ? clamp(state.superBoostTimer / 0.45, 0, 1) : 0;
    if (state.superBoostTimer <= 0) {
      state.superBoostBonus = 0;
    }
    state.superBoostIntensity = THREE.MathUtils.lerp(state.superBoostIntensity, superBoostFactor, clamp(dt * 8.5, 0, 1));
    const activeSuperBonus = state.superBoostBonus * superBoostFactor;

    const wantsBoost = Boolean(input.boost) && state.boostEnergy > (state.isBoosting ? 2 : 12);
    if (wantsBoost) {
      state.isBoosting = true;
      state.boostEnergy = Math.max(0, state.boostEnergy - 28 * dt);
      state.boostCooldown = 0.85;
      if (state.throttle < 0.85) {
        state.throttle = Math.min(1.0, state.throttle + dt * 2.5);
      }
    } else {
      state.isBoosting = false;
      if (state.boostCooldown <= 0) {
        state.boostEnergy = Math.min(state.maxBoostEnergy, state.boostEnergy + 18 * engBoostRegenMult * dt);
      }
    }
    const boostVisualTarget = Math.max(state.isBoosting ? 1 : 0, superBoostFactor);
    state.boostIntensity = THREE.MathUtils.lerp(state.boostIntensity, boostVisualTarget, clamp(dt * 6.5, 0, 1));

    // 5. Linear 6-axis translation physics (scaled by ENG power + Ley-Line super-boost)
    _prevVel.copy(state.velocity);

    const poweredMaxSpeed = ship.maxSpeed * engSpeedMult;
    const poweredBoostSpeed = ship.boostSpeed * engSpeedMult;
    const effectiveMaxSpeed = (state.isBoosting ? poweredBoostSpeed : poweredMaxSpeed) + activeSuperBonus;
    const strafeMaxSpeed = poweredMaxSpeed * 0.55;
    const accelPower = ship.accel * engSpeedMult * (state.isBoosting ? 2.25 : 1.0) * (superBoostFactor > 0 ? 2.1 : 1.0);
    const evadeLateralSpeed = state.evading ? Math.max(170, poweredMaxSpeed * 0.72) * barrelRollArc * state.barrelRollDir : 0;

    const sx = clamp(input.strafeX || 0, -1, 1);
    const sy = clamp(input.strafeY || 0, -1, 1);
    const sz = clamp(input.strafeZ || 0, -1, 1);

    if (state.flightAssist) {
      // Target velocity combines forward throttle + lateral/vertical/fore-aft strafe + barrel-roll juke
      const baseForwardTarget = state.isBoosting
        ? effectiveMaxSpeed
        : state.throttle * poweredMaxSpeed + sz * strafeMaxSpeed + activeSuperBonus;
      const forwardTarget = superBoostFactor > 0 ? Math.max(baseForwardTarget, effectiveMaxSpeed) : baseForwardTarget;

      _desiredVel
        .copy(_forward).multiplyScalar(forwardTarget)
        .addScaledVector(_right, sx * strafeMaxSpeed + evadeLateralSpeed)
        .addScaledVector(_up, sy * strafeMaxSpeed);

      if (input.brake && superBoostFactor <= 0) {
        _desiredVel.multiplyScalar(0.08);
      }

      _velDelta.subVectors(_desiredVel, state.velocity);
      const deltaLen = _velDelta.length();
      const maxStep = accelPower * dt * (input.brake ? 2.1 : state.evading ? 2.4 : 1.25);

      if (deltaLen > 1e-4) {
        if (deltaLen <= maxStep) {
          state.velocity.copy(_desiredVel);
        } else {
          state.velocity.addScaledVector(_velDelta, maxStep / deltaLen);
        }
      }
    } else {
      // Flight Assist OFF: pure Newtonian thrust vectors
      const thrustForward = (state.isBoosting || superBoostFactor > 0 ? 1.55 : state.throttle + sz * 0.65) * accelPower;
      state.velocity.addScaledVector(_forward, thrustForward * dt);
      state.velocity.addScaledVector(_right, sx * accelPower * 0.72 * dt);
      state.velocity.addScaledVector(_up, sy * accelPower * 0.72 * dt);

      if (input.brake) {
        const brakeDrag = Math.exp(-2.8 * dt);
        state.velocity.multiplyScalar(brakeDrag);
      }

      // Cap absolute speed smoothly so combat stays readable
      const cap = (poweredBoostSpeed + activeSuperBonus) * 1.12;
      const curSpd = state.velocity.length();
      if (curSpd > cap) {
        state.velocity.multiplyScalar(cap / curSpd);
      }
    }

    // Integrate position
    state.position.addScaledVector(state.velocity, dt);

    // Telemetry metrics (zero allocations)
    state.speed = state.velocity.length();
    state.forwardSpeed = state.velocity.dot(_forward);
    _velDelta.subVectors(state.velocity, _prevVel);
    const invDtG = 1 / (dt * 9.81 * 6.0);
    state.gForce = _velDelta.length() * invDtG;

    // Smooth lateral (+right) and vertical (+up) G-force combining linear accel & angular turn loads
    const rawLatG = _velDelta.dot(_right) * invDtG - state.angularVelocity.y * 0.45;
    const rawVertG = _velDelta.dot(_up) * invDtG + state.angularVelocity.x * 0.45;
    const kG = 1 - Math.exp(-9.5 * dt);
    state.lateralG = THREE.MathUtils.lerp(state.lateralG, clamp(rawLatG, -6, 6), kG);
    state.verticalG = THREE.MathUtils.lerp(state.verticalG, clamp(rawVertG, -6, 6), kG);

    return state;
  }

  return {
    state,
    setShip,
    reset,
    update,
    getForward,
    getUp,
    getRight,
    getSpeedRatio,
    applyImpulse,
    applyImpulseBoost,
    triggerBarrelRoll,
    triggerFlare,
    recenterOrigin,
    resolveCollisions,
    setPowerMode,
    divertPower,
    getPowerState,
  };
}

/**
 * Create a Web Gamepad / HOTAS polling & haptics controller with zero
 * per-frame heap allocations.
 *
 * Standard mapping:
 * - Left Stick (axes[0], axes[1]): yaw / pitch steering
 * - Right Stick (axes[2], axes[3]): roll / vertical strafe (strafeY)
 * - Triggers: RT (buttons[7]) = firePrimary, LT (buttons[6]) = boost
 * - Bumpers: RB (buttons[5]) = missile edge, LB (buttons[4]) = cycleTarget edge
 * - Face buttons: A (0) = scan edge, B (1) = ultimate edge, X (2) = brake hold, Y (3) = toggleCockpit edge
 * - D-Pad: Up (12) = 'eng', Left (14) = 'wep', Right (15) = 'shd', Down (13) = 'balanced' -> powerModeEdge
 */
export function createGamepadController({ deadzone = 0.12 } = {}) {
  const dz = clamp(deadzone, 0, 0.9);
  const prevButtons = new Uint8Array(16);

  // Pre-allocated poll result (mutated in-place every poll for zero GC)
  const out = {
    connected: false,
    id: '',
    active: false,
    yaw: 0,
    pitch: 0,
    roll: 0,
    strafeY: 0,
    firePrimary: false,
    boost: false,
    brake: false,
    missile: false,
    cycleTarget: false,
    scan: false,
    ultimate: false,
    toggleCockpit: false,
    powerModeEdge: null,
  };

  function findGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    let pads;
    try {
      pads = navigator.getGamepads();
    } catch {
      return null;
    }
    if (!pads) return null;

    let fallback = null;
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i];
      if (!gp || !gp.connected) continue;
      if (gp.mapping === 'standard') return gp;
      if (!fallback) fallback = gp;
    }
    return fallback;
  }

  function readButton(gp, index, threshold = 0.25) {
    const buttons = gp.buttons;
    if (!buttons || index >= buttons.length) return false;
    const b = buttons[index];
    if (!b) return false;
    if (typeof b === 'number') return b > threshold;
    return Boolean(b.pressed || (typeof b.value === 'number' && b.value > threshold));
  }

  function readEdge(gp, index) {
    const down = readButton(gp, index, 0.5) ? 1 : 0;
    const edge = down === 1 && prevButtons[index] === 0;
    prevButtons[index] = down;
    return edge;
  }

  function resetOut() {
    out.connected = false;
    out.id = '';
    out.active = false;
    out.yaw = 0;
    out.pitch = 0;
    out.roll = 0;
    out.strafeY = 0;
    out.firePrimary = false;
    out.boost = false;
    out.brake = false;
    out.missile = false;
    out.cycleTarget = false;
    out.scan = false;
    out.ultimate = false;
    out.toggleCockpit = false;
    out.powerModeEdge = null;
    prevButtons.fill(0);
    return out;
  }

  function isConnected() {
    return findGamepad() !== null;
  }

  function poll() {
    const gp = findGamepad();
    if (!gp) return resetOut();

    const axes = gp.axes || [];
    const yaw = shapeAxis(-(axes[0] || 0), dz, 1.45);
    const pitch = shapeAxis(-(axes[1] || 0), dz, 1.45);
    const roll = shapeAxis(-(axes[2] || 0), dz, 1.45);
    const strafeY = shapeAxis(-(axes[3] || 0), dz, 1.45);

    const firePrimary = readButton(gp, 7, 0.2);
    const boost = readButton(gp, 6, 0.2);
    const brake = readButton(gp, 2, 0.5);

    const missile = readEdge(gp, 5);
    const cycleTarget = readEdge(gp, 4);
    const scan = readEdge(gp, 0);
    const ultimate = readEdge(gp, 1);
    const toggleCockpit = readEdge(gp, 3);

    const dUp = readEdge(gp, 12);
    const dDown = readEdge(gp, 13);
    const dLeft = readEdge(gp, 14);
    const dRight = readEdge(gp, 15);

    let powerModeEdge = null;
    if (dUp) powerModeEdge = 'eng';
    else if (dLeft) powerModeEdge = 'wep';
    else if (dRight) powerModeEdge = 'shd';
    else if (dDown) powerModeEdge = 'balanced';

    out.connected = true;
    out.id = gp.id || '';
    out.yaw = yaw;
    out.pitch = pitch;
    out.roll = roll;
    out.strafeY = strafeY;
    out.firePrimary = firePrimary;
    out.boost = boost;
    out.brake = brake;
    out.missile = missile;
    out.cycleTarget = cycleTarget;
    out.scan = scan;
    out.ultimate = ultimate;
    out.toggleCockpit = toggleCockpit;
    out.powerModeEdge = powerModeEdge;
    out.active = Boolean(
      yaw !== 0 || pitch !== 0 || roll !== 0 || strafeY !== 0 ||
      firePrimary || boost || brake ||
      missile || cycleTarget || scan || ultimate || toggleCockpit ||
      powerModeEdge !== null,
    );

    return out;
  }

  function pulseRumble(weak = 0.3, strong = 0.5, durationMs = 120) {
    try {
      const gp = findGamepad();
      const actuator = gp && gp.vibrationActuator;
      if (!actuator || typeof actuator.playEffect !== 'function') return false;
      const promise = actuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: Math.max(0, durationMs),
        weakMagnitude: clamp(weak, 0, 1),
        strongMagnitude: clamp(strong, 0, 1),
      });
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  return {
    poll,
    pulseRumble,
    isConnected,
  };
}
