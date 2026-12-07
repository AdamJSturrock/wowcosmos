import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import { atlasRoute, atlasUrl } from '../src/atlas-url.js';
import { editions } from '../src/editions.js';
import {
  ALL_TIMELINE_EVENTS,
  LAUNCH_EVENT_BY_ID,
  PATCH_EVENTS,
  anyLaunchEventById,
  evaluateLaunchEvent,
  eventPatchSlug,
  resolveEventLocation,
  resolveTimelineEvent,
} from '../src/launch-events.js';
import { eventAtlasPath, socialDestination, socialDestinationForPath, socialPath } from '../src/social-catalog.js';
import { renderSocialPage, socialCardForPath, socialImagePath, socialPageForPath } from '../scripts/social-pages.js';
import { renderSocialCard, SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from '../scripts/render-social-card.js';

test('patch events have unique ids and patch numbers, and resolve through anyLaunchEventById', () => {
  assert.ok(PATCH_EVENTS.length >= 26);
  const ids = new Set();
  const patches = new Set();
  for (const ev of PATCH_EVENTS) {
    assert.ok(!ids.has(ev.id) && !LAUNCH_EVENT_BY_ID.has(ev.id), `${ev.id} unique`);
    assert.ok(!patches.has(ev.patch), `patch ${ev.patch} unique`);
    ids.add(ev.id);
    patches.add(ev.patch);
    assert.equal(anyLaunchEventById(ev.id), ev);
    assert.ok(ev.title && ev.subtitle && ev.accent && ev.year);
    assert.equal(ev.phases[0].tStart, 0);
    assert.equal(ev.phases.at(-1).tEnd, 1);
  }
});

test('every patch event camera focus targets a real region/zone and resolves to a map point', () => {
  for (const ev of PATCH_EVENTS) {
    const catalog = ev.expansionId === 'classic' ? editions.classic : editions.retail;
    for (const ph of ev.phases) {
      const f = ph.cameraFocus;
      assert.ok(f.region || f.zone, `${ev.id}/${ph.id} has a target`);
      if (f.zone && ev.expansionId !== 'classic') assert.ok(catalog.zoneById.has(f.zone), `${ev.id}: zone ${f.zone} exists`);
      if (f.region && ev.expansionId !== 'classic') assert.ok(catalog.regionById.has(f.region), `${ev.id}: region ${f.region} exists`);
      assert.ok(resolveEventLocation(catalog, f), `${ev.id}/${ph.id} resolves`);
    }
    const state = evaluateLaunchEvent(ev, catalog, 0.25, 0);
    assert.equal(state.phaseIndex, 0);
    assert.equal(evaluateLaunchEvent(ev, catalog, 0.9, 0).phaseIndex, 1);
  }
});

test('same-zone patch events merge into one primary hotspot without overlapping tags', () => {
  const ulduar = anyLaunchEventById('patch-3-1');
  assert.equal(ulduar.zones.length, 1);
  assert.equal(ulduar.zones[0].label, 'Ulduar · Patch 3.1');
  assert.equal(ulduar.zones[0].primary, true);

  for (const ev of PATCH_EVENTS) {
    const keys = new Set();
    for (const z of ev.zones) {
      const key = `${z.region || ''}:${z.zone || ''}`;
      assert.ok(!keys.has(key), `${ev.id} should not stack duplicate hotspots on ${key}`);
      keys.add(key);
    }
  }
});

test('atlas.css keeps event tag and tooltip SVG text visible when map labels are off', () => {
  const css = readFileSync(new URL('../src/atlas.css', import.meta.url), 'utf8');
  const ruleMatch = css.match(/\[data-labels="off"\][\s\S]*?\{[\s\S]*?visibility:\s*hidden;/);
  assert.ok(ruleMatch, 'expected [data-labels="off"] visibility rule in src/atlas.css');
  for (const exempt of ['.capital-pin text', '.le-tag text', '.world-landmark-tip text', '.journey-chapter-badge text']) {
    assert.ok(ruleMatch[0].includes(exempt), `expected ${exempt} to be excluded from [data-labels="off"] text hiding`);
  }
});

test('every launch and content patch event has a canonical shareable URL, round-trip route, and social page', async () => {
  assert.equal(ALL_TIMELINE_EVENTS.length, 38);
  const paths = new Set();
  for (const ev of ALL_TIMELINE_EVENTS) {
    const hash = eventAtlasPath(ev);
    assert.ok(hash.includes(`/event/${eventPatchSlug(ev)}`), `${ev.id} hash`);
    const entry = socialDestination(hash);
    assert.equal(entry.launchEventId, ev.id, `${ev.id} socialDestination`);
    assert.equal(entry.patch, ev.patch);
    const path = socialPath(entry);
    assert.ok(!paths.has(path), `duplicate patch path ${path}`);
    paths.add(path);
    assert.match(path, /^\/[a-z-]+\/patch-\d+-\d+\/$/);
    assert.equal(socialDestinationForPath(path), entry);
    assert.equal(socialPageForPath(path), entry);
    assert.equal(atlasRoute(path, '', null), hash);
    assert.equal(atlasUrl(hash), path);
    assert.equal(atlasUrl(hash, '', 'fr'), `/fr${path}`);
    assert.ok(socialCardForPath(socialImagePath(entry)), `social card registered for ${path}`);
  }

  assert.equal(socialPath(socialDestination(eventAtlasPath(anyLaunchEventById('launch-cataclysm')))), '/cataclysm/patch-4-0/');
  assert.equal(socialPath(socialDestination(eventAtlasPath(anyLaunchEventById('patch-4-2')))), '/cataclysm/patch-4-2/');
  assert.equal(socialPath(socialDestination(eventAtlasPath(anyLaunchEventById('launch-classic-aq')))), '/classic/patch-1-9/');
  assert.equal(socialPath(socialDestination(eventAtlasPath(anyLaunchEventById('patch-3-3')))), '/wrath-of-the-lich-king/patch-3-3/');
  assert.equal(socialPath(socialDestination(eventAtlasPath(anyLaunchEventById('launch-midnight')))), '/midnight/patch-12-0/');

  // Query / slug resolution helpers
  assert.equal(resolveTimelineEvent('patch-4-2')?.id, 'patch-4-2');
  assert.equal(resolveTimelineEvent('4.2')?.id, 'patch-4-2');
  assert.equal(resolveTimelineEvent('4-0')?.id, 'launch-cataclysm');
  assert.equal(resolveTimelineEvent('launch-cataclysm')?.id, 'launch-cataclysm');
  assert.equal(resolveTimelineEvent('cataclysm')?.id, 'launch-cataclysm');

  // Rendered HTML & 1200x630 social cards for both a content patch and an expansion launch event
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const firelandsEntry = socialPageForPath('/cataclysm/patch-4-2/');
  const firelandsHtml = renderSocialPage(template, firelandsEntry, 'https://wowcosmos.com');
  assert.match(firelandsHtml, /<meta name="atlas-route" content="#retail\/era\/cataclysm\/event\/patch-4-2">/);
  assert.match(firelandsHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/cataclysm\/patch-4-2\/">/);
  assert.match(firelandsHtml, /<meta property="og:title" content="Patch 4\.2: Rage of the Firelands · Cataclysm · WoWCosmos">/);
  assert.match(firelandsHtml, /Mount Hyjal Burns/);

  const projectRoot = new URL('../', import.meta.url);
  for (const samplePath of ['/cataclysm/patch-4-2/', '/cataclysm/patch-4-0/']) {
    const sample = socialPageForPath(samplePath);
    const png = await renderSocialCard(sample, projectRoot);
    const meta = await sharp(png).metadata();
    assert.equal(meta.format, 'png');
    assert.equal(meta.width, SOCIAL_CARD_WIDTH);
    assert.equal(meta.height, SOCIAL_CARD_HEIGHT);
  }
});
