import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { libraryPaths } from '../scripts/library-catalog.js';
import { guideEditions, guideRoutes } from '../scripts/guide-catalogue.js';
import { renderGuidesPage } from '../scripts/guides-page.js';
import { renderSocialPage, productionOrigin } from '../scripts/social-pages.js';
import { audioTours } from '../src/audio-tours-data.js';
import { guideLinkForAtlas } from '../src/guide-links.js';
import { itemComparePath, questHelpPath, wowAchievementsPath } from '../src/library-paths.js';
import { loreVideos } from '../src/lore-videos.js';
import { mopTalentGuides } from '../scripts/guides/mop-talent-planners.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { canonicalSocialEntries, socialDestinationForPath, socialPath } from '../src/social-catalog.js';

const root = new URL('../', import.meta.url);
const atlasPaths = canonicalSocialEntries().map(socialPath);
const knownPaths = new Set([
  '/', '/atlas/', '/faq/', questHelpPath, '/items/', itemComparePath, wowAchievementsPath, ...libraryPaths, '/models/', '/news/', '/tours/',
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
      if (guide.type === 'talent-directory') continue;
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
    if ((guide && guide.type !== 'talent-directory') || entry) assert.match(structured['@graph'][0].dateModified, /^\d{4}-\d{2}-\d{2}$/);
    if (guide?.checklist) {
      assert.match(html, /data-guide-checklist/);
      assert.equal([...html.matchAll(/data-guide-step/g)].length, guide.checklist.length);
    }
    assert.equal(structured['@graph'][0]['@type'], (guide && guide.type !== 'talent-directory') || entry ? 'Article' : 'CollectionPage');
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

test('all five talent planners render playable tiers and are reachable from the directory and class chooser', () => {
  const directory = renderGuidesPage('/guides/mop-classic/talent-planners/', productionOrigin);
  const classGuide = renderGuidesPage('/guides/mop-classic/classes/', productionOrigin);
  assert.deepEqual(mopTalentGuides.map(guide => guide.className), ['Druid', 'Hunter', 'Mage', 'Monk', 'Rogue']);
  for (const guide of mopTalentGuides) {
    const path = `/guides/mop-classic/${guide.slug}/`;
    const html = renderGuidesPage(path, productionOrigin);
    assert.ok(directory.includes(`href="${path}"`), path);
    assert.ok(classGuide.includes(`href="${path}"`), path);
    const tiers = [...html.matchAll(/data-talent-tier="(\d+)"/g)].map(([, level]) => Number(level));
    assert.deepEqual(tiers, [15, 30, 45, 60, 75, 90], path);
    assert.ok(guide.talentPlanner.tiers.every(tier => tier.talents.length === 3), path);
    const ids = guide.talentPlanner.tiers.flatMap(tier => tier.talents.map(talent => talent.id));
    assert.equal(new Set(ids).size, 18, path);
    assert.equal([...html.matchAll(/name="talent-tier-\d+"/g)].length, 18, path);
    assert.match(html, /src="\/src\/mop-talent-planner\.js"/);
    assert.ok(html.includes('data-level-param="' + (guide.className === 'Rogue' ? 'rogue-level' : 'level') + '"'));
    assert.ok(html.includes('data-selection-param="' + (guide.className === 'Rogue' ? 'rogue-talents' : 'talents') + '"'));
    assert.ok(html.includes(`href="#${guide.className.toLowerCase()}-talent-planner"`));
  }
});

test('class guides link to new specialization and gear articles, and Mythic+ links to its analyzer', () => {
  const retail = renderGuidesPage('/guides/retail/classes/', productionOrigin);
  for (const slug of ['beast-mastery-hunter', 'arcane-mage', 'guardian-druid']) {
    assert.ok(retail.includes(`href="/guides/retail/${slug}/"`));
  }
  const gearPath = '/guides/tbc-classic/beast-mastery-hunter-gearing/';
  const gear = renderGuidesPage(gearPath, productionOrigin);
  assert.match(gear, /<table class="guide-gear-table" role="table"/);
  assert.ok(gear.includes(`href="${itemComparePath}"`));
  assert.ok(renderGuidesPage('/guides/tbc-classic/classes/', productionOrigin).includes(gearPath));
  assert.ok(renderGuidesPage('/guides/tbc-classic/gearing/', productionOrigin).includes(gearPath));
  const toolPath = '/guides/retail/mythic-plus-spec-usage/';
  const analyzer = renderGuidesPage(toolPath, productionOrigin);
  assert.match(analyzer, /id="mythic-spec-usage"/);
  assert.match(analyzer, /src="\/src\/run-analysis\.js"/);
  assert.ok(renderGuidesPage('/guides/retail/mythic-plus/', productionOrigin).includes(toolPath));
});
