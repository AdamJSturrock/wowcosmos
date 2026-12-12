import { talentRoutes } from '../scripts/talent-catalogue.js';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { libraryPaths } from '../scripts/library-catalog.js';
import { classPaths } from '../scripts/class-catalogue.js';
import { guideLegacyAnchors } from '../scripts/guide-legacy-anchors.js';
import { questChainPaths } from '../scripts/quest-chains.js';
import { guideEditions, guideRoutes } from '../scripts/guide-catalogue.js';
import { renderGuidesPage } from '../scripts/guides-page.js';
import { instanceDirectoryPath } from '../scripts/instance-directory-page.js';
import { renderSocialPage, productionOrigin } from '../scripts/social-pages.js';
import { audioTours } from '../src/audio-tours-data.js';
import { guideLinkForAtlas } from '../src/guide-links.js';
import { itemComparePath, questHelpPath, wowAchievementsPath } from '../src/library-paths.js';
import { loreVideos } from '../src/lore-videos.js';
import { mopClassIconOrder, mopSpellIconOrder } from '../scripts/guides/mop-talent-icon-order.js';
import { mopTalentGuides } from '../scripts/guides/mop-talent-planners.js';
import { mopClassArt, mopClassKey, mopTalentArt, talentPlannerId } from '../scripts/mop-talent-planner-page.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { canonicalSocialEntries, socialDestinationForPath, socialPath } from '../src/social-catalog.js';

const root = new URL('../', import.meta.url);
const atlasPaths = canonicalSocialEntries().map(socialPath);
const knownPaths = new Set([
  '/', '/atlas/', '/faq/', questHelpPath, wowAchievementsPath, itemComparePath, '/items/', ...libraryPaths, '/models/', '/news/', '/tours/',
  ...atlasPaths, ...questChainPaths,
  ...audioTours.map(tour => `/tours/${tour.id}/`),
  ...loreVideos.map(video => `/videos/${video.id}/`),
  ...canonicalModelEntries.map(model => `/models/${model.slug}/`),
  ...guideRoutes.keys(), ...talentRoutes.keys(), ...classPaths, instanceDirectoryPath,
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
      assert.ok(guide.art?.src, `${guide.path} needs representative art`);
      assert.ok(guide.updated, `${guide.path} needs a content date`);
      assert.ok(guide.talentPlanner || guide.tool || guide.checklist?.length || guide.sections.some(section => section.table || section.steps), `${guide.path} needs playable instructions`);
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
    const articlePage = (guide && guide.type !== 'talent-directory') || entry;
    if (articlePage) {
      const article = structured['@graph'][0];
      assert.match(article.dateModified, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(html.includes(`datetime="${article.dateModified}"`));
      assert.equal(article.image.url, new URL((guide ?? entry).art.src, productionOrigin).href);
      assert.equal(structured['@graph'][2].mainEntity['@id'], article['@id']);
      assert.equal(article.mainEntityOfPage['@id'], structured['@graph'][2]['@id']);
    } else {
      const list = structured['@graph'][2];
      assert.equal(list['@type'], 'ItemList');
      assert.equal(structured['@graph'][0].mainEntity['@id'], list['@id']);
      const links = list.itemListElement.map(item => new URL(item.url).pathname);
      assert.ok(links.length > 0 && links.every(path => guideRoutes.has(path) && html.includes(`href="${path}"`)));
    }
    if (guide?.checklist) {
      assert.match(html, /data-guide-checklist/);
      assert.equal([...html.matchAll(/data-guide-step/g)].length, guide.checklist.length);
    }
    assert.equal(structured['@graph'][0]['@type'], articlePage ? 'Article' : 'CollectionPage');
    assert.equal(structured['@graph'][1].itemListElement.at(-1).item, productionOrigin + path);
    const body = /<main>([\s\S]*?)<\/main>/.exec(html)[1];
    for (const [, href] of body.matchAll(/href="(\/[^"]+)"/g)) {
      assert.ok(knownPaths.has(new URL(href, productionOrigin).pathname), `${path} links to unknown ${href}`);
    }

    const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
    assert.equal(new Set(ids).size, ids.length, `${path} has duplicate IDs`);
    for (const alias of Object.values(guideLegacyAnchors[path] ?? {}).flat()) {
      assert.ok(ids.includes(alias), `${path} lost its published fragment #${alias}`);
    }
    for (const [, id] of body.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(ids.includes(id), `${path} has a missing fragment #${id}`);
    }
    for (const [, src] of body.matchAll(/<img[^>]* src="(\/src\/[^"]+)"/g)) {
      assert.ok(existsSync(new URL(src.slice(1), root)), `${path} has missing artwork ${src}`);
    }
    for (const section of (guide ?? entry)?.sections ?? []) {
      if (!section.table) continue;
      assert.ok(section.table.caption && section.table.columns.length >= 2);
      assert.ok(section.table.rows.every(row => row.length === section.table.columns.length), `${path} has a malformed table`);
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

test('all eleven Mists talent planners render class art, spell icons and playable tiers', () => {
  const directory = renderGuidesPage('/guides/mop-classic/talent-planners/', productionOrigin);
  const classGuide = renderGuidesPage('/guides/mop-classic/classes/', productionOrigin);
  const classes = ['Death Knight', 'Druid', 'Hunter', 'Mage', 'Monk', 'Paladin', 'Priest', 'Rogue', 'Shaman', 'Warlock', 'Warrior'];
  assert.deepEqual(mopTalentGuides.map(guide => guide.className), classes);
  assert.deepEqual(mopClassIconOrder, classes.map(mopClassKey));
  assert.ok(existsSync(new URL(mopClassArt.slice(1), root)));
  assert.match(directory, /href="\/src\/mop-talent-planner\.css"/);
  for (const guide of mopTalentGuides) {
    const path = `/guides/mop-classic/${guide.slug}/`;
    const html = renderGuidesPage(path, productionOrigin);
    assert.ok(directory.includes(`href="${path}"`), path);
    assert.ok(classGuide.includes(`href="${path}"`), path);
    const tiers = [...html.matchAll(/data-talent-tier="(\d+)"/g)].map(([, level]) => Number(level));
    const deathKnight = guide.className === 'Death Knight';
    assert.deepEqual(tiers, deathKnight ? [56, 57, 58, 60, 75, 90] : [15, 30, 45, 60, 75, 90], path);
    assert.equal(guide.talentPlanner.startLevel ?? 1, deathKnight ? 55 : 1, path);
    assert.ok(guide.talentPlanner.tiers.every(tier => tier.talents.length === 3), path);
    const ids = guide.talentPlanner.tiers.flatMap(tier => tier.talents.map(talent => talent.id));
    assert.equal(new Set(ids).size, 18, path);
    assert.deepEqual(ids, mopSpellIconOrder[mopClassKey(guide.className)], path);
    const spellArt = mopTalentArt(guide.className);
    assert.ok(existsSync(new URL(spellArt.slice(1), root)), spellArt);
    assert.ok(html.includes(spellArt), path);
    assert.equal([...html.matchAll(/class="mop-spell-icon"/g)].length, 18, path);
    assert.equal([...html.matchAll(/class="mop-class-card"/g)].length, classes.length, path);
    assert.equal([...html.matchAll(/name="talent-tier-\d+"/g)].length, 18, path);
    assert.match(html, /src="\/src\/mop-talent-planner\.js"/);
    assert.ok(html.includes('data-level-param="' + (guide.className === 'Rogue' ? 'rogue-level' : 'level') + '"'));
    assert.ok(html.includes('data-selection-param="' + (guide.className === 'Rogue' ? 'rogue-talents' : 'talents') + '"'));
    assert.ok(html.includes(`href="#${talentPlannerId(guide.className)}"`));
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
