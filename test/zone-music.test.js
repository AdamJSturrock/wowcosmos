import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { zoneMusic, musicForPlace } from '../src/zone-music.js';

test('zoneMusic entries have valid YouTube IDs, titles, and channels', () => {
  const entries = Object.entries(zoneMusic);
  assert.ok(entries.length >= 150, `Expected at least 150 zone music entries, got ${entries.length}`);

  for (const [zoneId, track] of entries) {
    assert.match(track.videoId, /^[a-zA-Z0-9_-]{11}$/, `Invalid YouTube videoId for ${zoneId}: ${track.videoId}`);
    assert.equal(typeof track.title, 'string', `Missing title for ${zoneId}`);
    assert.ok(track.title.trim().length > 0, `Empty title for ${zoneId}`);
    assert.equal(typeof track.channel, 'string', `Missing channel for ${zoneId}`);
    assert.ok(track.channel.trim().length > 0, `Empty channel for ${zoneId}`);
  }
});

test('musicForPlace resolves iconic zones and expansion variants', () => {
  assert.ok(musicForPlace('elwynn-forest')?.videoId);
  assert.ok(musicForPlace('grizzly-hills')?.videoId);
  assert.ok(musicForPlace('nagrand')?.videoId);
  assert.ok(musicForPlace('nagrand-draenor')?.videoId);
  assert.notEqual(
    musicForPlace('nagrand').videoId,
    musicForPlace('nagrand-draenor').videoId,
    'Outland Nagrand and Draenor Nagrand should have distinct tracks',
  );
  assert.notEqual(
    musicForPlace('shadowmoon-valley').videoId,
    musicForPlace('shadowmoon-valley-draenor').videoId,
    'Outland Shadowmoon Valley and Draenor Shadowmoon Valley should have distinct tracks',
  );
  assert.equal(musicForPlace('nonexistent-zone-id'), null);
  assert.equal(musicForPlace(''), null);
});

test('index.html includes lore-music containers in both lore drawer and dialog', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const matches = html.match(/<section class="lore-music" hidden><\/section>/g) || [];
  assert.equal(matches.length, 2, 'Expected .lore-music container in both #place-lore and #location-lore');
});
