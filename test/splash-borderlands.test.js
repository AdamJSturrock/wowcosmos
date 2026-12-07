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
  SPLASH_FONTS_STYLESHEET_URL,
  SPLASH_THEMES,
  animateSplashBackdropToCanvas,
  cancelSplashBackdropAnimation,
  drawSplashBackdrop,
  ensureSplashFonts,
  fitSplashBannerToLane,
  formatHeightLabel,
  inferSplashThemeFromPixels,
  inferSplashThemeFromRgb,
  preloadSplashBrandLogo,
  renderSplashBackdropToCanvas,
  renderSplashPosterDataURLAsync,
  resolveSplashFraming,
  resolveSplashPresentation,
  resolveSplashThemeId,
  resolveSplashThemeMeta,
  waitForSplashFont,
  withSplashThemeOverride,
} from '../src/splash-themes.js';
import { renderModelsPage } from '../scripts/models-page.js';
import { loadAllLocales } from '../src/i18n.js';

await loadAllLocales(['core']);

const VALID_FOCUS = new Set(['hero-upper', 'portrait', 'full-action', 'colossal', 'wide-profile']);
const VALID_SIDE = new Set(['left', 'right']);

test('all 184 showcase models have validated Borderlands splash curation with valid clips, themes, fonts, and zero em-dashes', () => {
  const showcaseKeys = Object.keys(showcase3DManifest);
  assert.ok(showcaseKeys.length >= 184, 'expected full showcase manifest');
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
    { name: 'The Fel Hammer', slug: 'the-fel-hammer', category: 'starship', expansionName: 'Vehicle' },
    showcase3DManifest['the-fel-hammer'],
    { categoryLabelText: 'Vehicle', heightLabel: formatHeightLabel(showcase3DManifest['the-fel-hammer'].height, 'starship') },
  );
  assert.equal(felPres.kicker, 'ILLIDARI COMMAND SHIP', 'curated starship kicker overrides generic Vehicle label');
  assert.doesNotMatch(felPres.stamp, /\dm tall/i, 'comic splash stamp omits mechanical height measurements');

  const dedupPres = resolveSplashPresentation(
    { name: 'Custom Vessel', slug: 'custom-vessel-test', category: 'starship', expansionName: 'Vehicle 3D' },
    { height: 80, radius: 90 },
    { categoryLabelText: 'Vehicle 3D' },
  );
  assert.equal(dedupPres.kicker, 'Vehicle 3D', 'duplicate kicker parts should be deduplicated');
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
  assert.match(viewerJs, /setSplashRimTheme/);
});

test('all 16 splash themes, 1,095 bosses, 36 Legion artifacts, and 76 world bosses resolve lore-accurate colors with zero unmapped instances', () => {
  assert.equal(Object.keys(SPLASH_THEMES).length, 16, 'expected 16 Borderlands splash themes');
  for (const id of ['abyssal-tide', 'plague-blight', 'jade-mist', 'earthen-stone']) {
    assert.ok(SPLASH_THEMES[id], `missing new theme "${id}"`);
  }

  // Zero bosses fall through to weak expansion/lighting fallback across all 206 instances
  const fallbackBosses = [];
  for (const [id, entry] of Object.entries(boss3DManifest)) {
    const meta = resolveSplashThemeMeta({ bossId: Number(id), ...entry }, entry);
    assert.ok(SPLASH_THEMES[meta.themeId], `boss ${id}: invalid resolved theme "${meta.themeId}"`);
    if (meta.confidence === 'fallback') fallbackBosses.push(`${id}:${entry.name}(${entry.instanceId})`);
  }
  assert.equal(fallbackBosses.length, 0, `unexpected fallback bosses: ${fallbackBosses.slice(0, 10).join(', ')}`);

  // 2-arg resolveSplashThemeId automatically honors curated themes (keeps 3D rim tint synced)
  assert.equal(resolveSplashThemeId({ slug: 'dalaran', ...showcase3DManifest.dalaran }, showcase3DManifest.dalaran), 'arcane-kirin');
  assert.equal(resolveSplashThemeId({ slug: 'bolvar-lich-king', ...showcase3DManifest['bolvar-lich-king'] }, showcase3DManifest['bolvar-lich-king']), 'dragonfire');
  assert.equal(resolveSplashThemeId({ slug: 'neptulon', ...showcase3DManifest.neptulon }, showcase3DManifest.neptulon), 'abyssal-tide');
  assert.equal(resolveSplashThemeId({ slug: 'naxxramas', ...showcase3DManifest.naxxramas }, showcase3DManifest.naxxramas), 'plague-blight');
  assert.equal(resolveSplashThemeId({ slug: 'chen-stormstout', ...showcase3DManifest['chen-stormstout'] }, showcase3DManifest['chen-stormstout']), 'jade-mist');
  assert.equal(resolveSplashThemeId({ slug: 'therazane', ...showcase3DManifest.therazane }, showcase3DManifest.therazane), 'earthen-stone');

  // Former keyword false-positive traps now resolve accurately
  const expectedBossThemes = {
    '324': 'void-cosmic',      // Warlord Zon'ozz
    '457': 'blood-revendreth', // Avatar of Hakkar
    '470': 'earthen-stone',    // Ancient Stone Keeper
    '575': 'abyssal-tide',     // Warlord Kalithresh
    '1480': 'abyssal-tide',    // Warlord Parjesh
    '1582': 'abyssal-tide',    // High Warlord Naj'entus
    '1641': 'titan-storm',     // The Assembly of Iron
    '1718': 'arcane-kirin',    // Patrol Captain Gerdo
    '1985': 'fel-legion',      // Portal Keeper Hasabel
    '2408': 'blood-revendreth',// Hakkar the Soulflayer
    '2422': 'blood-revendreth',// Sun King's Salvation
    '2571': 'holy-light',      // Captain Dailcry
    '2599': 'void-cosmic',     // Sikran, Captain of the Sureki
  };
  for (const [id, expected] of Object.entries(expectedBossThemes)) {
    const entry = boss3DManifest[id];
    assert.equal(resolveSplashThemeId({ bossId: Number(id), ...entry }, entry), expected, `boss ${id} (${entry.name})`);
  }

  // All 36 Legion Artifacts resolve by class+spec instead of falling to lighting='gold' -> holy-light
  const artifactsPath = new URL('../data/catalog-shards/artifacts.json', import.meta.url);
  if (fs.existsSync(artifactsPath)) {
    const artifacts = JSON.parse(fs.readFileSync(artifactsPath, 'utf8')).entries;
    assert.equal(resolveSplashThemeId({ slug: 'artifact-12', ...artifacts['artifact-12'] }, artifacts['artifact-12']), 'scourge-frost');
    assert.equal(resolveSplashThemeId({ slug: 'artifact-15', ...artifacts['artifact-15'] }, artifacts['artifact-15']), 'blood-revendreth');
    assert.equal(resolveSplashThemeId({ slug: 'artifact-16', ...artifacts['artifact-16'] }, artifacts['artifact-16']), 'plague-blight');
    assert.equal(resolveSplashThemeId({ slug: 'artifact-3', ...artifacts['artifact-3'] }, artifacts['artifact-3']), 'fel-legion');
    assert.equal(resolveSplashThemeId({ slug: 'artifact-42', ...artifacts['artifact-42'] }, artifacts['artifact-42']), 'abyssal-tide');
    assert.equal(resolveSplashThemeId({ slug: 'artifact-44', ...artifacts['artifact-44'] }, artifacts['artifact-44']), 'pirate-outlaw');
    assert.equal(resolveSplashThemeId({ slug: 'artifact-51', ...artifacts['artifact-51'] }, artifacts['artifact-51']), 'jade-mist');
    assert.equal(resolveSplashThemeId({ slug: 'artifact-11', ...artifacts['artifact-11'] }, artifacts['artifact-11']), 'earthen-stone');
    for (const [slug, entry] of Object.entries(artifacts)) {
      const meta = resolveSplashThemeMeta({ slug, ...entry }, entry);
      assert.equal(meta.confidence, 'exact', `artifact ${slug} (${entry.name}) should have exact theme`);
    }
  }

  // All 76 World Bosses have exact lore themes
  const wbPath = new URL('../data/catalog-shards/world-bosses.json', import.meta.url);
  if (fs.existsSync(wbPath)) {
    const wb = JSON.parse(fs.readFileSync(wbPath, 'utf8')).entries;
    for (const [slug, entry] of Object.entries(wb)) {
      const meta = resolveSplashThemeMeta({ slug, ...entry }, entry);
      assert.equal(meta.confidence, 'exact', `world boss ${slug} (${entry.name}) should have exact theme`);
    }
  }

  // Live 3D pixel-color inference maps RGB hues to the right Warcraft palettes
  assert.equal(typeof inferSplashThemeFromPixels, 'function');
  assert.equal(inferSplashThemeFromRgb(30, 210, 245), 'scourge-frost');
  assert.equal(inferSplashThemeFromRgb(18, 125, 130), 'abyssal-tide');
  assert.equal(inferSplashThemeFromRgb(65, 220, 45), 'fel-legion');
  assert.equal(inferSplashThemeFromRgb(155, 55, 215), 'void-cosmic');
  assert.equal(inferSplashThemeFromRgb(225, 55, 30), 'dragonfire');
  assert.equal(inferSplashThemeFromRgb(110, 100, 95), 'earthen-stone');

  const basePres = resolveSplashPresentation({ name: 'Nagidna', slug: 'rare-85555', category: 'rare', expansion: 'warlords' });
  assert.equal(basePres.themeConfidence, 'fallback');
  const refined = withSplashThemeOverride(basePres, 'abyssal-tide');
  assert.equal(refined.themeId, 'abyssal-tide');
  assert.equal(refined.themeConfidence, 'high');
});

test('splash typography prevents stroke-eaten thin letters, loads all display weights, and refits on font load & resize', () => {
  assert.equal(SPLASH_FONTS.cinzel.weight, 900, 'Cinzel splash titles use heaviest 900 display weight');
  assert.equal(BOSS_SPLASH_CURATED['1636'].font, 'metal', 'Icecrown Lich King boss matches showcase Metal Mania font');
  assert.equal(typeof ensureSplashFonts, 'function');
  assert.equal(typeof waitForSplashFont, 'function');
  assert.match(SPLASH_FONTS_STYLESHEET_URL, /Cinzel:wght@700;800;900/);
  assert.match(SPLASH_FONTS_STYLESHEET_URL, /Barlow\+Condensed:ital,wght@0,700;0,800;0,900;1,700;1,800;1,900/);
  assert.match(SPLASH_FONTS_STYLESHEET_URL, /Metal\+Mania/);

  const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /Cinzel:wght@[^"]*800;900/, 'index.html preloads Cinzel 800/900 weights');

  const modelsHtml = renderModelsPage('https://wowcosmos.com', 'en');
  assert.match(modelsHtml, /Barlow\+Condensed:ital,wght@0,700;0,800;0,900;1,700;1,800;1,900/);

  const modelsCss = fs.readFileSync(new URL('../src/models.css', import.meta.url), 'utf8');
  assert.match(modelsCss, /\.models-splash-name::after\s*\{[\s\S]*?-webkit-text-stroke:\s*0/);
  assert.match(modelsCss, /\.models-splash-name\s*\{[\s\S]*?font-size-adjust:\s*cap-height from-font/);

  const overlayCss = fs.readFileSync(new URL('../src/boss-viewer-3d.css', import.meta.url), 'utf8');
  assert.match(overlayCss, /\.boss-splash-name::after\s*\{[\s\S]*?-webkit-text-stroke:\s*0/);
  assert.match(overlayCss, /\.boss-splash-name\s*\{[\s\S]*?font-size-adjust:\s*cap-height from-font/);

  const overlayUiJs = fs.readFileSync(new URL('../src/boss-viewer-3d-ui.js', import.meta.url), 'utf8');
  assert.match(overlayUiJs, /waitForSplashFont/);
  assert.match(overlayUiJs, /new ResizeObserver/);

  const modelsJs = fs.readFileSync(new URL('../src/models-page.js', import.meta.url), 'utf8');
  assert.match(modelsJs, /waitForSplashFont/);
  assert.match(modelsJs, /new ResizeObserver/);
});

test('Borderlands splash intro animates paintbrush strokes, splatter, silhouette-to-hero reveal & staggered title smash from ink-black', () => {
  assert.equal(typeof animateSplashBackdropToCanvas, 'function');
  assert.equal(typeof cancelSplashBackdropAnimation, 'function');

  // Safe SSR / non-DOM no-op
  const handle = animateSplashBackdropToCanvas(null, null);
  assert.equal(typeof handle.cancel, 'function');
  assert.equal(typeof handle.finish, 'function');

  const modelsCss = fs.readFileSync(new URL('../src/models.css', import.meta.url), 'utf8');
  assert.match(modelsCss, /\.models-splash-backdrop\s*\{[\s\S]*?background:\s*#060409/);
  assert.match(modelsCss, /@keyframes modelsSplashModelReveal/);
  assert.match(modelsCss, /\[data-splashing='true'\]\[data-splash-intro='true'\] \.models-canvas-host/);
  assert.match(modelsCss, /\[data-splashing='true'\]\[data-splash-intro='true'\] \.models-splash-name/);

  const overlayCss = fs.readFileSync(new URL('../src/boss-viewer-3d.css', import.meta.url), 'utf8');
  assert.match(overlayCss, /\.boss-splash-backdrop\s*\{[\s\S]*?background:\s*#060409/);
  assert.match(overlayCss, /@keyframes bossSplashModelReveal/);
  assert.match(overlayCss, /\[data-splashing="true"\]\[data-splash-intro="true"\] \.boss-3d-overlay-stage/);
  assert.match(overlayCss, /\[data-splashing="true"\]\[data-splash-intro="true"\] \.boss-splash-name/);

  const modelsJs = fs.readFileSync(new URL('../src/models-page.js', import.meta.url), 'utf8');
  assert.match(modelsJs, /animateSplashBackdropToCanvas/);
  assert.match(modelsJs, /cancelSplashBackdropAnimation/);
  assert.match(modelsJs, /dataset\.splashIntro\s*=\s*'true'/);
  assert.match(modelsJs, /splashAnimateEnter:\s*shouldSplash/);

  const overlayUiJs = fs.readFileSync(new URL('../src/boss-viewer-3d-ui.js', import.meta.url), 'utf8');
  assert.match(overlayUiJs, /animateSplashBackdropToCanvas/);
  assert.match(overlayUiJs, /cancelSplashBackdropAnimation/);
  assert.match(overlayUiJs, /dataset\.splashIntro\s*=\s*'true'/);
  assert.match(overlayUiJs, /splashAnimateEnter:\s*shouldSplash/);

  const viewerJs = fs.readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(viewerJs, /splashAnimateEnter\s*=\s*true/);
});
