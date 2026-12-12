import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { libraryPaths } from '../scripts/library-catalog.js';
import { guideEditions, guideRoutes } from '../scripts/guide-catalogue.js';
import { renderGuidesPage } from '../scripts/guides-page.js';
import { renderSocialPage, productionOrigin } from '../scripts/social-pages.js';
import { audioTours } from '../src/audio-tours-data.js';
import { guideLinkForAtlas } from '../src/guide-links.js';
import { questHelpPath, wowAchievementsPath } from '../src/library-paths.js';
import { loreVideos } from '../src/lore-videos.js';
import { rogueTalentTiers } from '../src/rogue-talent-data.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { canonicalSocialEntries, socialDestinationForPath, socialPath } from '../src/social-catalog.js';

const root = new URL('../', import.meta.url);
const atlasPaths = canonicalSocialEntries().map(socialPath);
const knownPaths = new Set([
  '/', '/atlas/', '/faq/', questHelpPath, '/items/', wowAchievementsPath, ...libraryPaths, '/models/', '/news/', '/tours/',
  ...atlasPaths,
  ...audioTours.map(tour => `/tours/${tour.id}/`),
  ...loreVideos.map(video => `/videos/${video.id}/`),
  ...canonicalModelEntries.map(model => `/models/${model.slug}/`),
  ...guideRoutes.keys(),
]);

test('every guide is reachable from a static index and renders its canonical page', () => {
  const hub = renderGuidesPage('/guides/', productionOrigin);
  const titles = new Set();
  for (const edition of guideEditions) {
    assert.ok(hub.includes(`href="${edition.path}"`));
    const index = renderGuidesPage(edition.path, productionOrigin);
    for (const guide of edition.guides) {
      assert.ok(hub.includes(`href="${guide.path}"`));
      assert.ok(index.includes(`href="${guide.path}"`));
      assert.ok(guide.sections.length >= 3);
      assert.ok(guide.related.length > 0);
      assert.ok(guide.related.every(slug => slug !== guide.slug && edition.guides.some(item => item.slug === slug)));
    }
  }

  for (const [path, { entry, fieldGuide, guide }] of guideRoutes) {
    const html = renderGuidesPage(path, productionOrigin);
    const title = /<title>([^<]*)<\/title>/.exec(html)[1];
    assert.ok(!titles.has(title), `duplicate title ${title}`);
    titles.add(title);
    assert.match(html, /<html lang="en">/);
    assert.ok(html.includes(`<link rel="canonical" href="${productionOrigin}${path}">`));
    assert.doesNotMatch(html, /href="\/(fr|es|de|it)\/guides\//);
    const structured = JSON.parse(/<script type="application\/ld\+json">([^<]*)<\/script>/.exec(html)[1]);
    if (guide || entry) assert.match(structured['@graph'][0].dateModified, /^\d{4}-\d{2}-\d{2}$/);
    if (guide?.checklist) {
      assert.match(html, /data-guide-checklist/);
      assert.equal([...html.matchAll(/data-guide-step/g)].length, guide.checklist.length);
    }
    assert.equal(structured['@graph'][0]['@type'], guide || entry ? 'Article' : 'CollectionPage');
    assert.equal(structured['@graph'][1].itemListElement.at(-1).item, productionOrigin + path);
    const body = /<main>([\s\S]*?)<\/main>/.exec(html)[1];
    for (const [, href] of body.matchAll(/href="(\/[^"]+)"/g)) {
      assert.ok(knownPaths.has(new URL(href, productionOrigin).pathname), `${path} links to unknown ${href}`);
    }

    if (entry) {
      assert.ok(fieldGuide.collections.flatMap(collection => collection.entries).includes(entry));
      assert.ok(renderGuidesPage(fieldGuide.path, productionOrigin).includes(`href="${entry.path}"`));
      assert.match(html, /<figcaption>/);
      if (entry.art.src.startsWith('/src/')) assert.ok(existsSync(new URL(entry.art.src.slice(1), root)));
    }
  }
});

test('Atlas guide links resolve and stay in English on localized Atlas pages', () => {
  const template = readFileSync(new URL('index.html', root), 'utf8');
  const silvermoon = socialDestinationForPath('/midnight/quelthalas/eversong-woods/silvermoon-city/');
  const html = renderSocialPage(template, silvermoon, productionOrigin, 'fr');
  assert.match(html, /href="\/guides\/retail\/midnight\/" lang="en" hreflang="en"/);
  assert.doesNotMatch(html, /href="\/fr\/guides\//);
  for (const atlasPath of atlasPaths) {
    const guide = guideLinkForAtlas(atlasPath);
    if (guide) assert.ok(guideRoutes.has(guide.href), `${atlasPath} links to ${guide.href}`);
  }
});

test('the Rogue planner renders six playable talent tiers and links from the class guide', () => {
  const path = '/guides/mop-classic/rogue-talents/';
  const html = renderGuidesPage(path, productionOrigin);
  const tiers = [...html.matchAll(/data-rogue-tier="(\d+)"/g)].map(([, level]) => Number(level));
  assert.deepEqual(tiers, [15, 30, 45, 60, 75, 90]);
  assert.ok(rogueTalentTiers.every(tier => tier.talents.length === 3));
  const ids = rogueTalentTiers.flatMap(tier => tier.talents.map(talent => talent.id));
  assert.equal(new Set(ids).size, 18);
  assert.equal([...html.matchAll(/name="rogue-tier-\d+"/g)].length, 18);
  assert.match(html, /href="#rogue-talent-planner"/);
  assert.match(html, /src="\/src\/rogue-talent-planner\.js"/);
  assert.ok(renderGuidesPage('/guides/mop-classic/classes/', productionOrigin).includes(path));
  assert.ok(renderGuidesPage('/guides/retail/classes/', productionOrigin).includes('/guides/retail/beast-mastery-hunter/'));
});
