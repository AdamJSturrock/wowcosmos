// Pokémon TV-Show Style Voice Announcer for "Who's That Raid Boss?!" & Variants.
// Pure slug/URL helpers run in both Node and browser; Web Audio gapless sequencer
// chains shared "It's..." seamlessly into each revealed Boss, World Boss, Hero, or Pet clip.

import {
  QUIZ_AUDIO_BASE_URL,
  QUIZ_AUDIO_NAME_SLUGS,
  QUIZ_AUDIO_SHARED_FILES,
} from './boss-quiz-audio-manifest.js';

export const QUIZ_SHARED_AUDIO_LINES = Object.freeze({
  'whos-that-raid-boss': "Who's that Raid Boss?!",
  'whos-that-world-boss': "Who's that World Boss?!",
  'whos-that-hero': "Who's that Hero?!",
  'whos-that-battle-pet': "Who's that Battle Pet?!",
  its: "It's...",
  'times-up': "Time's up!",
  'new-personal-best': 'New personal best!',
  'flawless-victory': 'Flawless victory!',
  'catchphrase-raid-boss': "Gotta wipe 'em all!",
  'catchphrase-world-boss': 'A wild boss appeared!',
  'catchphrase-hero': 'I choose you, Champion!',
  'catchphrase-battle-pet': "Gotta cage 'em all!",
});

const VARIANT_QUESTION_KEY = Object.freeze({
  'raid-boss': 'whos-that-raid-boss',
  'world-boss': 'whos-that-world-boss',
  hero: 'whos-that-hero',
  'battle-pet': 'whos-that-battle-pet',
});

const VARIANT_CATCHPHRASE_KEY = Object.freeze({
  'raid-boss': 'catchphrase-raid-boss',
  'world-boss': 'catchphrase-world-boss',
  hero: 'catchphrase-hero',
  'battle-pet': 'catchphrase-battle-pet',
});

const RECORDED_NAME_SET = new Set(QUIZ_AUDIO_NAME_SLUGS);

/**
 * Strip catalog parenthetical tags like "(Dragon of Nightmare)" or "(Delve Nemesis)"
 * so spoken reveals punch cleanly like a TV game-show announcer.
 */
export function cleanQuizSpokenName(name) {
  return String(name ?? '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Deterministic filename-safe slug for a boss/hero/pet spoken name.
 */
export function quizAudioSlugForName(name) {
  return cleanQuizSpokenName(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function sharedQuizAudioKeyForVariant(variantId) {
  return VARIANT_QUESTION_KEY[variantId] || VARIANT_QUESTION_KEY['raid-boss'];
}

export function catchphraseQuizAudioKeyForVariant(variantId) {
  return VARIANT_CATCHPHRASE_KEY[variantId] || VARIANT_CATCHPHRASE_KEY['raid-boss'];
}

export function resolveSharedQuizAudioUrl(key, {
  baseUrl = QUIZ_AUDIO_BASE_URL,
  sharedFiles = QUIZ_AUDIO_SHARED_FILES,
} = {}) {
  const rel = sharedFiles?.[key];
  if (!rel) return null;
  return `${String(baseUrl).replace(/\/+$/, '')}/${String(rel).replace(/^\/+/, '')}`;
}

export function hasRecordedQuizNameAudio(name, recordedSet = RECORDED_NAME_SET) {
  const slug = quizAudioSlugForName(name);
  return Boolean(slug && recordedSet.has(slug));
}

export function resolveQuizNameAudioUrl(name, {
  baseUrl = QUIZ_AUDIO_BASE_URL,
  recordedSet = RECORDED_NAME_SET,
} = {}) {
  const slug = quizAudioSlugForName(name);
  if (!slug || !recordedSet.has(slug)) return null;
  return `${String(baseUrl).replace(/\/+$/, '')}/names/${slug}.mp3`;
}

/**
 * Find non-silent [startSec, endSec] bounds in a decoded AudioBuffer so chained clips
 * like "It's..." -> "Ragnaros!" flow seamlessly without MP3 encoder padding gaps.
 */
export function trimAudioBufferBounds(audioBuffer, {
  threshold = 0.012,
  padStartSec = 0.008,
  padEndSec = 0.025,
} = {}) {
  if (!audioBuffer || !audioBuffer.numberOfChannels || !audioBuffer.length || !audioBuffer.sampleRate) {
    return { offset: 0, duration: audioBuffer?.duration || 0 };
  }
  const { numberOfChannels, length, sampleRate, duration } = audioBuffer;
  let firstSample = length;
  let lastSample = 0;

  for (let ch = 0; ch < numberOfChannels; ch++) {
    const data = audioBuffer.getChannelData(ch);
    for (let i = 0; i < firstSample; i++) {
      if (Math.abs(data[i]) >= threshold) {
        firstSample = i;
        break;
      }
    }
    for (let i = length - 1; i > lastSample; i--) {
      if (Math.abs(data[i]) >= threshold) {
        lastSample = i;
        break;
      }
    }
  }

  if (firstSample >= lastSample) {
    return { offset: 0, duration };
  }

  const startSec = Math.max(0, firstSample / sampleRate - padStartSec);
  const endSec = Math.min(duration, (lastSample + 1) / sampleRate + padEndSec);
  return {
    offset: startSec,
    duration: Math.max(0.05, endSec - startSec),
  };
}

/**
 * Browser voice announcer powered by Web Audio API with zero-gap clip chaining
 * and HTMLAudioElement fallback. Respects the unified quiz mute state immediately.
 */
export function createQuizVoiceAnnouncer({
  getAudioContext,
  isEnabled,
  baseUrl = QUIZ_AUDIO_BASE_URL,
  sharedFiles = QUIZ_AUDIO_SHARED_FILES,
  recordedSlugs = QUIZ_AUDIO_NAME_SLUGS,
} = {}) {
  const recordedSet = recordedSlugs instanceof Set ? recordedSlugs : new Set(recordedSlugs || []);
  const bufferCache = new Map();
  const rawPromiseCache = new Map();
  const MAX_CACHE_ENTRIES = 64;

  let activeNodes = [];
  let activeHtmlAudio = null;
  let playbackToken = 0;

  const touchCache = (url, buffer) => {
    if (bufferCache.has(url)) bufferCache.delete(url);
    bufferCache.set(url, buffer);
    while (bufferCache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = bufferCache.keys().next().value;
      if (!oldestKey) break;
      bufferCache.delete(oldestKey);
    }
  };

  const fetchArrayBuffer = (url) => {
    if (!url || typeof fetch !== 'function') return Promise.resolve(null);
    if (!rawPromiseCache.has(url)) {
      const p = fetch(url, { mode: 'cors' })
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null)
        .then((ab) => {
          if (!ab) rawPromiseCache.delete(url);
          return ab;
        });
      rawPromiseCache.set(url, p);
      if (rawPromiseCache.size > MAX_CACHE_ENTRIES) {
        const oldest = rawPromiseCache.keys().next().value;
        if (oldest && oldest !== url) rawPromiseCache.delete(oldest);
      }
    }
    return rawPromiseCache.get(url);
  };

  const loadDecodedBuffer = async (url, ctx) => {
    if (!url || !ctx) return null;
    if (bufferCache.has(url)) {
      const cached = bufferCache.get(url);
      touchCache(url, cached);
      return cached;
    }
    const raw = await fetchArrayBuffer(url);
    if (!raw) return null;
    try {
      // slice(0) prevents detached ArrayBuffer issues if decoded twice concurrently
      const decoded = await ctx.decodeAudioData(raw.slice(0));
      touchCache(url, decoded);
      return decoded;
    } catch {
      return null;
    }
  };

  const stop = () => {
    playbackToken += 1;
    for (const node of activeNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        /* ignore already-stopped nodes */
      }
    }
    activeNodes = [];
    if (activeHtmlAudio) {
      try {
        activeHtmlAudio.pause();
        activeHtmlAudio.currentTime = 0;
      } catch {
        /* ignore */
      }
      activeHtmlAudio = null;
    }
  };

  const playHtmlAudioFallback = (urls, token, gainLevel) => {
    if (typeof Audio !== 'function' || !urls.length) return;
    let index = 0;
    const playNext = () => {
      if (token !== playbackToken || !isEnabled?.()) return;
      if (index >= urls.length) {
        activeHtmlAudio = null;
        return;
      }
      const audio = new Audio(urls[index++]);
      audio.crossOrigin = 'anonymous';
      audio.volume = Math.max(0, Math.min(1, gainLevel));
      activeHtmlAudio = audio;
      audio.addEventListener('ended', playNext, { once: true });
      audio.addEventListener('error', playNext, { once: true });
      audio.play().catch(() => {
        activeHtmlAudio = null;
      });
    };
    playNext();
  };

  const playSequence = async (urls, {
    gapSec = 0.045,
    initialDelaySec = 0,
    gain = 0.96,
  } = {}) => {
    const validUrls = (urls || []).filter(Boolean);
    if (!validUrls.length || !isEnabled?.()) return false;

    stop();
    const token = playbackToken;

    const ctx = getAudioContext?.();
    if (!ctx) {
      playHtmlAudioFallback(validUrls, token, gain);
      return true;
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const buffers = await Promise.all(validUrls.map((u) => loadDecodedBuffer(u, ctx)));
    if (token !== playbackToken || !isEnabled?.()) return false;

    const playable = buffers.filter(Boolean);
    if (!playable.length) {
      playHtmlAudioFallback(validUrls, token, gain);
      return true;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0, Math.min(1.25, gain)), ctx.currentTime);
    masterGain.connect(ctx.destination);

    let cursor = ctx.currentTime + Math.max(0, initialDelaySec);
    const spawned = [];

    for (let i = 0; i < playable.length; i++) {
      const buf = playable[i];
      const { offset, duration } = trimAudioBufferBounds(buf, {
        padStartSec: i === 0 ? 0.01 : 0.005,
        padEndSec: i === playable.length - 1 ? 0.04 : 0.015,
      });
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(masterGain);
      src.start(cursor, offset, duration);
      spawned.push(src);
      cursor += duration + (i < playable.length - 1 ? gapSec : 0);
    }

    activeNodes = spawned;
    const lastNode = spawned.at(-1);
    if (lastNode) {
      lastNode.onended = () => {
        if (token === playbackToken) {
          activeNodes = [];
        }
        try {
          masterGain.disconnect();
        } catch {
          /* ignore */
        }
      };
    }
    return true;
  };

  const preloadUrls = (urls) => {
    if (!isEnabled?.()) return;
    const ctx = getAudioContext?.();
    for (const url of urls) {
      if (!url) continue;
      if (ctx) {
        loadDecodedBuffer(url, ctx).catch(() => {});
      } else {
        fetchArrayBuffer(url).catch(() => {});
      }
    }
  };

  const sharedUrl = (key) => resolveSharedQuizAudioUrl(key, { baseUrl, sharedFiles });
  const nameUrl = (name) => resolveQuizNameAudioUrl(name, { baseUrl, recordedSet });

  return {
    stop,
    hasNameAudio: (name) => hasRecordedQuizNameAudio(name, recordedSet),
    preloadShared(variantId) {
      preloadUrls([
        sharedUrl(sharedQuizAudioKeyForVariant(variantId)),
        sharedUrl('its'),
        sharedUrl('times-up'),
        sharedUrl(catchphraseQuizAudioKeyForVariant(variantId)),
      ]);
    },
    preloadName(name) {
      const url = nameUrl(name);
      if (url) preloadUrls([url]);
    },
    announceQuestion(variantId) {
      const url = sharedUrl(sharedQuizAudioKeyForVariant(variantId));
      if (!url) return Promise.resolve(false);
      return playSequence([url], { initialDelaySec: 0.14, gain: 0.96 });
    },
    announceReveal(name, { timedOut = false } = {}) {
      const seq = [];
      if (timedOut) {
        const upUrl = sharedUrl('times-up');
        if (upUrl) seq.push(upUrl);
      }
      const itsUrl = sharedUrl('its');
      const targetUrl = nameUrl(name);
      if (itsUrl) seq.push(itsUrl);
      if (targetUrl) seq.push(targetUrl);
      if (!seq.length) return Promise.resolve(false);
      return playSequence(seq, {
        gapSec: 0.045,
        initialDelaySec: timedOut ? 0.12 : 0.08,
        gain: 1.0,
      });
    },
    announceVictory({ variantId, accuracy = 0, isNewBest = false } = {}) {
      let key = null;
      if (accuracy >= 100) key = 'flawless-victory';
      else if (isNewBest) key = 'new-personal-best';
      else if (accuracy >= 70) key = catchphraseQuizAudioKeyForVariant(variantId);
      const url = key ? sharedUrl(key) : null;
      if (!url) return Promise.resolve(false);
      return playSequence([url], { initialDelaySec: 0.42, gain: 0.96 });
    },
  };
}
