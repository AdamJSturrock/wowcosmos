import assert from 'node:assert/strict';
import test from 'node:test';
import { LOCALES, loadAllLocales, localizePath } from '../src/i18n.js';
import {
  DIFFICULTIES,
  LORE_RIVALS,
  REGION_POOLS,
  calculateRoundScore,
  dailyNumberForDate,
  dailySeedForDate,
  decodeChallengeParams,
  encodeChallengeUrl,
  formatShareCard,
  hashSeed,
  msUntilNextUtcMidnight,
  mulberry32,
  roundToHundredth,
  selectMatchNodes,
  simulateLoreRivals,
  utcDateKey,
} from '../src/wowguesser-scoring.js';
import { playPath, playSocialImagePath, renderPlayPage } from '../scripts/play-page.js';
import { InteractiveMapCanvas } from '../src/wowguesser.js';

const productionOrigin = 'https://wowcosmos.com';
await loadAllLocales(['core']);

test('a delayed continent image or cancelled tap cannot move a guess to the wrong chart', async (t) => {
  const images = [];
  const pins = [];
  const handlers = {};
  const canvas = {
    getContext: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 240 }),
    addEventListener: (name, handler) => { handlers[name] = handler; },
  };
  globalThis.window = { devicePixelRatio: 1 };
  globalThis.Image = class { constructor() { images.push(this); } };
  t.after(() => {
    delete globalThis.Image;
    delete globalThis.window;
  });
  const map = new InteractiveMapCanvas(canvas, { onPinPlaced: (region) => pins.push(region) });
  const tap = (end) => {
    const event = { button: 0, pointerId: 1, clientX: 180, clientY: 120 };
    handlers.pointerdown(event);
    handlers[end]({ ...event, type: end });
  };
  const first = map.setRegion('kalimdor');
  const second = map.setRegion('northrend');
  tap('pointerup');
  assert.equal(pins.length, 0);
  images[1].onload();
  assert.equal(await second, true);
  images[0].onload();
  assert.equal(await first, false);
  assert.match(map.image.src, /adventure-northrend\.webp$/);
  tap('pointercancel');
  tap('lostpointercapture');
  tap('pointerup');
  assert.deepEqual(pins, ['northrend']);
});

// Representative multi-continent catalog for deterministic selection & AI tests
const SAMPLE_NODES = [
  { id: 'sw-gates', name: 'Stormwind Gates', region: 'eastern-kingdoms', zoneId: 'elwynn-forest', kind: 'capital', mapPos: [0.43, 0.76], worldPos: { x: 6665, y: 7850 } },
  { id: 'goldshire', name: 'Goldshire Inn', region: 'eastern-kingdoms', zoneId: 'elwynn-forest', kind: 'vista', mapPos: [0.45, 0.77], worldPos: { x: 6975, y: 7950 } },
  { id: 'ironforge', name: 'Ironforge Gates', region: 'eastern-kingdoms', zoneId: 'dun-morogh', kind: 'capital', mapPos: [0.48, 0.62], worldPos: { x: 7440, y: 6400 } },
  { id: 'orgrimmar', name: 'Orgrimmar', region: 'kalimdor', zoneId: 'durotar', kind: 'capital', mapPos: [0.58, 0.42], worldPos: { x: 9280, y: 4480 } },
  { id: 'thunder-bluff', name: 'Thunder Bluff', region: 'kalimdor', zoneId: 'mulgore', kind: 'capital', mapPos: [0.46, 0.55], worldPos: { x: 7360, y: 5870 } },
  { id: 'barrens-crossroads', name: 'The Crossroads', region: 'kalimdor', zoneId: 'northern-barrens', kind: 'vista', mapPos: [0.52, 0.50], worldPos: { x: 8320, y: 5330 } },
  { id: 'dark-portal', name: 'Stair of Destiny', region: 'outland', zoneId: 'hellfire-peninsula', kind: 'landmark', mapPos: [0.68, 0.52], worldPos: { x: 7140, y: 3640 } },
  { id: 'karabor', name: 'Temple of Karabor', region: 'draenor', zoneId: 'shadowmoon-valley-draenor', kind: 'landmark', mapPos: [0.64, 0.68], worldPos: { x: 7040, y: 4990 } },
  { id: 'icc', name: 'Icecrown Citadel', region: 'northrend', zoneId: 'icecrown', kind: 'landmark', mapPos: [0.40, 0.34], worldPos: { x: 4600, y: 2600 } },
  { id: 'dalaran-nr', name: 'Dalaran Northrend', region: 'northrend', zoneId: 'crystalsong-forest', kind: 'capital', mapPos: [0.48, 0.42], worldPos: { x: 5520, y: 3220 } },
  { id: 'jade-temple', name: 'Jade Serpent Temple', region: 'pandaria', zoneId: 'the-jade-forest', kind: 'landmark', mapPos: [0.70, 0.52], worldPos: { x: 6650, y: 3290 } },
  { id: 'suramar', name: 'Suramar City', region: 'broken-isles', zoneId: 'suramar', kind: 'capital', mapPos: [0.49, 0.46], worldPos: { x: 4165, y: 2605 } },
  { id: 'boralus', name: 'Boralus Harbor', region: 'kul-tiras', zoneId: 'tiragarde-sound', kind: 'capital', mapPos: [0.58, 0.54], worldPos: { x: 4350, y: 2700 } },
  { id: 'dazaralor', name: 'The Great Seal', region: 'zandalar', zoneId: 'zuldazar', kind: 'capital', mapPos: [0.58, 0.63], worldPos: { x: 4350, y: 3150 } },
  { id: 'valdrakken', name: 'Valdrakken', region: 'dragon-isles', zoneId: 'thaldraszus', kind: 'capital', mapPos: [0.56, 0.49], worldPos: { x: 5880, y: 3430 } },
  { id: 'dornogal', name: 'Dornogal', region: 'khaz-algar', zoneId: 'isle-of-dorn', kind: 'capital', mapPos: [0.67, 0.19], worldPos: { x: 5695, y: 1075 } },
  { id: 'silvermoon', name: 'Sunfury Spire', region: 'quelthalas', zoneId: 'eversong-woods', kind: 'capital', mapPos: [0.28, 0.35], worldPos: { x: 1904, y: 1587 } },
];

test('DIFFICULTIES, REGION_POOLS, and LORE_RIVALS define exact game presets', () => {
  assert.deepEqual(
    {
      timerSec: DIFFICULTIES.normal.timerSec,
      showLabels: DIFFICULTIES.normal.showLabels,
      showTerrain: DIFFICULTIES.normal.showTerrain,
      allowZoom: DIFFICULTIES.normal.allowZoom,
      multiplier: DIFFICULTIES.normal.multiplier,
    },
    { timerSec: 45, showLabels: true, showTerrain: true, allowZoom: true, multiplier: 1.0 },
  );
  assert.deepEqual(
    {
      timerSec: DIFFICULTIES.heroic.timerSec,
      showLabels: DIFFICULTIES.heroic.showLabels,
      showTerrain: DIFFICULTIES.heroic.showTerrain,
      allowZoom: DIFFICULTIES.heroic.allowZoom,
      multiplier: DIFFICULTIES.heroic.multiplier,
    },
    { timerSec: 30, showLabels: false, showTerrain: true, allowZoom: true, multiplier: 1.0 },
  );
  assert.deepEqual(
    {
      timerSec: DIFFICULTIES.mythic.timerSec,
      showLabels: DIFFICULTIES.mythic.showLabels,
      showTerrain: DIFFICULTIES.mythic.showTerrain,
      allowZoom: DIFFICULTIES.mythic.allowZoom,
      multiplier: DIFFICULTIES.mythic.multiplier,
    },
    { timerSec: 20, showLabels: false, showTerrain: false, allowZoom: false, multiplier: 1.0 },
  );

  for (const key of ['all', 'classic', 'outland-draenor', 'northrend', 'pandaria', 'broken-isles', 'bfa', 'modern', 'capitals']) {
    assert.ok(REGION_POOLS[key], `REGION_POOLS includes ${key}`);
    assert.equal(REGION_POOLS[key].id, key);
  }

  assert.equal(LORE_RIVALS.length, 4);
  assert.deepEqual(
    LORE_RIVALS.map(r => r.id),
    ['brann', 'chromie', 'harrison', 'khadgar'],
  );
  for (const rival of LORE_RIVALS) {
    assert.ok(rival.name && rival.title && rival.monogram && rival.accent);
    assert.ok(Array.isArray(rival.specialtyRegions) && rival.specialtyRegions.length > 0);
  }
});

test('mulberry32, hashSeed, dailySeedForDate, and dailyNumberForDate are deterministic', () => {
  const rngA = mulberry32(123456789);
  const rngB = mulberry32(123456789);
  const seqA = Array.from({ length: 12 }, () => rngA());
  const seqB = Array.from({ length: 12 }, () => rngB());
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every(v => v >= 0 && v < 1));

  assert.equal(hashSeed('azeroth-seed'), hashSeed('azeroth-seed'));
  assert.notEqual(hashSeed('azeroth-seed-1'), hashSeed('azeroth-seed-2'));

  const d1 = new Date('2026-06-15T01:00:00Z');
  const d1Late = new Date('2026-06-15T23:59:59Z');
  const d2 = new Date('2026-06-16T00:00:01Z');

  assert.equal(utcDateKey(d1), '2026-06-15');
  assert.equal(dailySeedForDate(d1), dailySeedForDate(d1Late), 'same UTC day yields identical daily seed');
  assert.notEqual(dailySeedForDate(d1), dailySeedForDate(d2), 'consecutive UTC days yield different seeds');
  assert.equal(dailyNumberForDate(d2) - dailyNumberForDate(d1), 1, 'daily number increments by 1 per UTC day');
  assert.equal(msUntilNextUtcMidnight(new Date('2026-06-15T23:59:00Z')), 60000);
});

test('selectMatchNodes is deterministic, filters by pool, and maximizes zone variety', () => {
  const matchA = selectMatchNodes(SAMPLE_NODES, { seed: 424242, count: 5, pool: 'all' });
  const matchB = selectMatchNodes(SAMPLE_NODES, { seed: 424242, count: 5, pool: 'all' });
  assert.equal(matchA.length, 5);
  assert.deepEqual(matchA.map(n => n.id), matchB.map(n => n.id), 'same seed produces identical 5 rounds');

  // Verify maximized zone & continent variety on multi-continent pool
  const zones = new Set(matchA.map(n => n.zoneId));
  const regions = new Set(matchA.map(n => n.region));
  assert.equal(zones.size, 5, 'all 5 rounds come from distinct zones');
  assert.equal(regions.size, 5, 'all 5 rounds come from distinct continents when available');

  // Verify region pool filtering
  const classicMatch = selectMatchNodes(SAMPLE_NODES, { seed: 99, count: 5, pool: 'classic' });
  assert.equal(classicMatch.length, 5);
  assert.ok(
    classicMatch.every(n => n.region === 'eastern-kingdoms' || n.region === 'kalimdor'),
    'classic pool restricts rounds to Eastern Kingdoms & Kalimdor',
  );
  // Even with two Elwynn Forest nodes in SAMPLE_NODES, 5 unique zones exist in classic pool
  const classicZones = new Set(classicMatch.map(n => n.zoneId));
  assert.equal(classicZones.size, 5, 'maximizes zone diversity within classic pool');

  const modernMatch = selectMatchNodes(SAMPLE_NODES, { seed: 7, count: 3, pool: 'modern' });
  assert.ok(modernMatch.every(n => ['dragon-isles', 'khaz-algar', 'quelthalas'].includes(n.region)));

  const capitalMatch = selectMatchNodes(SAMPLE_NODES, { seed: 123, count: 5, pool: 'capitals' });
  assert.ok(capitalMatch.every(n => n.kind === 'capital' || n.kind === 'landmark'));
});

test('calculateRoundScore enforces bullseye, exponential decay, same-zone floor, and 0.01 precision', () => {
  // Wrong continent or null guess => 0
  const wrongContinent = calculateRoundScore({
    guessWorldPos: { x: 1000, y: 1000 },
    trueWorldPos: { x: 1000, y: 1000 },
    sameRegion: false,
    sameZone: false,
    basePoints: 150,
  });
  assert.deepEqual(wrongContinent, {
    score: 0,
    maxScore: 150,
    distanceYards: null,
    bullseye: false,
    tier: 'miss',
  });

  const nullGuess = calculateRoundScore({
    guessWorldPos: null,
    trueWorldPos: { x: 1000, y: 1000 },
    sameRegion: true,
    sameZone: false,
    basePoints: 150,
  });
  assert.equal(nullGuess.score, 0);
  assert.equal(nullGuess.distanceYards, null);
  assert.equal(nullGuess.tier, 'miss');

  // Within <= 25 yards => full basePoints bullseye
  const exactHit = calculateRoundScore({
    guessWorldPos: { x: 1000, y: 1000 },
    trueWorldPos: { x: 1000, y: 1000 },
    sameRegion: true,
    sameZone: true,
    basePoints: 150,
  });
  assert.equal(exactHit.score, 150);
  assert.equal(exactHit.bullseye, true);
  assert.equal(exactHit.tier, 'bullseye');

  const edgeBullseye = calculateRoundScore({
    guessWorldPos: { x: 1015, y: 1020 }, // hypot(15, 20) = 25 yards exactly
    trueWorldPos: { x: 1000, y: 1000 },
    sameRegion: true,
    sameZone: true,
    basePoints: 190,
  });
  assert.equal(edgeBullseye.score, 190);
  assert.equal(edgeBullseye.distanceYards, 25);
  assert.equal(edgeBullseye.bullseye, true);

  // Monotonic decay beyond 25 yards + exact formula verification
  const distances = [30, 100, 400, 1200, 3000, 6000];
  let prev = 150;
  for (const dist of distances) {
    const res = calculateRoundScore({
      guessWorldPos: { x: 1000 + dist, y: 1000 },
      trueWorldPos: { x: 1000, y: 1000 },
      sameRegion: true,
      sameZone: false,
      basePoints: 150,
      continentSpanYards: 12000,
    });
    const expected = roundToHundredth(150 * Math.exp(-(dist - 25) / (0.14 * 12000)));
    assert.equal(res.score, expected, `exact exponential score at ${dist} yards`);
    assert.ok(res.score < prev, `score decays monotonically at ${dist} yards`);
    assert.equal(res.bullseye, false);
    assert.equal(Number(res.score.toFixed(2)), res.score, 'exact 0.01 precision');
    prev = res.score;
  }

  // Same-zone 15% floor when distance < 0.45 * continentSpanYards
  const sameZoneFar = calculateRoundScore({
    guessWorldPos: { x: 1000 + 4800, y: 1000 }, // 4800 < 0.45 * 12000 (5400)
    trueWorldPos: { x: 1000, y: 1000 },
    sameRegion: true,
    sameZone: true,
    basePoints: 150,
    continentSpanYards: 12000,
  });
  assert.equal(sameZoneFar.score, 22.5, 'enforces 15% same-zone floor (22.50 / 150.00)');

  // Beyond 0.45 * span, floor does NOT apply
  const beyondFloorLimit = calculateRoundScore({
    guessWorldPos: { x: 1000 + 6000, y: 1000 }, // 6000 >= 5400
    trueWorldPos: { x: 1000, y: 1000 },
    sameRegion: true,
    sameZone: true,
    basePoints: 150,
    continentSpanYards: 12000,
  });
  assert.ok(beyondFloorLimit.score < 22.5, 'does not apply same-zone floor beyond 0.45 * span');
});

test('simulateLoreRivals produces deterministic plausible guesses for all 4 rivals', () => {
  const node = SAMPLE_NODES.find(n => n.id === 'icc'); // Northrend (Brann specialty)
  const runA = simulateLoreRivals(node, { seed: 7777, difficulty: 'heroic', roundIndex: 2, continentSpanYards: 11500 });
  const runB = simulateLoreRivals(node, { seed: 7777, difficulty: 'heroic', roundIndex: 2, continentSpanYards: 11500 });

  assert.equal(runA.length, 4);
  assert.deepEqual(runA, runB, 'Lore Rival simulation is 100% deterministic');

  const brann = runA.find(r => r.rivalId === 'brann');
  assert.equal(brann.isSpecialty, true, 'Brann recognizes Northrend as a specialty region');

  for (const r of runA) {
    assert.ok(r.score >= 0 && r.score <= r.maxScore);
    assert.equal(Number(r.score.toFixed(2)), r.score, `${r.rivalId} score has 0.01 precision`);
    assert.ok(typeof r.quip === 'string' && r.quip.length > 0);
  }
});

test('encodeChallengeUrl and decodeChallengeParams round-trip serverless friend challenges', () => {
  const url = encodeChallengeUrl(productionOrigin, {
    seed: 987654321,
    difficulty: 'mythic',
    pool: 'northrend',
    rivalScore: 712.45,
    rivalMax: 750,
    rivalName: 'Brann',
  });
  assert.ok(url.startsWith('https://wowcosmos.com/wowguesser/?challenge='));

  const fromFull = decodeChallengeParams(url);
  assert.deepEqual(fromFull, {
    seed: 987654321,
    difficulty: 'mythic',
    pool: 'northrend',
    rivalScore: 712.45,
    rivalMax: 750,
    rivalName: 'Brann',
  });

  const search = new URL(url).search;
  assert.deepEqual(decodeChallengeParams(search), fromFull);
  assert.deepEqual(decodeChallengeParams(new URLSearchParams(search)), fromFull);

  assert.equal(decodeChallengeParams(''), null);
  assert.equal(decodeChallengeParams('?challenge=not-valid-base64!!!'), null);
  assert.equal(decodeChallengeParams('?foo=bar'), null);
});

test('friend links retain the chosen rounds or the endless mode', () => {
  const rounds = ['ek-stormwind', 'northrend-dalaran', 'kalimdor-orgrimmar'];
  const daily = decodeChallengeParams(encodeChallengeUrl(productionOrigin, { seed: 77, mode: 'daily', nodeIds: rounds }));
  assert.equal(daily.mode, 'daily');
  assert.deepEqual(daily.nodeIds, rounds);
  const streak = decodeChallengeParams(encodeChallengeUrl(productionOrigin, { seed: 78, mode: 'streak', pool: 'northrend' }));
  assert.equal(streak.mode, 'streak');
  assert.equal(streak.pool, 'northrend');
  assert.equal(streak.nodeIds, undefined);
});

test('formatShareCard renders clean copy-ready results with challenge link', () => {
  const card = formatShareCard({
    mode: 'daily',
    dailyNum: 42,
    difficulty: 'heroic',
    poolLabel: 'All of Azeroth',
    rounds: [
      { score: 150, maxScore: 150, distanceYards: 12, bullseye: true },
      { score: 132.45, maxScore: 150, distanceYards: 340, bullseye: false },
      { score: 0, maxScore: 150, distanceYards: null, bullseye: false },
    ],
    totalScore: 282.45,
    maxTotal: 450,
    challengeUrl: 'https://wowcosmos.com/wowguesser/?challenge=abc',
  });
  assert.match(card, /Daily Azeroth #42/);
  assert.match(card, /Heroic · All of Azeroth/);
  assert.match(card, /282\.45 \/ 450\.00/);
  assert.match(card, /BULLSEYE/);
  assert.match(card, /Wrong Continent/);
  assert.match(card, /https:\/\/wowcosmos\.com\/wowguesser\/\?challenge=abc/);

  const fallbackCard = formatShareCard({
    mode: 'classic',
    rounds: [{ score: 100, maxScore: 150, distanceYards: 220, bullseye: false }],
    totalScore: 100,
    maxTotal: 150,
  });
  assert.match(fallbackCard, /https:\/\/wowcosmos\.com\/wowguesser\//);
});

test('renderPlayPage generates valid localized HTML with semantic structure and required assets', () => {
  const enHtml = renderPlayPage(productionOrigin, 'en');

  assert.equal(playPath, '/wowguesser/');
  assert.equal(playSocialImagePath, '/social/wowguesser.png');
  assert.match(enHtml, /^<!doctype html>/i);
  assert.match(enHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/wowguesser\/">/);
  assert.match(enHtml, new RegExp(`<meta property="og:image" content="https://wowcosmos\\.com${playSocialImagePath}">`));
  const heroLogoImg = enHtml.match(/<img[^>]*class="play-hero-logo"[^>]*>/)?.[0] || '';
  assert.ok(heroLogoImg.includes('src="/src/wowguesser-logo.webp"'), 'hero logo uses official wowguesser-logo.webp');
  assert.ok(heroLogoImg.includes('fetchpriority="high"'), 'hero logo sets fetchpriority="high"');
  assert.ok(!heroLogoImg.includes('loading="lazy"'), 'hero logo is not lazy-loaded');
  assert.match(enHtml, /<h1 id="play-hero-heading" class="play-sr-only" tabindex="-1">WoWGuesser<\/h1>/);
  assert.equal((enHtml.match(/data-start-game/g) || []).length, 2, 'renders hero and launch bar start CTAs');
  assert.equal((enHtml.match(/data-start-cta-label/g) || []).length, 2, 'renders synced labels on both start CTAs');
  assert.match(enHtml, /<link rel="stylesheet" href="\/src\/site-nav\.css">/);
  assert.match(enHtml, /<link rel="stylesheet" href="\/src\/wowguesser\.css">/);
  assert.match(enHtml, /<script type="module" src="\/src\/wowguesser\.js"><\/script>/);
  assert.match(enHtml, /<main[\s\S]*?<\/main>/);

  const h1Matches = enHtml.match(/<h1\b/g) || [];
  assert.equal(h1Matches.length, 1, 'page has exactly one <h1>');

  // Key interactive landmarks and controls
  assert.match(enHtml, /data-play-shell/);
  assert.match(enHtml, /data-challenge-banner/);
  assert.match(enHtml, /data-mode-select="daily"/);
  assert.match(enHtml, /data-difficulty-select="mythic"/);
  assert.match(enHtml, /data-guess-map-panel/);
  assert.match(enHtml, /data-mobile-map-open/);
  assert.match(enHtml, /data-reveal-sv-link/);
  assert.match(enHtml, /data-copy-challenge/);
  assert.match(enHtml, /data-quit-dialog/);
  assert.match(enHtml, /popover="manual"/);
  assert.match(enHtml, /"@type":\["WebApplication","VideoGame"\]/);
  assert.doesNotMatch(enHtml, /—/, 'avoids em-dash in rendered HTML');

  // Check all supported locales
  for (const locale of LOCALES) {
    const html = renderPlayPage(productionOrigin, locale);
    const expectedCanonical = new URL(localizePath(playPath, locale), productionOrigin).href;
    assert.match(html, new RegExp(`<html lang="${locale}">`));
    assert.ok(html.includes(`<link rel="canonical" href="${expectedCanonical}">`));
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${locale} has single <h1>`);
    assert.match(html, /<main\b/, `${locale} has <main>`);
    assert.doesNotMatch(html, /—/, `${locale} avoids em-dash`);
  }
});

test('selectMatchNodes and wowguesser.js integrate cleanly with the Street View catalog across all pools', async () => {
  await import('../src/wowguesser.js');
  const { FALLBACK_STREETVIEW_CATALOG } = await import('../src/streetview-data.js');
  assert.ok(Array.isArray(FALLBACK_STREETVIEW_CATALOG) && FALLBACK_STREETVIEW_CATALOG.length >= 20);

  for (const poolId of Object.keys(REGION_POOLS)) {
    const pick = selectMatchNodes(FALLBACK_STREETVIEW_CATALOG, { seed: 20260615, count: 5, pool: poolId });
    assert.equal(pick.length, 5, `pool "${poolId}" selects 5 rounds from real catalog`);
    const ids = new Set(pick.map(n => n.id));
    assert.equal(ids.size, 5, `pool "${poolId}" produces 5 unique nodes`);
  }
});



test('the lobby offers first-game instructions before the expedition mode selector', () => {
  const page = renderPlayPage(productionOrigin);
  assert.match(page, /<details class="play-first-expedition">[\s\S]*?How to play[\s\S]*?Drag the panorama[\s\S]*?place your pin[\s\S]*?Lock in your guess/);
  assert.ok(page.indexOf('class="play-first-expedition"') < page.indexOf('Select Expedition Mode'));
  assert.match(renderPlayPage(productionOrigin, 'fr'), /Comment jouer/);
});
