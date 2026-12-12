import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LOCALES, localizePath } from '../src/i18n.js';
import { buildSearchIndexes, indexSearchPage } from '../scripts/build-search-index.js';
import { chainPath, editions } from '../scripts/quest-chains.js';
import { renderGuidesPage } from '../scripts/guides-page.js';
import { renderQuestChainsPage } from '../scripts/quest-chains-page.js';
import { renderWowAchievementsPage } from '../scripts/wow-achievements-page.js';

const origin = 'https://example.test';

function html(path, head = '', body = '<h1>A public page</h1>') {
  return `<!doctype html><html><head><link rel="canonical" href="${origin}${path}">${head}</head><body>${body}</body></html>`;
}

test('indexes canonical content without hidden scripts, outgoing URLs or noncanonical query variants', () => {
  const page = html('/news/story/', `
    <meta content="Find &amp; explore" name="description">
    <meta property="article:published_time" content="2026-12-12T10:00:00Z">
    <meta property="og:image" content="https://example.test/social/story.webp">
    <meta name="keywords" content="World of Warcraft, Arthas">
    <script type="application/ld+json">{"url":"https://external.example/"}</script>
  `, '<h1>The story of <em>Arthas</em></h1><a href="https://external.example/">Credits</a>');
  const [record] = indexSearchPage('/news/story/', page, origin);
  assert.equal(record.title, 'The story of Arthas');
  assert.equal(record.description, 'Find & explore');
  assert.equal(record.image, '/social/story.webp');
  assert.equal(record.keywords, 'Arthas');
  assert.equal(record.date, '2026-12-12');
  assert.equal(record.type, 'news');
  assert.doesNotMatch(JSON.stringify(record), /external\.example|Credits/);
  assert.deepEqual(indexSearchPage('/news/other/', page, origin), []);
  assert.deepEqual(indexSearchPage('/news/story/', html('/news/story/?tab=nav'), origin), []);
  assert.deepEqual(indexSearchPage('/news/story/', html('/news/story/', '<meta name="robots" content="noindex, follow">'), origin), []);
});

test('indexes quest guides and canonical chain steps by edition', () => {
  const [hub] = indexSearchPage('/quests/', html('/quests/'), origin);
  assert.equal(hub.type, 'quest');
  for (const edition of editions) {
    const path = chainPath(edition);
    const [page, ...steps] = indexSearchPage(path, renderQuestChainsPage(origin, edition), origin);
    assert.equal(page.type, 'quest');
    assert.equal(page.context, edition.title);
    assert.equal(page.edition, edition.id);
    assert.ok(steps.every(step => step.edition === edition.id));
    assert.deepEqual(steps.map(step => step.url),
      Array.from({ length: 7 }, (_, index) => `${path}#step-${index + 1}`));
    assert.ok(steps.every(step => step.title && step.description && step.type === 'quest'));
  }
});

test('generates localized indexes with canonical model pages and a labelled English-only deep link', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'wowcosmos-search-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const output = pathToFileURL(`${directory}/`);
  const writePage = async (path, content) => {
    const page = new URL(path.slice(1), output);
    await mkdir(page, { recursive: true });
    await writeFile(new URL('index.html', page), content);
  };
  const faq = html('/faq/', '', `<h1>World of Warcraft FAQ</h1>
    <details class="faq-answer" id="route-questions" data-faq-answer data-terms="travel flight">
      <summary>How do I fly?</summary><p data-faq-text>Learn on the map.</p>
    </details>`);
  await writePage('/faq/', faq);
  await Promise.all(LOCALES.map(async locale => {
    const home = localizePath('/', locale);
    const paths = locale === 'en' ? [home, '/faq/'] : [home];
    await writePage(home, html(home));
    const urls = paths.map(path => `<url><loc>${origin}${path}</loc></url>`).join('');
    await writeFile(new URL(`sitemap-${locale}.xml`, output), `<urlset>${urls}</urlset>`);
  }));

  const counts = await buildSearchIndexes(output, origin);
  const english = JSON.parse(await readFile(new URL('search-index/en.json', output), 'utf8'));
  const french = JSON.parse(await readFile(new URL('search-index/fr.json', output), 'utf8'));
  assert.equal(counts.fr, french.length);
  assert.deepEqual(english.find(hit => hit.url === '/faq/#route-questions'), {
    url: '/faq/#route-questions', title: 'How do I fly?', type: 'guide',
    context: 'World of Warcraft FAQ', description: 'Learn on the map.', keywords: 'travel flight',
  });
  assert.equal(french.find(hit => hit.url === '/faq/#route-questions')?.lang, 'en');
  assert.ok(french.some(hit => hit.url === '/fr/' && !hit.lang));
  assert.ok(french.some(hit => hit.url === '/fr/models/arthas-lich-king/' && hit.type === 'model'));
  assert.equal(new Set(french.map(hit => hit.url)).size, french.length);
});

test('finds WoW achievement guides by reward or game ID in site search', () => {
  const url = '/wow-achievements/glory-of-the-venomous-raider/';
  const [record] = indexSearchPage(url, renderWowAchievementsPage(url, origin), origin);
  assert.equal(record.type, 'achievement');
  assert.equal(record.edition, 'retail');
  assert.equal(record.title, 'Glory of the Venomous Raider');
  assert.match(record.keywords, /^\d+, Crimson Venomfang$/);
});

test('indexes atlas entities with a stable place identifier and real edition', () => {
  const path = '/midnight/quelthalas/eversong-woods/silvermoon-city/';
  const [entry] = indexSearchPage(path, html(path), origin,
    { placeId: 'silvermoon-city', placeKind: 'zone', edition: 'retail', expansion: 'midnight', expansionName: 'Midnight' });
  assert.equal(entry.type, 'atlas');
  assert.equal(entry.entity, 'zone:silvermoon-city');
  assert.equal(entry.era, 'midnight');
  assert.equal(entry.edition, 'retail');
  const [quest] = indexSearchPage('/quests/lost-in-battle/', html('/quests/lost-in-battle/'), origin);
  assert.deepEqual(quest.editions, ['classic', 'forever']);
});

test('indexes real guide chapters with the same anchors as the rendered outline', () => {
  const url = '/guides/retail/mythic-plus/';
  const html = renderGuidesPage(url, origin);
  const [page, ...chapters] = indexSearchPage(url, html, origin);
  assert.equal(page.type, 'guide');
  const entrances = chapters.find(({ url }) => url.endsWith('#all-eight-season-2-dungeon-entrances'));
  assert.equal(entrances.title, 'All eight Season 2 dungeon entrances');
  assert.match(entrances.keywords, /Altar of Fangs/);
  assert.ok(chapters.every(({ url }) => html.includes(`id="${url.split('#')[1]}"`)));
});
