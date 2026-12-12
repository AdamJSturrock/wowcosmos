import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { booksById } from '../scripts/library-catalog.js';
import { renderLibraryPage } from '../scripts/library-pages.js';
import { applyPronunciationLexicon } from '../scripts/pronunciation-lexicon.js';
import { watchDetails } from '../scripts/video-watch-details.js';
import { transcriptFor } from '../scripts/video-watch-transcripts.js';
import { renderVideoWatchPage } from '../scripts/video-watch-page.js';
import { renderVideosPage } from '../scripts/videos-page.js';
import { audioTourCategoryLabel, audioTours, audioTourVoice, audioTourVoices, voiceForTour } from '../src/audio-tours-data.js';
import { audioTourPlacements, audioToursForView } from '../src/audio-tour-placements.js';
import {
  captionSegments, createAudioTours, cueTriggerRatio, orderedAudioTours,
  recommendNextTours, resolveStopBossCue, resolveStopRouteCue,
} from '../src/audio-tours.js';
import { bookLibraryUrlForArt, presentationForTour, resolveStageCue, tourFallbackArt, tourPresentation } from '../src/audio-tour-stage.js';
import { isCelestialDestination } from '../src/celestial-catalog.js';
import {
  buildJourneyCurve, buildLegPath, characterJourneyData, characterJourneyOverlay,
  resolveStopWorldPoint, sliceJourneyCurve,
} from '../src/character-journey.js';
import { distantWorldCatalog } from '../src/distant-world-catalog.js';
import { catalogForExpansion, editions } from '../src/editions.js';
import { availableAtExpansion, expansionAt, expansionById, expansions } from '../src/expansion-timeline.js';
import { LOCALES, loadAllLocales } from '../src/i18n.js';
import { bookPath, videoWatchPath } from '../src/library-paths.js';
import {
  creatorById, loreVideos, podcastCallout, videoCollections, videoCreators, videoTopics,
  videosForPlace, youtubeEmbedUrl, youtubePlayerUrl, youtubeThumbUrl,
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
    assert.match(video.uploadDate, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/, video.id);
    assert.ok(Number.isFinite(Date.parse(video.uploadDate)), video.id);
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
  assert.match(html, /href="\/videos\/" aria-current="page"[\s\S]*?Videos/);
  assert.match(html, /href="\/store\/">Store<\/a>/);
  const navBlock = html.match(/<ul id="site-nav-menu"[\s\S]*?<\/ul>/)?.[0] || '';
  assert.doesNotMatch(navBlock, /\/merchandise\//);
  assert.doesNotMatch(navBlock, /\/store\/digital\//);
  assert.equal([...html.matchAll(/class="video-card"/g)].length, loreVideos.length);
  assert.doesNotMatch(html, /<iframe\b|"VideoObject"/);
  for (const video of loreVideos) {
    assert.ok(html.includes(`href="${videoWatchPath(video.id)}"`), video.id);
  }
  assert.match(html, /i\.ytimg\.com\/vi\/2gzICQiAVmY\/hqdefault\.jpg/);
  assert.match(html, /Morally Grey: A Podcast on the Lore of Warcraft/);
  assert.match(html, /\/library\/the-demon-soul\//);

  assert.ok(videosForPlace('stormwind-city').length > 0);
  assert.ok(videosForPlace('tirisfal-glades').length > 0);
  assert.ok(videosForPlace('icecrown').length > 0);
});

test('watch pages publish one prominent player with matching video metadata in every locale', async () => {
  await loadAllLocales(['core', 'catalogue', 'videos']);
  const origin = 'https://atlas.example';
  for (const locale of LOCALES) {
    for (const video of loreVideos) {
      const canonical = `${origin}${videoWatchPath(video.id, locale)}`;
      const html = renderVideoWatchPage(video, origin, locale);
      const players = [...html.matchAll(/<iframe src="([^"]+)"[^>]*>/g)];
      assert.equal(players.length, 1, canonical);
      assert.equal(players[0][1], youtubePlayerUrl(video.id));
      assert.doesNotMatch(players[0][0], /(?:hidden|loading="lazy")/);
      assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`), canonical);
      assert.ok(html.includes(`hreflang="x-default" href="${origin}${videoWatchPath(video.id)}"`), canonical);
      const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)];
      assert.equal(blocks.length, 1, canonical);
      const { '@graph': graph } = JSON.parse(blocks[0][1]);
      const metadata = graph.find(node => node['@type'] === 'VideoObject');
      const page = graph.find(node => node['@type'] === 'WebPage');
      assert.equal(page.url, canonical);
      assert.equal(page.mainEntity['@id'], metadata['@id']);
      assert.equal(metadata['@type'], 'VideoObject');
      assert.equal(metadata.mainEntityOfPage, canonical);
      assert.equal(metadata.embedUrl, players[0][1]);
      assert.equal(metadata.thumbnailUrl, youtubeThumbUrl(video.id));
      assert.equal(metadata.uploadDate, video.uploadDate);
      assert.match(metadata.author.url, /^https:\/\/www\.youtube\.com\/@/);
      assert.equal(metadata.author.url, creatorById.get(video.creator).channelUrl);
      assert.ok(!Object.hasOwn(metadata, 'contentUrl'));
      const { durationSeconds, chapters, loreNotes, transcriptAvailable } = watchDetails(video, locale);
      if (durationSeconds) assert.equal(metadata.duration, `PT${durationSeconds}S`);
      if (chapters.length && durationSeconds >= 30) {
        assert.equal(metadata.hasPart?.length, chapters.length, canonical);
        for (const [index, chapter] of chapters.entries()) {
          const clip = metadata.hasPart[index];
          assert.equal(clip.startOffset, chapter.start);
          assert.equal(clip.endOffset, chapters[index + 1]?.start ?? durationSeconds);
          assert.equal(clip.url, `${canonical}?t=${chapter.start}`);
          assert.ok(html.includes(`href="?t=${chapter.start}" data-video-start="${chapter.start}"`));
        }
      }
      const transcript = transcriptFor(video.id, locale);
      assert.equal(html.includes('id="watch-transcript"'), Boolean(transcript), canonical);
      assert.equal(html.includes('id="watch-transcript-title"'), !transcript && transcriptAvailable, canonical);
      assert.equal(html.includes('id="watch-lore-notes-title"'), loreNotes.length > 0, canonical);
      assert.equal(html.includes('id="watch-reading-title"'), Boolean(video.books?.length), canonical);
      for (const id of video.books || []) {
        assert.ok(html.includes(`class="watch-book-card" href="${bookPath(id, locale)}"`), id);
      }
    }
  }
});

test('lore guides show timestamped transcripts, illustrated reading and connections to the atlas', async () => {
  await loadAllLocales(['core', 'catalogue', 'videos']);
  const featuredVideo = loreVideos.find(video => video.featured);
  const featured = renderVideoWatchPage(featuredVideo, 'https://atlas.example', 'fr', new Set(featuredVideo.books));
  assert.match(featured, /href="\/fr\/library\/chronicle-volume-1\/"/);
  assert.match(featured, /\/covers\/chronicle-volume-1-256\.webp/);
  assert.match(featured, /<details class="watch-transcript-reader" id="watch-transcript">/);
  assert.match(featured, /type="search" data-transcript-search/);
  assert.match(featured, /<ol lang="en">/);
  assert.doesNotMatch(featured, /id="watch-transcript-title"/);
  assert.match(featured, /data-video-start="4431"/);
  assert.match(featured, /Pourquoi regarder \?/);
  assert.match(featured, /À lire ensuite/);

  const arthas = renderVideoWatchPage(loreVideos.find(video => video.id === 'b3pro8KJfuw'), 'https://atlas.example', 'fr');
  assert.ok(arthas.includes('href="/fr/models/arthas-lich-king/"'));
  assert.ok(arthas.includes('href="/fr/tours/arthas-menethil/"'));
  const shadowmoon = renderVideoWatchPage(loreVideos.find(video => video.id === 'Wg6R73QpKtA'), 'https://atlas.example');
  assert.ok(shadowmoon.includes('href="/atlas/retail/black-temple/"'));

  const reciprocal = renderLibraryPage('https://atlas.example', booksById.get('the-demon-soul'), new Set(), 'es');
  assert.match(reciprocal, /Vídeos relacionados/);
  assert.ok(reciprocal.includes(`href="${videoWatchPath('QHBwFlFPDDY', 'es')}"`));
});

test('official expansion trailers cover every WoW era on /videos/ and prioritize into relevant continent and zone lore modals', () => {
  const trailers = loreVideos.filter(v => v.collection === 'expansion-trailers');
  assert.equal(trailers.length, 14);
  for (const trailer of trailers) {
    assert.equal(trailer.creator, 'blizzard-official', trailer.id);
    assert.ok(trailer.topics.includes('trailers'), `${trailer.id} tagged with trailers topic`);
    assert.ok(trailer.places.length > 0, `${trailer.id} maps to atlas places`);
  }

  const html = renderVideosPage('https://atlas.example');
  assert.match(html, /id="expansion-trailers"/);
  assert.match(html, /Official Expansion Cinematic Trailers/);
  assert.match(html, /data-topic-filter="trailers"/);
  for (const trailer of trailers) {
    assert.ok(html.includes(`id="video-${trailer.id}"`), `/videos/ renders ${trailer.id}`);
  }

  // Every major continent and expansion hub surfaces its official trailer first alongside lore videos.
  const expectedPrimary = [
    ['azeroth', 'vlVSJ0AvZe0'],
    ['eastern-kingdoms', 'vlVSJ0AvZe0'],
    ['kalimdor', 'vlVSJ0AvZe0'],
    ['outland', 'IBHL_-biMrQ'],
    ['hellfire-peninsula', 'IBHL_-biMrQ'],
    ['northrend', 'BCr7y4SLhck'],
    ['icecrown', 'BCr7y4SLhck'],
    ['the-storm-peaks', 'F9Xb5PhF5pc'],
    ['the-maelstrom', 'Wq4Y7ztznKc'],
    ['deepholm', 'Wq4Y7ztznKc'],
    ['stormwind-city', 'Wq4Y7ztznKc'],
    ['pandaria', 'wvYXoyxLv64'],
    ['the-jade-forest', 'wvYXoyxLv64'],
    ['draenor', 'TLzhlsEFcVQ'],
    ['tanaan-jungle', 'TLzhlsEFcVQ'],
    ['broken-isles', 'eYNCCu0y-Is'],
    ['broken-shore', 'eYNCCu0y-Is'],
    ['kul-tiras', 'jSJr3dXZfcg'],
    ['zandalar', 'jSJr3dXZfcg'],
    ['tirisfal-glades', 'jSJr3dXZfcg'],
    ['shadowlands', 's4gBChg6AII'],
    ['oribos', 's4gBChg6AII'],
    ['dragon-isles', '3ZtedjN1JXY'],
    ['thaldraszus', '3ZtedjN1JXY'],
    ['khaz-algar', 'o03STclgxSc'],
    ['silithus', 'o03STclgxSc'],
    ['quelthalas', 'SiIjThwKLaE'],
    ['isle-of-queldanas', 'SiIjThwKLaE'],
    ['zephras-isle', 'xXaXYxcbA6A'],
    ['skywall', 'xXaXYxcbA6A'],
  ];

  for (const [placeId, expectedId] of expectedPrimary) {
    const picked = videosForPlace(placeId, 3);
    assert.ok(picked.length > 0, `${placeId} resolves videos`);
    assert.equal(picked[0].id, expectedId, `${placeId} features official trailer ${expectedId} first`);
  }

  // Dual-trailer hotspots show both primary trailers plus a community lore video.
  const northrend = videosForPlace('northrend', 3);
  assert.deepEqual(northrend.slice(0, 2).map(v => v.id), ['BCr7y4SLhck', 'F9Xb5PhF5pc']);
  assert.notEqual(northrend[2].collection, 'expansion-trailers');

  const icecrown = videosForPlace('icecrown', 3);
  assert.deepEqual(icecrown.slice(0, 2).map(v => v.id), ['BCr7y4SLhck', 's4gBChg6AII']);
  assert.notEqual(icecrown[2].collection, 'expansion-trailers');

  // Edition & era awareness surfaces the era-matched trailer in shared places.
  assert.equal(videosForPlace('stormwind-city', 3, { edition: 'classic' })[0].id, 'vlVSJ0AvZe0');
  assert.equal(videosForPlace('tirisfal-glades', 3, { edition: 'classic' })[0].id, 'vlVSJ0AvZe0');
  assert.equal(videosForPlace('azeroth', 3, { edition: 'forever' })[0].id, 'xXaXYxcbA6A');
  assert.equal(videosForPlace('eversong-woods', 3, { edition: 'retail', expansion: 'burning-crusade' })[0].id, 'IBHL_-biMrQ');
  assert.equal(videosForPlace('eversong-woods', 3, { edition: 'retail', expansion: 'midnight' })[0].id, 'SiIjThwKLaE');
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
    assert.ok(tour.stops.length >= 3 && tour.stops.length <= 12, tour.id);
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

  // Skipping back more than one chapter retracts a single route. Its head
  // starts at the chapter left by the visitor, even when a brief chapter is skipped.
  const scaleDown = (x, y) => [x * 0.1, y * 0.1, 1];
  const svgSkipBack = characterJourneyOverlay(
    { catalog, region: null, audioTour: { tour: arthas, stopIndex: 2, fromStopIndex: 4, journeyProgress: 0 } },
    scaleDown,
    1200,
    800,
  );
  assert.equal([...svgSkipBack.matchAll(/journey-leg is-active is-drawing/g)].length, 1);
  const expectedStart = frostmourne.point.map(coordinate => (coordinate * 0.1).toFixed(1)).join(',');
  assert.ok(svgSkipBack.includes(`class="journey-traveler-head" transform="translate(${expectedStart})"`));

  // Arriving from the Maw gives this Azeroth map no leg to animate.
  const svgFromMaw = characterJourneyOverlay(
    { catalog, region: null, audioTour: { tour: arthas, stopIndex: 4, fromStopIndex: 9, journeyProgress: 0.2 } },
    scaleDown,
    1200,
    800,
  );
  assert.match(svgFromMaw, /journey-x-body/);
  assert.doesNotMatch(svgFromMaw, /is-drawing/);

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
  assert.equal(frostmourneCue.src, '/src/audio-tours/art/frostmourne-blade.webp');
  assert.equal(frostmourneCue.kind, 'concept');
  assert.equal(frostmourneCue.model3d, undefined);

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
  assert.equal(ancientIllidan.src, '/src/audio-tours/art/illidan-ancient-kaldorei.webp');
  assert.equal(ancientIllidan.model3d?.showcaseSlug, 'illidan-kaldorei');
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

test('all 12 character sagas enforce strict era accuracy for maps, artwork cues, regex boundaries, and 3D showcases', () => {
  const byId = id => audioTours.find(t => t.id === id);

  // 1. Era-exact map routes: pre-Cataclysm stops use Classic maps, Cataclysm/BfA/Mists use their exact era maps.
  const arthas = byId('arthas-menethil');
  assert.equal(arthas.stops[0].route, '#classic/eastern-kingdoms/tirisfal-glades');
  assert.equal(arthas.stops[1].route, '#classic/eastern-kingdoms/western-plaguelands');
  assert.equal(arthas.stops[2].route, '#classic/eastern-kingdoms/eastern-plaguelands');
  assert.equal(arthas.stops[5].route, '#classic/eastern-kingdoms/tirisfal-glades');
  assert.equal(arthas.stops[7].route, '#classic/eastern-kingdoms/hillsbrad-foothills');

  const anduin = byId('anduin-wrynn');
  assert.equal(anduin.stops[0].route, '#classic/eastern-kingdoms/elwynn-forest/stormwind-city');
  assert.equal(anduin.stops[3].expansion, 'battle-for-azeroth');

  const jaina = byId('jaina-proudmoore');
  assert.equal(jaina.stops[1].route, '#classic/eastern-kingdoms/hillsbrad-foothills');
  assert.equal(jaina.stops[4].route, '#classic/kalimdor/dustwallow-marsh');
  assert.equal(jaina.stops[4].routeCues?.[0]?.route, '#retail/era/mists/kalimdor/dustwallow-marsh');

  const deathwing = byId('deathwing-earth-warder');
  assert.equal(deathwing.stops[5].expansion, 'cataclysm');

  // 2. Arthas Ch 1–10: Living Paladin Uther, Living Invincible, Golden Lordaeron, Human Kel'Thuzad, Frostmourne blade, Death Knight -> Lich King -> Shadowlands Uther.
  const ch1Opening = resolveStageCue({
    tour: arthas, stop: arthas.stops[0], stopIndex: 0,
    sentence: 'Before the plague withered a single leaf, Tirisfal Glades was the emerald crown of humanity.',
    ratio: 0.1, placeMediaFrame: { image: 'https://example.com/Tirisfal_Glades_concept.jpg', name: 'Tirisfal Glades' },
  });
  assert.equal(ch1Opening.src, '/src/audio-tours/art/tirisfal-golden-lordaeron.webp');

  const livingUther = resolveStageCue({
    tour: arthas, stop: arthas.stops[0], stopIndex: 0,
    sentence: 'Trained in the Light by Uther the Lightbringer and sharpened in steel by Muradin Bronzebeard.',
    ratio: 0.55,
  });
  assert.equal(livingUther.src, '/src/audio-tours/art/uther-paladin.webp');
  assert.equal(livingUther.model3d, undefined, 'Uther cue must never be hijacked by Lich King 3D');

  const livingInvincible = resolveStageCue({
    tour: arthas, stop: arthas.stops[0], stopIndex: 0,
    sentence: 'When his beloved steed Invincible died in a winter accident he could not prevent.',
    ratio: 0.8,
  });
  assert.equal(livingInvincible.src, '/src/audio-tours/art/invincible-living.webp');

  const humanKelThuzad = resolveStageCue({
    tour: arthas, stop: arthas.stops[1], stopIndex: 1,
    sentence: 'Hidden beneath the silos, the fallen archmage Kel’Thuzad and his Cult of the Damned laced the grain.',
    ratio: 0.45,
  });
  assert.equal(humanKelThuzad.src, '/src/audio-tours/art/kelthuzad-necromancer.webp');

  const dkArthas = resolveStageCue({
    tour: arthas, stop: arthas.stops[7], stopIndex: 7,
    sentence: 'From the smoking ruins of Quel’Thalas, Arthas turned south toward Dalaran.',
    ratio: 0.3,
  });
  assert.equal(dkArthas.src, '/src/audio-tours/art/arthas-death-knight.webp');
  assert.equal(dkArthas.model3d?.showcaseSlug, 'arthas-death-knight', 'Pre-Icecrown Death Knight Arthas must resolve Death Knight 3D, not Lich King');

  const shadowlandsUther = resolveStageCue({
    tour: arthas, stop: arthas.stops[9], stopIndex: 9,
    sentence: 'Denied a fair judgment by Uther’s own grief-stricken hand, the fallen prince was cast into the Maw.',
    ratio: 0.3,
  });
  assert.equal(shadowlandsUther.src, '/src/audio-tours/art/uther.webp');

  // 3. Sylvanas: Living Ranger-General -> Banshee Queen; Kael'thas: Living Prince -> Revendreth; Vashj: Naga Sea Witch.
  const sylvanas = byId('sylvanas-windrunner');
  const livingSylvanas = resolveStageCue({
    tour: sylvanas, stop: sylvanas.stops[0], stopIndex: 0,
    sentence: 'Beneath the eternal autumn canopy of Eversong Woods, Sylvanas Windrunner once stood as Quel’Thalas’s fiercest shield.',
    ratio: 0.3,
  });
  assert.equal(livingSylvanas.src, '/src/audio-tours/art/sylvanas-ranger-general.webp');
  assert.equal(livingSylvanas.model3d?.showcaseSlug, 'sylvanas-ranger-general');

  const kael = byId('kaelthas-sunstrider');
  const princeKael = resolveStageCue({
    tour: kael, stop: kael.stops[0], stopIndex: 0,
    sentence: 'Born to the ancient Sunstrider line, Prince Kael’thas grew up in Silvermoon.',
    ratio: 0.3,
  });
  assert.equal(princeKael.src, '/src/audio-tours/art/kaelthas-prince.webp');
  const nagaVashj = resolveStageCue({
    tour: kael, stop: kael.stops[2], stopIndex: 2,
    sentence: 'The prince accepted aid from Lady Vashj and her serpentine naga.',
    ratio: 0.5,
  });
  assert.equal(nagaVashj.src, '/src/audio-tours/art/vashj-naga.webp');
  const revendrethKael = resolveStageCue({
    tour: kael, stop: kael.stops[6], stopIndex: 6,
    sentence: 'Choosing at last to shoulder his own sinstone, Kael’thas began toward redemption.',
    ratio: 0.8,
  });
  assert.equal(revendrethKael.src, '/src/audio-tours/art/kaelthas.webp');

  // 4. Jaina: Young golden-blonde mage -> white-haired Lord Admiral after mana bomb; Boralus Ashvane no Azshara false positive.
  const jainaYoung = resolveStageCue({
    tour: jaina, stop: jaina.stops[2], stopIndex: 2,
    sentence: 'Torn between devotion and conscience, Jaina turned her heel and walked away.',
    ratio: 0.6,
  });
  assert.equal(jainaYoung.src, '/src/audio-tours/art/jaina-young-mage.webp');
  assert.equal(jainaYoung.model3d?.showcaseSlug, 'jaina-young');
  const jainaAshvane = resolveStageCue({
    tour: jaina, stop: jaina.stops[5], stopIndex: 5,
    sentence: 'Her grieving mother surrendered her to Lady Ashvane’s chains, banishing Jaina into Thros.',
    ratio: 0.35,
  });
  assert.equal(jainaAshvane.src, '/src/audio-tours/art/jaina-proudmoore.webp');

  // 5. Azshara (Highborne -> Naga), Deathwing (Neltharion -> Deathwing, Khaz'goroth != Goroth), Bronzebeard (Flesh -> Diamond -> Flesh), Xal'atath (Blade -> Harbinger), Medivh & Young Khadgar.
  const azshara = byId('queen-azshara');
  const highborneAzshara = resolveStageCue({
    tour: azshara, stop: azshara.stops[0], stopIndex: 0,
    sentence: 'In gleaming marble Zin-Azshari ruled Queen Azshara.',
    ratio: 0.4,
  });
  assert.equal(highborneAzshara.src, '/src/audio-tours/art/azshara-highborne.webp');
  assert.equal(highborneAzshara.model3d?.showcaseSlug, 'azshara-highborne');

  const khazgoroth = resolveStageCue({
    tour: deathwing, stop: deathwing.stops[0], stopIndex: 0,
    sentence: 'He received the blessing of Titan Khaz’goroth through Keeper Tyr, becoming Aspect of Earth.',
    ratio: 0.45,
  });
  assert.equal(khazgoroth.src, '/src/audio-tours/art/neltharion-earth-warder.webp');
  assert.equal(khazgoroth.model3d?.showcaseSlug, 'deathwing-neltharion', 'Khaz’goroth must resolve Neltharion 3D, never Tomb of Sargeras Goroth');
  assert.equal(khazgoroth.model3d?.bossId, undefined);

  const bronzebeard = byId('bronzebeard-legacy');
  const diamondMagni = resolveStageCue({
    tour: bronzebeard, stop: bronzebeard.stops[4], stopIndex: 4,
    sentence: 'Magni’s flesh turned to gleaming diamond, freezing him like a statue.',
    ratio: 0.65,
  });
  assert.equal(diamondMagni.src, '/src/audio-tours/art/magni-diamond-king.webp');
  const restoredMagni = resolveStageCue({
    tour: bronzebeard, stop: bronzebeard.stops[7], stopIndex: 7,
    sentence: 'Restored to warm flesh at last, Magni stood beside his daughter and grandson.',
    ratio: 0.8,
  });
  assert.equal(restoredMagni.src, '/src/audio-tours/art/magni-bronzebeard.webp');

  const xalatath = byId('xalatath-harbinger');
  const bladeXal = resolveStageCue({
    tour: xalatath, stop: xalatath.stops[0], stopIndex: 0,
    sentence: 'A cunning Void entity known as Xal’atath was sealed inside a curved sacrificial dagger.',
    ratio: 0.45,
  });
  assert.equal(bladeXal.src, '/src/audio-tours/art/xalatath-blade.webp');
  assert.equal(bladeXal.model3d?.showcaseSlug, 'xalatath-blade');
  const elfXal = resolveStageCue({
    tour: xalatath, stop: xalatath.stops[1], stopIndex: 1,
    sentence: 'Xal’atath claimed the body of a fallen high elf, Inanis, smiled with violet eyes, and stepped out unbound.',
    ratio: 0.85,
  });
  assert.equal(elfXal.src, '/src/audio-tours/art/xalatath-harbinger-portrait.webp');
  assert.equal(elfXal.model3d?.showcaseSlug, 'xalatath-harbinger');

  const medivh = byId('medivh-last-guardian');
  const youngKhadgar = resolveStageCue({
    tour: medivh, stop: medivh.stops[1], stopIndex: 1,
    sentence: 'To those stone halls came a keen young Kirin Tor apprentice named Khadgar.',
    ratio: 0.55,
  });
  assert.equal(youngKhadgar.src, '/src/audio-tours/art/khadgar-young-apprentice.webp');
  assert.equal(youngKhadgar.model3d, undefined);

  // 6. Anduin Ch 3 S2 ("his father's fallen sword, Shalamayne") must match High King Anduin (not Mawsworn Domination or Sword of Sargeras).
  const anduinShalamayne = resolveStageCue({
    tour: anduin, stop: anduin.stops[2], stopIndex: 2,
    sentence: 'Months later, young King Anduin walked those blackened sands himself and found his father’s fallen sword, Shalamayne.',
    ratio: 0.55,
  });
  assert.equal(anduinShalamayne.src, '/src/audio-tours/art/anduin-young-king.webp');
  assert.equal(anduinShalamayne.model3d?.showcaseSlug, 'anduin-high-king');

  // 6b. Full multi-era 3D progression across Anduin, Arthas, Sylvanas, Thrall, Jaina, Illidan, Medivh, Kael'thas, Deathwing, Bronzebeards.
  assert.equal(resolveStageCue({ tour: anduin, stop: anduin.stops[0], stopIndex: 0, sentence: 'Young Prince Anduin chose the Light over the sword.', ratio: 0.4 }).model3d?.showcaseSlug, 'anduin-boy-king');
  assert.equal(resolveStageCue({ tour: anduin, stop: anduin.stops[5], stopIndex: 5, sentence: 'Dominated in the Maw, Anduin raised Kingsmourne under a dark will.', ratio: 0.5 }).model3d?.showcaseSlug, 'anduin-domination');
  assert.equal(resolveStageCue({ tour: anduin, stop: anduin.stops[6], stopIndex: 6, sentence: 'Beneath Beledar in Hallowfall, Anduin felt the Light answer once more.', ratio: 0.6 }).model3d?.showcaseSlug, 'anduin-tww');

  assert.equal(resolveStageCue({ tour: arthas, stop: arthas.stops[3], stopIndex: 3, sentence: 'Prince Arthas ordered his men to burn the ships.', ratio: 0.4 }).model3d?.showcaseSlug, 'arthas-paladin');
  assert.equal(resolveStageCue({ tour: arthas, stop: arthas.stops[8], stopIndex: 8, sentence: 'Arthas sat upon the glacier as a dark monarch.', ratio: 0.7 }).model3d?.showcaseSlug, 'arthas-lich-king');

  assert.equal(resolveStageCue({ tour: sylvanas, stop: sylvanas.stops[1], stopIndex: 1, sentence: 'Sylvanas rallied the Forsaken under her dark banner.', ratio: 0.4 }).model3d?.showcaseSlug, 'sylvanas-banshee-queen');
  assert.equal(resolveStageCue({ tour: sylvanas, stop: sylvanas.stops[3], stopIndex: 3, sentence: 'Sylvanas stood as Warchief of the Horde.', ratio: 0.4 }).model3d?.showcaseSlug, 'sylvanas-warchief');
  assert.equal(resolveStageCue({ tour: sylvanas, stop: sylvanas.stops[5], stopIndex: 5, sentence: 'Sylvanas tore the crown in two above the frozen spire.', ratio: 0.5 }).model3d?.showcaseSlug, 'sylvanas-mawsworn');
  assert.equal(resolveStageCue({ tour: sylvanas, stop: sylvanas.stops[7], stopIndex: 7, sentence: 'Sylvanas walked forward to rescue every soul from the dark.', ratio: 0.5 }).model3d?.showcaseSlug, 'sylvanas-restored');

  const thrall = byId('thrall-son-of-frostwolf');
  assert.equal(resolveStageCue({ tour: thrall, stop: thrall.stops[2], stopIndex: 2, sentence: 'Thrall led the new Horde as Warchief.', ratio: 0.4 }).model3d?.showcaseSlug, 'thrall-warchief');
  assert.equal(resolveStageCue({ tour: thrall, stop: thrall.stops[4], stopIndex: 4, sentence: 'Thrall answered the elements as World-Shaman.', ratio: 0.5 }).model3d?.showcaseSlug, 'thrall-world-shaman');
  assert.equal(resolveStageCue({ tour: thrall, stop: thrall.stops[6], stopIndex: 6, sentence: 'Thrall returned from quiet exile to answer the call.', ratio: 0.5 }).model3d?.showcaseSlug, 'thrall-modern');

  assert.equal(resolveStageCue({ tour: jaina, stop: jaina.stops[4], stopIndex: 4, sentence: 'The mana bomb bleached Jaina’s hair stark white.', ratio: 0.7 }).model3d?.showcaseSlug, 'jaina-archmage');
  assert.equal(resolveStageCue({ tour: jaina, stop: jaina.stops[5], stopIndex: 5, sentence: 'Jaina stood proud as Lord Admiral.', ratio: 0.8 }).model3d?.showcaseSlug, 'jaina-lord-admiral');

  const illidanSaga = byId('illidan-stormrage');
  assert.equal(resolveStageCue({ tour: illidanSaga, stop: illidanSaga.stops[3], stopIndex: 3, sentence: 'Illidan ruled shattered Outland with twin glaives.', ratio: 0.5 }).model3d?.showcaseSlug, 'illidan-tbc');
  assert.equal(resolveStageCue({ tour: illidanSaga, stop: illidanSaga.stops[4], stopIndex: 4, sentence: 'Illidan broke free from his crystal prison.', ratio: 0.6 }).model3d?.showcaseSlug, 'illidan-legion');

  assert.equal(resolveStageCue({ tour: medivh, stop: medivh.stops[1], stopIndex: 1, sentence: 'Medivh studied ancient tomes alone in his tower.', ratio: 0.2 }).model3d?.showcaseSlug, 'medivh-classic');
  assert.equal(resolveStageCue({ tour: medivh, stop: medivh.stops[4], stopIndex: 4, sentence: 'Medivh flew on raven wings to warn the kingdoms.', ratio: 0.4 }).model3d?.showcaseSlug, 'medivh-raven');

  assert.equal(resolveStageCue({ tour: kael, stop: kael.stops[4], stopIndex: 4, sentence: 'Kael’thas commanded his followers across the nether.', ratio: 0.4 }).model3d?.showcaseSlug, 'kaelthas-tempest-keep');
  assert.equal(resolveStageCue({ tour: kael, stop: kael.stops[5], stopIndex: 5, sentence: 'Kael’thas returned with a green fel crystal embedded in his chest.', ratio: 0.5 }).model3d?.showcaseSlug, 'kaelthas-fel');
  assert.equal(revendrethKael.model3d?.showcaseSlug, 'kaelthas-revendreth');

  assert.equal(resolveStageCue({ tour: deathwing, stop: deathwing.stops[5], stopIndex: 5, sentence: 'Deathwing tore across the skies in volcanic fire.', ratio: 0.5 }).model3d?.showcaseSlug, 'deathwing-cataclysm');
  assert.equal(resolveStageCue({ tour: deathwing, stop: deathwing.stops[6], stopIndex: 6, sentence: 'Deathwing was unmade at the end of the Cataclysm.', ratio: 0.7 }).model3d?.showcaseSlug, 'deathwing-madness');

  assert.equal(diamondMagni.model3d?.showcaseSlug, 'magni-diamond');
  assert.equal(restoredMagni.model3d?.showcaseSlug, 'magni-king');

  // 7. TBC Hellfire Citadel (Magtheridon) must not match WoD Archimonde, and M'uru in Tempest Keep must not match Kil'jaeden.
  const tbcMagtheridon = resolveStageCue({
    tour: kael, stop: kael.stops[3], stopIndex: 3,
    sentence: 'Alongside Lady Vashj, Kael’thas helped Illidan topple the pit lord Magtheridon inside Hellfire Citadel.',
    ratio: 0.6,
  });
  assert.equal(tbcMagtheridon.src, '/src/audio-tours/art/magtheridon.webp');
  const muruCapture = resolveStageCue({
    tour: kael, stop: kael.stops[4], stopIndex: 4,
    sentence: 'Capturing the naaru M’uru and shipping it back to Silvermoon to fuel the Blood Knights, Kael’thas tapped vast manaforges.',
    ratio: 0.45,
  });
  assert.equal(muruCapture.src, '/src/audio-tours/art/kaelthas-prince.webp');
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
    const heard = [];
    const controller = createAudioTours({
      panel,
      onStopHeard(tour, stop) { heard.push(`${tour}/${stop}`); },
      isStopHeard(tour, stop) { return heard.includes(`${tour}/${stop}`); },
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
    storage.set('wowcosmos-audio-resume-v1', JSON.stringify({ 'arthas-menethil': 1, 'sylvanas-windrunner': 3 }));

    const speedButton = selectors.get('[data-audio-tour="speed"]');
    speedButton.dataset.audioTour = 'speed';
    panel.dispatch('click', { target: { closest: sel => (sel === '[data-audio-tour]' ? speedButton : null) } });
    controller.selectStop(2);
    assert.deepEqual(JSON.parse(storage.get('wowcosmos-audio-resume-v1')), { 'arthas-menethil': 2, 'sylvanas-windrunner': 3 });
    assert.equal(narrationAudio.defaultPlaybackRate, 1.25, 'changing media source must preserve the speed preference');

    narrationAudio.currentTime = 40;
    narrationAudio.dispatch('timeupdate');
    assert.equal(heard.length, 0, 'scrubbing beyond the listened threshold cannot mark a chapter heard');
    narrationAudio.played = { length: 1, start: () => 15, end: () => 40 };
    narrationAudio.dispatch('timeupdate');
    assert.equal(heard.length, 1);

    narrationAudio.dispatch('error');
    assert.match(selectors.get('.audio-tour-status').textContent, /Tap Play to retry/);
    assert.equal(controller.isPlaying, false);
    let loadCount = 0;
    narrationAudio.load = () => { loadCount++; narrationAudio.currentTime = 0; };
    const playButton = selectors.get('[data-audio-tour="play"]');
    playButton.dataset.audioTour = 'play';
    panel.dispatch('click', { target: { closest: sel => (sel === '[data-audio-tour]' ? playButton : null) } });
    assert.equal(loadCount, 1);
    assert.equal(narrationAudio.currentTime, 40, 'retry should preserve the chapter position');
    const backAction = { dataset: { audioTour: 'back' } };
    panel.dispatch('click', { target: { closest: sel => (sel === '[data-audio-tour]' ? backAction : null) } });
    controller.startTour('arthas-menethil', null, { autoplay: false });
    assert.equal(narrationAudio.currentTime, 40, 'switching back to the loaded chapter should resume at its current position');
    const replayAction = { dataset: { audioTour: 'replay' } };
    panel.dispatch('click', { target: { closest: sel => (sel === '[data-audio-tour]' ? replayAction : null) } });
    assert.equal(controller.isPlaying, true, 'the intro is playing');
    panel.dispatch('click', { target: { closest: sel => (sel === '[data-audio-tour]' ? playButton : null) } });
    assert.equal(controller.isPlaying, false, 'Pause during the intro does not start the chapter');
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
  assert.equal(audioTours.length, 106);
  assert.equal(totalStops, 619);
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

    controller.close();
    const position = narrationAudio.currentTime;
    narrationAudio.currentTime = 0;
    narrationAudio.dispatch('loadedmetadata');
    assert.equal(navigated.length, 5, 'late metadata cannot move the atlas after closing the tour');
    narrationAudio.currentTime = position;
    controller.open();
    assert.equal(navigated.at(-1).route, '#retail/era/legion/argus', 'reopening restores the current route cue');
    assert.equal(navigated.length, 6);
    assert.equal(narrationAudio.paused, true);
    assert.equal(narrationAudio.currentTime, position);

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

test('createAudioTours switches split raid floors, boss pin focus, and stage boss portraits in lockstep with bossCues', () => {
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

  const scrubber = makeEl({ value: '0', max: '1000' });
  const selectors = new Map([
    ['.audio-tours-picker', makeEl()], ['.audio-tours-player', makeEl()], ['.audio-tours-tabs', makeEl()],
    ['.audio-tours-list', makeEl()], ['.audio-tours-voice', makeEl()], ['.audio-tour-title', makeEl()],
    ['.audio-tour-narrator', makeEl()], ['.audio-tour-progress', makeEl()], ['.audio-tour-stop-era', makeEl()],
    ['.audio-tour-stop-title', makeEl()], ['.audio-tour-stop-place', makeEl()], ['.audio-tour-stops', makeEl()],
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
    const shownArt = [];
    const stage = {
      show(cue, opts) { shownArt.push({ cue, opts }); },
      hide() {},
      clear() {},
      setPaused() {},
      setBook() {},
      showTitleCard() {},
      hideTitleCard() {},
      showOutroCard() {},
      hideOutroCard() {},
    };
    const controller = createAudioTours({
      panel,
      stage,
      navigateStop(stop, _tour, meta) {
        navigated.push({ route: stop.route, floor: stop.floor, bossFocus: stop.bossFocus, bossCue: Boolean(meta?.bossCue) });
      },
    });
    const narrationAudio = createdAudios[0];
    const karazhanTour = audioTours.find(t => t.id === 'raid-karazhan');
    const ch2 = karazhanTour.stops.find(s => s.id === 'attumen-moroes-banquet-ghosts');
    const segs = captionSegments(ch2.narration, 'raid-karazhan/attumen-moroes-banquet-ghosts');

    // Starts on Floor 1 (Servant's Quarters / Livery Stables) with Attumen the Huntsman spotlighted.
    controller.startTour('raid-karazhan', ch2.id, { autoplay: true });
    assert.equal(navigated[0].floor, 1);
    assert.deepEqual(navigated[0].bossFocus, ['Attumen the Huntsman']);

    // Advance to Moroes (sentence 1 -> Floor 3 Banquet Hall).
    narrationAudio.currentTime = (cueTriggerRatio(ch2.bossCues[1], segs) + 0.02) * narrationAudio.duration;
    narrationAudio.dispatch('timeupdate');
    assert.equal(navigated.at(-1).floor, 3);
    assert.deepEqual(navigated.at(-1).bossFocus, ['Moroes']);
    assert.equal(navigated.at(-1).bossCue, true);
    assert.equal(shownArt.at(-1).cue?.title, 'Moroes · Karazhan');
    assert.equal(shownArt.at(-1).opts?.force, true);

    // Advance to Maiden of Virtue (sentence 3 -> Floor 4 Guest Chambers).
    narrationAudio.currentTime = (cueTriggerRatio(ch2.bossCues[2], segs) + 0.02) * narrationAudio.duration;
    narrationAudio.dispatch('timeupdate');
    assert.equal(navigated.at(-1).floor, 4);
    assert.deepEqual(navigated.at(-1).bossFocus, ['Maiden of Virtue']);
    assert.equal(shownArt.at(-1).cue?.title, 'Maiden of Virtue · Karazhan');

    // Scrub back to the start -> reverts cleanly to Floor 1 + Attumen the Huntsman.
    scrubber.value = '50';
    scrubber.dispatch('change');
    assert.equal(navigated.at(-1).floor, 1);
    assert.deepEqual(navigated.at(-1).bossFocus, ['Attumen the Huntsman']);
    assert.equal(shownArt.at(-1).cue?.title, 'Attumen the Huntsman · Karazhan');

    // Verify mid-sentence split-floor transitions in Blackwing Lair Ch4 (Ebonroc f3 -> Flamegor f4)
    // and Icecrown Citadel Ch2 (Gunship f2 -> Deathbringer Saurfang f3).
    const bwlCh4 = audioTours.find(t => t.id === 'raid-blackwing-lair').stops.find(s => s.id === 'broodlord-drakes-gauntlet');
    const bwlSegs = captionSegments(bwlCh4.narration, 'raid-blackwing-lair/broodlord-drakes-gauntlet');
    const flamegorCue = bwlCh4.bossCues.find(c => c.boss === 'Flamegor');
    assert.equal(resolveStopBossCue(bwlCh4, bwlSegs, cueTriggerRatio(flamegorCue, bwlSegs) - 0.01).floor, 3);
    assert.equal(resolveStopBossCue(bwlCh4, bwlSegs, cueTriggerRatio(flamegorCue, bwlSegs) + 0.01).floor, 4);

    const iccCh2 = audioTours.find(t => t.id === 'raid-icecrown-citadel').stops.find(s => s.id === 'lower-spire-marrowgar-saurfang');
    const iccSegs = captionSegments(iccCh2.narration, 'raid-icecrown-citadel/lower-spire-marrowgar-saurfang');
    const saurfangCue = iccCh2.bossCues.find(c => c.boss === 'Deathbringer Saurfang');
    assert.equal(resolveStopBossCue(iccCh2, iccSegs, cueTriggerRatio(saurfangCue, iccSegs) - 0.01).floor, 2);
    assert.equal(resolveStopBossCue(iccCh2, iccSegs, cueTriggerRatio(saurfangCue, iccSegs) + 0.01).floor, 3);

    controller.stop();
  } finally {
    globalThis.Audio = origAudio;
    globalThis.localStorage = origLocalStorage;
  }
});

test('recommendNextTours traverses all 106 tours in canonical forward order with zero repeats or 2-tour loops', () => {
  const playlist = orderedAudioTours(audioTours);
  assert.equal(playlist.length, 106);
  assert.equal(new Set(playlist.map(t => t.id)).size, 106);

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
      assert.equal(visited.length, 106, `${startId}/${modeName} visits 106 tours`);
      assert.equal(new Set(visited).size, 106, `${startId}/${modeName} visits all 106 unique tours without looping`);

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
      assert.equal(new Set(sessionVisited).size, 106, `${startId}/${modeName} session visits all 106 unique tours`);
    }
  }
});

test('audioTourPlacements covers all 106 audio tours with valid atlas IDs and <= 3 tours per view', () => {
  const tourIds = new Set(audioTours.map(t => t.id));
  const mappedIds = new Set(Object.keys(audioTourPlacements));
  assert.equal(mappedIds.size, tourIds.size, 'every audio tour is mapped');
  for (const id of tourIds) {
    assert.ok(Array.isArray(audioTourPlacements[id]) && audioTourPlacements[id].length > 0, `${id} has at least one placement`);
  }
  for (const id of mappedIds) {
    assert.ok(tourIds.has(id), `mapped tour ${id} exists in audioTours`);
  }

  // Collect every valid region, zone, and city ID across Retail (all eras), Classic, and Forever
  const validRegions = new Set();
  const validZones = new Set();
  const validCities = new Set();
  for (const ed of Object.values(editions)) {
    for (const r of ed.regions) validRegions.add(r.id);
    for (const z of ed.zones) (z.kind === 'capital' ? validCities : validZones).add(z.id);
  }
  for (const exp of expansions) {
    const cat = catalogForExpansion(editions.retail, exp);
    for (const r of cat.regions) validRegions.add(r.id);
    for (const z of cat.zones) (z.kind === 'capital' ? validCities : validZones).add(z.id);
  }

  const allTargets = new Map();
  for (const [tourId, targets] of Object.entries(audioTourPlacements)) {
    for (const target of targets) {
      if (target.kind === 'region') assert.ok(validRegions.has(target.id), `${tourId}: invalid region "${target.id}"`);
      if (target.kind === 'zone') assert.ok(validZones.has(target.id), `${tourId}: invalid zone "${target.id}"`);
      if (target.kind === 'city') assert.ok(validCities.has(target.id), `${tourId}: invalid city "${target.id}"`);
      const k = `${target.kind}:${target.id || ''}`;
      allTargets.set(k, target);
    }
  }

  // No view exceeds 3 simultaneous tours across any expansion era
  const allExpansionIds = ['forever', ...expansions.map(e => e.id)];
  for (const [key, target] of allTargets) {
    for (const expId of allExpansionIds) {
      const view = target.kind === 'worlds'
        ? { worlds: true, expansionId: expId }
        : target.kind === 'world'
          ? { expansionId: expId }
          : { [target.kind]: target.id, expansionId: expId };
      const matches = audioToursForView(view);
      assert.ok(matches.length <= 3, `${key} @ ${expId} has ${matches.length} tours (max 3): ${matches.map(m => m.id).join(', ')}`);
    }
  }

  // Spot-check key raid, continent, zone, city, world, and worlds views
  assert.deepEqual(audioToursForView({ region: 'karazhan', expansionId: 'midnight' }).map(t => t.id), ['raid-karazhan']);
  assert.deepEqual(audioToursForView({ zone: 'antorus', region: 'argus', expansionId: 'midnight' }).map(t => t.id), ['raid-antorus']);
  assert.deepEqual(audioToursForView({ region: 'naxxramas-classic', expansionId: 'classic' }).map(t => t.id), ['raid-naxxramas']);
  assert.deepEqual(audioToursForView({ zone: 'firelands-raid', region: 'firelands', expansionId: 'midnight' }).map(t => t.id), ['raid-firelands']);
  assert.deepEqual(audioToursForView({ region: 'pandaria', expansionId: 'midnight' }).map(t => t.id), ['pandaria-mists', 'expansion-mists']);
  assert.deepEqual(audioToursForView({ zone: 'icecrown', region: 'northrend', expansionId: 'midnight' }).map(t => t.id), ['arthas-menethil']);
  assert.deepEqual(audioToursForView({ city: 'stormwind', expansionId: 'forever' }).map(t => t.id), ['anduin-wrynn', 'stormwind-first-war']);
  assert.deepEqual(audioToursForView({ expansionId: 'mists' }).map(t => t.id), ['expansion-mists']);
  assert.deepEqual(audioToursForView({ worlds: true, expansionId: 'midnight' }).map(t => t.id), ['great-dark-beyond', 'sargeras-burning-crusade']);

  // Verify category label helper covers raid-chronicle cleanly
  assert.equal(audioTourCategoryLabel('raid-chronicle'), 'Raid Lore Tour');
  assert.equal(audioTourCategoryLabel('character-saga'), 'Character Saga');
  assert.equal(audioTourCategoryLabel('world-chronicle'), 'World Chronicle');
  assert.equal(audioTourCategoryLabel('expansion-story'), 'Expansion Story');
});

test('contextual map-actions audio tour trigger and popover menu follow modern web markup & hiding rules', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<button id="map-tour-open" class="map-tour-open" type="button" hidden>/);
  assert.match(html, /<div id="map-tour-menu" class="map-tour-menu" popover="auto">/);
  assert.match(html, /<div class="map-tour-menu-list" focusgroup="menu nomemory" aria-labelledby="map-tour-menu-title"><\/div>/);
  assert.doesNotMatch(html, /id="map-tour-menu"[^>]*role="menu"/, 'focusgroup menu omits hardcoded role="menu" in shared HTML');

  const audioCss = readFileSync(new URL('../src/audio-tours.css', import.meta.url), 'utf8');
  const cinematicCss = readFileSync(new URL('../src/cinematic-mode.css', import.meta.url), 'utf8');
  assert.match(audioCss, /@supports \(position-area: block-start\)/);
  assert.match(audioCss, /position-try-fallbacks:\s*flip-block,\s*flip-inline,\s*flip-block flip-inline/);
  assert.match(audioCss, /#map-tour-menu/);
  assert.match(cinematicCss, /#map-tour-menu/);

  const audioJs = readFileSync(new URL('../src/audio-tours.js', import.meta.url), 'utf8');
  assert.match(audioJs, /fromBeginning = false/);
});

test('Invasion Points, Dungeons & Raids filter UI, and instance map pins are hidden during Audio Tours and Cinematic Mode without altering user filter state', () => {
  const audioCss = readFileSync(new URL('../src/audio-tours.css', import.meta.url), 'utf8');
  const cinematicCss = readFileSync(new URL('../src/cinematic-mode.css', import.meta.url), 'utf8');
  const globeSrc = readFileSync(new URL('../src/globe.js', import.meta.url), 'utf8');
  const overlaysSrc = readFileSync(new URL('../src/globe-overlays.js', import.meta.url), 'utf8');
  const appSrc = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');

  for (const selector of ['.legion-invasions', '.instances-filter', '.instance-hub-popover', '.instance-floor-bar', '.instance-pin']) {
    const pattern = new RegExp(`\\.workspace:is\\(\\[data-audio-tour-immersive\\],\\s*\\[data-cinematic\\]\\)\\s*:is\\([\\s\\S]*?${selector.replace('.', '\\.')}`);
    assert.match(audioCss, pattern, `audio-tours.css hides ${selector} in audio tour and cinematic modes`);
    const launchPattern = new RegExp(`html\\[data-audio-tour-launching="true"\\]\\s*\\.workspace\\s*:is\\([\\s\\S]*?${selector.replace('.', '\\.')}`);
    assert.match(audioCss, launchPattern, `audio-tours.css hides ${selector} on ?tour= launch`);
  }
  assert.match(cinematicCss, /\.legion-invasions[\s\S]*?\.instances-filter/);

  // Globe suppresses invasion picker and instance entrance pins during cinematic/audio tour while keeping state.instancesFilter intact
  assert.match(globeSrc, /invasionPicker\(!state\.cinematic && !state\.audioTour\?\.tour && \(region\?\.invasionPoint \|\| brokenWorld && !state\.zone\), region\?\.id\)/);
  assert.match(globeSrc, /const filter = state\.cinematic \|\| state\.audioTour\?\.tour \? 'off' : \(state\.instancesFilter \|\| 'all'\);/);
  assert.match(overlaysSrc, /if \(state\.cinematic \|\| state\.audioTour\?\.tour \|\| state\.edition === 'retail' \|\| state\.instancesFilter !== 'off'\) return '';/);

  // App hides filter bar & closes hub popover during cinematic/audio tour and restores via renderInstancesFilter without mutating state.instancesFilter
  assert.match(appSrc, /instancesFilterEl\.hidden = state\.worlds \|\| inInstance \|\| Boolean\(state\.cinematic\) \|\| Boolean\(state\.audioTour\?\.tour\);/);
  const filterWrites = appSrc.match(/state\.instancesFilter\s*=/g) || [];
  assert.equal(filterWrites.length, 1, 'state.instancesFilter is only mutated on explicit user filter clicks');
});

test('all audio tour stage artworks exist on disk, credit official Blizzard vs WoWCosmos Concept Art accurately, and resolve all new era scenes', async () => {
  const stageSrc = readFileSync(new URL('../src/audio-tour-stage.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const audioCss = readFileSync(new URL('../src/audio-tours.css', import.meta.url), 'utf8');

  // 1. Every referenced /src/audio-tours/art/*.webp asset exists on disk
  const artRefs = [...new Set([...stageSrc.matchAll(/\/src\/audio-tours\/art\/[a-z0-9._-]+\.webp/gi)].map(m => m[0]))];
  assert.ok(artRefs.length >= 150, `Expected rich stage artwork catalog, found ${artRefs.length}`);
  for (const rel of artRefs) {
    assert.ok(existsSync(new URL(`..${rel}`, import.meta.url)), `Missing stage artwork file on disk: ${rel}`);
  }

  // 2. Attribution UI markup & styles exist for Official Art link vs WoWCosmos Concept Art badge
  assert.match(html, /<a class="audio-stage-credit-link" target="_blank" rel="noopener noreferrer" hidden><\/a>/);
  assert.match(audioCss, /\.audio-stage-credit-link\b/);
  assert.match(audioCss, /\[data-art-source="wowcosmos"\]/);
  assert.match(audioCss, /\[data-art-source="atlas"\]/);

  // 3. Stage controller renders linked Official Art credit for Blizzard cues and distinct WoWCosmos Concept Art pill for generated art
  const { createAudioTourStage } = await import('../src/audio-tour-stage.js');
  const makeEl = () => ({
    hidden: false,
    textContent: '',
    href: '',
    src: '',
    alt: '',
    dataset: {},
    attrs: {},
    style: { setProperty() {} },
    classList: { add() {}, remove() {}, contains() { return false; } },
    setAttribute(k, v) { this.attrs[k] = v; },
    removeAttribute(k) { delete this.attrs[k]; if (k === 'href') this.href = ''; },
    addEventListener() {},
  });
  const elements = {
    '[data-stage-slot="a"]': makeEl(),
    '[data-stage-slot="b"]': makeEl(),
    '.audio-stage-title': makeEl(),
    '.audio-stage-credit': makeEl(),
    '.audio-stage-credit-link': makeEl(),
    '.audio-stage-cta': makeEl(),
    '.audio-stage-link': makeEl(),
  };
  const container = {
    ...makeEl(),
    querySelector: sel => elements[sel] || null,
  };
  const origImage = globalThis.Image;
  const origRaf = globalThis.requestAnimationFrame;
  globalThis.Image = class {
    set src(v) {
      this._src = v;
      this.naturalWidth = 1360;
      this.naturalHeight = 759;
      this.onload?.();
    }
  };
  globalThis.requestAnimationFrame = fn => fn();
  try {
    const stage = createAudioTourStage(container);
    stage.show({
      src: '/src/audio-tours/art/arthas-prince.webp',
      title: 'Prince Arthas Menethil',
      credit: 'Blizzard Entertainment',
      kind: 'character',
    }, { immediate: true });
    assert.equal(container.dataset.artSource, 'official');
    assert.equal(elements['.audio-stage-credit-link'].hidden, false);
    assert.equal(elements['.audio-stage-credit-link'].href, 'https://worldofwarcraft.blizzard.com/');
    assert.equal(elements['.audio-stage-credit-link'].textContent, 'Official Art · Blizzard Entertainment ↗');
    assert.equal(elements['.audio-stage-credit'].hidden, true);

    stage.clear();
    stage.show({
      src: '/src/audio-tours/art/anduin-high-king-stormwind.webp',
      title: 'High King Anduin Wrynn of Stormwind',
      credit: 'WoWCosmos Concept Art',
      kind: 'concept',
    }, { immediate: true });
    assert.equal(container.dataset.artSource, 'wowcosmos');
    assert.equal(elements['.audio-stage-credit-link'].hidden, true);
    assert.equal(elements['.audio-stage-credit'].hidden, false);
    assert.equal(elements['.audio-stage-credit'].textContent, 'WoWCosmos Concept Art');

    stage.clear();
    stage.show({
      src: '/src/argus-skybox.webp',
      title: 'Eredath, Argus',
      credit: 'WoWCosmos Atlas',
      kind: 'concept',
    }, { immediate: true });
    assert.equal(container.dataset.artSource, 'atlas');
    assert.equal(elements['.audio-stage-credit-link'].hidden, true);
    assert.equal(elements['.audio-stage-credit'].textContent, 'WoWCosmos Atlas');
    stage.clear();
  } finally {
    globalThis.Image = origImage;
    globalThis.requestAnimationFrame = origRaf;
  }

  // 4. Verify all 17 new WoWCosmos Concept Art cues resolve cleanly and Pandaria Y'Shaarj never leaks to Xal'atath
  const byId = id => audioTours.find(t => t.id === id);
  const stopOf = (tid, sid) => {
    const tour = byId(tid);
    const stopIndex = tour.stops.findIndex(s => s.id === sid);
    return { tour, stop: tour.stops[stopIndex], stopIndex };
  };
  const checks = [
    [stopOf('anduin-wrynn', 'stormwind-boy-king'), 'Anduin Wrynn: The Lion’s Burden, an audio tour by WoWCosmos.', '/src/audio-tours/art/anduin-boy-king.webp'],
    [stopOf('anduin-wrynn', 'lordaeron-siege'), 'When blight swallowed his front lines, the young king dropped his helm, raised his hands to the sky, and called down a dome of radiant Light.', '/src/audio-tours/art/anduin-high-king-stormwind.webp'],
    [stopOf('anduin-wrynn', 'lordaeron-siege'), 'After the ashes of Teldrassil darkened the western sea, Anduin marched the Alliance across the blighted hills of Tirisfal to confront Sylvanas Windrunner at the gates of Lordaeron.', '/src/audio-tours/art/battle-for-lordaeron.webp'],
    [stopOf('anduin-wrynn', 'maw-domination'), 'Abducted from Stormwind by winged Mawsworn and dragged into the abyss of the Maw, Anduin was forced to wield Kingsmourne.', '/src/audio-tours/art/anduin-domination.webp'],
    [stopOf('sylvanas-windrunner', 'teldrassil-burning'), 'Flames swallowed the towering boughs and thousands of innocents inside.', '/src/audio-tours/art/sylvanas-warchief.webp'],
    [stopOf('sylvanas-windrunner', 'icecrown-shattered-sky'), 'Instead of crowning herself Lich Queen, she snapped the helm clean in two.', '/src/audio-tours/art/sylvanas-mawsworn.webp'],
    [stopOf('thrall-son-of-frostwolf', 'orgrimmar-new-horde'), 'Warchief Thrall raised the new Horde in Orgrimmar.', '/src/audio-tours/art/thrall-warchief.webp'],
    [stopOf('kaelthas-sunstrider', 'queldanas-sunwell-fall'), 'Kael’thas returned to Magisters’ Terrace with a green fel crystal embedded in his chest.', '/src/audio-tours/art/kaelthas-fel.webp'],
    [stopOf('jaina-proudmoore', 'boralus-lord-admiral'), 'Forgiven by her mother, Jaina rose as Lord Admiral commanding the Kul Tiran fleet.', '/src/audio-tours/art/jaina-lord-admiral.webp'],
    [stopOf('xalatath-harbinger', 'isle-of-dorn-dark-heart'), 'Channeling the Dark Heart, Xal’atath shattered Dalaran above the Isle of Dorn.', '/src/audio-tours/art/xalatath-dalaran.webp'],
    [stopOf('medivh-last-guardian', 'tirisfal-raven-prophet'), 'Cloaked in tattered robes and shifting into the shape of a great black raven prophet, Medivh warned Lordaeron.', '/src/audio-tours/art/medivh-raven-prophet.webp'],
    [stopOf('illidan-stormrage', 'mardum-sargerite-keystone'), 'Illidan sent his Illidari across the Twisting Nether to the shattered prison world of Mardum to seize the Sargerite Keystone.', '/src/audio-tours/art/the-fel-hammer.webp'],
    [stopOf('expansion-legion', 'argus-antorus-pantheon'), 'Aboard the Vindicaar starship, the Army of the Light struck across Argus.', '/src/audio-tours/art/the-vindicaar.webp'],
    [stopOf('raid-the-eye', 'netherstorm-tempest-keep-sky'), 'High above the arcane rifts of Netherstorm hovers Tempest Keep.', '/src/audio-tours/art/tempest-keep.webp'],
    [stopOf('war-of-the-three-hammers', 'grim-batol-modgud-curse'), 'With her dying breath, Modgud cursed Grim Batol forever.', '/src/audio-tours/art/grim-batol.webp'],
    [stopOf('war-of-the-three-hammers', 'searing-gorge-shattering'), 'His reckless spell tore the Redridge Mountains apart, blasting open the ash-choked wastes of the Searing Gorge.', '/src/audio-tours/art/searing-gorge.webp'],
    [stopOf('pandaria-mists', 'jade-forest-arrival'), 'Pandaria: Beyond the Parted Mists, an audio tour by WoWCosmos.', '/src/audio-tours/art/jade-forest.webp'],
  ];
  for (const [ctx, sentence, expectedSrc] of checks) {
    const cue = resolveStageCue({ ...ctx, sentence, ratio: 0.5 });
    assert.equal(cue?.src, expectedSrc, `Expected ${expectedSrc} for "${sentence.slice(0, 50)}"`);
    assert.equal(cue?.credit, 'WoWCosmos Concept Art', `Expected WoWCosmos Concept Art credit for ${expectedSrc}`);
  }

  // Pandaria Y'Shaarj's "dark heart" must resolve to Y'Shaarj / Garrosh, NEVER Xal'atath
  const pandariaStop = stopOf('pandaria-mists', 'vale-eternal-blossoms');
  const yshaarjHeart = resolveStageCue({
    ...pandariaStop,
    sentence: 'Scarred when Garrosh Hellscream unleashed Y’Shaarj’s dark heart, the golden Vale still endures.',
    ratio: 0.65,
  });
  assert.notEqual(yshaarjHeart?.src, '/src/audio-tours/art/xalatath-dalaran.webp');
  assert.notEqual(yshaarjHeart?.src, '/src/audio-tours/art/xalatath-harbinger-portrait.webp');
});
