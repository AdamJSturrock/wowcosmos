import assert from 'node:assert/strict';
import test from 'node:test';
import { waitForAtlasArtwork } from '../src/atlas-loading.js';
import { atlasNavigationUrl, atlasRoute, atlasUrl, clearQuestSearch, instanceFloorFromSearch, instanceFloorSearch, questIdFromSearch, streetViewPanoOptions, streetViewSearch, tourExitUrl, tourSearch } from '../src/atlas-url.js';

test('back from an audio tour leaves the browser destination intact', () => {
  assert.equal(tourExitUrl('#classic/kalimdor', '?ref=home'), null);
  assert.equal(tourExitUrl('#classic/kalimdor', '?tour=arthas-menethil&stop=stratholme&ref=home'), '/classic/kalimdor/?ref=home');
});

test('an exact era link preserves the route without browser history state', () => {
  const legion = '#retail/era/legion/eastern-kingdoms/elwynn-forest';
  const historyUrl = new URL(atlasNavigationUrl(legion, '?ref=era', 'es'), 'https://wowcosmos.com');
  assert.equal(historyUrl.pathname + historyUrl.search, atlasUrl(legion, '?ref=era', 'es'));
  assert.notEqual(atlasRoute(historyUrl.pathname, '', null), legion);
  assert.equal(atlasRoute(historyUrl.pathname, historyUrl.hash, null), legion);
  assert.equal(atlasNavigationUrl('#classic/kalimdor', '?ref=era', 'en'), '/classic/kalimdor/?ref=era');
  assert.equal(atlasNavigationUrl('#retail/worlds', '', 'en'), '/atlas/');
});

test('starting another stop preserves autoplay=0 across reloads and exiting removes it', () => {
  const initial = '?tour=arthas-menethil&autoplay=0&ref=share';
  const next = tourSearch(initial, 'arthas-menethil', 'stratholme');
  assert.equal(new URLSearchParams(next).get('autoplay'), '0');
  assert.equal(new URLSearchParams(next).get('stop'), 'stratholme');
  assert.equal(tourSearch(next), '?ref=share');
});

test('instance floor query accepts only positive integers and leaves the first floor clean', () => {
  assert.equal(instanceFloorFromSearch('?floor=4'), 4);
  for (const invalid of ['','0', '-1', '2.5', '2e1', '%20', '9007199254740992']) {
    assert.equal(instanceFloorFromSearch('?floor=' + invalid), null);
  }
  assert.equal(instanceFloorSearch('?ref=abc&sv=node', 4), '?ref=abc&sv=node&floor=4');
  assert.equal(instanceFloorSearch('?floor=4&ref=abc', 1), '?ref=abc');
  assert.equal(instanceFloorSearch('?floor=4&floor=9&ref=abc', 4), '?floor=4&ref=abc');
});

test('a shared quest link uses a single numeric ID and leaves other options intact', () => {
  assert.equal(questIdFromSearch('?quest=4921&ref=guide'), 4921);
  for (const invalid of ['', '0', '01', '-1', '1e2', '2.5', '1234567890', '4&quest=7']) {
    assert.equal(questIdFromSearch('?quest=' + invalid), null);
  }
  assert.equal(questIdFromSearch('?ref=guide'), null);
  assert.equal(clearQuestSearch('?quest=4921&ref=guide'), '?ref=guide');
  assert.equal(clearQuestSearch('?quest=4921'), '');
});

test('blank panorama camera parameters keep the location defaults', () => {
  const options = search => streetViewPanoOptions(new URLSearchParams(search));
  assert.deepEqual(options('?yaw=&pitch=%20&fov=0'), {
    initialYawDeg: undefined,
    initialPitchDeg: undefined,
    initialFov: undefined,
  });
  assert.deepEqual(options('?yaw=0&pitch=-12&fov=70'), {
    initialYawDeg: 0,
    initialPitchDeg: -12,
    initialFov: 70,
  });
});

test('Street View clears stale camera and 3D links, preserving unrelated options', () => {
  const spot = 'kalimdor,1372,-4374,355';
  const live = streetViewSearch('?ref=link&sv=old&yaw=10&pitch=20&fov=60', null, spot);
  assert.equal(new URLSearchParams(live).get('sv3d'), spot);
  assert.equal(streetViewSearch(live), '?ref=link');
  assert.equal(streetViewSearch(live, 'ek-northshire-abbey'), '?ref=link&sv=ek-northshire-abbey');
  const pano = '?ref=link&sv=old&yaw=10&pitch=20&fov=60';
  assert.equal(new URLSearchParams(streetViewSearch(pano, 'old')).get('pitch'), '20');
  assert.equal(streetViewSearch(pano, 'other'), '?ref=link&sv=other');
  assert.equal(streetViewSearch(pano), '?ref=link');
  assert.equal(streetViewSearch('?sv3d=spot&sv=old'), '');
  const entrance = new URLSearchParams(streetViewSearch('?sv=molten-core&sv3d=spot&yaw=40&ref=link', 'molten-core'));
  assert.equal(entrance.get('sv'), 'molten-core');
  assert.equal(entrance.has('sv3d'), false);
  assert.equal(entrance.get('yaw'), '40');
  assert.equal(entrance.get('ref'), 'link');
});

test('a rejected or stalled artwork request releases navigation and can still finish later', async () => {
  assert.equal(await waitForAtlasArtwork(Promise.resolve()), true);
  assert.equal(await waitForAtlasArtwork(Promise.reject(new Error('offline'))), false);
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  assert.equal(await waitForAtlasArtwork(pending, 1), false);
  finish('paint');
  assert.equal(await pending, 'paint');
});
