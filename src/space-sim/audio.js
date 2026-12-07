/**
 * Great Dark Beyond — Dynamic Orchestral Soundtrack & Procedural Web Audio SFX Engine
 * Zero external JS dependencies. Lazily initializes AudioContext on first user gesture.
 */

export const SYSTEM_MUSIC_TRACKS = {
  'azeroth-system': '/src/audio-tours/themes/great-dark-beyond.mp3',
  'argus-system': '/src/audio-tours/themes/raid-antorus.mp3',
  'outland-nether': '/src/audio-tours/themes/shattered-outland.mp3',
  'draenor-system': '/src/audio-tours/themes/raid-hellfire-citadel.mp3',
  'mardum-front': '/src/audio-tours/themes/broken-isles-legion.mp3',
  'void-reach': '/src/audio-tours/themes/raid-the-voidspire.mp3',
  'uncharted-frontier': '/src/audio-tours/themes/dragon-isles-awakening.mp3',
};

const clamp = (v, lo, hi) => (!Number.isFinite(v) ? lo : v < lo ? lo : v > hi ? hi : v);

export function createSpaceAudio() {
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let noiseBuffer = null;

  let muted = false;
  let masterVolume = 0.8;
  let musicVolume = 0.42;
  let sfxVolume = 0.85;
  let unlocked = false;
  let disposed = false;

  // Dual-deck orchestral MP3 crossfader
  const decks = [createAudioDeck(), createAudioDeck()];
  let activeDeckIdx = 0;
  let currentTrackUrl = null;
  let pendingTrackUrl = null;
  let crossfadeRaf = 0;

  // Continuous ship engine synth nodes
  let engineNodes = null;
  let engineActive = false;

  function createAudioDeck() {
    if (typeof Audio === 'undefined') return null;
    const el = new Audio();
    el.loop = true;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    el.volume = 0;
    return { el, targetVol: 0, currentVol: 0, src: '' };
  }

  function ensureContext() {
    if (disposed || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : masterVolume;
      masterGain.connect(ctx.destination);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxVolume;
      sfxGain.connect(masterGain);

      // Shared 2-second white noise buffer for explosions, thrusters, fel-fire, and warp
      const len = ctx.sampleRate * 2;
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    unlocked = true;
    return ctx;
  }

  function effectiveMusicLevel() {
    return muted ? 0 : clamp(masterVolume * musicVolume, 0, 1);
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
        d.targetVol = targetMusic;
        if (!crossfadeRaf) {
          d.currentVol = targetMusic;
          d.el.volume = targetMusic;
        }
      } else {
        d.targetVol = 0;
        if (!crossfadeRaf) {
          d.currentVol = 0;
          d.el.volume = 0;
        }
      }
    }
  }

  function runCrossfade(fadeSeconds = 2.0) {
    if (crossfadeRaf) cancelAnimationFrame(crossfadeRaf);
    const startMs = performance.now();
    const safeFade = Number.isFinite(Number(fadeSeconds)) ? Number(fadeSeconds) : 2.0;
    const durationMs = Math.max(120, safeFade * 1000);
    const startVols = decks.map(d => (d ? d.currentVol : 0));

    const tick = (now) => {
      if (disposed) return;
      const t = clamp((now - startMs) / durationMs, 0, 1);
      const smooth = t * t * (3 - 2 * t);
      const targetMusic = effectiveMusicLevel();

      for (let i = 0; i < decks.length; i++) {
        const d = decks[i];
        if (!d) continue;
        const goal = i === activeDeckIdx && currentTrackUrl ? targetMusic : 0;
        d.targetVol = goal;
        d.currentVol = startVols[i] + (goal - startVols[i]) * smooth;
        d.el.volume = clamp(d.currentVol, 0, 1);
      }

      if (t < 1) {
        crossfadeRaf = requestAnimationFrame(tick);
      } else {
        crossfadeRaf = 0;
        for (let i = 0; i < decks.length; i++) {
          const d = decks[i];
          if (d && i !== activeDeckIdx && d.currentVol <= 0.002) {
            try { d.el.pause(); } catch {}
          }
        }
      }
    };

    crossfadeRaf = requestAnimationFrame(tick);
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
    nextDeck.currentVol = 0;
    nextDeck.el.volume = 0;

    const playPromise = nextDeck.el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(() => {
        if (disposed) return;
        pendingTrackUrl = null;
        activeDeckIdx = nextIdx;
        runCrossfade(fadeSeconds);
      }).catch(() => {
        // Autoplay blocked until first user gesture; unlock() will retry pendingTrackUrl.
      });
    } else {
      pendingTrackUrl = null;
      activeDeckIdx = nextIdx;
      runCrossfade(fadeSeconds);
    }
  }

  function setSystemMusic(systemIdOrUrl, fadeSeconds = 2.2) {
    const url = SYSTEM_MUSIC_TRACKS[systemIdOrUrl] || systemIdOrUrl;
    if (url) playMusic(url, fadeSeconds);
  }

  function stopMusic(fadeSeconds = 0.8) {
    currentTrackUrl = null;
    pendingTrackUrl = null;
    runCrossfade(fadeSeconds);
  }

  function unlock() {
    ensureContext();
    if (pendingTrackUrl) {
      const url = pendingTrackUrl;
      currentTrackUrl = null;
      playMusic(url, 1.8);
    }
  }

  // ---- Continuous Engine Hum ----
  function initEngineNodes() {
    const ac = ensureContext();
    if (!ac || engineNodes) return engineNodes;

    const out = ac.createGain();
    out.gain.value = 0.0001;
    out.connect(sfxGain);

    // Sub-bass turbine drone
    const osc1 = ac.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 54;

    // Harmonic detuned companion
    const osc2 = ac.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 108.5;

    const oscFilter = ac.createBiquadFilter();
    oscFilter.type = 'lowpass';
    oscFilter.frequency.value = 190;
    oscFilter.Q.value = 2.2;

    const oscGain = ac.createGain();
    oscGain.gain.value = 0.14;

    osc1.connect(oscFilter);
    osc2.connect(oscFilter);
    oscFilter.connect(oscGain);
    oscGain.connect(out);

    // Filtered plasma thruster rush noise
    const noise = ac.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const noiseFilter = ac.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 260;
    noiseFilter.Q.value = 1.1;

    const noiseGain = ac.createGain();
    noiseGain.gain.value = 0.04;

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(out);

    osc1.start();
    osc2.start();
    noise.start();

    engineNodes = { out, osc1, osc2, oscFilter, oscGain, noise, noiseFilter, noiseGain };
    engineActive = true;
    return engineNodes;
  }

  function updateEngine(speedRatio = 0, boostRatio = 0, throttle = 0) {
    if (disposed || !unlocked) return;
    const nodes = initEngineNodes();
    if (!nodes || !ctx) return;

    const now = ctx.currentTime;
    const spd = clamp(speedRatio, 0, 2.2);
    const bst = clamp(boostRatio, 0, 1.0);
    const thr = clamp(Math.abs(throttle), 0, 1.0);
    const load = clamp(spd * 0.65 + thr * 0.35 + bst * 0.6, 0, 2.0);

    const baseFreq = 48 + load * 44 + bst * 36;
    nodes.osc1.frequency.setTargetAtTime(baseFreq, now, 0.08);
    nodes.osc2.frequency.setTargetAtTime(baseFreq * 1.995, now, 0.08);
    nodes.oscFilter.frequency.setTargetAtTime(160 + load * 320 + bst * 480, now, 0.08);

    nodes.noiseFilter.frequency.setTargetAtTime(220 + load * 520 + bst * 900, now, 0.08);
    nodes.noiseGain.gain.setTargetAtTime(0.025 + load * 0.055 + bst * 0.11, now, 0.08);
    nodes.out.gain.setTargetAtTime(0.24 + load * 0.18 + bst * 0.22, now, 0.08);
    engineActive = true;
  }

  function stopEngine() {
    if (engineNodes && ctx && engineActive) {
      engineNodes.out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
      engineActive = false;
    }
  }

  // ---- Weapon & Combat SFX ----

  function playWeaponFire(faction = 'lightforged') {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    if (faction === 'legion' || faction === 'illidari') {
      // Sizzling fel-fire crackle + aggressive sawtooth drop
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.15);

      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100 * jitter, now);
      filter.Q.value = 2.4;

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.17);

      // Fel crackle noise puff
      const nSrc = ac.createBufferSource();
      nSrc.buffer = noiseBuffer;
      const nFilt = ac.createBiquadFilter();
      nFilt.type = 'highpass';
      nFilt.frequency.value = 2200;
      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(sfxGain);
      nSrc.start(now);
      nSrc.stop(now + 0.09);
    } else if (faction === 'naaru') {
      // Crystalline harmonic arcane pulse
      const osc1 = ac.createOscillator();
      const osc2 = ac.createOscillator();
      const gain = ac.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(1120 * jitter, now);
      osc1.frequency.exponentialRampToValueAtTime(340, now + 0.17);
      osc2.frequency.setValueAtTime(1680 * jitter, now);
      osc2.frequency.exponentialRampToValueAtTime(510, now + 0.17);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(sfxGain);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.19);
      osc2.stop(now + 0.19);
    } else {
      // Lightforged harmonic golden plasma lance
      const osc = ac.createOscillator();
      const chime = ac.createOscillator();
      const gain = ac.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.14);

      chime.type = 'sine';
      chime.frequency.setValueAtTime(1760 * jitter, now);
      chime.frequency.exponentialRampToValueAtTime(660, now + 0.12);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      chime.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      chime.start(now);
      osc.stop(now + 0.16);
      chime.stop(now + 0.14);
    }
  }

  function playMissileLaunch() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // Rocket ignition whoosh
    const noise = ac.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.52);
    filter.Q.value = 1.6;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.02, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    noise.start(now);
    noise.stop(now + 0.56);

    // Ascending seeker chirp
    const osc = ac.createOscillator();
    const oGain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1280, now + 0.18);
    oGain.gain.setValueAtTime(0.14, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(oGain);
    oGain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  function playUltimate(type = 'lights-judgment') {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    if (type === 'fel-nova') {
      // Massive sub-bass drop + roaring fel detonation
      const sub = ac.createOscillator();
      const sGain = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(170, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 1.35);
      sGain.gain.setValueAtTime(0.55, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      sub.connect(sGain);
      sGain.connect(sfxGain);
      sub.start(now);
      sub.stop(now + 1.5);

      const n = ac.createBufferSource();
      n.buffer = noiseBuffer;
      const filt = ac.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(2600, now);
      filt.frequency.exponentialRampToValueAtTime(180, now + 1.4);
      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(0.42, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      n.connect(filt);
      filt.connect(nGain);
      nGain.connect(sfxGain);
      n.start(now);
      n.stop(now + 1.5);
    } else if (type === 'arcane-singularity') {
      // Phase-warping gravity implosion + shimmering chord
      const notes = [110, 165, 220, 330, 554.37];
      for (const f of notes) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = f < 200 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(f * 1.4, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.6, now + 0.6);
        osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + 1.6);
        g.gain.setValueAtTime(0.01, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.35);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.7);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(now);
        osc.stop(now + 1.75);
      }
    } else if (type === 'phase-barrage') {
      // Rapid shimmering crystalline salvo
      for (let i = 0; i < 6; i++) {
        const t = now + i * 0.085;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(980 + i * 110, t);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.16);
        g.gain.setValueAtTime(0.2, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(t);
        osc.stop(t + 0.19);
      }
    } else {
      // Light's Judgment orbital beam: golden resonant horn + harmonic roar
      const freqs = [146.83, 220, 293.66, 440, 587.33];
      for (const f of freqs) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = f < 250 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f * 0.92, now);
        osc.frequency.linearRampToValueAtTime(f, now + 0.25);
        const filt = ac.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(2200, now);
        g.gain.setValueAtTime(0.005, now);
        g.gain.linearRampToValueAtTime(0.12, now + 0.18);
        g.gain.setValueAtTime(0.11, now + 1.15);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.75);
        osc.connect(filt);
        filt.connect(g);
        g.connect(sfxGain);
        osc.start(now);
        osc.stop(now + 1.8);
      }
    }
  }

  function playShieldHit() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    osc2.frequency.setValueAtTime(1410, now);
    osc2.frequency.exponentialRampToValueAtTime(420, now + 0.18);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.25);
    osc2.stop(now + 0.25);
  }

  function playHullHit() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);

    const n = ac.createBufferSource();
    n.buffer = noiseBuffer;
    const filt = ac.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 650;
    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    n.connect(filt);
    filt.connect(nGain);
    nGain.connect(sfxGain);
    n.start(now);
    n.stop(now + 0.18);
  }

  function playExplosion(isCapital = false) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const dur = isCapital ? 2.1 : 0.85;

    // Deep sub-bass shockwave
    const sub = ac.createOscillator();
    const subGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isCapital ? 95 : 130, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + dur * 0.85);
    subGain.gain.setValueAtTime(isCapital ? 0.62 : 0.4, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(subGain);
    subGain.connect(sfxGain);
    sub.start(now);
    sub.stop(now + dur + 0.05);

    // Rumbling filtered blast noise
    const n = ac.createBufferSource();
    n.buffer = noiseBuffer;
    const filt = ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(isCapital ? 1800 : 1400, now);
    filt.frequency.exponentialRampToValueAtTime(110, now + dur);
    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(isCapital ? 0.48 : 0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    n.connect(filt);
    filt.connect(nGain);
    nGain.connect(sfxGain);
    n.start(now);
    n.stop(now + dur + 0.05);
  }

  function playLockOn() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const tones = [880, 1320];
    tones.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  // ---- Exploration, Warp & UI SFX ----

  function playWarpCharge() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(75, now);
    osc1.frequency.exponentialRampToValueAtTime(420, now + 1.85);
    osc2.frequency.setValueAtTime(150, now);
    osc2.frequency.exponentialRampToValueAtTime(840, now + 1.85);

    const filt = ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(240, now);
    filt.frequency.exponentialRampToValueAtTime(2800, now + 1.85);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 1.65);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.95);

    osc1.connect(filt);
    osc2.connect(filt);
    filt.connect(gain);
    gain.connect(sfxGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 2.0);
    osc2.stop(now + 2.0);
  }

  function playWarpJump() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // Massive slipstream bass punch
    const sub = ac.createOscillator();
    const sGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(210, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 1.2);
    sGain.gain.setValueAtTime(0.55, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    sub.connect(sGain);
    sGain.connect(sfxGain);
    sub.start(now);
    sub.stop(now + 1.55);

    // Slipstream wind rush
    const n = ac.createBufferSource();
    n.buffer = noiseBuffer;
    const filt = ac.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(320, now);
    filt.frequency.exponentialRampToValueAtTime(3200, now + 0.5);
    filt.frequency.exponentialRampToValueAtTime(640, now + 1.7);
    filt.Q.value = 1.4;
    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(0.02, now);
    nGain.gain.linearRampToValueAtTime(0.36, now + 0.2);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
    n.connect(filt);
    filt.connect(nGain);
    nGain.connect(sfxGain);
    n.start(now);
    n.stop(now + 1.85);
  }

  function playWarpExit() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.72);
    g.gain.setValueAtTime(0.36, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.85);

    const shimmer = ac.createOscillator();
    const sg = ac.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(880, now + 0.08);
    shimmer.frequency.exponentialRampToValueAtTime(440, now + 0.9);
    sg.gain.setValueAtTime(0.14, now + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    shimmer.connect(sg);
    sg.connect(sfxGain);
    shimmer.start(now + 0.08);
    shimmer.stop(now + 0.98);
  }

  function playScanPulse() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(1440, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(720, now + 1.0);
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 1.1);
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
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  function playUiClick() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.045);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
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
    if (crossfadeRaf) cancelAnimationFrame(crossfadeRaf);
    for (const d of decks) {
      if (!d) continue;
      try {
        d.el.pause();
        d.el.src = '';
      } catch {}
    }
    if (engineNodes) {
      try {
        engineNodes.osc1.stop();
        engineNodes.osc2.stop();
        engineNodes.noise.stop();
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
    updateEngine,
    stopEngine,
    playWeaponFire,
    playMissileLaunch,
    playUltimate,
    playShieldHit,
    playHullHit,
    playExplosion,
    playLockOn,
    playWarpCharge,
    playWarpJump,
    playWarpExit,
    playScanPulse,
    playDiscoveryChime,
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
