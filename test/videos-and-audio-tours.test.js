import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { booksById } from '../scripts/library-catalog.js';
import { applyPronunciationLexicon } from '../scripts/pronunciation-lexicon.js';
import { renderVideosPage } from '../scripts/videos-page.js';
import { audioTours, audioTourVoice, audioTourVoices, voiceForTour } from '../src/audio-tours-data.js';
import {
  captionSegments, createAudioTours, cueTriggerRatio, orderedAudioTours,
  recommendNextTours, resolveStopRouteCue,
} from '../src/audio-tours.js';
import { bookLibraryUrlForArt, presentationForTour, resolveStageCue, tourFallbackArt, tourPresentation } from '../src/audio-tour-stage.js';
import { isCelestialDestination } from '../src/celestial-catalog.js';
import {
  buildJourneyCurve, buildLegPath, characterJourneyData, characterJourneyOverlay,
  resolveStopWorldPoint, sliceJourneyCurve,
} from '../src/character-journey.js';
import { distantWorldCatalog } from '../src/distant-world-catalog.js';
import { catalogForExpansion, editions } from '../src/editions.js';
import { availableAtExpansion, expansionAt, expansionById } from '../src/expansion-timeline.js';
import {
  creatorById, loreVideos, podcastCallout, videoCollections, videoCreators, videoTopics,
  videosForPlace, youtubeEmbedUrl, youtubeThumbUrl,
} from '../src/lore-videos.js';
import { socialDestination } from '../src/social-catalog.js';
import { everdrifter } from '../src/worlds-everdrifter.js';
import worker from '../server/worker.js';

test('lore video catalog covers all required creators, verified IDs, and valid library links', () => {
  assert.equal(new Set(loreVideos.map(v => v.id)).size, loreVideos.length);
  const collectionIds = new Set(videoCollections.map(c => c.id));
  const topicIds = new Set(videoTopics.map(([id]) => id));

  for (const creator of videoCreators) {
    assert.ok(loreVideos.some(v => v.creator === creator.id), `creator ${creator.id} has videos`);
  }

  for (const video of loreVideos) {
    assert.match(video.id, /^[A-Za-z0-9_-]{11}$/, video.title);
    assert.ok(creatorById.has(video.creator), video.id);
    assert.ok(collectionIds.has(video.collection), video.id);
    assert.ok(video.topics.length > 0 && video.topics.every(t => topicIds.has(t)), video.id);
    assert.ok(video.title && video.summary, video.id);
    assert.match(youtubeEmbedUrl(video.id), /^https:\/\/www\.youtube\.com\/embed\//);
    assert.match(youtubeThumbUrl(video.id), /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]{11}\/hqdefault\.jpg$/);
    for (const bookId of (video.books || [])) {
      assert.ok(booksById.has(bookId), `${video.id} references unknown library book ${bookId}`);
    }
  }

  const karazhanHistory = loreVideos.find(v => v.id === '2gzICQiAVmY');
  assert.ok(karazhanHistory);
  assert.equal(karazhanHistory.creator, 'karazhan-library');
  assert.ok(podcastCallout.title.includes('Morally Grey'));
});

test('videos page renders click-to-load facades, consistent site navigation, and podcast callout', () => {
  const html = renderVideosPage('https://atlas.example');
  assert.match(html, /<link rel="canonical" href="https:\/\/atlas\.example\/videos\/">/);
  assert.match(html, /href="\/videos\/" aria-current="page">Videos<\/a>/);
  assert.match(html, /href="\/store\/">Store<\/a>/);
  const navBlock = html.match(/<ul id="site-nav-menu"[\s\S]*?<\/ul>/)?.[0] || '';
  assert.doesNotMatch(navBlock, /\/merchandise\//);
  assert.doesNotMatch(navBlock, /\/store\/digital\//);
  assert.equal([...html.matchAll(/class="video-card"/g)].length, loreVideos.length);
  assert.doesNotMatch(html, /<iframe\b/);
  assert.match(html, /i\.ytimg\.com\/vi\/2gzICQiAVmY\/hqdefault\.jpg/);
  assert.match(html, /Morally Grey: A Podcast on the Lore of Warcraft/);
  assert.match(html, /\/library\/the-demon-soul\//);

  assert.ok(videosForPlace('stormwind-city').length > 0);
  assert.ok(videosForPlace('tirisfal-glades').length > 0);
  assert.ok(videosForPlace('icecrown').length > 0);
});

test('all audio tours resolve canonical routes, voice casting, pronunciation lexicon, and generated MP3 files on disk', () => {
  assert.ok(audioTours.length >= 8);
  assert.ok(audioTourVoice.id && audioTourVoice.name);
  assert.equal(audioTourVoice.modelId, 'eleven_v4');
  assert.equal(voiceForTour(audioTours.find(t => t.id === 'bronzebeard-legacy')).id, audioTourVoices.arkadius.id);
  assert.equal(voiceForTour(audioTours.find(t => t.id === 'raid-karazhan')).id, audioTourVoices.beatrice.id);
  assert.equal(voiceForTour(audioTours.find(t => t.id === 'raid-ulduar')).id, audioTourVoices.elariel.id);
  assert.equal(audioTourVoices.beatrice.modelId, 'eleven_v4');
  assert.equal(audioTourVoices.elariel.modelId, 'eleven_v4');

  // Pronunciation lexicon preserves canon spellings in captions while mapping Warcraft proper nouns for TTS
  assert.match(applyPronunciationLexicon('Prince Arthas rode through Tirisfal to Stratholme and Quel’Thalas.'), /Teer-iss-fall/);
  assert.match(applyPronunciationLexicon('Kel’Thuzad and Sylvanas faced Sargeras in Ahn’Qiraj.'), /Kel-thoo-zahd/);

  const seenAudio = new Set();

  for (const tour of audioTours) {
    assert.ok(tour.stops.length >= 4 && tour.stops.length <= 12, tour.id);
    assert.ok(
      tour.category === 'character-saga' || tour.category === 'world-chronicle' || tour.category === 'expansion-story' || tour.category === 'raid-chronicle',
      tour.id,
    );
    assert.ok(tour.theme, `${tour.id} has a custom theme`);
    const themeMp3 = statSync(new URL('..' + tour.theme, import.meta.url));
    assert.ok(themeMp3.size > 50_000, `${tour.theme} should be a non-empty theme MP3`);
    for (const stop of tour.stops) {
      assert.ok(!seenAudio.has(stop.audio), stop.audio);
      seenAudio.add(stop.audio);
      const destination = socialDestination(stop.route);
      assert.equal(destination.hash, stop.route, stop.id);
      assert.equal(destination.placeId, stop.placeId, stop.id);
      const mp3 = statSync(new URL('..' + stop.audio, import.meta.url));
      assert.ok(mp3.size > 40_000, `${stop.audio} should be a non-empty MP3`);
      const segments = captionSegments(stop.narration, `${tour.id}/${stop.id}`);
      assert.ok(segments.length >= 2, stop.id);
      assert.equal(segments[0].start, 0);
      assert.equal(segments.at(-1).end, 1);
    }
  }
});

test('worker supports byte-range audio requests for generated audio tours', async () => {
  const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const assets = {
    fetch() {
      return new Response(bytes, { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
    },
  };
  const response = await worker.fetch(
    new Request('https://wowcosmos.com/src/audio-tours/fall-of-lordaeron-tirisfal-crownlands.mp3', {
      headers: { Range: 'bytes=0-3' },
    }),
    { ASSETS: assets },
  );
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Range'), 'bytes 0-3/10');
  assert.equal((await response.arrayBuffer()).byteLength, 4);

  const themeResponse = await worker.fetch(
    new Request('https://wowcosmos.com/src/audio-tours/themes/arthas-menethil-theme.mp3', {
      headers: { Range: 'bytes=0-3' },
    }),
    { ASSETS: assets },
  );
  assert.equal(themeResponse.status, 206);
  assert.equal(themeResponse.headers.get('Content-Range'), 'bytes 0-3/10');
});

test('character saga journey paths resolve accurate landmarks, curves, and animated SVG overlays', () => {
  const catalog = editions.retail;
  const sagas = audioTours.filter(t => t.category === 'character-saga');
  assert.equal(sagas.length, 12);

  for (const tour of sagas) {
    for (const stop of tour.stops) {
      const loc = resolveStopWorldPoint(catalog, tour.id, stop);
      assert.ok(loc && Array.isArray(loc.point) && loc.point.length === 2, `${tour.id}/${stop.id}`);
      assert.ok(Number.isFinite(loc.point[0]) && Number.isFinite(loc.point[1]), `${tour.id}/${stop.id}`);
    }
    const journey = characterJourneyData(catalog, tour, 2, 'azeroth');
    assert.ok(journey.nodes.length >= 3, tour.id);
    assert.equal(journey.legs.length, journey.nodes.length - 1, tour.id);
  }

  // Arthas's Northrend landfall pin lands on The Forgotten Shore in southeastern Dragonblight.
  const arthas = sagas.find(t => t.id === 'arthas-menethil');
  const stratholme = resolveStopWorldPoint(catalog, arthas.id, arthas.stops[2]);
  const landfall = resolveStopWorldPoint(catalog, arthas.id, arthas.stops[3]);
  const frostmourne = resolveStopWorldPoint(catalog, arthas.id, arthas.stops[4]);
  assert.equal(landfall.landmark, 'The Forgotten Shore');
  assert.equal(landfall.regionId, 'northrend');
  assert.ok(landfall.point[1] > frostmourne.point[1], 'The Forgotten Shore is south of Frostmourne Cavern');

  const seaVoyage = buildLegPath(catalog, arthas.id, arthas.stops[2], arthas.stops[3], stratholme.point, landfall.point);
  assert.ok(seaVoyage.length >= 40, 'authored harbor & North Sea voyage should sample a smooth multi-waypoint spline');

  const curve = buildJourneyCurve(landfall.point, frostmourne.point);
  assert.ok(curve.length >= 12);
  const mid = sliceJourneyCurve(curve, 0.5);
  assert.ok(mid.points.length >= 2 && mid.tip);

  const project = (x, y) => [x, y, 1];
  const svgArrived = characterJourneyOverlay(
    { catalog, region: null, audioTour: { tour: arthas, stopIndex: 3, journeyProgress: 1 } },
    project,
    1200,
    800,
  );
  assert.match(svgArrived, /character-journey-layer/);
  assert.match(svgArrived, /journey-leg is-traveled/);
  assert.match(svgArrived, /journey-leg is-active/);
  assert.doesNotMatch(svgArrived, /is-upcoming/, 'future legs and stops must not be visible');
  assert.match(svgArrived, /journey-x-body/);
  assert.match(svgArrived, /journey-ring-outer/);

  const svgTraveling = characterJourneyOverlay(
    { catalog, region: null, audioTour: { tour: arthas, stopIndex: 3, fromStopIndex: 2, journeyProgress: 0.45 } },
    project,
    1200,
    800,
  );
  assert.match(svgTraveling, /journey-traveler-head/);
  assert.match(svgTraveling, /is-drawing/);
  assert.doesNotMatch(svgTraveling, /journey-x-body/, 'destination X waits until the animated trail arrives');

  // Moving backward (e.g. clicking Previous stop from stop 3 back to stop 2) keeps earlier legs solid
  // and smoothly retracts leg 2->3 instead of re-drawing leg 1->2 in the wrong direction.
  const svgRewinding = characterJourneyOverlay(
    { catalog, region: null, audioTour: { tour: arthas, stopIndex: 2, fromStopIndex: 3, journeyProgress: 0.45 } },
    project,
    1200,
    800,
  );
  assert.match(svgRewinding, /journey-traveler-head/);
  assert.match(svgRewinding, /journey-leg is-traveled/);
  assert.match(svgRewinding, /journey-leg is-active is-drawing/);

  // Every Azeroth character saga leg has zero backward spline hooks (true centripetal Catmull-Rom).
  for (const tour of sagas) {
    for (let i = 0; i < tour.stops.length - 1; i++) {
      const a = resolveStopWorldPoint(catalog, tour.id, tour.stops[i]);
      const b = resolveStopWorldPoint(catalog, tour.id, tour.stops[i + 1]);
      if (a?.world !== 'azeroth' || b?.world !== 'azeroth') continue;
      const pts = buildLegPath(catalog, tour.id, tour.stops[i], tour.stops[i + 1], a.point, b.point);
      for (let k = 1; k < pts.length - 1; k++) {
        const ax = pts[k][0] - pts[k - 1][0], ay = pts[k][1] - pts[k - 1][1];
        const bx = pts[k + 1][0] - pts[k][0], by = pts[k + 1][1] - pts[k][1];
        const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
        if (la > 0.1 && lb > 0.1) {
          const cos = (ax * bx + ay * by) / (la * lb);
          assert.ok(cos >= 0, `${tour.id} ${tour.stops[i].id}->${tour.stops[i + 1].id} must not hook backward (cos=${cos.toFixed(2)})`);
        }
      }
    }
  }
});

test('audio tour stage resolves talk-track cues and fallback artwork for all 18 tours', () => {
  for (const tour of audioTours) {
    assert.ok(tourFallbackArt[tour.id]?.src, `fallback art exists for ${tour.id}`);
    const cue = resolveStageCue({ tour, stop: tour.stops[0], sentence: tour.stops[0].narration, ratio: 0.4 });
    assert.ok(cue?.src, tour.id);
  }
  const arthas = audioTours.find(t => t.id === 'arthas-menethil');
  const opening = resolveStageCue({
    tour: arthas,
    stop: arthas.stops[2],
    sentence: 'At the gates of Stratholme...',
    ratio: 0.1,
    placeMediaFrame: { image: '/src/lore-eastern-plaguelands.webp', name: 'Eastern Plaguelands' },
  });
  assert.equal(opening.src, '/src/lore-eastern-plaguelands.webp');

  const frostmourneCue = resolveStageCue({
    tour: arthas,
    stop: arthas.stops[4],
    sentence: 'He closed his gauntleted hand around Frostmourne and claimed the Lich King’s curse.',
    ratio: 0.5,
  });
  assert.equal(frostmourneCue.src, '/src/home-tour-arthas.webp');
  assert.equal(frostmourneCue.kind, 'concept');

  const princeCue = resolveStageCue({
    tour: arthas,
    stop: arthas.stops[0],
    stopIndex: 0,
    sentence: 'Along its quiet lanes rode young Prince Arthas Menethil.',
    ratio: 0.5,
  });
  assert.equal(princeCue.src, '/src/audio-tours/art/arthas-prince.webp');
  assert.equal(princeCue.kind, 'character');

  // Pre-fall chapters must never show Lich King armor or Icecrown Citadel when chapter zone art exists.
  const plaguelandsCue = resolveStageCue({
    tour: arthas,
    stop: arthas.stops[1],
    stopIndex: 1,
    sentence: 'The grain shipments hid a terrible plague across the farms.',
    ratio: 0.5,
    placeMediaFrame: { image: '/src/lore-eastern-plaguelands.webp', name: 'Western Plaguelands' },
  });
  assert.equal(plaguelandsCue.src, '/src/lore-eastern-plaguelands.webp');

  const lichKingCue = resolveStageCue({
    tour: arthas,
    stop: arthas.stops[8],
    stopIndex: 8,
    sentence: 'Arthas climbed the frozen stairs to claim the crown.',
    ratio: 0.5,
  });
  assert.equal(lichKingCue.src, '/src/audio-tours/art/arthas-lich-king.webp');

  // Wrath nerubians must not show The War Within's Azj-Kahet, and Hallowfall's Faerin Lothar must not show Anduin Lothar.
  const wrath = audioTours.find(t => t.id === 'expansion-wrath');
  const wrathNerubian = resolveStageCue({
    tour: wrath,
    stop: wrath.stops[0],
    stopIndex: 0,
    sentence: 'Beneath the tundra stirred ancient nerubian tunnels.',
    ratio: 0.5,
    placeMediaFrame: { image: '/src/audio-tours/art/coldarra.webp', name: 'Howling Fjord' },
  });
  assert.notEqual(wrathNerubian.src, '/src/audio-tours/art/azj-kahet.webp');

  const tww = audioTours.find(t => t.id === 'expansion-the-war-within');
  const faerinCue = resolveStageCue({
    tour: tww,
    stop: tww.stops[2],
    stopIndex: 2,
    sentence: 'Faerin Lothar raised her shield beneath the shifting star.',
    ratio: 0.5,
  });
  assert.equal(faerinCue.src, '/src/audio-tours/art/faerin-lothar.webp');

  const illidan = audioTours.find(t => t.id === 'illidan-stormrage');
  const ancientIllidan = resolveStageCue({
    tour: illidan,
    stop: illidan.stops[0],
    stopIndex: 0,
    sentence: 'Illidan watched the nobles from the shadows of Zin-Azshari.',
    ratio: 0.5,
    placeMediaFrame: { image: '/src/audio-tours/art/well-of-eternity.webp', name: 'The Maelstrom' },
  });
  assert.equal(ancientIllidan.src, '/src/audio-tours/art/well-of-eternity.webp');
  assert.equal(bookLibraryUrlForArt('/covers/thrall-twilight-of-the-aspects-512.webp', 'fr'), '/fr/library/thrall-twilight-of-the-aspects/');
  assert.equal(bookLibraryUrlForArt('/src/home-tour-arthas.webp'), null);

  // End-of-tour recommendations advance in canonical forward order (preserving 'continue' badge when next tour is in-progress).
  const recs = recommendNextTours('arthas-menethil', audioTours, tour => (
    tour.id === 'bronzebeard-legacy'
      ? { heard: 3, total: tour.stops.length, complete: false }
      : { heard: 0, total: tour.stops.length, complete: false }
  ));
  assert.equal(recs.length, 2);
  assert.equal(recs[0].kind, 'continue');
  assert.equal(recs[0].tour.id, 'bronzebeard-legacy');
  assert.equal(recs[1].kind, 'next');
  assert.equal(recs[1].tour.id, 'sylvanas-windrunner');
  assert.notEqual(recs[1].tour.id, 'arthas-menethil');
});

test('audio tour interface includes a volume slider with mute toggle, persistence, and scaled audio output', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /class="audio-tour-volume-row"/);
  assert.match(html, /data-audio-tour="toggle-mute"/);
  assert.match(html, /<input class="audio-tour-volume" type="range" min="0" max="100" step="1" value="100"/);
  assert.match(html, /class="audio-tour-volume-value"/);

  const createdAudios = [];
  const origAudio = globalThis.Audio;
  const origLocalStorage = globalThis.localStorage;
  const storage = new Map([['wowcosmos-audio-volume-v1', '0.65']]);

  class StubAudio {
    constructor() {
      this.volume = 1;
      this.muted = false;
      this.paused = true;
      this.ended = false;
      this.currentTime = 0;
      this.duration = 60;
      this.playbackRate = 1;
      this.src = '';
      this._listeners = new Map();
      createdAudios.push(this);
    }
    addEventListener(name, fn) { this._listeners.set(name, fn); }
    removeAttribute(attr) { if (attr === 'src') this.src = ''; }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  }

  function makeEl(extra = {}) {
    const attrs = new Map();
    const styles = new Map();
    const listeners = new Map();
    return {
      hidden: false,
      disabled: false,
      value: '100',
      min: '0',
      max: '100',
      checked: true,
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {
        setProperty(k, v) { styles.set(k, v); },
        getPropertyValue(k) { return styles.get(k) || ''; },
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.get(k) ?? null; },
      addEventListener(name, fn) { listeners.set(name, fn); },
      dispatch(name, event = {}) { listeners.get(name)?.(event); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      ...extra,
    };
  }

  const volumeSlider = makeEl();
  const volumeValue = makeEl();
  const muteBtn = makeEl({ dataset: { audioTour: 'toggle-mute' } });
  const scrubber = makeEl({ value: '0', max: '1000' });
  const selectors = new Map([
    ['.audio-tours-picker', makeEl()],
    ['.audio-tours-player', makeEl()],
    ['.audio-tours-tabs', makeEl()],
    ['.audio-tours-list', makeEl()],
    ['.audio-tours-voice', makeEl()],
    ['.audio-tour-title', makeEl()],
    ['.audio-tour-narrator', makeEl()],
    ['.audio-tour-progress', makeEl()],
    ['.audio-tour-stop-era', makeEl()],
    ['.audio-tour-stop-title', makeEl()],
    ['.audio-tour-stop-place', makeEl()],
    ['.audio-tour-stops', makeEl()],
    ['.audio-tour-captions', makeEl()],
    ['[data-audio-tour="prev"]', makeEl()],
    ['[data-audio-tour="play"]', makeEl()],
    ['[data-audio-tour="next"]', makeEl()],
    ['[data-audio-tour="speed"]', makeEl()],
    ['[data-audio-tour="toggle-music"]', makeEl()],
    ['[data-audio-tour="toggle-mute"]', muteBtn],
    ['.audio-tour-volume', volumeSlider],
    ['.audio-tour-volume-value', volumeValue],
    ['[data-audio-tour="journey-map"]', makeEl()],
    ['[data-audio-tour="toggle-details"]', makeEl()],
    ['.audio-tour-details', makeEl()],
    ['.audio-tour-scrubber', scrubber],
    ['.audio-tour-current', makeEl()],
    ['.audio-tour-duration', makeEl()],
    ['.audio-tour-auto input', makeEl()],
    ['.audio-tour-status', makeEl()],
  ]);
  const panel = makeEl({
    querySelector(sel) { return selectors.get(sel) || null; },
  });

  globalThis.Audio = StubAudio;
  globalThis.localStorage = {
    getItem(k) { return storage.has(k) ? storage.get(k) : null; },
    setItem(k, v) { storage.set(k, String(v)); },
  };

  try {
    const analyticsEvents = [];
    const controller = createAudioTours({
      panel,
      onTourAnalytics(eventName, params) {
        analyticsEvents.push({ eventName, params });
      },
    });
    const [narrationAudio, themeAudio] = createdAudios;

    // Restores persisted volume on init
    assert.equal(controller.volume, 0.65);
    assert.equal(narrationAudio.volume, 0.65);
    assert.equal(volumeSlider.value, '65');
    assert.equal(volumeSlider.getAttribute('aria-valuetext'), '65%');
    assert.equal(volumeSlider.style.getPropertyValue('--control-value'), '65');
    assert.equal(volumeValue.textContent, '65%');
    assert.equal(muteBtn.dataset.muted, 'false');

    // Dragging the slider updates narration audio, CSS progress var, readout, and storage
    volumeSlider.value = '40';
    volumeSlider.dispatch('input');
    assert.equal(controller.volume, 0.4);
    assert.equal(narrationAudio.volume, 0.4);
    assert.equal(narrationAudio.muted, false);
    assert.equal(themeAudio.muted, false);
    assert.equal(volumeSlider.style.getPropertyValue('--control-value'), '40');
    assert.equal(volumeValue.textContent, '40%');
    assert.equal(storage.get('wowcosmos-audio-volume-v1'), '0.4');

    // Clicking mute silences both audio tracks; clicking again restores prior non-zero volume
    panel.dispatch('click', { target: { closest: sel => (sel === '[data-audio-tour]' ? muteBtn : null) } });
    assert.equal(controller.volume, 0);
    assert.equal(narrationAudio.volume, 0);
    assert.equal(narrationAudio.muted, true);
    assert.equal(themeAudio.muted, true);
    assert.equal(muteBtn.dataset.muted, 'true');
    assert.equal(volumeSlider.getAttribute('aria-valuetext'), 'Muted');
    assert.equal(volumeValue.textContent, '0%');

    panel.dispatch('click', { target: { closest: sel => (sel === '[data-audio-tour]' ? muteBtn : null) } });
    assert.equal(controller.volume, 0.4);
    assert.equal(narrationAudio.volume, 0.4);
    assert.equal(narrationAudio.muted, false);
    assert.equal(muteBtn.dataset.muted, 'false');
    assert.equal(volumeValue.textContent, '40%');

    // Starting a tour and stepping emits dedicated audio tour analytics events instead of fake page views
    const started = controller.startTour('arthas-menethil', null, { autoplay: false, fromDeepLink: true });
    assert.equal(started, true);
    assert.equal(analyticsEvents.length, 2);
    assert.equal(analyticsEvents[0].eventName, 'audio_tour_start');
    assert.equal(analyticsEvents[0].params.tour_id, 'arthas-menethil');
    assert.equal(analyticsEvents[0].params.from_deep_link, true);
    assert.equal(analyticsEvents[1].eventName, 'audio_tour_stop');
    assert.equal(analyticsEvents[1].params.stop_index, 1);

    controller.selectStop(1);
    assert.equal(analyticsEvents.at(-1).eventName, 'audio_tour_stop');
    assert.equal(analyticsEvents.at(-1).params.stop_index, 2);
    controller.stop();
  } finally {
    globalThis.Audio = origAudio;
    globalThis.localStorage = origLocalStorage;
  }
});

test('audio tours CSS keeps minified panel vertically scrollable, pins mobile immersive player to bottom, and handles read-only iOS volume', () => {
  const css = readFileSync(new URL('../src/audio-tours.css', import.meta.url), 'utf8');
  const minifiedBlock = css.match(/#audio-tours-panel\[data-mode="minified"\]\s*\{[^}]*\}/)?.[0] || '';
  assert.ok(minifiedBlock.length > 0);
  assert.doesNotMatch(minifiedBlock, /overflow\s*:\s*visible/, 'minified panel must scroll vertically rather than spilling content');
  assert.match(css, /#audio-tours-panel\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(css, /\.workspace\[data-audio-tour-immersive\]\s+#audio-tours-panel\s*\{[^}]*top:\s*auto/);
  assert.match(css, /\.audio-upnext-book\s*>\s*span\s*\{/, 'book meta stack must target direct child span so link row stays horizontal');

  // Simulate iOS Safari where HTMLMediaElement.volume is read-only at 1.0 and AudioContext is absent
  const origAudio = globalThis.Audio;
  const origAudioContext = globalThis.AudioContext;
  const origWebkitAudioContext = globalThis.webkitAudioContext;
  const created = [];
  class ReadOnlyVolumeAudio {
    constructor() {
      this._volume = 1;
      this.muted = false;
      this.paused = true;
      this.ended = false;
      this.currentTime = 0;
      this.duration = 40;
      this.playbackRate = 1;
      this.src = '';
      this._listeners = new Map();
      created.push(this);
    }
    get volume() { return 1; }
    set volume(_v) { /* iOS Safari ignores volume writes */ }
    addEventListener(name, fn) { this._listeners.set(name, fn); }
    removeAttribute(attr) { if (attr === 'src') this.src = ''; }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  }
  const makeEl = () => ({
    hidden: false, disabled: false, value: '100', min: '0', max: '100', checked: true,
    textContent: '', innerHTML: '', dataset: {},
    style: { setProperty() {}, getPropertyValue() { return ''; } },
    setAttribute() {}, getAttribute() { return null; },
    addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
  });
  const selectors = new Map([
    ['.audio-tours-picker', makeEl()], ['.audio-tours-player', makeEl()], ['.audio-tours-tabs', makeEl()],
    ['.audio-tours-list', makeEl()], ['.audio-tours-voice', makeEl()], ['.audio-tour-title', makeEl()],
    ['.audio-tour-narrator', makeEl()], ['.audio-tour-progress', makeEl()], ['.audio-tour-stop-era', makeEl()],
    ['.audio-tour-stop-title', makeEl()], ['.audio-tour-stop-place', makeEl()], ['.audio-tour-stops', makeEl()],
    ['.audio-tour-captions', makeEl()], ['[data-audio-tour="prev"]', makeEl()], ['[data-audio-tour="play"]', makeEl()],
    ['[data-audio-tour="next"]', makeEl()], ['[data-audio-tour="speed"]', makeEl()], ['[data-audio-tour="toggle-music"]', makeEl()],
    ['[data-audio-tour="toggle-mute"]', makeEl()], ['.audio-tour-volume', makeEl()], ['.audio-tour-volume-value', makeEl()],
    ['[data-audio-tour="toggle-details"]', makeEl()], ['.audio-tour-details', makeEl()], ['.audio-tour-scrubber', makeEl()],
    ['.audio-tour-current', makeEl()], ['.audio-tour-duration', makeEl()], ['.audio-tour-status', makeEl()],
  ]);
  const panel = { ...makeEl(), querySelector: sel => selectors.get(sel) || null };

  globalThis.Audio = ReadOnlyVolumeAudio;
  globalThis.AudioContext = undefined;
  globalThis.webkitAudioContext = undefined;
  try {
    const controller = createAudioTours({ panel });
    assert.equal(panel.dataset.volumeReadonly, 'true');
    const [, themeAudio] = created;
    // Starting on chapter 2 (no overture) must pause un-duckable theme bed instead of drowning narration at 100%
    controller.startTour('arthas-menethil', audioTours.find(t => t.id === 'arthas-menethil').stops[1].id, { autoplay: true });
    assert.equal(themeAudio.paused, true);
    controller.stop();
  } finally {
    globalThis.Audio = origAudio;
    globalThis.AudioContext = origAudioContext;
    globalThis.webkitAudioContext = origWebkitAudioContext;
  }
});

test('all 30 audio tours have presentation metadata, character cutouts on disk, cinematic outro, and icon tooltips', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="audio-tour-title-card"/);
  assert.match(html, /class="audio-title-card-cutout"/);
  assert.match(html, /data-title-skip/);
  assert.match(html, /id="audio-tour-outro-card"/);
  assert.match(html, /class="audio-outro-card-cutout"/);

  // Every audio player control button must have an interestfor tooltip backed by a popover="hint" target
  const requiredTips = [
    'tip-audio-back', 'tip-audio-details', 'tip-audio-controls', 'tip-audio-close', 'tip-audio-replay',
    'tip-audio-prev', 'tip-audio-play', 'tip-audio-next', 'tip-audio-speed',
    'tip-audio-music', 'tip-audio-auto', 'tip-audio-auto-next', 'tip-audio-mute',
  ];
  assert.match(html, /id="audio-tour-advanced" class="audio-tour-advanced" hidden/);
  const audioJs = readFileSync(new URL('../src/audio-tours.js', import.meta.url), 'utf8');
  assert.doesNotMatch(audioJs, /Musical overture/);
  for (const id of requiredTips) {
    assert.ok(html.includes(`interestfor="${id}"`), `missing interestfor="${id}"`);
    assert.ok(html.includes(`id="${id}" class="audio-tour-tooltip" popover="hint"`), `missing popover="hint" for ${id}`);
  }

  const chronicleAndExpansionArt = new Set();
  for (const tour of audioTours) {
    const pres = tourPresentation[tour.id];
    assert.ok(pres, `presentation entry exists for ${tour.id}`);
    assert.ok(pres.accent && pres.epilogue, `${tour.id} has accent and epilogue`);
    assert.doesNotMatch(pres.epilogue, /—/, `${tour.id} epilogue avoids em-dash`);
    assert.equal(presentationForTour(tour.id), pres);
    const titleArt = tourFallbackArt[tour.id]?.src;
    assert.ok(titleArt, `title art exists for ${tour.id}`);
    const titleStat = statSync(new URL('..' + titleArt, import.meta.url));
    assert.ok(titleStat.size > 40_000, `${titleArt} should be a non-empty WebP title image`);
    if (tour.category === 'world-chronicle' || tour.category === 'expansion-story' || tour.category === 'raid-chronicle') {
      assert.ok(!chronicleAndExpansionArt.has(titleArt), `${tour.id} should have unique bespoke title art (duplicate: ${titleArt})`);
      chronicleAndExpansionArt.add(titleArt);
    }
    if (tour.category === 'character-saga') {
      assert.ok(pres.cutout, `${tour.id} has dynamic character cutout`);
      const cutoutStat = statSync(new URL('..' + pres.cutout, import.meta.url));
      assert.ok(cutoutStat.size > 40_000, `${pres.cutout} should be a non-empty WebP cutout`);
    }
  }

  // Spaceship sightings and collection toasts are completely suppressed during Audio Tours and Cinematic Mode
  const css = readFileSync(new URL('../src/audio-tours.css', import.meta.url), 'utf8');
  const sightingsSrc = readFileSync(new URL('../src/celestial-sightings.js', import.meta.url), 'utf8');
  const globeSrc = readFileSync(new URL('../src/globe.js', import.meta.url), 'utf8');
  const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(css, /\.workspace:is\(\[data-audio-tour-immersive\],\s*\[data-cinematic\]\)[\s\S]*?\.celestial-sighting-layer/);
  assert.match(css, /\.collection-toast\s*\{\s*display:\s*none\s*!important;/);
  assert.match(sightingsSrc, /setSuppressed\(/);
  assert.match(globeSrc, /!state\.cinematic && !state\.audioTour\?\.tour/);
  assert.match(appSrc, /celestialSightings\.setSuppressed\(Boolean\(state\.cinematic \|\| immersive\)\)/);
});

test('all 266 stops and all sentence-synced routeCues resolve cleanly in atlas and Great Dark Beyond worlds', () => {
  const distantIds = new Set(distantWorldCatalog.map(w => w.id));
  const moonIds = new Set(['white-lady', 'blue-child']);

  function assertValidAtlasRoute(route, label) {
    const dest = socialDestination(route);
    assert.equal(dest.hash, route, `${label}: socialDestination mismatch for ${route}`);
    const parts = route.slice(1).split('/');
    const edition = Object.hasOwn(editions, parts[0]) ? parts.shift() : 'forever';
    const expansion = expansionAt(edition, edition === 'retail' && parts[0] === 'era' ? parts.splice(0, 2)[1] : undefined);
    const [region, zone, capital] = parts;
    if (region === 'worlds') {
      if (zone === 'world') {
        const ok = capital === everdrifter.id || distantIds.has(capital) || isCelestialDestination(capital);
        assert.ok(ok, `${label}: unknown worlds inspector id "${capital}" in ${route}`);
      } else if (zone === 'moon') {
        assert.ok(moonIds.has(capital), `${label}: unknown moon id "${capital}" in ${route}`);
      } else {
        assert.equal(zone, undefined, `${label}: unexpected worlds subroute ${route}`);
      }
      return;
    }
    if (region === 'world') return;
    assert.ok(editions[edition].regionById.has(region), `${label}: unknown region "${region}" in ${route}`);
    assert.ok(availableAtExpansion(expansion, region), `${label}: region "${region}" unavailable at era "${expansion.id}" in ${route}`);
    const catalog = edition === 'retail' ? catalogForExpansion(editions.retail, expansion) : editions[edition];
    if (zone) {
      const z = catalog.zoneById.get(zone);
      assert.ok(z && z.region === region, `${label}: invalid zone "${zone}" in "${region}" (${route})`);
      if (capital) {
        const c = catalog.zoneById.get(capital);
        assert.ok(c && c.kind === 'capital' && c.zone === zone, `${label}: invalid capital "${capital}" in "${zone}" (${route})`);
      }
    }
  }

  function simulateNavigateRoute(route, stop, tour) {
    const eraId = stop.expansion || tour?.expansion;
    let targetRoute = route;
    if (eraId && eraId !== 'midnight' && targetRoute.startsWith('#retail/') && !targetRoute.startsWith('#retail/era/')) {
      const exp = expansionById.get(eraId);
      const region = targetRoute.slice('#retail/'.length).split('/')[0];
      if (exp && availableAtExpansion(exp, region)) {
        targetRoute = `#retail/era/${eraId}/${targetRoute.slice('#retail/'.length)}`;
      }
    }
    return targetRoute;
  }

  let totalStops = 0;
  let totalCues = 0;
  for (const tour of audioTours) {
    for (const stop of tour.stops) {
      totalStops++;
      assertValidAtlasRoute(stop.route, `${tour.id}/${stop.id}`);
      assertValidAtlasRoute(simulateNavigateRoute(stop.route, stop, tour), `${tour.id}/${stop.id}[era]`);
      const segs = captionSegments(stop.narration, `${tour.id}/${stop.id}`);
      if (stop.routeCues) {
        assert.ok(Array.isArray(stop.routeCues) && stop.routeCues.length > 0, `${tour.id}/${stop.id} routeCues non-empty`);
        let prevTrigger = -1;
        for (const [ci, cue] of stop.routeCues.entries()) {
          totalCues++;
          const label = `${tour.id}/${stop.id}#cue${ci}`;
          assert.ok(Number.isInteger(cue.sentence) && cue.sentence >= 0 && cue.sentence < segs.length, `${label}: sentence out of range`);
          if (cue.match) {
            assert.ok(
              segs[cue.sentence].text.toLowerCase().includes(cue.match.toLowerCase()),
              `${label}: match "${cue.match}" not found in sentence ${cue.sentence}`,
            );
          }
          const trigger = cueTriggerRatio(cue, segs);
          assert.ok(trigger != null && trigger > prevTrigger, `${label}: trigger ${trigger} must strictly increase over ${prevTrigger}`);
          prevTrigger = trigger;
          assertValidAtlasRoute(cue.route, label);
          assertValidAtlasRoute(simulateNavigateRoute(cue.route, stop, tour), `${label}[era]`);
        }
      }
    }
  }
  assert.equal(audioTours.length, 68);
  assert.equal(totalStops, 422);
  assert.ok(totalCues >= 100, `expected comprehensive routeCues across tours, got ${totalCues}`);

  // Key upgraded routes: Nazjatar and Silvermoon City
  const bfa = audioTours.find(t => t.id === 'expansion-battle-for-azeroth');
  const bfaAzshara = bfa.stops.find(s => s.id === 'azshara-eternal-palace');
  assert.equal(bfaAzshara.route, '#retail/era/battle-for-azeroth/nazjatar');
  assert.equal(bfaAzshara.placeId, 'nazjatar');

  const azsharaSaga = audioTours.find(t => t.id === 'queen-azshara');
  const azsharaFinal = azsharaSaga.stops.find(s => s.id === 'stormsong-eternal-palace');
  assert.ok(azsharaFinal.routeCues.some(c => c.route === '#retail/era/battle-for-azeroth/nazjatar'));

  const midnight = audioTours.find(t => t.id === 'expansion-midnight');
  const silvermoonStop = midnight.stops.find(s => s.id === 'silvermoon-elven-reunion');
  assert.equal(silvermoonStop.route, '#retail/quelthalas/eversong-woods/silvermoon-city');
  assert.equal(silvermoonStop.placeId, 'silvermoon-city');

  // Verify worlds-scene.js and app.js wire activeTourRoute into worldsScene.refresh and closeInspector cleanly
  const worldsSrc = readFileSync(new URL('../src/worlds-scene.js', import.meta.url), 'utf8');
  const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(worldsSrc, /closeInspector\(\)\s*\{\s*detail\.close\(false,\s*false\);/);
  assert.match(worldsSrc, /syncInspector\(cinematic \|\| element\.hidden \? '' : \(route \?\? atlasRoute\(\)\)\)/);
  assert.match(appSrc, /route:\s*activeTourRoute \|\| atlasRoute\(\)/);
  assert.match(appSrc, /if \(!state\.worlds && !marker\) worldsScene\.closeInspector\?\.\(\);/);
  assert.match(appSrc, /fromWorlds && !state\.cinematic && !cinematicCut && !state\.audioTour\?\.tour/);
  assert.match(appSrc, /const activeRoute = activeTourRoute \|\| atlasRoute\(\);/);
});

test('createAudioTours fires sentence-synced routeCues during timeupdate and reverts cleanly on scrub-back', () => {
  const createdAudios = [];
  const origAudio = globalThis.Audio;
  const origLocalStorage = globalThis.localStorage;
  const storage = new Map();

  class StubAudio {
    constructor() {
      this.volume = 1;
      this.muted = false;
      this.paused = true;
      this.ended = false;
      this.currentTime = 0;
      this.duration = 100;
      this.playbackRate = 1;
      this.src = '';
      this._listeners = new Map();
      createdAudios.push(this);
    }
    addEventListener(name, fn) { this._listeners.set(name, fn); }
    dispatch(name) { this._listeners.get(name)?.(); }
    removeAttribute(attr) { if (attr === 'src') this.src = ''; }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  }

  function makeEl(extra = {}) {
    const attrs = new Map();
    const styles = new Map();
    const listeners = new Map();
    return {
      hidden: false, disabled: false, value: '0', min: '0', max: '1000', checked: true,
      textContent: '', innerHTML: '', dataset: {},
      style: { setProperty(k, v) { styles.set(k, v); }, getPropertyValue(k) { return styles.get(k) || ''; } },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.get(k) ?? null; },
      addEventListener(name, fn) { listeners.set(name, fn); },
      dispatch(name, event = {}) { listeners.get(name)?.(event); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      ...extra,
    };
  }

  const stopPlaceEl = makeEl();
  const scrubber = makeEl({ value: '0', max: '1000' });
  const selectors = new Map([
    ['.audio-tours-picker', makeEl()], ['.audio-tours-player', makeEl()], ['.audio-tours-tabs', makeEl()],
    ['.audio-tours-list', makeEl()], ['.audio-tours-voice', makeEl()], ['.audio-tour-title', makeEl()],
    ['.audio-tour-narrator', makeEl()], ['.audio-tour-progress', makeEl()], ['.audio-tour-stop-era', makeEl()],
    ['.audio-tour-stop-title', makeEl()], ['.audio-tour-stop-place', stopPlaceEl], ['.audio-tour-stops', makeEl()],
    ['.audio-tour-captions', makeEl()], ['[data-audio-tour="prev"]', makeEl()], ['[data-audio-tour="play"]', makeEl()],
    ['[data-audio-tour="next"]', makeEl()], ['[data-audio-tour="speed"]', makeEl()], ['[data-audio-tour="toggle-music"]', makeEl()],
    ['[data-audio-tour="toggle-mute"]', makeEl()], ['.audio-tour-volume', makeEl()], ['.audio-tour-volume-value', makeEl()],
    ['[data-audio-tour="toggle-details"]', makeEl()], ['.audio-tour-details', makeEl()], ['.audio-tour-scrubber', scrubber],
    ['.audio-tour-current', makeEl()], ['.audio-tour-duration', makeEl()], ['.audio-tour-status', makeEl()],
  ]);
  const panel = makeEl({ querySelector: sel => selectors.get(sel) || null });

  globalThis.Audio = StubAudio;
  globalThis.localStorage = {
    getItem: k => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
  };

  try {
    const navigated = [];
    const controller = createAudioTours({
      panel,
      navigateStop(stop, _tour, meta) {
        navigated.push({ route: stop.route, placeName: stop.placeName, routeCue: Boolean(meta?.routeCue) });
      },
    });
    const [narrationAudio] = createdAudios;

    // 1. Start Sargeras stop 6 (Xoroth -> Xerrath -> Niskara -> Tarratus -> Argus)
    const sargerasTour = audioTours.find(t => t.id === 'sargeras-burning-crusade');
    const xorothStop = sargerasTour.stops.find(s => s.id === 'xoroth-legion-forge-worlds');
    const xorothSegs = captionSegments(xorothStop.narration, `${sargerasTour.id}/${xorothStop.id}`);
    controller.startTour('sargeras-burning-crusade', 'xoroth-legion-forge-worlds', { autoplay: false });

    assert.equal(navigated.length, 1);
    assert.equal(navigated[0].route, '#retail/worlds/world/xoroth');
    assert.equal(stopPlaceEl.textContent, 'Xoroth');

    narrationAudio.paused = false;
    for (const cue of xorothStop.routeCues) {
      const trigger = cueTriggerRatio(cue, xorothSegs);
      narrationAudio.currentTime = Math.min(99.9, (trigger + 0.005) * narrationAudio.duration);
      narrationAudio.dispatch('timeupdate');
      assert.equal(navigated.at(-1).route, cue.route);
      assert.equal(navigated.at(-1).routeCue, true);
      assert.equal(stopPlaceEl.textContent, cue.placeName);
      assert.equal(narrationAudio.paused, false, 'mid-stop routeCue must keep audio playing smoothly');
    }
    assert.deepEqual(
      navigated.map(n => n.route),
      [
        '#retail/worlds/world/xoroth',
        '#retail/worlds/world/xerrath',
        '#retail/era/legion/niskara',
        '#retail/worlds/world/tarratus',
        '#retail/era/legion/argus',
      ],
    );

    // 2. Scrubbing back to before the first cue reverts cleanly to Xoroth
    scrubber.value = '50';
    scrubber.dispatch('change');
    assert.equal(navigated.at(-1).route, '#retail/worlds/world/xoroth');
    assert.equal(stopPlaceEl.textContent, 'Xoroth');

    // 3. Stop with sentence 0 cue starts immediately on its opening cue route (Azeroth -> Antoran Wastes -> Seat -> Silithus -> Seat)
    navigated.length = 0;
    const seatStop = sargerasTour.stops.find(s => s.id === 'pantheon-seat-imprisonment');
    const seatSegs = captionSegments(seatStop.narration, `${sargerasTour.id}/${seatStop.id}`);
    controller.selectStop(sargerasTour.stops.indexOf(seatStop));
    assert.equal(navigated[0].route, '#retail/era/legion/world');
    assert.equal(stopPlaceEl.textContent, 'Azeroth');

    const silithusCue = seatStop.routeCues.find(c => c.route.endsWith('/silithus'));
    assert.equal(resolveStopRouteCue(seatStop, seatSegs, cueTriggerRatio(silithusCue, seatSegs) + 0.002).route, '#retail/era/legion/kalimdor/silithus');
    controller.stop();
  } finally {
    globalThis.Audio = origAudio;
    globalThis.localStorage = origLocalStorage;
  }
});

test('recommendNextTours traverses all 68 tours in canonical forward order with zero repeats or 2-tour loops', () => {
  const playlist = orderedAudioTours(audioTours);
  assert.equal(playlist.length, 68);
  assert.equal(new Set(playlist.map(t => t.id)).size, 68);

  // Category progression: all expansion-story (Classic -> Midnight), then character-saga, then world-chronicle, then raid-chronicle
  const firstSagaIdx = playlist.findIndex(t => t.category === 'character-saga');
  const firstChronicleIdx = playlist.findIndex(t => t.category === 'world-chronicle');
  const firstRaidIdx = playlist.findIndex(t => t.category === 'raid-chronicle');
  assert.equal(playlist[0].id, 'expansion-classic');
  assert.equal(playlist[firstSagaIdx - 1].id, 'expansion-midnight');
  assert.ok(playlist.slice(0, firstSagaIdx).every(t => t.category === 'expansion-story'));
  assert.ok(playlist.slice(firstSagaIdx, firstChronicleIdx).every(t => t.category === 'character-saga'));
  assert.ok(playlist.slice(firstChronicleIdx, firstRaidIdx).every(t => t.category === 'world-chronicle'));
  assert.ok(playlist.slice(firstRaidIdx).every(t => t.category === 'raid-chronicle'));

  const startIds = ['arthas-menethil', 'expansion-classic', 'sargeras-burning-crusade'];
  const progressModes = [
    ['all-unheard', tour => ({ heard: 0, total: tour.stops.length, complete: false })],
    ['several-in-progress', tour => (
      ['arthas-menethil', 'bronzebeard-legacy', 'sylvanas-windrunner', 'expansion-wrath', 'cosmic-void'].includes(tour.id)
        ? { heard: 2, total: tour.stops.length, complete: false }
        : { heard: 0, total: tour.stops.length, complete: false }
    )],
    ['all-complete', tour => ({ heard: tour.stops.length, total: tour.stops.length, complete: true })],
  ];

  for (const startId of startIds) {
    for (const [modeName, progressFor] of progressModes) {
      // Without session playedTourIds (pure forward rotation)
      const visited = [startId];
      let current = startId;
      for (let step = 0; step < playlist.length - 1; step++) {
        const recs = recommendNextTours(current, audioTours, progressFor);
        assert.equal(recs.length, 2, `${startId}/${modeName} step ${step}`);
        assert.notEqual(recs[0].tour.id, current);
        assert.notEqual(recs[1].tour.id, current);
        assert.notEqual(recs[1].tour.id, recs[0].tour.id);
        current = recs[0].tour.id;
        visited.push(current);
      }
      assert.equal(visited.length, 68, `${startId}/${modeName} visits 68 tours`);
      assert.equal(new Set(visited).size, 68, `${startId}/${modeName} visits all 68 unique tours without looping`);

      // Wrapping back after 42nd returns to startId
      const wrapRecs = recommendNextTours(current, audioTours, progressFor);
      assert.equal(wrapRecs[0].tour.id, startId, `${startId}/${modeName} wraps cleanly to start`);

      // With session playedTourIds tracking (including partial completion mix)
      const sessionPlayed = new Set([startId]);
      const sessionVisited = [startId];
      let sessionCur = startId;
      for (let step = 0; step < playlist.length - 1; step++) {
        const recs = recommendNextTours(sessionCur, audioTours, progressFor, sessionPlayed);
        sessionCur = recs[0].tour.id;
        assert.ok(!sessionPlayed.has(sessionCur), `${startId}/${modeName} session must not repeat ${sessionCur}`);
        sessionPlayed.add(sessionCur);
        sessionVisited.push(sessionCur);
      }
      assert.equal(new Set(sessionVisited).size, 68, `${startId}/${modeName} session visits all 68 unique tours`);
    }
  }
});
