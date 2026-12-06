import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { LOCALES, loadAllLocales, localizePath } from '../src/i18n.js';
import { modelsSocialImagePath, renderModelsPage } from '../scripts/models-page.js';
import { renderSectionCard, sectionSocialCards, SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from '../scripts/render-social-card.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { CATALOG_SHARD_TOTAL_ENTRIES } from '../src/catalog-shards-manifest.js';

const productionOrigin = 'https://wowcosmos.com';
const root = new URL('../', import.meta.url);

await loadAllLocales(['core']);

test('3D Model Viewer page renders full-screen studio shell, dynamic catalog counts, controls, and SEO across all 5 locales', () => {
  const baseUniqueModels = new Set([
    ...Object.values(boss3DManifest).map(e => e.file),
    ...Object.values(showcase3DManifest).map(e => e.file),
  ]).size;
  const uniqueModels = baseUniqueModels + (Number(CATALOG_SHARD_TOTAL_ENTRIES) || 0);

  const enHtml = renderModelsPage(productionOrigin, 'en');
  assert.match(enHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/models\/">/);
  assert.match(enHtml, /<meta property="og:image" content="https:\/\/wowcosmos\.com\/social\/models\.png">/);
  assert.match(enHtml, /viewport-fit=cover/);
  assert.match(enHtml, /data-models-shell/);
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
  assert.match(enHtml, /<option value="Ready">Ready<\/option>/);
  assert.ok(enHtml.includes(`<strong data-catalog-count>${uniqueModels}</strong>`), 'shows dynamic unique 3D model count');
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
