import assert from 'node:assert/strict';
import test from 'node:test';
import { waitForAtlasArtwork } from '../src/atlas-loading.js';
import { streetViewSearch, tourExitUrl } from '../src/atlas-url.js';

test('back from an audio tour leaves the browser destination intact', () => {
  assert.equal(tourExitUrl('#classic/kalimdor', '?ref=home'), null);
  assert.equal(tourExitUrl('#classic/kalimdor', '?tour=arthas-menethil&stop=stratholme&ref=home'), '/classic/kalimdor/?ref=home');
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
