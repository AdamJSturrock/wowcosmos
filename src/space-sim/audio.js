/**
 * Great Dark Beyond — Dynamic Orchestral Soundtrack, Pre-Recorded Lore Voiceover
 * with Smooth Music Ducking, and Hollywood-Grade Procedural Web Audio SFX Engine.
 * Zero external JS dependencies. Lazily initializes AudioContext on first user gesture.
 */

export const SYSTEM_MUSIC_TRACKS = {
  'azeroth-system': '/src/audio-tours/themes/great-dark-beyond.mp3',
  'outland-nether': '/src/audio-tours/themes/shattered-outland.mp3',
  'argus-system': '/src/audio-tours/themes/raid-antorus.mp3',
  'pantheon-sanctum': '/src/audio-tours/themes/raid-ulduar.mp3',
  'draenor-system': '/src/audio-tours/themes/raid-hellfire-citadel.mp3',
  'mardum-front': '/src/audio-tours/themes/illidan-stormrage.mp3',
  'nathrezim-crucible': '/src/audio-tours/themes/raid-tomb-of-sargeras.mp3',
  'void-reach': '/src/audio-tours/themes/raid-the-voidspire.mp3',
  'cleaved-expanse': '/src/audio-tours/themes/raid-nyalotha.mp3',
  'shattered-graveyard': '/src/audio-tours/themes/realms-of-death-and-elements.mp3',
  'elunes-reach': '/src/audio-tours/themes/raid-amirdrassil.mp3',
  'consortium-frontier': '/src/audio-tours/themes/dragon-isles-awakening.mp3',
  // Backwards-compatible alias
  'uncharted-frontier': '/src/audio-tours/themes/dragon-isles-awakening.mp3',
};

export const INTRO_VOICEOVER =
  '/src/audio-tours/titan-pantheon-facilities-amanthul-pantheon-dawn.mp3';

export const BODY_VOICEOVERS = {
  'azeroth': '/src/audio-tours/bronzebeard-legacy-silithus-speaker-of-azeroth.mp3',
  'dalaran-spire': '/src/audio-tours/expansion-the-war-within-dalaran-falls-isle-of-dorn.mp3',
  'argus': '/src/audio-tours/great-dark-beyond-argus-eredath.mp3',
  'seat-of-the-pantheon': '/src/audio-tours/great-dark-beyond-seat-of-the-pantheon.mp3',
  'elunaria': '/src/audio-tours/titan-pantheon-facilities-elunaria-life-sanctuary.mp3',
  'elarian-sanctuary': '/src/audio-tours/raid-antorus-hasabel-elunaria-eonar-lifebinder.mp3',
  'nihilam': '/src/audio-tours/sargeras-burning-crusade-nihilam-doom-world.mp3',
  'outland': '/src/audio-tours/shattered-outland-hellfire-stair-of-destiny.mp3',
  'tempest-keep-citadel': '/src/audio-tours/shattered-outland-netherstorm-tempest-keep.mp3',
  'netherlight-temple': '/src/audio-tours/cosmic-void-netherlight-light-shadow.mp3',
  'draenor': '/src/audio-tours/great-dark-beyond-draenor-shadowmoon.mp3',
  'mardum': '/src/audio-tours/sargeras-burning-crusade-mardum-prison-world.mp3',
  'nathreza': '/src/audio-tours/sargeras-burning-crusade-nathreza-dreadlord-truth.mp3',
  'xoroth': '/src/audio-tours/sargeras-burning-crusade-xoroth-legion-forge-worlds.mp3',
  'karesh': '/src/audio-tours/great-dark-beyond-karesh-void-remnant.mp3',
  'telogrus-rift': '/src/audio-tours/great-dark-beyond-telogrus-rift-void.mp3',
  'predacea': '/src/audio-tours/expansion-midnight-voidstorm-predacea-assault.mp3',
  'void-prison-world': '/src/audio-tours/cosmic-void-void-prison-world.mp3',
  'cleaved-world': '/src/audio-tours/sargeras-burning-crusade-cleaved-world-void-terror.mp3',
  'aldrachi-world': '/src/audio-tours/sargeras-burning-crusade-aldrachi-defiant-world.mp3',
};

const clamp = (v, lo, hi) => (!Number.isFinite(v) ? lo : v < lo ? lo : v > hi ? hi : v);
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const raf = (cb) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(cb) : 0);
const cancelRaf = (id) => {
  if (id && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
};

/**
 * Generates a procedural stereo metallic starship-bridge impulse response
 * combining discrete bulkhead early reflections, subtle hull modal resonance,
 * and a smoothly damped diffuse reverb tail.
 */
function createBridgeReverbIR(ac, durationSec = 1.85) {
  const rate = ac.sampleRate;
  const len = Math.max(1, Math.floor(rate * durationSec));
  const ir = ac.createBuffer(2, len, rate);

  // Discrete early reflections (timeSec, gainL, gainR) simulating wide metallic bridge deck
  const earlyReflections = [
    [0.011, 0.52, 0.36],
    [0.019, 0.34, 0.48],
    [0.029, 0.42, 0.28],
    [0.043, 0.26, 0.38],
    [0.061, 0.31, 0.24],
    [0.079, 0.21, 0.27],
  ];

  // Subtle prime-ratio metallic bulkhead modal frequencies
  const modes = [211, 347, 523, 829];

  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lpState = 0;
    const chPhase = ch * 1.17;

    for (let i = 0; i < len; i++) {
      const t = i / rate;
      // Dual-slope diffuse decay: crisp metallic onset + warm cavernous tail
      const env = 0.65 * Math.exp(-t * 3.1) + 0.35 * Math.exp(-t * 1.45);
      const white = Math.random() * 2 - 1;
      // Progressive high-frequency air/hull damping
      const dampCoeff = clamp(0.18 + t * 0.42, 0.18, 0.85);
      lpState = lpState * dampCoeff + white * (1 - dampCoeff);

      // Subtle metallic hull resonance (very low level so it never rings harshly)
      let modal = 0;
      if (t < 0.65) {
        const mEnv = Math.exp(-t * 7.5) * 0.045;
        for (let m = 0; m < modes.length; m++) {
          modal += Math.sin(2 * Math.PI * modes[m] * t + chPhase + m * 0.9);
        }
        modal *= mEnv / modes.length;
      }

      data[i] = lpState * env * 0.55 + modal;
    }

    // Stamp discrete bulkhead early reflections
    for (let r = 0; r < earlyReflections.length; r++) {
      const [rt, gL, gR] = earlyReflections[r];
      const idx = Math.floor(rt * rate);
      const gain = ch === 0 ? gL : gR;
      if (idx >= 0 && idx < len) {
        data[idx] += gain;
        if (idx + 1 < len) data[idx + 1] += gain * 0.45;
        if (idx + 2 < len) data[idx + 2] -= gain * 0.22;
      }
    }
  }

  return ir;
}

/**
 * Generates a click-free looping brown/pink plasma exhaust noise buffer
 * using leaky-integrated white noise with an equal-power loop crossfade.
 */
function createPlasmaBrownNoiseBuffer(ac, durationSec = 3.0) {
  const rate = ac.sampleRate;
  const len = Math.max(256, Math.floor(rate * durationSec));
  const fadeLen = Math.min(Math.floor(rate * 0.12), Math.floor(len * 0.25));
  const raw = new Float32Array(len + fadeLen);

  let brown = 0;
  let pink0 = 0;
  let pink1 = 0;
  let pink2 = 0;
  let peak = 0.0001;

  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1;
    // Leaky brownian integrator for deep warm plasma roar
    brown = (brown + 0.045 * white) * 0.978;
    // 3-pole pink approximation for mid-range exhaust body
    pink0 = 0.997 * pink0 + white * 0.029;
    pink1 = 0.985 * pink1 + white * 0.032;
    pink2 = 0.950 * pink2 + white * 0.048;
    const pink = pink0 + pink1 + pink2 + white * 0.018;

    const sample = brown * 0.72 + pink * 0.28;
    raw[i] = sample;
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
  }

  const buffer = ac.createBuffer(1, len, rate);
  const out = buffer.getChannelData(0);
  const norm = 0.92 / peak;

  for (let i = 0; i < len; i++) {
    out[i] = raw[i] * norm;
  }

  // Equal-power cosine crossfade at loop seam so loop=true never clicks
  for (let i = 0; i < fadeLen; i++) {
    const p = i / fadeLen;
    const fadeIn = Math.sin(p * Math.PI * 0.5);
    const fadeOut = Math.cos(p * Math.PI * 0.5);
    out[i] = raw[i] * norm * fadeIn + raw[len + i] * norm * fadeOut;
  }

  return buffer;
}

/**
 * Generates a gentle asymmetric soft-saturation curve for fel-plasma & heavy blast grit.
 */
function createDriveCurve(amount = 18) {
  const n = 256;
  const curve = new Float32Array(n);
  const deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export function createSpaceAudio() {
  let ctx = null;
  let masterGain = null;
  let masterCompressor = null;
  let sfxGain = null;
  let cockpitToneFilter = null;
  let cockpitResonance = null;
  let reverbBus = null;
  let reverbConvolver = null;
  let reverbDamp = null;
  let reverbGain = null;
  let noiseBuffer = null;
  let brownNoiseBuffer = null;
  let felDriveCurve = null;

  let muted = false;
  let masterVolume = 0.8;
  let musicVolume = 0.42;
  let sfxVolume = 0.85;
  let voiceVolume = 0.94;
  let unlocked = false;
  let disposed = false;

  // Faction-bespoke engine archetype & camera acoustic mode
  let shipArchetype = 'draenei'; // 'draenei' | 'naaru' | 'legion' | 'gunship'
  let cameraMode = 'third'; // 'first' | 'third'

  // Rate-limiting timestamps for frame-called / rapid combat SFX
  let lastHitmarkerMs = -Infinity;
  let lastLockToneMs = -Infinity;
  let lastLowHullAlarmMs = -Infinity;

  // Dual-deck orchestral MP3 crossfader
  const decks = [createAudioDeck(true), createAudioDeck(true)];
  let activeDeckIdx = 0;
  let currentTrackUrl = null;
  let pendingTrackUrl = null;
  let crossfadeRaf = 0;

  // Voiceover narration deck + smooth automatic music ducking
  const voiceDeck = createAudioDeck(false);
  // iOS/iPadOS Safari keeps HTMLMediaElement.volume read-only at 1.0.
  const volumeReadOnly = (() => {
    const probeEl = decks[0]?.el || voiceDeck?.el;
    if (!probeEl) return false;
    try {
      const prev = probeEl.volume;
      probeEl.volume = 0.5;
      const stuck = probeEl.volume === 1;
      probeEl.volume = prev;
      return stuck;
    } catch {
      return false;
    }
  })();
  let voicePlaying = false;
  let voiceToken = 0;
  let voiceFadeScalar = 1.0;
  let voiceFadeRaf = 0;
  let voiceMaxTimer = 0;
  let voiceOnEnd = null;

  const DUCK_LEVEL = 0.32;
  let musicDuckFactor = 1.0;
  let musicDuckTarget = 1.0;
  let duckRaf = 0;

  // Continuous multi-layer starship engine synth nodes
  let engineNodes = null;
  let engineActive = false;

  function createAudioDeck(loop = true) {
    if (typeof Audio === 'undefined') return null;
    const el = new Audio();
    el.loop = loop;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    try {
      el.volume = 0;
      el.muted = true;
    } catch {}
    return { el, targetVol: 0, currentVol: 0, src: '', gainNode: null, gainFailed: false };
  }

  function ensureContext() {
    if (disposed || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctx) {
      ctx = new AudioCtx();

      // Master output stage with gentle DynamicsCompressorNode limiter
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : masterVolume;
      masterGain.connect(ctx.destination);

      masterCompressor = ctx.createDynamicsCompressor();
      masterCompressor.threshold.value = -14;
      masterCompressor.knee.value = 18;
      masterCompressor.ratio.value = 5.5;
      masterCompressor.attack.value = 0.004;
      masterCompressor.release.value = 0.18;
      masterCompressor.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxVolume;

      // Cockpit acoustic enclosure stage (subtly warms 1st-person view with bridge resonance)
      cockpitToneFilter = ctx.createBiquadFilter();
      cockpitToneFilter.type = 'highshelf';
      cockpitToneFilter.frequency.value = 2600;
      cockpitToneFilter.gain.value = 0;

      cockpitResonance = ctx.createBiquadFilter();
      cockpitResonance.type = 'peaking';
      cockpitResonance.frequency.value = 285;
      cockpitResonance.Q.value = 1.4;
      cockpitResonance.gain.value = 0;

      sfxGain.connect(cockpitToneFilter);
      cockpitToneFilter.connect(cockpitResonance);
      cockpitResonance.connect(masterCompressor);

      // Procedural metallic starship bridge impulse-response ConvolverNode reverb bus
      reverbBus = ctx.createGain();
      reverbBus.gain.value = 1.0;

      reverbConvolver = ctx.createConvolver();
      reverbConvolver.buffer = createBridgeReverbIR(ctx, 1.85);

      reverbDamp = ctx.createBiquadFilter();
      reverbDamp.type = 'lowpass';
      reverbDamp.frequency.value = 4400;
      reverbDamp.Q.value = 0.5;

      reverbGain = ctx.createGain();
      reverbGain.gain.value = 0.22;

      reverbBus.connect(reverbConvolver);
      reverbConvolver.connect(reverbDamp);
      reverbDamp.connect(reverbGain);
      reverbGain.connect(sfxGain);

      // Shared 2-second white noise buffer for transient snaps, fel crackle, RCS hiss
      const len = ctx.sampleRate * 2;
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Shared 3-second seamless brown/pink plasma exhaust buffer
      brownNoiseBuffer = createPlasmaBrownNoiseBuffer(ctx, 3.0);

      // Shared soft saturation curve for aggressive fel-plasma cannons
      felDriveCurve = createDriveCurve(20);

      applyCameraAcoustics(true);
    }

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
    unlocked = true;
    return ctx;
  }

  function ensureDeckGain(deck) {
    if (!volumeReadOnly || !deck || deck.gainFailed) return null;
    if (deck.gainNode) {
      if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        ctx.resume().catch(() => {});
      }
      return deck.gainNode;
    }
    const ac = ensureContext();
    if (!ac || typeof ac.createMediaElementSource !== 'function') {
      deck.gainFailed = true;
      return null;
    }
    try {
      if (globalThis.navigator?.audioSession && 'type' in globalThis.navigator.audioSession) {
        globalThis.navigator.audioSession.type = 'playback';
      }
      const source = ac.createMediaElementSource(deck.el);
      const gain = ac.createGain();
      gain.gain.value = muted ? 0 : clamp(deck.currentVol, 0, 1);
      source.connect(gain);
      gain.connect(ac.destination);
      deck.gainNode = gain;
      return gain;
    } catch {
      deck.gainFailed = true;
      return null;
    }
  }

  function applyDeckOutput(deck, vol, targetVol = vol) {
    if (!deck) return;
    const clamped = clamp(vol, 0, 1);
    const clampedTarget = clamp(targetVol, 0, 1);
    deck.currentVol = clamped;
    deck.targetVol = clampedTarget;
    if (volumeReadOnly) {
      const gain = deck.gainNode || (unlocked && clampedTarget > 0.001 ? ensureDeckGain(deck) : null);
      if (gain) {
        gain.gain.value = muted ? 0 : clamped;
      }
    }
    const shouldMute = muted
      || (volumeReadOnly && !deck.gainNode
        ? clampedTarget <= 0.001
        : clamped <= 0.001 && clampedTarget <= 0.001);
    try {
      deck.el.muted = shouldMute;
    } catch {}
    try {
      deck.el.volume = clamped;
    } catch {}
  }

  function normalizeArchetype(archetype) {
    const key = String(archetype || '').toLowerCase().trim();
    if (key === 'naaru' || key === 'astral' || key === 'void') return 'naaru';
    if (key === 'legion' || key === 'illidari' || key === 'fel' || key === 'demon') return 'legion';
    if (key === 'gunship' || key === 'alliance' || key === 'horde' || key === 'skyfire' || key === 'steam') return 'gunship';
    return 'draenei';
  }

  function applyCameraAcoustics(immediate = false) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const isFirst = cameraMode === 'first';
    const shelfGain = isFirst ? -3.6 : 0;
    const shelfFreq = isFirst ? 2550 : 3400;
    const bodyGain = isFirst ? 2.5 : 0;
    const revLevel = isFirst ? 0.29 : 0.22;
    const consoleLevel = isFirst ? 0.02 : 0.0001;

    if (cockpitToneFilter) {
      if (immediate) {
        cockpitToneFilter.frequency.value = shelfFreq;
        cockpitToneFilter.gain.value = shelfGain;
      } else {
        cockpitToneFilter.frequency.setTargetAtTime(shelfFreq, now, 0.08);
        cockpitToneFilter.gain.setTargetAtTime(shelfGain, now, 0.08);
      }
    }
    if (cockpitResonance) {
      if (immediate) {
        cockpitResonance.gain.value = bodyGain;
      } else {
        cockpitResonance.gain.setTargetAtTime(bodyGain, now, 0.08);
      }
    }
    if (reverbGain) {
      if (immediate) {
        reverbGain.gain.value = revLevel;
      } else {
        reverbGain.gain.setTargetAtTime(revLevel, now, 0.09);
      }
    }
    if (engineNodes && engineNodes.consoleGain) {
      if (immediate) {
        engineNodes.consoleGain.gain.value = consoleLevel;
      } else {
        engineNodes.consoleGain.gain.setTargetAtTime(consoleLevel, now, 0.09);
      }
    }
  }

  function setCameraMode(mode = 'third') {
    const key = String(mode || '').toLowerCase().trim();
    cameraMode = (key === 'first' || key === 'cockpit' || key === '1st') ? 'first' : 'third';
    applyCameraAcoustics(false);
    return cameraMode;
  }

  function setShipArchetype(archetype = 'draenei') {
    shipArchetype = normalizeArchetype(archetype);
    if (engineNodes && ctx) {
      applyArchetypeTimbre(engineNodes, ctx.currentTime, 0.2, 0);
    }
    return shipArchetype;
  }

  /**
   * Helper: connect an SFX output node to dry sfxGain and optionally send to metallic bridge reverb.
   */
  function routeSfx(node, reverbSend = 0) {
    if (!ctx || !sfxGain) return;
    node.connect(sfxGain);
    if (reverbSend > 0 && reverbBus) {
      const send = ctx.createGain();
      send.gain.value = clamp(reverbSend, 0, 1.5);
      node.connect(send);
      send.connect(reverbBus);
    }
  }

  function effectiveMusicLevel() {
    return muted ? 0 : clamp(masterVolume * musicVolume * musicDuckFactor, 0, 1);
  }

  function effectiveVoiceLevel() {
    return muted ? 0 : clamp(masterVolume * voiceVolume * voiceFadeScalar, 0, 1);
  }

  function applyGainLevels() {
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : masterVolume, ctx.currentTime, 0.04);
    }
    if (sfxGain && ctx) {
      sfxGain.gain.setTargetAtTime(sfxVolume, ctx.currentTime, 0.04);
    }
    const targetMusic = effectiveMusicLevel();
    for (let i = 0; i < decks.length; i++) {
      const d = decks[i];
      if (!d) continue;
      if (i === activeDeckIdx && currentTrackUrl) {
        if (!crossfadeRaf) {
          applyDeckOutput(d, targetMusic, targetMusic);
        } else {
          applyDeckOutput(d, muted ? 0 : d.currentVol, targetMusic);
        }
      } else {
        if (!crossfadeRaf) {
          applyDeckOutput(d, 0, 0);
        } else {
          applyDeckOutput(d, muted ? 0 : d.currentVol, 0);
        }
      }
    }
    if (voiceDeck) {
      if (voicePlaying) {
        const targetVoice = effectiveVoiceLevel();
        applyDeckOutput(voiceDeck, targetVoice, targetVoice);
      } else {
        applyDeckOutput(voiceDeck, 0, 0);
      }
    }
  }

  function runMusicDuck(targetFactor, durationSec = 0.55) {
    musicDuckTarget = clamp(targetFactor, 0.05, 1.0);
    if (duckRaf) cancelRaf(duckRaf);

    const startFactor = musicDuckFactor;
    if (Math.abs(musicDuckTarget - startFactor) < 0.002) {
      musicDuckFactor = musicDuckTarget;
      applyGainLevels();
      return;
    }

    const startMs = nowMs();
    const durationMs = Math.max(80, durationSec * 1000);

    const tick = (now) => {
      if (disposed) return;
      const t = clamp((now - startMs) / durationMs, 0, 1);
      const smooth = t * t * (3 - 2 * t);
      musicDuckFactor = startFactor + (musicDuckTarget - startFactor) * smooth;

      if (!crossfadeRaf) {
        const targetMusic = effectiveMusicLevel();
        const active = decks[activeDeckIdx];
        if (active && currentTrackUrl) {
          applyDeckOutput(active, targetMusic, targetMusic);
        }
      }

      if (t < 1) {
        duckRaf = raf(tick);
      } else {
        duckRaf = 0;
        musicDuckFactor = musicDuckTarget;
      }
    };

    duckRaf = raf(tick);
    if (!duckRaf) {
      // Fallback for non-browser / headless environments without rAF
      musicDuckFactor = musicDuckTarget;
      applyGainLevels();
    }
  }

  function runCrossfade(fadeSeconds = 2.0) {
    if (crossfadeRaf) cancelRaf(crossfadeRaf);
    const startMs = nowMs();
    const safeFade = Number.isFinite(Number(fadeSeconds)) ? Number(fadeSeconds) : 2.0;
    const durationMs = Math.max(120, safeFade * 1000);
    const startVols = decks.map((d) => (d ? d.currentVol : 0));

    const tick = (now) => {
      if (disposed) return;
      const t = clamp((now - startMs) / durationMs, 0, 1);
      const smooth = t * t * (3 - 2 * t);
      const targetMusic = effectiveMusicLevel();

      for (let i = 0; i < decks.length; i++) {
        const d = decks[i];
        if (!d) continue;
        const goal = i === activeDeckIdx && currentTrackUrl ? targetMusic : 0;
        const nextVol = startVols[i] + (goal - startVols[i]) * smooth;
        applyDeckOutput(d, nextVol, goal);
      }

      if (t < 1) {
        crossfadeRaf = raf(tick);
      } else {
        crossfadeRaf = 0;
        for (let i = 0; i < decks.length; i++) {
          const d = decks[i];
          if (d && i !== activeDeckIdx && d.currentVol <= 0.002) {
            applyDeckOutput(d, 0, 0);
            try {
              d.el.pause();
            } catch {}
          }
        }
      }
    };

    crossfadeRaf = raf(tick);
    if (!crossfadeRaf) {
      applyGainLevels();
    }
  }

  function playMusic(trackUrl, fadeSeconds = 2.0) {
    if (disposed || !trackUrl) return;
    const resolved = SYSTEM_MUSIC_TRACKS[trackUrl] || trackUrl;
    if (resolved === currentTrackUrl && unlocked) {
      applyGainLevels();
      return;
    }

    currentTrackUrl = resolved;
    pendingTrackUrl = resolved;

    const nextIdx = activeDeckIdx === 0 ? 1 : 0;
    const nextDeck = decks[nextIdx];
    if (!nextDeck) return;

    if (nextDeck.src !== resolved) {
      nextDeck.src = resolved;
      nextDeck.el.src = resolved;
    }
    nextDeck.el.currentTime = 0;
    if (volumeReadOnly) ensureDeckGain(nextDeck);
    applyDeckOutput(nextDeck, 0, effectiveMusicLevel());

    const playPromise = nextDeck.el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (disposed) return;
          pendingTrackUrl = null;
          activeDeckIdx = nextIdx;
          runCrossfade(fadeSeconds);
        })
        .catch(() => {
          // Autoplay blocked until first user gesture; unlock() will retry pendingTrackUrl.
        });
    } else {
      pendingTrackUrl = null;
      activeDeckIdx = nextIdx;
      runCrossfade(fadeSeconds);
    }
  }

  function setSystemMusic(systemIdOrUrl, fadeOrFallbackUrl = 2.2, maybeFade = 2.2) {
    let url = SYSTEM_MUSIC_TRACKS[systemIdOrUrl] || systemIdOrUrl;
    let fadeSeconds = fadeOrFallbackUrl;
    if (typeof fadeOrFallbackUrl === 'string') {
      url = SYSTEM_MUSIC_TRACKS[systemIdOrUrl] || fadeOrFallbackUrl || systemIdOrUrl;
      fadeSeconds = maybeFade;
    }
    if (url) playMusic(url, fadeSeconds);
  }

  function stopMusic(fadeSeconds = 0.8) {
    currentTrackUrl = null;
    pendingTrackUrl = null;
    runCrossfade(fadeSeconds);
  }

  // ---- Pre-Recorded Lore Voiceover Narration & Auto Music Ducking ----

  function getVoiceoverUrl(bodyId) {
    if (!bodyId || typeof bodyId !== 'string') return null;
    return BODY_VOICEOVERS[bodyId] || null;
  }

  function resolveVoiceoverUrl(urlOrBodyId) {
    if (!urlOrBodyId || typeof urlOrBodyId !== 'string') return null;
    if (BODY_VOICEOVERS[urlOrBodyId]) return BODY_VOICEOVERS[urlOrBodyId];
    if (urlOrBodyId === 'intro') return INTRO_VOICEOVER;
    if (
      urlOrBodyId.includes('/') ||
      urlOrBodyId.endsWith('.mp3') ||
      urlOrBodyId.startsWith('http') ||
      urlOrBodyId.startsWith('blob:')
    ) {
      return urlOrBodyId;
    }
    return null;
  }

  function clearVoiceTimers() {
    if (voiceMaxTimer) {
      clearTimeout(voiceMaxTimer);
      voiceMaxTimer = 0;
    }
    if (voiceFadeRaf) {
      cancelRaf(voiceFadeRaf);
      voiceFadeRaf = 0;
    }
  }

  function finishVoiceover(token, restoreDurationSec = 0.85) {
    if (token !== voiceToken) return;
    clearVoiceTimers();
    const wasPlaying = voicePlaying;
    voicePlaying = false;
    voiceFadeScalar = 1.0;

    if (voiceDeck) {
      try {
        voiceDeck.el.pause();
      } catch {}
      applyDeckOutput(voiceDeck, 0, 0);
    }

    runMusicDuck(1.0, restoreDurationSec);

    const cb = voiceOnEnd;
    voiceOnEnd = null;
    if (wasPlaying && typeof cb === 'function') {
      try {
        cb();
      } catch {}
    }
  }

  function fadeOutVoiceover(token, fadeSeconds = 1.25) {
    if (token !== voiceToken || !voicePlaying || !voiceDeck) return;
    if (voiceFadeRaf) cancelRaf(voiceFadeRaf);

    const startMs = nowMs();
    const durationMs = Math.max(120, fadeSeconds * 1000);
    const startScalar = voiceFadeScalar;

    const tick = (now) => {
      if (disposed || token !== voiceToken) return;
      const t = clamp((now - startMs) / durationMs, 0, 1);
      const smooth = t * t * (3 - 2 * t);
      voiceFadeScalar = startScalar * (1 - smooth);

      const vol = effectiveVoiceLevel();
      applyDeckOutput(voiceDeck, vol, 0);

      if (t < 1) {
        voiceFadeRaf = raf(tick);
      } else {
        voiceFadeRaf = 0;
        finishVoiceover(token, 0.85);
      }
    };

    voiceFadeRaf = raf(tick);
    if (!voiceFadeRaf) {
      finishVoiceover(token, 0.85);
    }
  }

  function stopVoiceover() {
    const prevToken = voiceToken;
    voiceToken += 1;
    clearVoiceTimers();

    const wasPlaying = voicePlaying;
    voicePlaying = false;
    voiceFadeScalar = 1.0;

    if (voiceDeck) {
      voiceDeck.el.onended = null;
      voiceDeck.el.onerror = null;
      try {
        voiceDeck.el.pause();
        voiceDeck.el.currentTime = 0;
      } catch {}
      applyDeckOutput(voiceDeck, 0, 0);
    }

    if (wasPlaying || musicDuckTarget < 0.99 || musicDuckFactor < 0.99) {
      runMusicDuck(1.0, 0.65);
    }

    const cb = voiceOnEnd;
    voiceOnEnd = null;
    if (wasPlaying && prevToken >= 0 && typeof cb === 'function') {
      try {
        cb();
      } catch {}
    }
  }

  function playVoiceover(urlOrBodyId, { maxDurationSec = 0, onEnd = null } = {}) {
    if (disposed || !voiceDeck) return false;
    const resolved = resolveVoiceoverUrl(urlOrBodyId);
    if (!resolved) return false;

    // Stop any previous narration cleanly
    stopVoiceover();

    const token = ++voiceToken;
    voiceOnEnd = typeof onEnd === 'function' ? onEnd : null;
    voiceFadeScalar = 1.0;
    voicePlaying = true;

    // Smoothly duck background orchestral music to 32%
    runMusicDuck(DUCK_LEVEL, 0.45);

    if (voiceDeck.src !== resolved) {
      voiceDeck.src = resolved;
      voiceDeck.el.src = resolved;
    }
    try {
      voiceDeck.el.currentTime = 0;
    } catch {}

    const targetVol = effectiveVoiceLevel();
    if (volumeReadOnly) ensureDeckGain(voiceDeck);
    applyDeckOutput(voiceDeck, targetVol, targetVol);

    voiceDeck.el.onended = () => finishVoiceover(token, 0.85);
    voiceDeck.el.onerror = () => finishVoiceover(token, 0.45);

    const scheduleMaxDuration = () => {
      if (token !== voiceToken || !voicePlaying) return;
      const limit = Number(maxDurationSec) || 0;
      if (limit > 0) {
        const fadeDur = clamp(Math.min(1.25, limit * 0.25), 0.35, 1.25);
        voiceMaxTimer = setTimeout(() => {
          voiceMaxTimer = 0;
          fadeOutVoiceover(token, fadeDur);
        }, Math.max(50, limit * 1000));
      }
    };

    const playPromise = voiceDeck.el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (disposed || token !== voiceToken) return;
          scheduleMaxDuration();
        })
        .catch(() => {
          // Autoplay blocked or decode failure: cleanly unduck music so it never stays muted/ducked
          finishVoiceover(token, 0.35);
        });
    } else {
      scheduleMaxDuration();
    }

    return true;
  }

  function isVoiceoverPlaying() {
    return voicePlaying;
  }

  function unlock() {
    ensureContext();
    if (volumeReadOnly) {
      for (const d of decks) {
        if (d) ensureDeckGain(d);
      }
      if (voiceDeck) ensureDeckGain(voiceDeck);
    }
    if (pendingTrackUrl) {
      const url = pendingTrackUrl;
      currentTrackUrl = null;
      playMusic(url, 1.8);
    }
  }

  // ---- Multi-Layer Starship Engine Synth ----

  function initEngineNodes() {
    const ac = ensureContext();
    if (!ac || engineNodes) return engineNodes;

    const out = ac.createGain();
    out.gain.value = 0.0001;
    routeSfx(out, 0.07);

    // Layer 1: Deep 36 Hz sub-harmonic antimatter reactor hum (sine + triangle fifth)
    // modulated by a slow 0.45 Hz breathing LFO
    const subOsc1 = ac.createOscillator();
    subOsc1.type = 'sine';
    subOsc1.frequency.value = 36;

    const subOsc2 = ac.createOscillator();
    subOsc2.type = 'triangle';
    subOsc2.frequency.value = 54; // Perfect fifth harmonic

    const subFilter = ac.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 128;
    subFilter.Q.value = 1.4;

    const reactorGain = ac.createGain();
    reactorGain.gain.value = 0.2;

    const lfo = ac.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.45;

    const lfoAmpGain = ac.createGain();
    lfoAmpGain.gain.value = 0.036;

    const lfoFreqGain = ac.createGain();
    lfoFreqGain.gain.value = 0.65;

    lfo.connect(lfoAmpGain);
    lfoAmpGain.connect(reactorGain.gain);
    lfo.connect(lfoFreqGain);
    lfoFreqGain.connect(subOsc2.frequency);

    subOsc1.connect(subFilter);
    subOsc2.connect(subFilter);
    subFilter.connect(reactorGain);
    reactorGain.connect(out);

    // Layer 2: Dual detuned resonant ion/crystal turbine oscillators -> swept bandpass (160 Hz -> 1350 Hz)
    const turbOsc1 = ac.createOscillator();
    turbOsc1.type = 'sawtooth';
    turbOsc1.frequency.value = 74;

    const turbOsc2 = ac.createOscillator();
    turbOsc2.type = 'sawtooth';
    turbOsc2.frequency.value = 110.85; // Slightly detuned fifth for lush turbine shimmer

    const turbFilter = ac.createBiquadFilter();
    turbFilter.type = 'bandpass';
    turbFilter.frequency.value = 160;
    turbFilter.Q.value = 3.2;

    const turbGain = ac.createGain();
    turbGain.gain.value = 0.048;

    turbOsc1.connect(turbFilter);
    turbOsc2.connect(turbFilter);
    turbFilter.connect(turbGain);
    turbGain.connect(out);

    // Layer 3: Filtered brown/pink plasma exhaust roar
    const exhaustNoise = ac.createBufferSource();
    exhaustNoise.buffer = brownNoiseBuffer;
    exhaustNoise.loop = true;

    const exhaustFilter = ac.createBiquadFilter();
    exhaustFilter.type = 'lowpass';
    exhaustFilter.frequency.value = 145;
    exhaustFilter.Q.value = 1.35;

    const exhaustGain = ac.createGain();
    exhaustGain.gain.value = 0.035;

    exhaustNoise.connect(exhaustFilter);
    exhaustFilter.connect(exhaustGain);
    exhaustGain.connect(out);

    // Layer 4: Compressed-plasma RCS maneuvering thruster hiss (driven by turnRate)
    const rcsNoise = ac.createBufferSource();
    rcsNoise.buffer = noiseBuffer;
    rcsNoise.loop = true;

    const rcsHp = ac.createBiquadFilter();
    rcsHp.type = 'highpass';
    rcsHp.frequency.value = 920;

    const rcsBp = ac.createBiquadFilter();
    rcsBp.type = 'bandpass';
    rcsBp.frequency.value = 1750;
    rcsBp.Q.value = 1.65;

    const rcsGain = ac.createGain();
    rcsGain.gain.value = 0.0001;

    rcsNoise.connect(rcsHp);
    rcsHp.connect(rcsBp);
    rcsBp.connect(rcsGain);
    rcsGain.connect(out);

    // Layer 5A: Draenei / Naaru warm crystalline fifth-chord harmonic choir pad
    const choirOsc1 = ac.createOscillator();
    choirOsc1.type = 'sine';
    choirOsc1.frequency.value = 220;

    const choirOsc2 = ac.createOscillator();
    choirOsc2.type = 'triangle';
    choirOsc2.frequency.value = 330; // Perfect fifth

    const choirOsc3 = ac.createOscillator();
    choirOsc3.type = 'sine';
    choirOsc3.frequency.value = 440; // Octave shimmer

    const choirFilter = ac.createBiquadFilter();
    choirFilter.type = 'lowpass';
    choirFilter.frequency.value = 960;
    choirFilter.Q.value = 1.1;

    const choirGain = ac.createGain();
    choirGain.gain.value = 0.0001;

    choirOsc1.connect(choirFilter);
    choirOsc2.connect(choirFilter);
    choirOsc3.connect(choirFilter);
    choirFilter.connect(choirGain);
    choirGain.connect(out);

    // Layer 5B: Legion gritty detuned low-pass sawtooth fel-furnace rumble + crackling sub-bass
    const felOsc1 = ac.createOscillator();
    felOsc1.type = 'sawtooth';
    felOsc1.frequency.value = 44;

    const felOsc2 = ac.createOscillator();
    felOsc2.type = 'sawtooth';
    felOsc2.frequency.value = 62.2; // Detuned menacing tritone grit

    const felDrive = ac.createWaveShaper();
    felDrive.curve = felDriveCurve;

    const felFilter = ac.createBiquadFilter();
    felFilter.type = 'lowpass';
    felFilter.frequency.value = 290;
    felFilter.Q.value = 2.2;

    const felGain = ac.createGain();
    felGain.gain.value = 0.0001;

    const felCrackleNoise = ac.createBufferSource();
    felCrackleNoise.buffer = noiseBuffer;
    felCrackleNoise.loop = true;

    const felCrackleFilter = ac.createBiquadFilter();
    felCrackleFilter.type = 'bandpass';
    felCrackleFilter.frequency.value = 1580;
    felCrackleFilter.Q.value = 3.2;

    const felCrackleModGain = ac.createGain();
    felCrackleModGain.gain.value = 0.08;

    const felCrackleLfo = ac.createOscillator();
    felCrackleLfo.type = 'sawtooth';
    felCrackleLfo.frequency.value = 11.5;

    const felCrackleLfoDepth = ac.createGain();
    felCrackleLfoDepth.gain.value = 0.075;

    felCrackleLfo.connect(felCrackleLfoDepth);
    felCrackleLfoDepth.connect(felCrackleModGain.gain);
    felCrackleNoise.connect(felCrackleFilter);
    felCrackleFilter.connect(felCrackleModGain);
    felCrackleModGain.connect(felGain);

    felOsc1.connect(felDrive);
    felOsc2.connect(felDrive);
    felDrive.connect(felFilter);
    felFilter.connect(felGain);
    felGain.connect(out);

    // Layer 5C: Gunship rhythmic low brass / steam turbine pulse
    const gunshipOsc1 = ac.createOscillator();
    gunshipOsc1.type = 'sawtooth';
    gunshipOsc1.frequency.value = 55;

    const gunshipOsc2 = ac.createOscillator();
    gunshipOsc2.type = 'triangle';
    gunshipOsc2.frequency.value = 82.5; // Warm low brass fifth

    const gunshipFilter = ac.createBiquadFilter();
    gunshipFilter.type = 'lowpass';
    gunshipFilter.frequency.value = 280;
    gunshipFilter.Q.value = 1.9;

    const gunshipSteamNoise = ac.createBufferSource();
    gunshipSteamNoise.buffer = brownNoiseBuffer;
    gunshipSteamNoise.loop = true;

    const gunshipSteamFilter = ac.createBiquadFilter();
    gunshipSteamFilter.type = 'bandpass';
    gunshipSteamFilter.frequency.value = 390;
    gunshipSteamFilter.Q.value = 1.4;

    const gunshipPulseGain = ac.createGain();
    gunshipPulseGain.gain.value = 0.65;

    const gunshipLfo = ac.createOscillator();
    gunshipLfo.type = 'sine';
    gunshipLfo.frequency.value = 2.8;

    const gunshipLfoDepth = ac.createGain();
    gunshipLfoDepth.gain.value = 0.32;

    const gunshipGain = ac.createGain();
    gunshipGain.gain.value = 0.0001;

    gunshipLfo.connect(gunshipLfoDepth);
    gunshipLfoDepth.connect(gunshipPulseGain.gain);

    gunshipOsc1.connect(gunshipFilter);
    gunshipOsc2.connect(gunshipFilter);
    gunshipFilter.connect(gunshipPulseGain);
    gunshipSteamNoise.connect(gunshipSteamFilter);
    gunshipSteamFilter.connect(gunshipPulseGain);
    gunshipPulseGain.connect(gunshipGain);
    gunshipGain.connect(out);

    // Layer 6: Subtle 1st-person enclosed cockpit console resonance
    const consoleOsc1 = ac.createOscillator();
    consoleOsc1.type = 'sine';
    consoleOsc1.frequency.value = 124;

    const consoleOsc2 = ac.createOscillator();
    consoleOsc2.type = 'sine';
    consoleOsc2.frequency.value = 186;

    const consoleFilter = ac.createBiquadFilter();
    consoleFilter.type = 'bandpass';
    consoleFilter.frequency.value = 220;
    consoleFilter.Q.value = 1.6;

    const consoleGain = ac.createGain();
    consoleGain.gain.value = cameraMode === 'first' ? 0.02 : 0.0001;

    consoleOsc1.connect(consoleFilter);
    consoleOsc2.connect(consoleFilter);
    consoleFilter.connect(consoleGain);
    consoleGain.connect(out);

    subOsc1.start();
    subOsc2.start();
    lfo.start();
    turbOsc1.start();
    turbOsc2.start();
    exhaustNoise.start();
    rcsNoise.start();
    choirOsc1.start();
    choirOsc2.start();
    choirOsc3.start();
    felOsc1.start();
    felOsc2.start();
    felCrackleNoise.start();
    felCrackleLfo.start();
    gunshipOsc1.start();
    gunshipOsc2.start();
    gunshipSteamNoise.start();
    gunshipLfo.start();
    consoleOsc1.start();
    consoleOsc2.start();

    engineNodes = {
      out,
      subOsc1,
      subOsc2,
      subFilter,
      reactorGain,
      lfo,
      lfoAmpGain,
      lfoFreqGain,
      turbOsc1,
      turbOsc2,
      turbFilter,
      turbGain,
      exhaustNoise,
      exhaustFilter,
      exhaustGain,
      rcsNoise,
      rcsHp,
      rcsBp,
      rcsGain,
      choirOsc1,
      choirOsc2,
      choirOsc3,
      choirFilter,
      choirGain,
      felOsc1,
      felOsc2,
      felDrive,
      felFilter,
      felGain,
      felCrackleNoise,
      felCrackleFilter,
      felCrackleModGain,
      felCrackleLfo,
      felCrackleLfoDepth,
      gunshipOsc1,
      gunshipOsc2,
      gunshipFilter,
      gunshipSteamNoise,
      gunshipSteamFilter,
      gunshipPulseGain,
      gunshipLfo,
      gunshipLfoDepth,
      gunshipGain,
      consoleOsc1,
      consoleOsc2,
      consoleFilter,
      consoleGain,
    };
    engineActive = true;
    applyArchetypeTimbre(engineNodes, ac.currentTime, 0.2, 0);
    return engineNodes;
  }

  function applyArchetypeTimbre(nodes, now, drive01 = 0.2, bst = 0) {
    if (!nodes) return;
    const isDraenei = shipArchetype === 'draenei';
    const isNaaru = shipArchetype === 'naaru';
    const isLegion = shipArchetype === 'legion';
    const isGunship = shipArchetype === 'gunship';

    // Layer 5A: Crystalline fifth-chord harmonic choir (Draenei / Naaru)
    if (isDraenei || isNaaru) {
      const root = isNaaru ? 261.63 : 220;
      const pitchLift = 1 + drive01 * 0.06 + bst * 0.1;
      nodes.choirOsc1.frequency.setTargetAtTime(root * pitchLift, now, 0.14);
      nodes.choirOsc2.frequency.setTargetAtTime(root * 1.5 * pitchLift, now, 0.14);
      nodes.choirOsc3.frequency.setTargetAtTime(root * (isNaaru ? 2.25 : 2.0) * pitchLift, now, 0.14);
      nodes.choirFilter.frequency.setTargetAtTime((isNaaru ? 1280 : 920) + drive01 * 380 + bst * 420, now, 0.14);
      nodes.choirGain.gain.setTargetAtTime((isNaaru ? 0.056 : 0.044) + drive01 * 0.025 + bst * 0.028, now, 0.15);
    } else {
      nodes.choirGain.gain.setTargetAtTime(0.0001, now, 0.14);
    }

    // Layer 5B: Legion fel-furnace gritty sawtooth + crackling sub-bass
    if (isLegion) {
      const felRoot = 43 + drive01 * 14 + bst * 12;
      nodes.felOsc1.frequency.setTargetAtTime(felRoot, now, 0.1);
      nodes.felOsc2.frequency.setTargetAtTime(felRoot * 1.414, now, 0.1);
      nodes.felFilter.frequency.setTargetAtTime(240 + drive01 * 320 + bst * 360, now, 0.1);
      nodes.felCrackleFilter.frequency.setTargetAtTime(1400 + drive01 * 900 + bst * 750, now, 0.12);
      nodes.felCrackleLfo.frequency.setTargetAtTime(10.5 + drive01 * 6.5 + bst * 5.5, now, 0.14);
      nodes.felGain.gain.setTargetAtTime(0.095 + drive01 * 0.065 + bst * 0.07, now, 0.12);
    } else {
      nodes.felGain.gain.setTargetAtTime(0.0001, now, 0.14);
    }

    // Layer 5C: Gunship rhythmic brass / steam turbine pulse
    if (isGunship) {
      const brassRoot = 54 + drive01 * 13 + bst * 11;
      nodes.gunshipOsc1.frequency.setTargetAtTime(brassRoot, now, 0.1);
      nodes.gunshipOsc2.frequency.setTargetAtTime(brassRoot * 1.5, now, 0.1);
      nodes.gunshipFilter.frequency.setTargetAtTime(250 + drive01 * 260 + bst * 310, now, 0.1);
      nodes.gunshipSteamFilter.frequency.setTargetAtTime(340 + drive01 * 420 + bst * 450, now, 0.1);
      nodes.gunshipLfo.frequency.setTargetAtTime(2.6 + drive01 * 2.8 + bst * 1.8, now, 0.12);
      nodes.gunshipGain.gain.setTargetAtTime(0.11 + drive01 * 0.06 + bst * 0.065, now, 0.12);
    } else {
      nodes.gunshipGain.gain.setTargetAtTime(0.0001, now, 0.14);
    }
  }

  function updateEngine(speedRatio = 0, boostRatio = 0, throttle = 0, turnRate = 0) {
    if (disposed || !unlocked) return;
    const nodes = initEngineNodes();
    if (!nodes || !ctx) return;

    const now = ctx.currentTime;
    const spd = clamp(speedRatio, 0, 2.2);
    const bst = clamp(boostRatio, 0, 1.0);
    const thr = clamp(Math.abs(throttle), 0, 1.0);
    const trn = clamp(Math.abs(turnRate), 0, 1.5);
    const load = clamp(spd * 0.6 + thr * 0.4 + bst * 0.65, 0, 2.0);
    const drive01 = clamp(load * 0.5, 0, 1.0);

    const isLegion = shipArchetype === 'legion';
    const isNaaru = shipArchetype === 'naaru';
    const isGunship = shipArchetype === 'gunship';

    // Layer 1: Sub-harmonic antimatter / fel / boiler core shaped by archetype
    const baseHz = isLegion ? 32 : isGunship ? 41 : isNaaru ? 40 : 36;
    const fifthRatio = isLegion ? 1.414 : 1.5;
    const reactorBase = baseHz + drive01 * 11 + bst * 8;
    nodes.subOsc1.frequency.setTargetAtTime(reactorBase, now, 0.1);
    nodes.subOsc2.frequency.setTargetAtTime(reactorBase * fifthRatio, now, 0.1);
    nodes.subFilter.frequency.setTargetAtTime((isLegion ? 145 : 120) + drive01 * 55 + bst * 45, now, 0.1);
    nodes.reactorGain.gain.setTargetAtTime(0.18 + drive01 * 0.08 + bst * 0.06, now, 0.1);
    nodes.lfo.frequency.setTargetAtTime((isLegion ? 0.65 : 0.45) + bst * 0.35, now, 0.18);

    // Layer 2: Resonant ion/crystal turbine sweep (160 Hz idle -> 1,350 Hz full boost)
    const turbScale = isNaaru ? 1.18 : isGunship ? 0.78 : isLegion ? 0.88 : 1.0;
    const turbBase = (72 + load * 42 + bst * 62) * turbScale;
    nodes.turbOsc1.frequency.setTargetAtTime(turbBase, now, 0.07);
    nodes.turbOsc2.frequency.setTargetAtTime(turbBase * (isLegion ? 1.44 : 1.498), now, 0.07);
    const turbCutoff = clamp((160 + drive01 * 560 + bst * 630) * (isNaaru ? 1.15 : isGunship ? 0.82 : 1.0), 140, 1480);
    nodes.turbFilter.frequency.setTargetAtTime(turbCutoff, now, 0.07);
    nodes.turbFilter.Q.setTargetAtTime((isNaaru ? 3.8 : 3.0) + bst * 1.6, now, 0.09);
    nodes.turbGain.gain.setTargetAtTime((isGunship ? 0.032 : 0.042) + drive01 * 0.075 + bst * 0.085, now, 0.08);

    // Layer 3: Warm brown/pink plasma exhaust roar
    nodes.exhaustFilter.frequency.setTargetAtTime(140 + drive01 * 480 + bst * 620, now, 0.08);
    nodes.exhaustGain.gain.setTargetAtTime(0.032 + drive01 * 0.125 + bst * 0.165, now, 0.08);

    // Layer 4: RCS Maneuvering Thruster Puff driven by turnRate
    const rcsNorm = clamp((trn - 0.04) / 0.96, 0, 1);
    const rcsLevel = rcsNorm > 0 ? 0.004 + rcsNorm * rcsNorm * 0.145 : 0.0001;
    nodes.rcsGain.gain.setTargetAtTime(rcsLevel, now, rcsNorm > 0 ? 0.035 : 0.09);
    nodes.rcsBp.frequency.setTargetAtTime(1650 + rcsNorm * 720, now, 0.05);

    // Layer 5: Faction-bespoke engine timbre bed
    applyArchetypeTimbre(nodes, now, drive01, bst);

    // Layer 6: Subtle enclosed cockpit bridge console resonance in 1st-person
    nodes.consoleGain.gain.setTargetAtTime(cameraMode === 'first' ? 0.018 + drive01 * 0.008 : 0.0001, now, 0.1);

    // Overall engine bed volume
    nodes.out.gain.setTargetAtTime(0.24 + drive01 * 0.16 + bst * 0.2 + rcsNorm * 0.05, now, 0.08);
    engineActive = true;
  }

  function stopEngine() {
    if (engineNodes && ctx && engineActive) {
      engineNodes.out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      engineNodes.rcsGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      engineActive = false;
    }
  }

  // ---- Hollywood-Grade Weapon & Combat SFX ----

  /**
   * Reusable helper: crisp highpass/bandpass plasma capacitor crack transient.
   */
  function triggerNoiseBurst(
    ac,
    {
      buffer = noiseBuffer,
      startTime = ac.currentTime,
      duration = 0.04,
      filterType = 'highpass',
      freqStart = 2800,
      freqEnd = 1600,
      Q = 1.2,
      peakGain = 0.16,
      attack = 0.002,
      reverbSend = 0.15,
    } = {}
  ) {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filt = ac.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    if (freqEnd && freqEnd !== freqStart) {
      filt.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    }
    filt.Q.value = Q;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0008, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(filt);
    filt.connect(gain);
    routeSfx(gain, reverbSend);
    src.start(startTime);
    src.stop(startTime + duration + 0.015);
  }

  /**
   * Reusable helper: low-mid punch thump (e.g. 110 -> 45 Hz) giving tactile cockpit kick.
   */
  function triggerPunchThump(
    ac,
    {
      startTime = ac.currentTime,
      freqStart = 112,
      freqEnd = 44,
      duration = 0.095,
      peakGain = 0.26,
      type = 'sine',
      reverbSend = 0.12,
    } = {}
  ) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    routeSfx(gain, reverbSend);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  function playWeaponFire(faction = 'lightforged') {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    if (faction === 'legion' || faction === 'illidari') {
      // Snarling gritty fel-plasma cannon
      // 1. High-voltage capacitor crack + fel sizzle
      triggerNoiseBurst(ac, {
        startTime: now,
        duration: 0.065,
        filterType: 'highpass',
        freqStart: 3100 * jitter,
        freqEnd: 1400,
        Q: 1.4,
        peakGain: 0.17,
        reverbSend: 0.22,
      });

      // 2. Heavy low-mid recoil punch
      triggerPunchThump(ac, {
        startTime: now,
        freqStart: 108 * jitter,
        freqEnd: 38,
        duration: 0.11,
        peakGain: 0.28,
        reverbSend: 0.16,
      });

      // 3. FM-modulated snarling fel-plasma body through soft drive & resonant bandpass
      const carrier = ac.createOscillator();
      carrier.type = 'sawtooth';
      carrier.frequency.setValueAtTime(460 * jitter, now);
      carrier.frequency.exponentialRampToValueAtTime(84, now + 0.17);

      const mod = ac.createOscillator();
      mod.type = 'square';
      mod.frequency.setValueAtTime(648 * jitter, now);
      mod.frequency.exponentialRampToValueAtTime(118, now + 0.16);

      const modGain = ac.createGain();
      modGain.gain.setValueAtTime(340, now);
      modGain.gain.exponentialRampToValueAtTime(18, now + 0.15);

      const drive = ac.createWaveShaper();
      drive.curve = felDriveCurve;

      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450 * jitter, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.17);
      filter.Q.value = 2.1;

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(drive);
      drive.connect(filter);
      filter.connect(gain);
      routeSfx(gain, 0.26);

      carrier.start(now);
      mod.start(now);
      carrier.stop(now + 0.2);
      mod.stop(now + 0.2);
    } else if (faction === 'naaru') {
      // Resonant astral phase beam
      // 1. Crystalline arc transient snap
      triggerNoiseBurst(ac, {
        startTime: now,
        duration: 0.036,
        filterType: 'bandpass',
        freqStart: 4200 * jitter,
        freqEnd: 2400,
        Q: 2.2,
        peakGain: 0.13,
        reverbSend: 0.34,
      });

      // 2. Warm astral sub-punch
      triggerPunchThump(ac, {
        startTime: now,
        freqStart: 122 * jitter,
        freqEnd: 52,
        duration: 0.095,
        peakGain: 0.21,
        reverbSend: 0.22,
      });

      // 3. FM-modulated crystalline phase core + fifth harmonic shimmer
      const carrier = ac.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(1180 * jitter, now);
      carrier.frequency.exponentialRampToValueAtTime(360, now + 0.19);

      const mod = ac.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(2360 * jitter, now);
      mod.frequency.exponentialRampToValueAtTime(720, now + 0.19);

      const modGain = ac.createGain();
      modGain.gain.setValueAtTime(420, now);
      modGain.gain.exponentialRampToValueAtTime(22, now + 0.17);

      const fifth = ac.createOscillator();
      fifth.type = 'triangle';
      fifth.frequency.setValueAtTime(1770 * jitter, now);
      fifth.frequency.exponentialRampToValueAtTime(540, now + 0.19);

      const bp = ac.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(4800, now);
      bp.frequency.exponentialRampToValueAtTime(1200, now + 0.19);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.19, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.21);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(bp);
      fifth.connect(bp);
      bp.connect(gain);
      routeSfx(gain, 0.34);

      carrier.start(now);
      mod.start(now);
      fifth.start(now);
      carrier.stop(now + 0.22);
      mod.stop(now + 0.22);
      fifth.stop(now + 0.22);
    } else {
      // Lightforged crystalline golden plasma lance
      // 1. Crisp plasma capacitor snap
      triggerNoiseBurst(ac, {
        startTime: now,
        duration: 0.032,
        filterType: 'highpass',
        freqStart: 3400 * jitter,
        freqEnd: 2000,
        Q: 1.5,
        peakGain: 0.16,
        reverbSend: 0.24,
      });

      // 2. Tight cannon recoil punch (115 -> 46 Hz)
      triggerPunchThump(ac, {
        startTime: now,
        freqStart: 115 * jitter,
        freqEnd: 46,
        duration: 0.09,
        peakGain: 0.25,
        reverbSend: 0.16,
      });

      // 3. FM-modulated golden harmonic plasma lance
      const carrier = ac.createOscillator();
      carrier.type = 'triangle';
      carrier.frequency.setValueAtTime(920 * jitter, now);
      carrier.frequency.exponentialRampToValueAtTime(220, now + 0.155);

      const mod = ac.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(2300 * jitter, now);
      mod.frequency.exponentialRampToValueAtTime(550, now + 0.14);

      const modGain = ac.createGain();
      modGain.gain.setValueAtTime(480, now);
      modGain.gain.exponentialRampToValueAtTime(20, now + 0.13);

      const chime = ac.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(1840 * jitter, now);
      chime.frequency.exponentialRampToValueAtTime(690, now + 0.135);

      const chimeGain = ac.createGain();
      chimeGain.gain.setValueAtTime(0.08, now);
      chimeGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);

      const bodyGain = ac.createGain();
      bodyGain.gain.setValueAtTime(0.001, now);
      bodyGain.gain.linearRampToValueAtTime(0.22, now + 0.004);
      bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.165);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(bodyGain);
      chime.connect(chimeGain);
      chimeGain.connect(bodyGain);
      routeSfx(bodyGain, 0.26);

      carrier.start(now);
      mod.start(now);
      chime.start(now);
      carrier.stop(now + 0.18);
      mod.stop(now + 0.18);
      chime.stop(now + 0.16);
    }
  }

  function playMissileLaunch() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Pneumatic bay release clunk (mechanical thud + metallic latch click)
    triggerPunchThump(ac, {
      startTime: now,
      freqStart: 150,
      freqEnd: 52,
      duration: 0.075,
      peakGain: 0.3,
      type: 'triangle',
      reverbSend: 0.22,
    });
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: 0.038,
      filterType: 'bandpass',
      freqStart: 1900,
      freqEnd: 950,
      Q: 3.2,
      peakGain: 0.18,
      reverbSend: 0.28,
    });

    // 2. Rising rocket thruster roar (layered brown body + swept bandpass ignition whoosh)
    const ignitionTime = now + 0.025;
    const roar = ac.createBufferSource();
    roar.buffer = brownNoiseBuffer;
    const roarFilt = ac.createBiquadFilter();
    roarFilt.type = 'lowpass';
    roarFilt.frequency.setValueAtTime(280, ignitionTime);
    roarFilt.frequency.exponentialRampToValueAtTime(1650, ignitionTime + 0.22);
    roarFilt.frequency.exponentialRampToValueAtTime(320, ignitionTime + 0.62);

    const roarGain = ac.createGain();
    roarGain.gain.setValueAtTime(0.001, ignitionTime);
    roarGain.gain.linearRampToValueAtTime(0.32, ignitionTime + 0.07);
    roarGain.gain.exponentialRampToValueAtTime(0.0008, ignitionTime + 0.64);

    roar.connect(roarFilt);
    roarFilt.connect(roarGain);
    routeSfx(roarGain, 0.26);
    roar.start(ignitionTime);
    roar.stop(ignitionTime + 0.66);

    const hiss = ac.createBufferSource();
    hiss.buffer = noiseBuffer;
    const hissFilt = ac.createBiquadFilter();
    hissFilt.type = 'bandpass';
    hissFilt.frequency.setValueAtTime(520, ignitionTime);
    hissFilt.frequency.exponentialRampToValueAtTime(2900, ignitionTime + 0.24);
    hissFilt.frequency.exponentialRampToValueAtTime(720, ignitionTime + 0.56);
    hissFilt.Q.value = 1.5;

    const hissGain = ac.createGain();
    hissGain.gain.setValueAtTime(0.001, ignitionTime);
    hissGain.gain.linearRampToValueAtTime(0.22, ignitionTime + 0.06);
    hissGain.gain.exponentialRampToValueAtTime(0.0008, ignitionTime + 0.58);

    hiss.connect(hissFilt);
    hissFilt.connect(hissGain);
    routeSfx(hissGain, 0.22);
    hiss.start(ignitionTime);
    hiss.stop(ignitionTime + 0.6);

    // 3. Harmonic target-seeker ping (dual harmonic crystalline sweep)
    const seeker = ac.createOscillator();
    const seekerHarm = ac.createOscillator();
    const sGain = ac.createGain();
    seeker.type = 'sine';
    seekerHarm.type = 'triangle';
    seeker.frequency.setValueAtTime(620, ignitionTime);
    seeker.frequency.exponentialRampToValueAtTime(1480, ignitionTime + 0.21);
    seekerHarm.frequency.setValueAtTime(930, ignitionTime);
    seekerHarm.frequency.exponentialRampToValueAtTime(2220, ignitionTime + 0.21);

    sGain.gain.setValueAtTime(0.001, ignitionTime);
    sGain.gain.linearRampToValueAtTime(0.11, ignitionTime + 0.02);
    sGain.gain.exponentialRampToValueAtTime(0.0008, ignitionTime + 0.24);

    seeker.connect(sGain);
    seekerHarm.connect(sGain);
    routeSfx(sGain, 0.32);
    seeker.start(ignitionTime);
    seekerHarm.start(ignitionTime);
    seeker.stop(ignitionTime + 0.26);
    seekerHarm.stop(ignitionTime + 0.26);
  }

  function playUltimate(type = 'lights-judgment') {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    if (type === 'fel-nova') {
      // Cataclysmic sub-bass drop + roaring fel detonation + metallic reverb
      triggerNoiseBurst(ac, {
        startTime: now,
        duration: 0.08,
        filterType: 'highpass',
        freqStart: 2400,
        freqEnd: 700,
        peakGain: 0.34,
        reverbSend: 0.45,
      });

      const sub = ac.createOscillator();
      const sGain = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(175, now);
      sub.frequency.exponentialRampToValueAtTime(26, now + 1.45);
      sGain.gain.setValueAtTime(0.56, now);
      sGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.55);
      sub.connect(sGain);
      routeSfx(sGain, 0.32);
      sub.start(now);
      sub.stop(now + 1.6);

      const n = ac.createBufferSource();
      n.buffer = brownNoiseBuffer;
      const filt = ac.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(2600, now);
      filt.frequency.exponentialRampToValueAtTime(140, now + 1.5);
      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(0.46, now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.55);
      n.connect(filt);
      filt.connect(nGain);
      routeSfx(nGain, 0.42);
      n.start(now);
      n.stop(now + 1.6);
    } else if (type === 'arcane-singularity') {
      // Phase-warping gravity implosion + shimmering harmonic chord
      triggerPunchThump(ac, {
        startTime: now,
        freqStart: 130,
        freqEnd: 30,
        duration: 0.65,
        peakGain: 0.38,
        reverbSend: 0.45,
      });

      const notes = [110, 165, 220, 330, 554.37];
      for (const f of notes) {
        const osc = ac.createOscillator();
        const filt = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = f < 200 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(f * 1.4, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.6, now + 0.6);
        osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + 1.65);

        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(2400, now);
        filt.frequency.exponentialRampToValueAtTime(750, now + 0.6);
        filt.frequency.exponentialRampToValueAtTime(3200, now + 1.65);

        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.35);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.75);

        osc.connect(filt);
        filt.connect(g);
        routeSfx(g, 0.48);
        osc.start(now);
        osc.stop(now + 1.8);
      }
    } else if (type === 'phase-barrage') {
      // Rapid shimmering crystalline salvo with transient punch + metallic reverb
      for (let i = 0; i < 6; i++) {
        const t = now + i * 0.085;
        triggerNoiseBurst(ac, {
          startTime: t,
          duration: 0.028,
          filterType: 'bandpass',
          freqStart: 3200 + i * 260,
          freqEnd: 1600,
          peakGain: 0.11,
          reverbSend: 0.3,
        });
        triggerPunchThump(ac, {
          startTime: t,
          freqStart: 120 + i * 10,
          freqEnd: 48,
          duration: 0.08,
          peakGain: 0.16,
          reverbSend: 0.18,
        });
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(980 + i * 115, t);
        osc.frequency.exponentialRampToValueAtTime(310, t + 0.17);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.19, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.19);
        osc.connect(g);
        routeSfx(g, 0.34);
        osc.start(t);
        osc.stop(t + 0.21);
      }
    } else {
      // Light's Judgment orbital beam: golden resonant horn chord + sub-pillar roar
      triggerPunchThump(ac, {
        startTime: now,
        freqStart: 115,
        freqEnd: 34,
        duration: 0.9,
        peakGain: 0.42,
        reverbSend: 0.4,
      });

      const freqs = [146.83, 220, 293.66, 440, 587.33];
      for (const f of freqs) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = f < 250 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f * 0.92, now);
        osc.frequency.linearRampToValueAtTime(f, now + 0.25);

        const filt = ac.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(900, now);
        filt.frequency.exponentialRampToValueAtTime(2800, now + 0.45);
        filt.frequency.exponentialRampToValueAtTime(1400, now + 1.8);

        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.115, now + 0.18);
        g.gain.setValueAtTime(0.105, now + 1.18);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.82);

        osc.connect(filt);
        filt.connect(g);
        routeSfx(g, 0.45);
        osc.start(now);
        osc.stop(now + 1.88);
      }
    }
  }

  function playShieldHit() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // Electric plasma deflection crack
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: 0.055,
      filterType: 'bandpass',
      freqStart: 3600,
      freqEnd: 1200,
      Q: 2.0,
      peakGain: 0.16,
      reverbSend: 0.34,
    });

    // FM harmonic barrier shimmer
    const carrier = ac.createOscillator();
    const mod = ac.createOscillator();
    const modGain = ac.createGain();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();

    carrier.type = 'sine';
    mod.type = 'sine';
    osc2.type = 'triangle';

    carrier.frequency.setValueAtTime(960, now);
    carrier.frequency.exponentialRampToValueAtTime(270, now + 0.24);
    mod.frequency.setValueAtTime(1920, now);
    mod.frequency.exponentialRampToValueAtTime(540, now + 0.22);
    modGain.gain.setValueAtTime(320, now);
    modGain.gain.exponentialRampToValueAtTime(15, now + 0.22);

    osc2.frequency.setValueAtTime(1440, now);
    osc2.frequency.exponentialRampToValueAtTime(410, now + 0.2);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(gain);
    osc2.connect(gain);
    routeSfx(gain, 0.36);

    carrier.start(now);
    mod.start(now);
    osc2.start(now);
    carrier.stop(now + 0.28);
    mod.stop(now + 0.28);
    osc2.stop(now + 0.28);
  }

  function playHullHit() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // Heavy armored bulkhead concussion thud
    triggerPunchThump(ac, {
      startTime: now,
      freqStart: 155,
      freqEnd: 34,
      duration: 0.24,
      peakGain: 0.36,
      type: 'sawtooth',
      reverbSend: 0.32,
    });

    // Metallic hull clang + debris rattle
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: 0.19,
      filterType: 'bandpass',
      freqStart: 950,
      freqEnd: 380,
      Q: 2.4,
      peakGain: 0.26,
      reverbSend: 0.38,
    });

    triggerNoiseBurst(ac, {
      startTime: now + 0.012,
      duration: 0.09,
      filterType: 'highpass',
      freqStart: 2200,
      freqEnd: 1100,
      Q: 1.5,
      peakGain: 0.14,
      reverbSend: 0.28,
    });
  }

  function playExplosion(isCapital = false) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const dur = isCapital ? 2.35 : 0.98;
    const verbSend = isCapital ? 0.52 : 0.34;

    // Stage 1: Sharp supersonic crack transient (0 - 55ms)
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: isCapital ? 0.095 : 0.05,
      filterType: 'highpass',
      freqStart: isCapital ? 2400 : 3200,
      freqEnd: 650,
      Q: 1.1,
      peakGain: isCapital ? 0.42 : 0.28,
      attack: 0.002,
      reverbSend: verbSend,
    });

    // Stage 2: Deep 28 Hz sub-bass concussion boom
    const sub = ac.createOscillator();
    const subHarm = ac.createOscillator();
    const subDrive = ac.createWaveShaper();
    subDrive.curve = felDriveCurve;

    const subFilt = ac.createBiquadFilter();
    subFilt.type = 'lowpass';
    subFilt.frequency.setValueAtTime(isCapital ? 240 : 280, now);
    subFilt.frequency.exponentialRampToValueAtTime(65, now + dur * 0.85);

    const subGain = ac.createGain();
    sub.type = 'sine';
    subHarm.type = 'triangle';
    sub.frequency.setValueAtTime(isCapital ? 92 : 122, now);
    sub.frequency.exponentialRampToValueAtTime(isCapital ? 24 : 28, now + dur * 0.78);
    subHarm.frequency.setValueAtTime(isCapital ? 138 : 183, now);
    subHarm.frequency.exponentialRampToValueAtTime(isCapital ? 36 : 42, now + dur * 0.65);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(isCapital ? 0.66 : 0.44, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    sub.connect(subDrive);
    subHarm.connect(subDrive);
    subDrive.connect(subFilt);
    subFilt.connect(subGain);
    routeSfx(subGain, verbSend * 0.75);

    sub.start(now);
    subHarm.start(now);
    sub.stop(now + dur + 0.06);
    subHarm.stop(now + dur + 0.06);

    // Stage 3: Crackling filtered debris & brown plasma rumble tail into metallic reverb
    const rumble = ac.createBufferSource();
    rumble.buffer = brownNoiseBuffer;
    const rumbleFilt = ac.createBiquadFilter();
    rumbleFilt.type = 'lowpass';
    rumbleFilt.frequency.setValueAtTime(isCapital ? 2100 : 1550, now + 0.015);
    rumbleFilt.frequency.exponentialRampToValueAtTime(95, now + dur);
    rumbleFilt.Q.value = 1.4;

    const rumbleGain = ac.createGain();
    rumbleGain.gain.setValueAtTime(0.001, now + 0.015);
    rumbleGain.gain.linearRampToValueAtTime(isCapital ? 0.54 : 0.36, now + 0.05);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    rumble.connect(rumbleFilt);
    rumbleFilt.connect(rumbleGain);
    routeSfx(rumbleGain, verbSend);
    rumble.start(now + 0.015);
    rumble.stop(now + dur + 0.06);

    // Debris crackle tail
    triggerNoiseBurst(ac, {
      startTime: now + 0.04,
      duration: isCapital ? 1.45 : 0.58,
      filterType: 'bandpass',
      freqStart: 1650,
      freqEnd: 290,
      Q: 1.2,
      peakGain: isCapital ? 0.24 : 0.16,
      attack: 0.03,
      reverbSend: verbSend,
    });

    // Secondary hull-breach cascading blasts for capital ships
    if (isCapital) {
      const cascades = [0.24, 0.52];
      cascades.forEach((offset, idx) => {
        const t = now + offset;
        triggerPunchThump(ac, {
          startTime: t,
          freqStart: 98 - idx * 14,
          freqEnd: 26,
          duration: 0.65,
          peakGain: 0.36 - idx * 0.07,
          reverbSend: 0.48,
        });
        triggerNoiseBurst(ac, {
          startTime: t,
          duration: 0.55,
          filterType: 'bandpass',
          freqStart: 1400 - idx * 250,
          freqEnd: 220,
          Q: 1.5,
          peakGain: 0.24 - idx * 0.04,
          attack: 0.008,
          reverbSend: 0.5,
        });
      });
    }
  }

  function playLockOn() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    // Crisp holographic dual-harmonic acquisition chirp (not a raw beep)
    const tones = [880, 1318.51];
    tones.forEach((freq, idx) => {
      const t = now + idx * 0.068;
      triggerNoiseBurst(ac, {
        startTime: t,
        duration: 0.014,
        filterType: 'bandpass',
        freqStart: 3800,
        freqEnd: 2400,
        Q: 2.6,
        peakGain: 0.045,
        attack: 0.001,
        reverbSend: 0.14,
      });

      const osc = ac.createOscillator();
      const harm = ac.createOscillator();
      const filt = ac.createBiquadFilter();
      const g = ac.createGain();

      osc.type = 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      harm.frequency.setValueAtTime(freq * 2, t);

      filt.type = 'bandpass';
      filt.frequency.value = freq * 1.35;
      filt.Q.value = 1.8;

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);

      osc.connect(filt);
      harm.connect(filt);
      filt.connect(g);
      routeSfx(g, 0.24);
      osc.start(t);
      harm.start(t);
      osc.stop(t + 0.13);
      harm.stop(t + 0.13);
    });
  }

  // ---- Exploration, Warp, Anomaly & UI SFX ----

  function playWarpCharge() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const dur = 1.95;

    // 1. Deep cinematic sub-bass pressure build
    const sub = ac.createOscillator();
    const subGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(40, now);
    sub.frequency.exponentialRampToValueAtTime(86, now + dur * 0.92);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.36, now + dur * 0.85);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    sub.connect(subGain);
    routeSfx(subGain, 0.22);
    sub.start(now);
    sub.stop(now + dur + 0.05);

    // 2. Rising dual turbine whine through resonant bandpass
    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const turbFilt = ac.createBiquadFilter();
    const turbGain = ac.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(72, now);
    osc1.frequency.exponentialRampToValueAtTime(460, now + dur * 0.94);
    osc2.frequency.setValueAtTime(108.5, now);
    osc2.frequency.exponentialRampToValueAtTime(692, now + dur * 0.94);

    turbFilt.type = 'bandpass';
    turbFilt.frequency.setValueAtTime(190, now);
    turbFilt.frequency.exponentialRampToValueAtTime(2800, now + dur * 0.94);
    turbFilt.Q.value = 3.0;

    turbGain.gain.setValueAtTime(0.001, now);
    turbGain.gain.linearRampToValueAtTime(0.24, now + dur * 0.86);
    turbGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    osc1.connect(turbFilt);
    osc2.connect(turbFilt);
    turbFilt.connect(turbGain);
    routeSfx(turbGain, 0.34);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);

    // 3. Resonant crystal harmonic swell (dimensional prism alignment)
    const crystalChord = [293.66, 440, 659.25, 880];
    crystalChord.forEach((f, idx) => {
      const cOsc = ac.createOscillator();
      const cGain = ac.createGain();
      cOsc.type = 'sine';
      cOsc.frequency.setValueAtTime(f * 0.96, now + idx * 0.08);
      cOsc.frequency.exponentialRampToValueAtTime(f * 1.25, now + dur * 0.95);

      cGain.gain.setValueAtTime(0.001, now + idx * 0.08);
      cGain.gain.linearRampToValueAtTime(0.065, now + dur * 0.85);
      cGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      cOsc.connect(cGain);
      routeSfx(cGain, 0.48);
      cOsc.start(now + idx * 0.08);
      cOsc.stop(now + dur + 0.05);
    });

    // 4. Intake plasma rush build
    const rush = ac.createBufferSource();
    rush.buffer = brownNoiseBuffer;
    const rushFilt = ac.createBiquadFilter();
    rushFilt.type = 'bandpass';
    rushFilt.frequency.setValueAtTime(180, now);
    rushFilt.frequency.exponentialRampToValueAtTime(1850, now + dur * 0.92);
    rushFilt.Q.value = 1.4;
    const rushGain = ac.createGain();
    rushGain.gain.setValueAtTime(0.001, now);
    rushGain.gain.linearRampToValueAtTime(0.22, now + dur * 0.85);
    rushGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    rush.connect(rushFilt);
    rushFilt.connect(rushGain);
    routeSfx(rushGain, 0.28);
    rush.start(now);
    rush.stop(now + dur + 0.05);
  }

  function playWarpJump() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Dimensional thunderclap crack transient
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: 0.085,
      filterType: 'highpass',
      freqStart: 3200,
      freqEnd: 780,
      Q: 1.0,
      peakGain: 0.36,
      attack: 0.002,
      reverbSend: 0.52,
    });

    // 2. Massive cinematic sub-bass drop (200 -> 26 Hz)
    const sub = ac.createOscillator();
    const sGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(205, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 1.35);
    sGain.gain.setValueAtTime(0.62, now);
    sGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.65);
    sub.connect(sGain);
    routeSfx(sGain, 0.36);
    sub.start(now);
    sub.stop(now + 1.7);

    // 3. Layered slipstream plasma wind rush (brown body + white whoosh)
    const brown = ac.createBufferSource();
    brown.buffer = brownNoiseBuffer;
    const bFilt = ac.createBiquadFilter();
    bFilt.type = 'lowpass';
    bFilt.frequency.setValueAtTime(1900, now);
    bFilt.frequency.exponentialRampToValueAtTime(210, now + 1.75);
    const bGain = ac.createGain();
    bGain.gain.setValueAtTime(0.001, now);
    bGain.gain.linearRampToValueAtTime(0.42, now + 0.08);
    bGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.8);
    brown.connect(bFilt);
    bFilt.connect(bGain);
    routeSfx(bGain, 0.42);
    brown.start(now);
    brown.stop(now + 1.85);

    const n = ac.createBufferSource();
    n.buffer = noiseBuffer;
    const filt = ac.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(360, now);
    filt.frequency.exponentialRampToValueAtTime(3400, now + 0.42);
    filt.frequency.exponentialRampToValueAtTime(520, now + 1.75);
    filt.Q.value = 1.4;
    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.32, now + 0.14);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);
    n.connect(filt);
    filt.connect(nGain);
    routeSfx(nGain, 0.44);
    n.start(now);
    n.stop(now + 1.9);

    // 4. Shimmering dimensional crystal bloom into bridge reverb
    [440, 659.25, 1174.66].forEach((freq) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 1.45);
      g.gain.setValueAtTime(0.001, now + 0.03);
      g.gain.linearRampToValueAtTime(0.085, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.55);
      osc.connect(g);
      routeSfx(g, 0.58);
      osc.start(now + 0.03);
      osc.stop(now + 1.6);
    });
  }

  function playWarpExit() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Rich echoing resonant exit boom (deep sub drop + filtered plasma deceleration)
    triggerPunchThump(ac, {
      startTime: now,
      freqStart: 142,
      freqEnd: 30,
      duration: 0.95,
      peakGain: 0.48,
      type: 'sine',
      reverbSend: 0.46,
    });

    const spool = ac.createOscillator();
    const spoolFilt = ac.createBiquadFilter();
    const g = ac.createGain();
    spool.type = 'triangle';
    spool.frequency.setValueAtTime(520, now);
    spool.frequency.exponentialRampToValueAtTime(52, now + 0.82);

    spoolFilt.type = 'lowpass';
    spoolFilt.frequency.setValueAtTime(1600, now);
    spoolFilt.frequency.exponentialRampToValueAtTime(180, now + 0.85);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);
    spool.connect(spoolFilt);
    spoolFilt.connect(g);
    routeSfx(g, 0.48);
    spool.start(now);
    spool.stop(now + 0.95);

    // Plasma wake deceleration whoosh
    triggerNoiseBurst(ac, {
      buffer: brownNoiseBuffer,
      startTime: now,
      duration: 0.75,
      filterType: 'lowpass',
      freqStart: 1400,
      freqEnd: 160,
      Q: 1.2,
      peakGain: 0.26,
      attack: 0.015,
      reverbSend: 0.42,
    });

    // 2. Ethereal crystalline resonance tail
    [880, 1318.51].forEach((freq, idx) => {
      const shimmer = ac.createOscillator();
      const sg = ac.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(freq, now + 0.06 + idx * 0.04);
      shimmer.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 1.1);
      sg.gain.setValueAtTime(0.001, now + 0.06 + idx * 0.04);
      sg.gain.linearRampToValueAtTime(0.11 - idx * 0.03, now + 0.14);
      sg.gain.exponentialRampToValueAtTime(0.0008, now + 1.18);
      shimmer.connect(sg);
      routeSfx(sg, 0.56);
      shimmer.start(now + 0.06 + idx * 0.04);
      shimmer.stop(now + 1.22);
    });
  }

  function playScanPulse() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Warm astrolabe sub-pulse foundation
    triggerPunchThump(ac, {
      startTime: now,
      freqStart: 160,
      freqEnd: 78,
      duration: 0.42,
      peakGain: 0.15,
      type: 'sine',
      reverbSend: 0.45,
    });

    // 2. Lush astrolabe sonar harmonic ping sweeping through resonant bandpass + ethereal metallic echo
    const carrier = ac.createOscillator();
    const fifth = ac.createOscillator();
    const mod = ac.createOscillator();
    const modGain = ac.createGain();

    carrier.type = 'sine';
    fifth.type = 'triangle';
    mod.type = 'sine';

    carrier.frequency.setValueAtTime(360, now);
    carrier.frequency.exponentialRampToValueAtTime(1440, now + 0.46);
    carrier.frequency.exponentialRampToValueAtTime(720, now + 1.15);

    fifth.frequency.setValueAtTime(540, now);
    fifth.frequency.exponentialRampToValueAtTime(2160, now + 0.46);
    fifth.frequency.exponentialRampToValueAtTime(1080, now + 1.15);

    mod.frequency.setValueAtTime(12, now);
    modGain.gain.setValueAtTime(14, now);
    modGain.gain.exponentialRampToValueAtTime(2.5, now + 1.1);

    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(480, now);
    bp.frequency.exponentialRampToValueAtTime(1850, now + 0.46);
    bp.frequency.exponentialRampToValueAtTime(840, now + 1.15);
    bp.Q.value = 2.6;

    const g = ac.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.2);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(bp);
    fifth.connect(bp);
    bp.connect(g);
    routeSfx(g, 0.58);

    carrier.start(now);
    fifth.start(now);
    mod.start(now);
    carrier.stop(now + 1.25);
    fifth.stop(now + 1.25);
    mod.stop(now + 1.25);

    // 3. Soft shimmering sonar echo tap at +0.34s
    const echoTime = now + 0.34;
    const echo = ac.createOscillator();
    const eGain = ac.createGain();
    echo.type = 'sine';
    echo.frequency.setValueAtTime(1440, echoTime);
    echo.frequency.exponentialRampToValueAtTime(720, echoTime + 0.72);
    eGain.gain.setValueAtTime(0.001, echoTime);
    eGain.gain.linearRampToValueAtTime(0.075, echoTime + 0.06);
    eGain.gain.exponentialRampToValueAtTime(0.0008, echoTime + 0.78);
    echo.connect(eGain);
    routeSfx(eGain, 0.65);
    echo.start(echoTime);
    echo.stop(echoTime + 0.82);
  }

  function playDiscoveryChime() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    // Celestial major-ninth Warcraft discovery arpeggio (D5, F#5, A5, C#6, E6)
    const chord = [587.33, 739.99, 880.0, 1108.73, 1318.51];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ac.createOscillator();
      const shimmer = ac.createOscillator();
      const g = ac.createGain();

      osc.type = 'sine';
      shimmer.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);

      const sGain = ac.createGain();
      sGain.gain.setValueAtTime(0.28, t);
      sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 1.05);

      osc.connect(g);
      shimmer.connect(sGain);
      sGain.connect(g);
      routeSfx(g, 0.46);

      osc.start(t);
      shimmer.start(t);
      osc.stop(t + 1.1);
      shimmer.stop(t + 0.55);
    });
  }

  function playAnomalyCollect() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Warm resonant sub-pulse bloom
    const sub = ac.createOscillator();
    const subGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(73.42, now + 0.55);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);
    sub.connect(subGain);
    routeSfx(subGain, 0.3);
    sub.start(now);
    sub.stop(now + 0.66);

    // 2. Shimmering harmonic crystal pickup chime (A5 -> C#6 -> E6 -> A6 with delicate bell overtones)
    const notes = [880.0, 1108.73, 1318.51, 1760.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.062;
      const carrier = ac.createOscillator();
      const mod = ac.createOscillator();
      const modGain = ac.createGain();
      const g = ac.createGain();

      carrier.type = 'sine';
      mod.type = 'sine';
      carrier.frequency.setValueAtTime(freq, t);
      mod.frequency.setValueAtTime(freq * 2.756, t); // Glassy crystal bell partial ratio
      modGain.gain.setValueAtTime(freq * 0.14, t);
      modGain.gain.exponentialRampToValueAtTime(1.0, t + 0.22);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.145 - idx * 0.012, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(g);
      routeSfx(g, 0.52);

      carrier.start(t);
      mod.start(t);
      carrier.stop(t + 0.9);
      mod.stop(t + 0.35);
    });
  }

  function playUiClick() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Crisp tactile holographic relay impulse (ultra-short bandpass noise click)
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: 0.014,
      filterType: 'bandpass',
      freqStart: 3600,
      freqEnd: 2200,
      Q: 2.8,
      peakGain: 0.085,
      attack: 0.001,
      reverbSend: 0.09,
    });

    // 2. Subtle warm metallic harmonic tick (never harsh)
    const osc = ac.createOscillator();
    const filt = ac.createBiquadFilter();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1380, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.028);

    filt.type = 'lowpass';
    filt.frequency.value = 2600;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

    osc.connect(filt);
    filt.connect(g);
    routeSfx(g, 0.08);
    osc.start(now);
    osc.stop(now + 0.038);
  }

  // ---- AAA Combat & Flight Maneuver SFX ----

  function playHitmarker(kind = 'hull') {
    if (disposed || muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const tMs = nowMs();
    if (kind !== 'kill' && tMs - lastHitmarkerMs < 28) return;
    lastHitmarkerMs = tMs;

    const now = ac.currentTime;
    const jitter = 0.97 + Math.random() * 0.06;

    if (kind === 'shield') {
      // Shimmering high crystalline chime
      triggerNoiseBurst(ac, {
        startTime: now,
        duration: 0.024,
        filterType: 'highpass',
        freqStart: 4200 * jitter,
        freqEnd: 2600,
        Q: 1.8,
        peakGain: 0.09,
        attack: 0.001,
        reverbSend: 0.22,
      });

      const osc1 = ac.createOscillator();
      const osc2 = ac.createOscillator();
      const g = ac.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(1960 * jitter, now);
      osc1.frequency.exponentialRampToValueAtTime(1520, now + 0.075);
      osc2.frequency.setValueAtTime(2940 * jitter, now);
      osc2.frequency.exponentialRampToValueAtTime(2280, now + 0.075);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.115, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      osc1.connect(g);
      osc2.connect(g);
      routeSfx(g, 0.26);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.095);
      osc2.stop(now + 0.095);
    } else if (kind === 'crit') {
      // Resonant metallic double-ping with crisp impact transient
      triggerNoiseBurst(ac, {
        startTime: now,
        duration: 0.02,
        filterType: 'bandpass',
        freqStart: 3600,
        freqEnd: 1900,
        Q: 2.8,
        peakGain: 0.11,
        attack: 0.001,
        reverbSend: 0.24,
      });

      const pings = [
        { offset: 0, f1: 1480 * jitter, f2: 2960 * jitter, dur: 0.11, peak: 0.125 },
        { offset: 0.048, f1: 2217.46 * jitter, f2: 3322.44 * jitter, dur: 0.16, peak: 0.14 },
      ];
      for (const p of pings) {
        const t = now + p.offset;
        const osc1 = ac.createOscillator();
        const osc2 = ac.createOscillator();
        const g = ac.createGain();
        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(p.f1, t);
        osc2.frequency.setValueAtTime(p.f2, t);

        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(p.peak, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, t + p.dur);

        osc1.connect(g);
        osc2.connect(g);
        routeSfx(g, 0.3);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + p.dur + 0.015);
        osc2.stop(t + p.dur + 0.015);
      }
    } else if (kind === 'kill') {
      // Deep harmonic kill-confirm thump + ascending crystalline confirmation chime
      triggerPunchThump(ac, {
        startTime: now,
        freqStart: 148,
        freqEnd: 46,
        duration: 0.14,
        peakGain: 0.28,
        type: 'sine',
        reverbSend: 0.22,
      });

      triggerNoiseBurst(ac, {
        startTime: now,
        duration: 0.025,
        filterType: 'bandpass',
        freqStart: 3400,
        freqEnd: 1800,
        Q: 2.4,
        peakGain: 0.11,
        attack: 0.001,
        reverbSend: 0.24,
      });

      const chord = [880, 1318.51, 1760];
      chord.forEach((freq, idx) => {
        const t = now + idx * 0.036;
        const osc = ac.createOscillator();
        const over = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        over.frequency.setValueAtTime(freq * 1.5, t);

        const overGain = ac.createGain();
        overGain.gain.setValueAtTime(0.24, t);
        overGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.135 - idx * 0.015, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);

        osc.connect(g);
        over.connect(overGain);
        overGain.connect(g);
        routeSfx(g, 0.42);
        osc.start(t);
        over.start(t);
        osc.stop(t + 0.36);
        over.stop(t + 0.22);
      });
    } else {
      // 'hull': crisp tactile hitmarker tick
      triggerNoiseBurst(ac, {
        startTime: now,
        duration: 0.018,
        filterType: 'bandpass',
        freqStart: 2700 * jitter,
        freqEnd: 1350,
        Q: 2.5,
        peakGain: 0.12,
        attack: 0.001,
        reverbSend: 0.1,
      });

      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1680 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.028);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

      osc.connect(g);
      routeSfx(g, 0.09);
      osc.start(now);
      osc.stop(now + 0.038);
    }
  }

  function playMissileLockTone(progress01 = 0) {
    if (disposed || muted || !unlocked) return;
    const p = clamp(Number(progress01) || 0, 0, 1);
    const minIntervalMs = p >= 0.98 ? 115 : Math.round(235 - p * 150);
    const tMs = nowMs();
    if (tMs - lastLockToneMs < minIntervalMs) return;

    const ac = ensureContext();
    if (!ac || ac.state === 'suspended' || ac.state === 'interrupted') return;
    lastLockToneMs = tMs;

    const now = ac.currentTime;
    const baseFreq = 640 + p * 780;
    const dur = p >= 0.98 ? 0.068 : 0.042;

    const osc = ac.createOscillator();
    const harm = ac.createOscillator();
    const filt = ac.createBiquadFilter();
    const g = ac.createGain();

    osc.type = 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    harm.frequency.setValueAtTime(baseFreq * (p >= 0.98 ? 1.5 : 2.0), now);

    filt.type = 'bandpass';
    filt.frequency.value = baseFreq * 1.25;
    filt.Q.value = 2.2;

    const harmGain = ac.createGain();
    harmGain.gain.value = p >= 0.85 ? 0.45 : 0.22;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(p >= 0.98 ? 0.11 : 0.088, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    osc.connect(filt);
    harm.connect(harmGain);
    harmGain.connect(filt);
    filt.connect(g);
    routeSfx(g, 0.18);

    osc.start(now);
    harm.start(now);
    osc.stop(now + dur + 0.012);
    harm.stop(now + dur + 0.012);
  }

  function playFlareDeploy() {
    if (disposed || muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Crisp pneumatic countermeasure dispenser pop
    triggerPunchThump(ac, {
      startTime: now,
      freqStart: 190,
      freqEnd: 58,
      duration: 0.065,
      peakGain: 0.28,
      type: 'triangle',
      reverbSend: 0.18,
    });
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: 0.032,
      filterType: 'bandpass',
      freqStart: 2500,
      freqEnd: 1150,
      Q: 3.0,
      peakGain: 0.19,
      attack: 0.001,
      reverbSend: 0.22,
    });

    // 2. Sizzling magnesium / arcane flare crackle tail
    triggerNoiseBurst(ac, {
      startTime: now + 0.018,
      duration: 0.36,
      filterType: 'bandpass',
      freqStart: 3300,
      freqEnd: 1450,
      Q: 1.4,
      peakGain: 0.17,
      attack: 0.012,
      reverbSend: 0.3,
    });

    const pops = [0.035, 0.088, 0.15, 0.225];
    pops.forEach((offset, idx) => {
      triggerNoiseBurst(ac, {
        startTime: now + offset,
        duration: 0.024 + (idx % 2) * 0.01,
        filterType: 'highpass',
        freqStart: 3600 + idx * 420,
        freqEnd: 2100,
        Q: 2.0,
        peakGain: 0.12 - idx * 0.018,
        attack: 0.001,
        reverbSend: 0.24,
      });
    });
  }

  function playBarrelRoll() {
    if (disposed || muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Crisp lateral thruster impulse pop
    triggerPunchThump(ac, {
      startTime: now,
      freqStart: 124,
      freqEnd: 52,
      duration: 0.095,
      peakGain: 0.22,
      type: 'sine',
      reverbSend: 0.18,
    });

    // 2. Dynamic whoosh-sweep bandpass noise burst (air-shear spin arc)
    const shear = ac.createBufferSource();
    shear.buffer = noiseBuffer;
    const shearFilt = ac.createBiquadFilter();
    shearFilt.type = 'bandpass';
    shearFilt.frequency.setValueAtTime(420, now);
    shearFilt.frequency.exponentialRampToValueAtTime(2650, now + 0.24);
    shearFilt.frequency.exponentialRampToValueAtTime(560, now + 0.52);
    shearFilt.Q.value = 2.1;

    const shearGain = ac.createGain();
    shearGain.gain.setValueAtTime(0.001, now);
    shearGain.gain.linearRampToValueAtTime(0.24, now + 0.14);
    shearGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.54);

    shear.connect(shearFilt);
    shearFilt.connect(shearGain);
    routeSfx(shearGain, 0.28);
    shear.start(now);
    shear.stop(now + 0.56);

    // 3. Warm brown-noise body swirl
    const body = ac.createBufferSource();
    body.buffer = brownNoiseBuffer;
    const bodyFilt = ac.createBiquadFilter();
    bodyFilt.type = 'bandpass';
    bodyFilt.frequency.setValueAtTime(180, now);
    bodyFilt.frequency.exponentialRampToValueAtTime(920, now + 0.25);
    bodyFilt.frequency.exponentialRampToValueAtTime(220, now + 0.54);
    bodyFilt.Q.value = 1.3;

    const bodyGain = ac.createGain();
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.28, now + 0.12);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);

    body.connect(bodyFilt);
    bodyFilt.connect(bodyGain);
    routeSfx(bodyGain, 0.24);
    body.start(now);
    body.stop(now + 0.58);

    // 4. Subtle gyroscopic turbine spin whistle
    const gyro = ac.createOscillator();
    const gyroGain = ac.createGain();
    gyro.type = 'triangle';
    gyro.frequency.setValueAtTime(320, now);
    gyro.frequency.exponentialRampToValueAtTime(690, now + 0.23);
    gyro.frequency.exponentialRampToValueAtTime(280, now + 0.52);

    gyroGain.gain.setValueAtTime(0.001, now);
    gyroGain.gain.linearRampToValueAtTime(0.068, now + 0.11);
    gyroGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.53);

    gyro.connect(gyroGain);
    routeSfx(gyroGain, 0.26);
    gyro.start(now);
    gyro.stop(now + 0.55);
  }

  function playBoostSonicBoom() {
    if (disposed || muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Deep sub-bass sonic punch
    const sub = ac.createOscillator();
    const subDrive = ac.createWaveShaper();
    subDrive.curve = felDriveCurve;
    const subFilt = ac.createBiquadFilter();
    subFilt.type = 'lowpass';
    subFilt.frequency.setValueAtTime(240, now);
    subFilt.frequency.exponentialRampToValueAtTime(68, now + 0.44);

    const subGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(158, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.42, now + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.46);

    sub.connect(subDrive);
    subDrive.connect(subFilt);
    subFilt.connect(subGain);
    routeSfx(subGain, 0.3);
    sub.start(now);
    sub.stop(now + 0.48);

    // 2. Shockwave pressure crack transient
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: 0.075,
      filterType: 'highpass',
      freqStart: 2800,
      freqEnd: 680,
      Q: 1.1,
      peakGain: 0.24,
      attack: 0.002,
      reverbSend: 0.36,
    });

    // 3. Air-rush plasma ignition transient
    const rush = ac.createBufferSource();
    rush.buffer = brownNoiseBuffer;
    const rushFilt = ac.createBiquadFilter();
    rushFilt.type = 'lowpass';
    rushFilt.frequency.setValueAtTime(240, now);
    rushFilt.frequency.exponentialRampToValueAtTime(1950, now + 0.14);
    rushFilt.frequency.exponentialRampToValueAtTime(280, now + 0.62);
    rushFilt.Q.value = 1.4;

    const rushGain = ac.createGain();
    rushGain.gain.setValueAtTime(0.001, now);
    rushGain.gain.linearRampToValueAtTime(0.32, now + 0.04);
    rushGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.64);

    rush.connect(rushFilt);
    rushFilt.connect(rushGain);
    routeSfx(rushGain, 0.32);
    rush.start(now);
    rush.stop(now + 0.66);
  }

  function playWarpTunnel(phase = 'enter') {
    if (disposed || muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    if (phase === 'exit') {
      // Resonant deceleration thump + falling spool + crystalline settlement
      triggerPunchThump(ac, {
        startTime: now,
        freqStart: 162,
        freqEnd: 29,
        duration: 0.9,
        peakGain: 0.46,
        type: 'sine',
        reverbSend: 0.46,
      });

      const spool = ac.createOscillator();
      const spoolFilt = ac.createBiquadFilter();
      const spoolGain = ac.createGain();
      spool.type = 'triangle';
      spool.frequency.setValueAtTime(490, now);
      spool.frequency.exponentialRampToValueAtTime(62, now + 0.78);
      spoolFilt.type = 'lowpass';
      spoolFilt.frequency.setValueAtTime(1550, now);
      spoolFilt.frequency.exponentialRampToValueAtTime(210, now + 0.8);
      spoolGain.gain.setValueAtTime(0.001, now);
      spoolGain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      spoolGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.84);

      spool.connect(spoolFilt);
      spoolFilt.connect(spoolGain);
      routeSfx(spoolGain, 0.44);
      spool.start(now);
      spool.stop(now + 0.88);

      triggerNoiseBurst(ac, {
        buffer: brownNoiseBuffer,
        startTime: now,
        duration: 0.72,
        filterType: 'lowpass',
        freqStart: 1500,
        freqEnd: 170,
        Q: 1.2,
        peakGain: 0.24,
        attack: 0.015,
        reverbSend: 0.42,
      });

      [587.33, 880].forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.05 + idx * 0.04);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.75, now + 0.95);
        g.gain.setValueAtTime(0.001, now + 0.05 + idx * 0.04);
        g.gain.linearRampToValueAtTime(0.085, now + 0.14);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.02);
        osc.connect(g);
        routeSfx(g, 0.52);
        osc.start(now + 0.05 + idx * 0.04);
        osc.stop(now + 1.06);
      });
    } else {
      // 'enter': dramatic bass-drop swell + slipstream rush + crystalline shimmer
      const sub = ac.createOscillator();
      const sGain = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(195, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 1.25);
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(0.5, now + 0.05);
      sGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.38);
      sub.connect(sGain);
      routeSfx(sGain, 0.36);
      sub.start(now);
      sub.stop(now + 1.42);

      const rush = ac.createBufferSource();
      rush.buffer = noiseBuffer;
      const rushFilt = ac.createBiquadFilter();
      rushFilt.type = 'bandpass';
      rushFilt.frequency.setValueAtTime(320, now);
      rushFilt.frequency.exponentialRampToValueAtTime(3100, now + 0.48);
      rushFilt.frequency.exponentialRampToValueAtTime(640, now + 1.35);
      rushFilt.Q.value = 1.6;
      const rushGain = ac.createGain();
      rushGain.gain.setValueAtTime(0.001, now);
      rushGain.gain.linearRampToValueAtTime(0.24, now + 0.18);
      rushGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.4);
      rush.connect(rushFilt);
      rushFilt.connect(rushGain);
      routeSfx(rushGain, 0.44);
      rush.start(now);
      rush.stop(now + 1.45);

      const shimmerNotes = [392.0, 587.33, 880.0, 1174.66];
      shimmerNotes.forEach((freq, idx) => {
        const t = now + idx * 0.055;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq * 0.94, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 1.15);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.072, t + 0.16);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 1.28);
        osc.connect(g);
        routeSfx(g, 0.56);
        osc.start(t);
        osc.stop(t + 1.32);
      });
    }
  }

  function playLowHullAlarm() {
    if (disposed || muted || !unlocked) return;
    const tMs = nowMs();
    if (tMs - lastLowHullAlarmMs < 1600) return;

    const ac = ensureContext();
    if (!ac || ac.state === 'suspended' || ac.state === 'interrupted') return;
    lastLowHullAlarmMs = tMs;

    const now = ac.currentTime;
    // Subtle, tasteful dual-tone cockpit klaxon pulse (warm filtered triangle/sine)
    const pulses = [
      { offset: 0, fStart: 520, fEnd: 492, dur: 0.135, peak: 0.092 },
      { offset: 0.19, fStart: 392, fEnd: 368, dur: 0.165, peak: 0.082 },
    ];
    for (const p of pulses) {
      const t = now + p.offset;
      const osc = ac.createOscillator();
      const sub = ac.createOscillator();
      const filt = ac.createBiquadFilter();
      const g = ac.createGain();

      osc.type = 'triangle';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(p.fStart, t);
      osc.frequency.exponentialRampToValueAtTime(p.fEnd, t + p.dur);
      sub.frequency.setValueAtTime(p.fStart * 0.5, t);
      sub.frequency.exponentialRampToValueAtTime(p.fEnd * 0.5, t + p.dur);

      filt.type = 'lowpass';
      filt.frequency.value = 1350;
      filt.Q.value = 1.2;

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(p.peak, t + 0.012);
      g.gain.setValueAtTime(p.peak * 0.85, t + p.dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0008, t + p.dur);

      osc.connect(filt);
      sub.connect(filt);
      filt.connect(g);
      routeSfx(g, 0.22);

      osc.start(t);
      sub.start(t);
      osc.stop(t + p.dur + 0.02);
      sub.stop(t + p.dur + 0.02);
    }
  }

  function playLeyGateChime() {
    if (disposed || muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Warm soaring sub-bloom
    const sub = ac.createOscillator();
    const subGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(146.83, now + 0.48);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.22, now + 0.035);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
    sub.connect(subGain);
    routeSfx(subGain, 0.34);
    sub.start(now);
    sub.stop(now + 0.68);

    // 2. Sparkling aetheric gate transit shimmer
    triggerNoiseBurst(ac, {
      startTime: now,
      duration: 0.42,
      filterType: 'bandpass',
      freqStart: 920,
      freqEnd: 3800,
      Q: 2.2,
      peakGain: 0.11,
      attack: 0.03,
      reverbSend: 0.46,
    });

    // 3. Soaring ascending harmonic chord (A4, C#5, E5, A5, C#6, E6)
    const chord = [440.0, 554.37, 659.25, 880.0, 1108.73, 1318.51];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.042;
      const osc = ac.createOscillator();
      const over = ac.createOscillator();
      const overGain = ac.createGain();
      const g = ac.createGain();

      osc.type = 'sine';
      over.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      over.frequency.setValueAtTime(freq * 2, t);

      overGain.gain.setValueAtTime(0.24, t);
      overGain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.115 - idx * 0.008, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.96);

      osc.connect(g);
      over.connect(overGain);
      overGain.connect(g);
      routeSfx(g, 0.54);

      osc.start(t);
      over.start(t);
      osc.stop(t + 1.0);
      over.stop(t + 0.46);
    });
  }

  function setMuted(val) {
    muted = Boolean(val);
    applyGainLevels();
  }

  function toggleMute() {
    setMuted(!muted);
    return muted;
  }

  function setMasterVolume(v) {
    masterVolume = clamp(Number(v) || 0, 0, 1);
    applyGainLevels();
  }

  function setMusicVolume(v) {
    musicVolume = clamp(Number(v) || 0, 0, 1);
    applyGainLevels();
  }

  function setSfxVolume(v) {
    sfxVolume = clamp(Number(v) || 0, 0, 1);
    applyGainLevels();
  }

  function dispose() {
    disposed = true;
    if (crossfadeRaf) cancelRaf(crossfadeRaf);
    if (duckRaf) cancelRaf(duckRaf);
    clearVoiceTimers();
    voicePlaying = false;
    voiceOnEnd = null;

    for (const d of decks) {
      if (!d) continue;
      try {
        d.el.pause();
        d.el.src = '';
      } catch {}
    }

    if (voiceDeck) {
      voiceDeck.el.onended = null;
      voiceDeck.el.onerror = null;
      try {
        voiceDeck.el.pause();
        voiceDeck.el.src = '';
      } catch {}
    }

    if (engineNodes) {
      try {
        engineNodes.subOsc1.stop();
        engineNodes.subOsc2.stop();
        engineNodes.lfo.stop();
        engineNodes.turbOsc1.stop();
        engineNodes.turbOsc2.stop();
        engineNodes.exhaustNoise.stop();
        engineNodes.rcsNoise.stop();
        engineNodes.choirOsc1.stop();
        engineNodes.choirOsc2.stop();
        engineNodes.choirOsc3.stop();
        engineNodes.felOsc1.stop();
        engineNodes.felOsc2.stop();
        engineNodes.felCrackleNoise.stop();
        engineNodes.felCrackleLfo.stop();
        engineNodes.gunshipOsc1.stop();
        engineNodes.gunshipOsc2.stop();
        engineNodes.gunshipSteamNoise.stop();
        engineNodes.gunshipLfo.stop();
        engineNodes.consoleOsc1.stop();
        engineNodes.consoleOsc2.stop();
      } catch {}
      engineNodes = null;
    }

    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return {
    unlock,
    playMusic,
    setSystemMusic,
    stopMusic,
    playVoiceover,
    stopVoiceover,
    isVoiceoverPlaying,
    getVoiceoverUrl,
    setShipArchetype,
    setCameraMode,
    updateEngine,
    stopEngine,
    playWeaponFire,
    playMissileLaunch,
    playUltimate,
    playShieldHit,
    playHullHit,
    playExplosion,
    playLockOn,
    playHitmarker,
    playMissileLockTone,
    playFlareDeploy,
    playBarrelRoll,
    playBoostSonicBoom,
    playWarpTunnel,
    playLowHullAlarm,
    playLeyGateChime,
    playWarpCharge,
    playWarpJump,
    playWarpExit,
    playScanPulse,
    playDiscoveryChime,
    playAnomalyCollect,
    playUiClick,
    setMuted,
    isMuted: () => muted,
    toggleMute,
    setMasterVolume,
    setMusicVolume,
    setSfxVolume,
    dispose,
  };
}
