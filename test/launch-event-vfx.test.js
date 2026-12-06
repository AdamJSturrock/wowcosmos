import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { LAUNCH_EVENTS, LAUNCH_EVENT_BY_ID, launchEventOverlay } from '../src/launch-events.js';
import {
  MAX_LAUNCH_VFX,
  VFX_STYLES,
  activeLaunchEventVfx,
  computeLaunchEventVfxSites,
  packLaunchEventVfxUniforms,
  styleForZoneKind,
} from '../src/launch-event-vfx.js';
import { centeredView, projectSphere } from '../src/sphere.js';

const retail = editions.retail;
const classic = editions.classic;

test('all 12 launch events produce valid GPU VFX sites mapped to explorable zone UV footprints', () => {
  for (const ev of LAUNCH_EVENTS) {
    const catalog = ev.expansionId === 'classic' ? classic : retail;
    let maxSites = 0;
    for (const t of [0.12, 0.45, 0.78, 0.96]) {
      const sites = computeLaunchEventVfxSites(catalog, ev, t, 5000);
      assert.ok(sites.length <= MAX_LAUNCH_VFX, `${ev.id} at t=${t} exceeds MAX_LAUNCH_VFX`);
      maxSites = Math.max(maxSites, sites.length);
      for (const s of sites) {
        assert.ok(Number.isFinite(s.u) && s.u >= -0.05 && s.u <= 1.05, `${ev.id} finite u: ${s.u}`);
        assert.ok(Number.isFinite(s.v) && s.v >= -0.05 && s.v <= 1.05, `${ev.id} finite v: ${s.v}`);
        assert.ok(s.rx > 0.004 && s.rx < 0.08, `${ev.id} sensible rx: ${s.rx}`);
        assert.ok(s.ry > 0.005 && s.ry < 0.09, `${ev.id} sensible ry: ${s.ry}`);
        assert.ok(s.spread >= 0.2 && s.spread <= 1.0, `${ev.id} spread in range: ${s.spread}`);
        assert.ok(s.intensity > 0 && s.intensity <= 1.0, `${ev.id} intensity in range`);
        assert.ok(s.style >= 0 && s.style <= 7, `${ev.id} valid shader style`);
      }
    }
    assert.ok(maxSites >= 1, `${ev.id} must produce at least one GPU VFX site`);
  }
});

test('Legion invasions produce 6 green FEL fire zones that organically spread outward over time', () => {
  const legion = LAUNCH_EVENT_BY_ID.get('launch-legion');
  const early = computeLaunchEventVfxSites(retail, legion, 0.06, 1000);
  const peak = computeLaunchEventVfxSites(retail, legion, 0.36, 4000);

  assert.ok(peak.length >= 6, `expected 6 Legion invasion zones, got ${peak.length}`);
  assert.ok(peak.every(s => s.style === VFX_STYLES.FEL), 'all Legion invasion sites should use FEL fire shader');
  assert.ok(early.length > 0 && peak[0].spread > early[0].spread, 'fel fire spread should expand outward from epicentre as progress advances');

  const zoneIds = new Set(peak.map(s => s.zoneId));
  for (const z of ['dun-morogh', 'hillsbrad-foothills', 'westfall', 'azshara', 'northern-barrens', 'tanaris']) {
    assert.ok(zoneIds.has(z), `expected Legion fel fire mapped to explorable zone ${z}`);
  }
});

test('Cataclysm injects blazing magma wake sites behind Deathwing and styles map cleanly across all 8 palettes', () => {
  const cata = LAUNCH_EVENT_BY_ID.get('launch-cataclysm');
  const flightSites = computeLaunchEventVfxSites(retail, cata, 0.72, 6000);
  const wakeSites = flightSites.filter(s => s.kind === 'deathwing-wake');
  assert.ok(wakeSites.length >= 2, 'Deathwing flight should emit live burning magma wake sites behind his wings');
  assert.ok(wakeSites.every(s => s.style === VFX_STYLES.MAGMA));

  assert.equal(styleForZoneKind('fel', 'launch-legion'), VFX_STYLES.FEL);
  assert.equal(styleForZoneKind('plague', 'launch-wrath'), VFX_STYLES.PLAGUE);
  assert.equal(styleForZoneKind('scourge', 'launch-wrath'), VFX_STYLES.PLAGUE);
  assert.equal(styleForZoneKind('blight', 'launch-battle-for-azeroth'), VFX_STYLES.PLAGUE);
  assert.equal(styleForZoneKind('mana-bomb', 'launch-mists'), VFX_STYLES.ARCANE);
  assert.equal(styleForZoneKind('void', 'launch-midnight'), VFX_STYLES.VOID);
  assert.equal(styleForZoneKind('elemental', 'launch-dragonflight'), VFX_STYLES.STORM);
  assert.equal(styleForZoneKind('echo', 'launch-the-war-within'), VFX_STYLES.RADIANT);
  assert.equal(styleForZoneKind('portal', 'launch-shadowlands'), VFX_STYLES.FROST);
});

test('packLaunchEventVfxUniforms and activeLaunchEventVfx produce exact WebGL1 Float32Array buffers', () => {
  const wrath = LAUNCH_EVENT_BY_ID.get('launch-wrath');
  const packed = activeLaunchEventVfx({
    catalog: retail,
    launchEvent: { event: wrath, eventId: wrath.id, progress: 0.55 },
  }, 12345);

  assert.ok(packed);
  assert.ok(packed.count > 0 && packed.count <= MAX_LAUNCH_VFX);
  assert.equal(packed.pos.length, MAX_LAUNCH_VFX * 4);
  assert.equal(packed.meta.length, MAX_LAUNCH_VFX * 4);
  assert.equal(packed.global.length, 3);
  assert.equal(packed.washColor.length, 3);
  assert.equal(packed.global[1], packed.count);
  assert.equal(packed.global[2], 1);

  const empty = packLaunchEventVfxUniforms([], 0, null);
  assert.equal(empty.count, 0);
  assert.equal(empty.global[1], 0);
  assert.equal(empty.global[2], 0);
});

test('launchEventOverlay renders clipped explorable-zone invasion boundaries alongside hotspots', () => {
  const legion = LAUNCH_EVENT_BY_ID.get('launch-legion');
  const view = centeredView(0, 0, 1.4);
  const project = (x, y) => {
    const [sx, sy, depth] = projectSphere(x, y, view);
    return [600 + sx * 320, 400 - sy * 320, depth];
  };
  const svg = launchEventOverlay(
    {
      catalog: retail,
      region: null,
      zone: null,
      city: null,
      layoutEditing: false,
      launchEvent: { event: legion, eventId: legion.id, progress: 0.35 },
    },
    project,
    1200,
    800,
    2500,
  );
  assert.match(svg, /class="le-zone-territory le-zone-territory--fel"/);
  assert.match(svg, /class="le-zone-fill"/);
  assert.match(svg, /class="le-zone-border"/);
});

test('sphere-surface.js WebGL1 launchVfx shader uses strict GLSL ES 1.00 constant loop bounds and valid uniforms', () => {
  const src = readFileSync(new URL('../src/sphere-surface.js', import.meta.url), 'utf8');
  assert.match(src, /uniform vec4 launchVfxPos\[8\];/);
  assert.match(src, /uniform vec4 launchVfxMeta\[8\];/);
  assert.match(src, /uniform vec3 launchVfxGlobal;/);
  assert.match(src, /uniform vec3 launchVfxWash;/);
  assert.match(src, /for \(int i = 0; i < 8; i\+\+\)/);
  assert.match(src, /gl\.uniform4fv\(locations\.launchVfxPos/);
  assert.match(src, /gl\.uniform4fv\(locations\.launchVfxMeta/);
});
