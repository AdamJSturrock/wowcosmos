import test from 'node:test';
import assert from 'node:assert/strict';
import { sharePayload } from '../src/share.js';
import { socialDestination, socialPath } from '../src/social-catalog.js';

const origin = 'https://wowcosmos.com';

test('a moon share retains the selected era and includes destination hashtags', () => {
  const destination = socialDestination('#retail/era/legion/worlds/moon/white-lady');
  const payload = sharePayload(destination, origin);
  const deepLink = origin + socialPath(destination);
  const x = new URL(payload.x);
  const bluesky = new URL(payload.bluesky);
  const reddit = new URL(payload.reddit);

  assert.equal(payload.url, deepLink);
  assert.equal(new URL(payload.url).hash, '');
  assert.match(payload.post, /#WhiteLady\b/);
  assert.match(payload.post, /#Azeroth\b/);
  assert.equal(x.searchParams.get('url'), deepLink);
  assert.equal(x.searchParams.get('hashtags'), destination.hashtags.join(','));
  assert.equal(bluesky.searchParams.get('text'), payload.post);
  assert.equal(reddit.searchParams.get('url'), deepLink);
  assert.equal(reddit.searchParams.get('title'), 'White Lady · WoWCosmos');
});

test('the home post points to the atlas root', () => {
  const payload = sharePayload(socialDestination(''), origin);
  assert.equal(payload.url, origin + '/atlas/');
  assert.equal(payload.title, 'WoWCosmos');
  assert.match(payload.post, /^Explore the Warcraft cosmos in WoWCosmos\./);
});
