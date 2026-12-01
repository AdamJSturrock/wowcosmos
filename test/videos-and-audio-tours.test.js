import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import { booksById } from '../scripts/library-catalog.js';
import { applyPronunciationLexicon } from '../scripts/pronunciation-lexicon.js';
import { renderVideosPage } from '../scripts/videos-page.js';
import { audioTours, audioTourVoice, audioTourVoices, voiceForTour } from '../src/audio-tours-data.js';
import { captionSegments } from '../src/audio-tours.js';
import {
  creatorById, loreVideos, podcastCallout, videoCollections, videoCreators, videoTopics,
  videosForPlace, youtubeEmbedUrl, youtubeThumbUrl,
} from '../src/lore-videos.js';
import { socialDestination } from '../src/social-catalog.js';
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

test('videos page renders click-to-load facades, navigation next to Merchandise, and podcast callout', () => {
  const html = renderVideosPage('https://atlas.example');
  assert.match(html, /<link rel="canonical" href="https:\/\/atlas\.example\/videos\/">/);
  assert.match(html, /href="\/videos\/" aria-current="page">Videos<\/a><a href="\/merchandise\/">Merchandise<\/a>/);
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

  // Pronunciation lexicon preserves canon spellings in captions while mapping Warcraft proper nouns for TTS
  assert.match(applyPronunciationLexicon('Prince Arthas rode through Tirisfal to Stratholme and Quel’Thalas.'), /Teer-iss-fall/);
  assert.match(applyPronunciationLexicon('Kel’Thuzad and Sylvanas faced Sargeras in Ahn’Qiraj.'), /Kel-thoo-zahd/);

  const seenAudio = new Set();

  for (const tour of audioTours) {
    assert.ok(tour.stops.length >= 4 && tour.stops.length <= 12, tour.id);
    assert.ok(tour.category === 'character-saga' || tour.category === 'world-chronicle', tour.id);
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
});
