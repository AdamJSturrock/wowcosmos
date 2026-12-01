import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { zoneMusic, eraZoneMusic, musicForPlace } from '../src/zone-music.js';

test('zoneMusic and eraZoneMusic entries have valid YouTube IDs, titles, and channels', () => {
  const entries = Object.entries(zoneMusic);
  assert.ok(entries.length >= 150, `Expected at least 150 zone music entries, got ${entries.length}`);

  for (const [zoneId, track] of entries) {
    assert.match(track.videoId, /^[a-zA-Z0-9_-]{11}$/, `Invalid YouTube videoId for ${zoneId}: ${track.videoId}`);
    assert.equal(typeof track.title, 'string', `Missing title for ${zoneId}`);
    assert.ok(track.title.trim().length > 0, `Empty title for ${zoneId}`);
    assert.equal(typeof track.channel, 'string', `Missing channel for ${zoneId}`);
    assert.ok(track.channel.trim().length > 0, `Empty channel for ${zoneId}`);
  }

  const eraEntries = Object.entries(eraZoneMusic);
  assert.ok(eraEntries.length >= 15, `Expected at least 15 era-specific music overrides, got ${eraEntries.length}`);
  for (const [zoneId, variants] of eraEntries) {
    for (const [era, track] of Object.entries(variants)) {
      assert.match(track.videoId, /^[a-zA-Z0-9_-]{11}$/, `Invalid era YouTube videoId for ${zoneId}/${era}: ${track.videoId}`);
      assert.equal(typeof track.title, 'string', `Missing title for ${zoneId}/${era}`);
      assert.ok(track.title.trim().length > 0, `Empty title for ${zoneId}/${era}`);
      assert.equal(typeof track.channel, 'string', `Missing channel for ${zoneId}/${era}`);
      assert.ok(track.channel.trim().length > 0, `Empty channel for ${zoneId}/${era}`);
    }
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

test('musicForPlace resolves era-specific tracks for Classic vs Cataclysm/Retail/Midnight', () => {
  // Backwards compatibility: 1-arg returns Classic/base track
  assert.equal(musicForPlace('orgrimmar').videoId, musicForPlace('orgrimmar', 'classic', 'classic').videoId);
  assert.equal(musicForPlace('orgrimmar').videoId, musicForPlace('orgrimmar', 'forever', 'forever').videoId);
  assert.equal(musicForPlace('orgrimmar').videoId, musicForPlace('orgrimmar', 'retail', 'wrath').videoId);

  // Classic vs Retail/Midnight distinct tracks
  for (const id of ['orgrimmar', 'stormwind-city', 'silithus', 'thousand-needles', 'hillsbrad-foothills', 'azshara']) {
    const classicTrack = musicForPlace(id, 'classic', 'classic');
    const retailTrack = musicForPlace(id, 'retail', 'midnight');
    assert.ok(classicTrack?.videoId && retailTrack?.videoId, id);
    assert.notEqual(classicTrack.videoId, retailTrack.videoId, `${id} should differ between Classic and Retail`);
  }

  // Darkshore has 3 distinct eras: Classic, Cataclysm, and BfA/Midnight
  const darkshoreClassic = musicForPlace('darkshore', 'classic', 'classic');
  const darkshoreCata = musicForPlace('darkshore', 'retail', 'cataclysm');
  const darkshoreBfa = musicForPlace('darkshore', 'retail', 'midnight');
  assert.equal(new Set([darkshoreClassic.videoId, darkshoreCata.videoId, darkshoreBfa.videoId]).size, 3);

  // Quel'Thalas TBC vs Midnight
  assert.notEqual(
    musicForPlace('silvermoon-city', 'retail', 'burning-crusade').videoId,
    musicForPlace('silvermoon-city', 'retail', 'midnight').videoId,
  );
  assert.notEqual(
    musicForPlace('eversong-woods', 'retail', 'burning-crusade').videoId,
    musicForPlace('eversong-woods', 'retail', 'midnight').videoId,
  );
});

test('index.html includes lore-music containers in both lore drawer and dialog', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const matches = html.match(/<section class="lore-music" hidden><\/section>/g) || [];
  assert.equal(matches.length, 2, 'Expected .lore-music container in both #place-lore and #location-lore');
});
