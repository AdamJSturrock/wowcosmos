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
    bankAngle: 0, // visual roll cue for tactile Everspace-style ship banking
    pitchAngle: 0, // subtle visual pitch lead cue for crisp directional readability
    turnIntensity: 0, // normalized angular maneuvering intensity for RCS thruster audio
    mouseDeadzone: 0.045,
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

  let prevAssistToggle = false;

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
    state.bankAngle = 0;
    state.pitchAngle = 0;
    state.turnIntensity = 0;
  }

  function applyImpulse(impulseVec) {
    if (!impulseVec) return;
    state.velocity.x += impulseVec.x || 0;
    state.velocity.y += impulseVec.y || 0;
    state.velocity.z += impulseVec.z || 0;
  }

  function recenterOrigin(offset) {
    if (!offset) return;
    state.position.x -= offset.x || 0;
    state.position.y -= offset.y || 0;
    state.position.z -= offset.z || 0;
  }

  function getSpeedRatio() {
    const maxRef = Math.max(1, ship.maxSpeed);
    return clamp(state.speed / maxRef, 0, 2.5);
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
   */
  function update(rawDt, input = {}) {
    const dt = clamp(rawDt || 0.016, 0.0005, 0.05);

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

    // 3. Angular physics (snappy Everspace 2 torque + zero-slop damping)
    const maxPitchRate = ship.turnRate * 0.96;
    const maxYawRate = ship.turnRate * 0.94;
    const maxRollRate = ship.turnRate * 1.5;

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

    // 4. Afterburner Boost & energy pool
    if (state.boostCooldown > 0) {
      state.boostCooldown = Math.max(0, state.boostCooldown - dt);
    }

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
        state.boostEnergy = Math.min(state.maxBoostEnergy, state.boostEnergy + 18 * dt);
      }
    }
    state.boostIntensity = THREE.MathUtils.lerp(state.boostIntensity, state.isBoosting ? 1 : 0, clamp(dt * 6.5, 0, 1));

    // 5. Linear 6-axis translation physics
    _prevVel.copy(state.velocity);

    const effectiveMaxSpeed = state.isBoosting ? ship.boostSpeed : ship.maxSpeed;
    const strafeMaxSpeed = ship.maxSpeed * 0.55;
    const accelPower = ship.accel * (state.isBoosting ? 2.25 : 1.0);

    const sx = clamp(input.strafeX || 0, -1, 1);
    const sy = clamp(input.strafeY || 0, -1, 1);
    const sz = clamp(input.strafeZ || 0, -1, 1);

    if (state.flightAssist) {
      // Target velocity combines forward throttle + lateral/vertical/fore-aft strafe
      const forwardTarget = state.isBoosting
        ? effectiveMaxSpeed
        : state.throttle * ship.maxSpeed + sz * strafeMaxSpeed;

      _desiredVel
        .copy(_forward).multiplyScalar(forwardTarget)
        .addScaledVector(_right, sx * strafeMaxSpeed)
        .addScaledVector(_up, sy * strafeMaxSpeed);

      if (input.brake) {
        _desiredVel.multiplyScalar(0.08);
      }

      _velDelta.subVectors(_desiredVel, state.velocity);
      const deltaLen = _velDelta.length();
      const maxStep = accelPower * dt * (input.brake ? 2.1 : 1.25);

      if (deltaLen > 1e-4) {
        if (deltaLen <= maxStep) {
          state.velocity.copy(_desiredVel);
        } else {
          state.velocity.addScaledVector(_velDelta, maxStep / deltaLen);
        }
      }
    } else {
      // Flight Assist OFF: pure Newtonian thrust vectors
      const thrustForward = (state.isBoosting ? 1.55 : state.throttle + sz * 0.65) * accelPower;
      state.velocity.addScaledVector(_forward, thrustForward * dt);
      state.velocity.addScaledVector(_right, sx * accelPower * 0.72 * dt);
      state.velocity.addScaledVector(_up, sy * accelPower * 0.72 * dt);

      if (input.brake) {
        const brakeDrag = Math.exp(-2.8 * dt);
        state.velocity.multiplyScalar(brakeDrag);
      }

      // Cap absolute speed smoothly so combat stays readable
      const cap = ship.boostSpeed * 1.12;
      const curSpd = state.velocity.length();
      if (curSpd > cap) {
        state.velocity.multiplyScalar(cap / curSpd);
      }
    }

    // Integrate position
    state.position.addScaledVector(state.velocity, dt);

    // Telemetry metrics
    state.speed = state.velocity.length();
    state.forwardSpeed = state.velocity.dot(_forward);
    state.gForce = state.velocity.distanceTo(_prevVel) / (dt * 9.81 * 6.0);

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
    recenterOrigin,
  };
}
