import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import {
  BOSS_SPLASH_CURATED,
  SHOWCASE_SPLASH_CURATED,
  getCuratedSplash,
} from '../src/splash-curated.js';
import {
  SPLASH_FONTS,
  SPLASH_THEMES,
  drawSplashBackdrop,
  fitSplashBannerToLane,
  formatHeightLabel,
  preloadSplashBrandLogo,
  renderSplashBackdropToCanvas,
  renderSplashPosterDataURLAsync,
  resolveSplashFraming,
  resolveSplashPresentation,
} from '../src/splash-themes.js';
import { renderModelsPage } from '../scripts/models-page.js';
import { loadAllLocales } from '../src/i18n.js';

await loadAllLocales(['core']);

const VALID_FOCUS = new Set(['hero-upper', 'portrait', 'full-action', 'colossal', 'wide-profile']);
const VALID_SIDE = new Set(['left', 'right']);

test('all 186 showcase models have validated Borderlands splash curation with valid clips, themes, fonts, and zero em-dashes', () => {
  const showcaseKeys = Object.keys(showcase3DManifest);
  assert.ok(showcaseKeys.length >= 186, 'expected full showcase manifest');
  for (const slug of showcaseKeys) {
    const entry = showcase3DManifest[slug];
    const curated = SHOWCASE_SPLASH_CURATED[slug];
    assert.ok(curated, `missing curated splash for showcase slug "${slug}"`);
    assert.ok(VALID_FOCUS.has(curated.focus), `${slug}: invalid focus "${curated.focus}"`);
    assert.ok(VALID_SIDE.has(curated.side), `${slug}: invalid side "${curated.side}"`);
    assert.ok(SPLASH_THEMES[curated.theme], `${slug}: invalid theme "${curated.theme}"`);
    assert.ok(SPLASH_FONTS[curated.font], `${slug}: invalid font "${curated.font}"`);
    assert.ok(curated.tagline && curated.tagline.length >= 3, `${slug}: missing Borderlands tagline`);
    assert.doesNotMatch(JSON.stringify(curated), /—/, `${slug}: must not contain em-dash`);
    if (curated.clip && Array.isArray(entry.animations) && entry.animations.length > 0) {
      assert.ok(
        entry.animations.some(a => a.toLowerCase() === curated.clip.toLowerCase()),
        `${slug}: curated clip "${curated.clip}" not in manifest animations ${JSON.stringify(entry.animations)}`,
      );
    }
  }
});

test('iconic raid bosses (including Blackhand, Lich King, CThun, Illidan, Ragnaros, Deathwing) have curated framing and taglines', () => {
  const mustHaveIds = ['959', '1636', '1551', '1590', '198', '333', '1737', '167', '1650', '2424', '2441', '2691'];
  for (const id of mustHaveIds) {
    const curated = BOSS_SPLASH_CURATED[id];
    assert.ok(curated, `missing iconic boss splash curation for bossId ${id}`);
    assert.ok(curated.tagline, `missing tagline for iconic boss ${id}`);
    assert.ok(SPLASH_THEMES[curated.theme], `invalid theme for iconic boss ${id}`);
    assert.doesNotMatch(JSON.stringify(curated), /—/, `boss ${id}: must not contain em-dash`);
  }

  const seenBossTaglines = new Set();
  for (const id of Object.keys(boss3DManifest)) {
    const curated = BOSS_SPLASH_CURATED[id];
    assert.ok(curated, `missing BOSS_SPLASH_CURATED entry for bossId ${id}`);
    assert.ok(curated.tagline && curated.tagline.length >= 4, `boss ${id}: missing bespoke tagline`);
    assert.ok(!seenBossTaglines.has(curated.tagline), `boss ${id}: duplicate tagline "${curated.tagline}"`);
    seenBossTaglines.add(curated.tagline);
  }

  for (const [id, curated] of Object.entries(BOSS_SPLASH_CURATED)) {
    assert.ok(boss3DManifest[id], `BOSS_SPLASH_CURATED contains unknown bossId ${id}`);
    if (curated.focus) assert.ok(VALID_FOCUS.has(curated.focus), `boss ${id}: invalid focus`);
    if (curated.side) assert.ok(VALID_SIDE.has(curated.side), `boss ${id}: invalid side`);
    if (curated.theme) assert.ok(SPLASH_THEMES[curated.theme], `boss ${id}: invalid theme`);
    if (curated.font) assert.ok(SPLASH_FONTS[curated.font], `boss ${id}: invalid font`);
    assert.doesNotMatch(JSON.stringify(curated), /—/, `boss ${id}: must not contain em-dash`);
  }
});

test('resolveSplashPresentation dynamically matches themes, fonts, opposite-side text placement, and alias lookups', () => {
  const bh = boss3DManifest['959'];
  const bhPres = resolveSplashPresentation(
    { name: bh.name, bossId: 959, category: 'raid-boss', instanceId: bh.instanceId, expansion: bh.expansion, expansionName: 'Warlords of Draenor' },
    { ...bh, id: 959 },
    { categoryLabelText: 'Raid Boss', heightLabel: '2.4m tall' },
  );
  assert.equal(bhPres.themeId, 'iron-horde');
  assert.notEqual(bhPres.textSide, bhPres.subjectSide, 'title must sit on opposite side from 3D subject');
  assert.equal(bhPres.framing.clip, 'Ready');
  assert.ok(bhPres.tagline.length > 4);

  // Alias lookup via canonicalSlug
  const canonicalHit = getCuratedSplash({ slug: 'arthas', canonicalSlug: 'arthas-lich-king' });
  assert.ok(canonicalHit, 'alias resolves canonical curated entry');

  // Auto-fallback for any uncurated entry stays valid & faces toward text
  const autoFraming = resolveSplashFraming({ name: 'Test Dragon', height: 20, radius: 24, category: 'raid-boss' });
  assert.equal(autoFraming.focus, 'wide-profile');
  if (autoFraming.side === 'right') assert.ok(autoFraming.yawDeg > 0);
  else assert.ok(autoFraming.yawDeg < 0);

  // Height formatting & kicker deduplication
  assert.equal(formatHeightLabel(160, 'starship'), '160m tall');
  assert.equal(formatHeightLabel(6.061, 'hero'), '6.1m tall');
  assert.equal(formatHeightLabel(2.001, 'weapon'), '2.0m long');
  assert.equal(formatHeightLabel(0, 'hero'), '');

  const felPres = resolveSplashPresentation(
    { name: 'The Fel Hammer', slug: 'the-fel-hammer', category: 'starship', expansionName: 'Starship 3D' },
    showcase3DManifest['the-fel-hammer'],
    { categoryLabelText: 'Starship 3D', heightLabel: formatHeightLabel(showcase3DManifest['the-fel-hammer'].height, 'starship') },
  );
  assert.equal(felPres.kicker, 'Starship 3D', 'duplicate kicker parts should be deduplicated');
  assert.doesNotMatch(felPres.stamp, /\dm tall/i, 'comic splash stamp omits mechanical height measurements');
});

test('models page HTML, CSS, JS, and Atlas 3D overlay wire Borderlands splash stage, dynamic fonts, poster export, and mouse-idle auto-hide', () => {
  const html = renderModelsPage('https://wowcosmos.com', 'en');
  assert.match(html, /family=Anton&family=Bangers/);
  assert.match(html, /models-splash-backdrop/);
  assert.match(html, /models-splash-bg-canvas/);
  assert.match(html, /models-splash-frame/);
  assert.match(html, /data-splash-tagline/);
  assert.match(html, /data-splash-quickbar/);
  assert.match(html, /data-splash-poster/);
  assert.doesNotMatch(html, /—/);

  const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /boss-splash-bg-canvas/);
  assert.match(indexHtml, /boss-splash-sparks/);
  assert.match(indexHtml, /boss-splash-flash/);

  assert.equal(typeof drawSplashBackdrop, 'function');
  assert.equal(typeof fitSplashBannerToLane, 'function');
  assert.equal(typeof renderSplashBackdropToCanvas, 'function');
  assert.equal(typeof preloadSplashBrandLogo, 'function');
  assert.equal(typeof renderSplashPosterDataURLAsync, 'function');

  const modelsCss = fs.readFileSync(new URL('../src/models.css', import.meta.url), 'utf8');
  assert.match(modelsCss, /container-type:\s*inline-size/);
  assert.match(modelsCss, /--splash-lane-px/);
  assert.match(modelsCss, /\[data-splashing='true'\]\[data-splash-idle='true'\]/);
  assert.match(modelsCss, /cursor:\s*none/);

  const overlayCss = fs.readFileSync(new URL('../src/boss-viewer-3d.css', import.meta.url), 'utf8');
  assert.match(overlayCss, /container-type:\s*inline-size/);
  assert.match(overlayCss, /--splash-lane-px/);
  assert.match(overlayCss, /\[data-splashing="true"\]\[data-splash-idle="true"\]/);

  const viewerJs = fs.readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(viewerJs, /function measurePosedSplashBounds/);
  assert.match(viewerJs, /function computeSplashCameraShot/);
  assert.match(viewerJs, /getSplashBoundsReport/);
  assert.match(viewerJs, /replaySplash/);
});
