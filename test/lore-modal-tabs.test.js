import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';
import { azerothSkyEvents } from '../src/azeroth-sky-events.js';
import { cosmicMapIds } from '../src/cosmic-relations.js';
import { loadAllLocales } from '../src/i18n.js';
import { renderUlduarObservatoryMarkup } from '../src/ulduar-observatory.js';

await loadAllLocales(['core', 'lore']);

const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const worldsSceneJs = await readFile(new URL('../src/worlds-scene.js', import.meta.url), 'utf8');
const placeLoreCss = await readFile(new URL('../src/place-lore.css', import.meta.url), 'utf8');
const interfaceCss = await readFile(new URL('../src/interface.css', import.meta.url), 'utf8');
const cinematicCss = await readFile(new URL('../src/cinematic-mode.css', import.meta.url), 'utf8');
const audioToursCss = await readFile(new URL('../src/audio-tours.css', import.meta.url), 'utf8');

test('top bar replaces Community with Audio Tours and removes Cosmic forces / Ulduar Observatory / Azeroth sky clutter', () => {
  assert.doesNotMatch(indexHtml, /class="atlas-header-button atlas-community"/);
  assert.match(indexHtml, /<a class="atlas-header-button atlas-tours" href="\/tours\/"[^>]*>[\s\S]*?<span>Audio Tours<\/span><\/a>/);
  assert.doesNotMatch(indexHtml, /id="cosmic-forces-toggle"/);
  assert.doesNotMatch(worldsSceneJs, /worlds-cosmology-launch|worlds-observatory|worlds-sky-events-launch/);

  // Community remains accessible in the overflow menu.
  assert.match(indexHtml, /<div id="atlas-overflow"[\s\S]*?<a href="\/community\/">Community<\/a>/);

  // CSS files style and hide .atlas-tours cleanly instead of .atlas-community.
  for (const css of [placeLoreCss, interfaceCss, cinematicCss, audioToursCss]) {
    assert.match(css, /\.atlas-tours\b/);
    assert.doesNotMatch(css, /\.atlas-community\b/);
  }
});

test('location-lore modal includes accessible tablist and panels for Cosmic forces, Ulduar Observatory, and Azeroth’s sky', () => {
  assert.match(indexHtml, /<div class="location-lore-tabs" focusgroup="tablist nomemory" role="tablist" aria-label="Lore sections" hidden><\/div>/);
  assert.match(indexHtml, /id="location-lore-panel-overview"/);
  assert.match(indexHtml, /id="location-lore-panel-cosmic"/);
  assert.match(indexHtml, /id="location-lore-panel-observatory"/);
  assert.match(indexHtml, /id="location-lore-panel-sky"/);
  assert.ok(cosmicMapIds.includes('azeroth'));
  assert.ok(cosmicMapIds.includes('shadowlands'));
  assert.deepEqual(azerothSkyEvents.map(e => e.id), ['embrace', 'ysera', 'red-moon']);
});

test('Ulduar Observatory panel renders all displays, unidentified bodies, Storm Peaks link, and 5-locale translations', () => {
  const en = renderUlduarObservatoryMarkup('en');
  assert.match(en, /Terrestrial Watchtower · Halls of Lightning/);
  assert.match(en, /ulduar-observatory\.webp/);
  assert.match(en, /ulduar-celestial-display\.webp/);
  assert.match(en, /caverns-of-time-sky\.webp/);
  assert.match(en, /Pale green body/);
  assert.match(en, /Violet ringed body/);
  assert.match(en, /Blue ringed body/);
  assert.match(en, /data-atlas-route="#retail\/northrend\/the-storm-peaks"/);

  assert.match(renderUlduarObservatoryMarkup('fr'), /Tour de guet terrestre/);
  assert.match(renderUlduarObservatoryMarkup('es'), /Atalaya Terrestre/);
  assert.match(renderUlduarObservatoryMarkup('de'), /Irdischer Wachturm/);
  assert.match(renderUlduarObservatoryMarkup('it'), /Torre di Guardia Terrestre/);
});

test('all lore pages, instance chronicles, lore media/videos, and localized lore dictionaries avoid em-dashes', async () => {
  const loreDir = new URL('../src/lore/', import.meta.url);
  const loreFiles = (await readdir(loreDir)).filter(name => name.endsWith('.js')).map(name => `src/lore/${name}`);
  const targets = [
    ...loreFiles,
    'src/place-lore-history.js',
    'src/lore-media.js',
    'src/lore-videos.js',
    'src/celestial-sightings-data.js',
    'src/collection-book.js',
    'src/i18n/de-lore.js',
    'src/i18n/es-lore.js',
    'src/i18n/fr-lore.js',
    'src/i18n/it-lore.js',
  ];
  for (const rel of targets) {
    const content = await readFile(new URL(`../${rel}`, import.meta.url), 'utf8');
    assert.doesNotMatch(content, /—/, `${rel} avoids em-dash`);
  }
});
