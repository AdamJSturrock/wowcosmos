import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasRoute } from '../src/atlas-url.js';
import { sharePayload } from '../src/share.js';
import { socialDestination, socialPath } from '../src/social-catalog.js';

const origin = 'https://wowcosmos.com';

test('a moon share retains the selected era and includes destination hashtags', () => {
  const destination = socialDestination('#retail/era/legion/worlds/moon/white-lady');
  const payload = sharePayload(destination, origin);
  const deepLink = origin + socialPath(destination) + destination.hash;
  const x = new URL(payload.x);
  const bluesky = new URL(payload.bluesky);
  const reddit = new URL(payload.reddit);

  assert.equal(payload.url, deepLink);
  const { pathname, hash } = new URL(payload.url);
  assert.equal(atlasRoute(pathname, hash, null), destination.hash);
  const { pathname: frenchPath, hash: frenchHash } = new URL(sharePayload(destination, origin, 'fr').url);
  assert.equal(atlasRoute(frenchPath, frenchHash, null), destination.hash);
  assert.match(frenchPath, /^\/fr\//);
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

test('a patch event share produces its clean patch URL and relive caption', () => {
  const destination = socialDestination('#retail/era/cataclysm/event/patch-4-2');
  const payload = sharePayload(destination, origin);
  assert.equal(payload.url, `${origin}/cataclysm/patch-4-2/`);
  assert.equal(payload.title, 'Patch 4.2: Rage of the Firelands · WoWCosmos');
  assert.match(payload.post, /^Relive Patch 4\.2: Rage of the Firelands in WoWCosmos\./);
  assert.equal(new URL(payload.x).searchParams.get('url'), `${origin}/cataclysm/patch-4-2/`);

  const frPayload = sharePayload(destination, origin, 'fr');
  assert.equal(frPayload.url, `${origin}/fr/cataclysm/patch-4-2/`);
  assert.match(frPayload.post, /patch 4\.2/i);
});

test('copying an instance on a non-default floor preserves the floor and historical route', () => {
  const hash = '#retail/era/burning-crusade/karazhan';
  const entry = socialDestination(hash);
  const floor = new URL(sharePayload(entry, origin, 'es', { floor: 4 }).url);
  assert.equal(atlasRoute(floor.pathname, floor.hash, null), hash);
  assert.equal(floor.searchParams.get('floor'), '4');
  const ground = new URL(sharePayload(entry, origin, 'es', { floor: 1 }).url);
  assert.equal(ground.search, '');
});

test('sharing a selected boss keeps the locale, floor, and historical era', () => {
  const hash = '#retail/era/cataclysm/deadmines-dungeon';
  const entry = socialDestination(hash);
  const url = new URL(sharePayload(entry, origin, 'fr', { floor: 2, bossId: 95 }).url);
  assert.equal(atlasRoute(url.pathname, url.hash, null), hash);
  assert.equal(url.searchParams.get('floor'), '2');
  assert.equal(url.searchParams.get('boss'), '95');
  assert.match(url.pathname, /^\/fr\//);
});
