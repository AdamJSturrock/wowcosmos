import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import { LOCALES, loadAllLocales, localizePath } from '../src/i18n.js';
import { modelsSocialImagePath, renderModelsPage } from '../scripts/models-page.js';
import { renderSectionCard, sectionSocialCards, SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from '../scripts/render-social-card.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { itemModelShards } from '../src/item-model-shards.js';
import { catalogShardsManifest } from '../src/catalog-shards-manifest.js';
import { bossRowKey, visibleShardCount } from '../src/model-catalog-counts.js';
import {
  ARTIFACT_SHIELD_ROLL_RAD,
  defaultWieldModeForEntry,
  normalizeWieldMode,
  resolveArtifactShieldRollRad,
  resolveShowcase3DModel,
  validWieldModesForEntry,
} from '../src/boss-viewer-3d.js';
import { parseEmbedParams, resolveEmbedTarget } from '../src/models-embed.js';
import { buildEmbedQueryParams } from '../src/models-embed-docs.js';
import { SHOWCASE_ROUTES, SHOWCASE_EXPANSIONS } from '../src/models-page.js';
import { socialDestination } from '../src/social-catalog.js';
import { expansionById } from '../src/expansion-timeline.js';

const productionOrigin = 'https://wowcosmos.com';
const root = new URL('../', import.meta.url);

await loadAllLocales(['core']);

test('every hand-authored 3D showcase points to a real atlas route and a selectable expansion', () => {
  for (const [slug, route] of Object.entries(SHOWCASE_ROUTES)) {
    assert.equal(socialDestination(route).hash, route, slug);
  }
  for (const [slug, expansion] of Object.entries(SHOWCASE_EXPANSIONS)) {
    assert.ok(expansionById.has(expansion), slug);
  }
});

test('item appearance shards resolve the same model in the viewer and the embed', async ({ mock }) => {
  const file = 'equipment/v1/abcdef0123456789abcdef01.glb';
  const slug = 'item-armor-221070';
  const shard = Object.values(itemModelShards).find(entry =>
    entry.category === 'armor' && 221070 % entry.partitions === entry.partition);
  mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).pathname, `/${shard.file}`);
    return new Response(JSON.stringify({
      entries: { [slug]: { name: "Azeroth's Greatest BEE.E.O. Cap", itemId: 221070, category: 'armor', file } },
    }));
  });
  const resolved = await resolveShowcase3DModel(slug);
  const embed = await resolveEmbedTarget(slug);
  assert.equal(resolved.itemId, 221070);
  assert.equal(resolved.url, `https://models.wowcosmos.com/${file}`);
  assert.equal(embed.resolved.url, resolved.url);
  assert.equal(embed.category, 'armor');
});

test('3D Model Viewer page renders full-screen studio shell, dynamic catalog counts, controls, and SEO across all 5 locales', () => {
  const bossRows = new Set(Object.entries(boss3DManifest).map(([id, entry]) => bossRowKey(entry, id)));
  const catalogSize = bossRows.size + Object.keys(showcase3DManifest).length
    + Object.values({ ...catalogShardsManifest, ...itemModelShards }).reduce((sum, shard) => sum + visibleShardCount(shard), 0);

  const enHtml = renderModelsPage(productionOrigin, 'en');
  assert.match(enHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/models\/">/);
  assert.match(enHtml, /<meta property="og:image" content="https:\/\/wowcosmos\.com\/social\/models\.png">/);
  assert.match(enHtml, /viewport-fit=cover/);
  assert.match(enHtml, /data-models-shell/);
  assert.match(enHtml, /data-cat-filter="armor"/);
  assert.match(enHtml, /data-initial-model=""/);
  assert.match(enHtml, /data-initial-slug=""/);
  assert.match(enHtml, /data-model-lore-jump/);
  assert.match(enHtml, /<!--MODEL_DOSSIER_START-->/);
  assert.match(enHtml, /id="model-dossier"/);
  assert.match(enHtml, /data-dossier-facts/);
  assert.match(enHtml, /<!--MODEL_DOSSIER_END-->/);
  assert.match(enHtml, /data-models-canvas/);
  assert.match(enHtml, /data-fullscreen-toggle/);
  assert.match(enHtml, /data-anim-scrubber/);
  assert.match(enHtml, /data-style-mode="comic"/);
  assert.match(enHtml, /data-lighting-preset="frost"/);
  assert.match(enHtml, /data-toggle-turntable/);
  assert.match(enHtml, /data-toggle-particles/);
  assert.match(enHtml, /data-toggle-transparent/);
  assert.match(enHtml, /data-mobile-controls="closed"/);
  assert.match(enHtml, /data-mobile-info="closed"/);
  assert.match(enHtml, /data-mobile-controls-toggle[^>]*aria-expanded="false"[^>]*aria-controls="models-dock"/);
  assert.match(enHtml, /data-mobile-controls-close/);
  assert.match(enHtml, /data-mobile-info-toggle[^>]*aria-expanded="false"[^>]*aria-controls="models-hud-details"/);
  assert.match(enHtml, /data-hud-identity[^>]*data-hud-collapsed="false"/);
  assert.match(enHtml, /data-hud-collapse[^>]*aria-expanded="true"[^>]*aria-controls="models-hud-details"/);
  assert.match(enHtml, /data-model-share[^>]*popovertarget="models-share-popover"/);
  assert.match(enHtml, /id="models-share-popover"[^>]*popover="auto"[^>]*data-share-popover/);
  assert.match(enHtml, /data-share-url/);
  assert.match(enHtml, /data-share-platform="x"/);
  assert.match(enHtml, /data-share-platform="reddit"/);
  assert.match(enHtml, /data-share-platform="bluesky"/);
  assert.match(enHtml, /data-share-discord/);
  assert.match(enHtml, /data-share-native/);
  assert.match(enHtml, /<option value="Ready">Ready<\/option>/);
  assert.ok(enHtml.includes(`<strong data-catalog-count>${catalogSize}</strong>`), 'shows the same rows as the loaded catalog');
  assert.match(enHtml, /"@type":"WebApplication"/);
  assert.doesNotMatch(enHtml, /—/);

  for (const locale of LOCALES) {
    const html = renderModelsPage(productionOrigin, locale);
    const expectedCanonical = new URL(localizePath('/models/', locale), productionOrigin).href;
    assert.match(html, new RegExp(`<html lang="${locale}">`));
    assert.ok(html.includes(`<link rel="canonical" href="${expectedCanonical}">`));
    assert.doesNotMatch(html, /—/, `${locale} models page avoids em-dash`);
    if (locale !== 'en') {
      assert.notEqual(html, enHtml, `${locale} models page is localized`);
      assert.ok(!html.includes('>Interactive 3D Studio<'), `${locale} models page translates kicker`);
    }
  }
});

test('sitemaps, llms.txt, and social card renderer include /models/ and /social/models.png', async () => {
  for (const locale of LOCALES) {
    const sitemap = siteDiscovery.get(`/sitemap-${locale}.xml`).render(productionOrigin);
    const expectedLoc = new URL(localizePath('/models/', locale), productionOrigin).href;
    assert.ok(sitemap.includes(`<loc>${expectedLoc}</loc>`), `sitemap-${locale}.xml includes /models/`);
  }
  const llms = siteDiscovery.get('/llms.txt').render(productionOrigin);
  assert.ok(llms.includes('https://wowcosmos.com/models/'));

  assert.equal(modelsSocialImagePath, '/social/models.png');
  const cardSpec = sectionSocialCards.find(c => c.path === modelsSocialImagePath);
  assert.ok(cardSpec, 'sectionSocialCards includes /social/models.png');
  const png = await renderSectionCard(cardSpec, root);
  const meta = await sharp(png).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.width, SOCIAL_CARD_WIDTH);
  assert.equal(meta.height, SOCIAL_CARD_HEIGHT);
});

test('Legion Artifacts shard provides all 36 artifacts with 6 upgrade tiers, color tints, dual-wield & paired off-hands', async () => {
  const shard = JSON.parse(readFileSync(new URL('../data/catalog-shards/artifacts.json', import.meta.url), 'utf8'));
  const entries = Object.entries(shard.entries || {});
  assert.equal(entries.length, 36, 'all 36 Legion class/spec artifacts present');

  const expectedTiers = ['Classic', 'Upgraded', 'Valorous', 'War-Torn', 'Challenging', 'Hidden'];
  let dualMirrorCount = 0;
  let pairedOffhandCount = 0;
  let shapeshiftDualCount = 0;

  for (const [slug, entry] of entries) {
    assert.ok(Array.isArray(entry.models) && entry.models.length === 6, `${slug} has 6 upgrade tiers`);
    assert.deepEqual(entry.models.map(m => m.tier), expectedTiers, `${slug} follows Artifact Forge tier order`);
    for (const m of entry.models) {
      assert.ok(Array.isArray(m.tints) && m.tints.length >= 4, `${slug}/${m.name} has >=4 color tints`);
      for (const t of m.tints) {
        assert.match(t.swatch || '', /^#[0-9a-f]{6}$/i, `${slug}/${m.name} tint has valid hex swatch`);
        assert.ok(typeof t.file === 'string' && t.file.endsWith('.glb'), `${slug}/${m.name} tint has GLB file`);
      }
    }

    if (entry.wieldType === 'dual-mirror') {
      dualMirrorCount++;
      assert.equal(defaultWieldModeForEntry(entry), 'dual');
      assert.deepEqual(validWieldModesForEntry(entry), ['dual', 'single']);
    } else if (['dual-pair', 'weapon-shield', 'weapon-offhand'].includes(entry.wieldType)) {
      pairedOffhandCount++;
      assert.equal(defaultWieldModeForEntry(entry), 'dual');
      assert.deepEqual(validWieldModesForEntry(entry), ['dual', 'main', 'offhand']);
      for (const m of entry.models) {
        for (const t of m.tints) {
          assert.ok(t.offhand?.file?.endsWith('.glb'), `${slug}/${m.name} tint has paired offhand GLB`);
        }
      }
    } else if (entry.wieldType === 'shapeshift-dual') {
      shapeshiftDualCount++;
      assert.equal(defaultWieldModeForEntry(entry), 'form');
      assert.deepEqual(validWieldModesForEntry(entry), ['form', 'dual', 'single']);
      for (const m of entry.models) {
        assert.ok(Array.isArray(m.weaponTints) && m.weaponTints.length >= 4, `${slug}/${m.name} includes dual weapon tints`);
      }
    }
  }

  assert.equal(dualMirrorCount, 8, '8 mirrored dual-wield weapon artifacts');
  assert.equal(pairedOffhandCount, 10, '10 asymmetric paired weapon/shield/off-hand artifacts');
  assert.equal(shapeshiftDualCount, 2, '2 Druid shapeshift + dual weapon artifacts');

  // Showcase legendary dual-wield weapons also default to dual presentation
  const warglaivesDual = await resolveShowcase3DModel('warglaives-of-azzinoth', 0);
  assert.equal(warglaivesDual?.activeWieldMode, 'dual');
  assert.equal(warglaivesDual?.dualPresentation?.mode, 'mirror');
  assert.equal(warglaivesDual?.dualPresentation?.layout, 'glaives');

  const warglaivesSingle = await resolveShowcase3DModel('warglaives-of-azzinoth', 0, { wieldMode: 'single' });
  assert.equal(warglaivesSingle?.activeWieldMode, 'single');
  assert.equal(warglaivesSingle?.dualPresentation, null);
  assert.equal(normalizeWieldMode({ wieldType: 'dual-mirror' }, 'invalid'), 'dual');
});

test('Model Viewer renders mobile-friendly Artifact Forge UI and embed params support tint & wield', () => {
  const enHtml = renderModelsPage(productionOrigin, 'en');
  assert.match(enHtml, /data-mobile-forge="closed"/);
  assert.match(enHtml, /id="models-artifact-forge"/);
  assert.match(enHtml, /data-artifact-forge/);
  assert.match(enHtml, /data-forge-wield-bar[^>]*role="toolbar"[^>]*focusgroup="toolbar wrap"/);
  assert.match(enHtml, /data-forge-swatches[^>]*role="toolbar"[^>]*focusgroup="toolbar wrap"/);
  assert.match(enHtml, /data-forge-styles/);
  assert.match(enHtml, /data-forge-quickbar[^>]*role="toolbar"[^>]*focusgroup="toolbar wrap"/);
  assert.match(enHtml, /data-mobile-forge-toggle[^>]*aria-controls="models-artifact-forge"/);
  assert.match(enHtml, /data-forge-status/);

  const parsed = parseEmbedParams('?model=artifact-41&variant=2&tint=3&wield=offhand');
  assert.equal(parsed.model, 'artifact-41');
  assert.equal(parsed.variant, 2);
  assert.equal(parsed.tint, 3);
  assert.equal(parsed.wield, 'offhand');

  const qs = buildEmbedQueryParams({ model: 'artifact-41', variant: 2, tint: 3, wield: 'offhand' });
  assert.equal(qs.get('variant'), '2');
  assert.equal(qs.get('tint'), '3');
  assert.equal(qs.get('wield'), 'offhand');
});

test('Artifact shield orientation fixes inverted kite shields and horizontal winged shields across paired and solo modes', () => {
  const shard = JSON.parse(readFileSync(new URL('../data/catalog-shards/artifacts.json', import.meta.url), 'utf8'));

  // Scale of the Earth-Warder (Classic, Deathguard's Gaze, Last Breath of the Worldbreaker)
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-11'].models[0].offhand.file), Math.PI);
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-11'].models[1].offhand.file), 0);
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-11'].models[3].offhand.file), Math.PI);
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-11'].models[5].offhand.file), Math.PI);

  // Truthguard (Classic, Light of the Titans, Dark Keeper's Ward, Crest of Holy Fire, Vindicator's Bulwark)
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-49'].models[0].offhand.file), Math.PI);
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-49'].models[1].offhand.file), Math.PI);
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-49'].models[2].offhand.file), 0);
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-49'].models[3].offhand.file), Math.PI);
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-49'].models[4].offhand.file), -Math.PI * 0.5);
  assert.equal(resolveArtifactShieldRollRad(shard.entries['artifact-49'].models[5].offhand.file), Math.PI);

  // Every tint of a corrected shield resolves the same roll via M2 FileDataID
  for (const t of shard.entries['artifact-11'].models[0].tints) {
    assert.equal(resolveArtifactShieldRollRad(t.offhand.file), Math.PI);
  }
  assert.equal(Object.keys(ARTIFACT_SHIELD_ROLL_RAD).length, 8);
  assert.equal(resolveArtifactShieldRollRad('catalog/artifacts/w-1261440-1261436.glb'), 0);
  assert.equal(resolveArtifactShieldRollRad(''), 0);

  const viewerSrc = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(viewerSrc, /function orientArtifactShieldScene\(/);
  assert.match(viewerSrc, /if \(!companionModel && isSoloShieldEntry\(entry\)\)/);
});
