import assert from 'node:assert/strict';
import test from 'node:test';
import { expansionReleasePaths, renderExpansionReleasePage } from '../scripts/expansion-pages.js';
import { expansionReleases } from '../scripts/expansion-release-data.js';
import { renderSiteFooter } from '../scripts/site-footer.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { socialDestinationForPath } from '../src/social-catalog.js';

const origin = 'https://wowcosmos.com';

test('expansion history publishes one canonical English page per launch and patch', () => {
  const directory = renderExpansionReleasePage('/expansions/', origin);
  assert.match(directory, /<h1>World of Warcraft expansions and patches<\/h1>/);
  assert.match(directory, /href="\/expansions\/midnight\//);
  assert.match(directory, /href="\/expansions\/forever\//);
  assert.equal(renderExpansionReleasePage('/expansions/unknown/', origin), null);

  const englishSitemap = siteDiscovery.get('/sitemap-en.xml').render(origin);
  const frenchSitemap = siteDiscovery.get('/sitemap-fr.xml').render(origin);
  assert.equal(expansionReleasePaths.length, 1 + expansionReleases.length
    + expansionReleases.reduce((count, expansion) => count + expansion.patches.length, 0));

  for (const path of expansionReleasePaths) {
    const url = origin + path;
    const page = renderExpansionReleasePage(path, origin);
    assert.ok(page.includes(`<link rel="canonical" href="${url}">`), path);
    assert.ok(englishSitemap.includes(`<loc>${url}</loc>`), path);
    assert.ok(!frenchSitemap.includes(`<loc>${origin}/fr${path}</loc>`), path);
    assert.equal((page.match(/<h1[ >]/g) || []).length, 1, path);
  }

  const footer = renderSiteFooter({ locale: 'fr' });
  assert.match(footer, /href="\/expansions\/" lang="en" hreflang="en"/);
});

test('release pages show dates, substantiated counts and links to the interactive atlas', () => {
  const launch = renderExpansionReleasePage('/expansions/the-war-within/', origin);
  assert.match(launch, /<time datetime="2024-08-26">26 August 2024<\/time>/);
  assert.match(launch, /<dt>Launch dungeons<\/dt><dd>8<\/dd>/);
  assert.match(launch, /href="\/expansions\/the-war-within\/patch-11-2\/"/);

  const patch = renderExpansionReleasePage('/expansions/the-war-within/patch-11-2/', origin);
  assert.match(patch, /<h1[^>]*>Patch 11\.2/);
  assert.match(patch, /<h2[^>]*>Content added<\/h2>/);
  assert.match(patch, /href="\/expansions\/the-war-within\/#patches"/);
  assert.doesNotMatch(patch, /<dt>New (?:quests|NPCs|items)<\/dt><dd>0<\/dd>/);

  const modelPaths = new Set(canonicalModelEntries.map(({ slug }) => `/models/${slug}/`));
  for (const expansion of expansionReleases) {
    for (const release of [expansion, ...expansion.patches]) {
      for (const link of [...(release.locations || []), ...(release.instances || [])]) {
        const { pathname } = new URL(link.href, origin);
        assert.ok(socialDestinationForPath(pathname), `${release.id} · ${link.label} · ${pathname}`);
      }
      for (const link of release.characters || []) {
        assert.ok(modelPaths.has(link.href), `${release.id} · ${link.label} · ${link.href}`);
      }
    }
  }
});


test('Worldcore patch puts starting and reward actions above the release history', () => {
  const patch = renderExpansionReleasePage('/expansions/midnight/patch-12-1-7/', origin);
  assert.match(patch, /href="\/news\/talebound-december-11-hotfix\/#start-a-tale">Start Talebound/);
  assert.match(patch, /href="\/news\/talebound-december-11-hotfix\/#traveling-raven">Claim Talebound rewards/);
  assert.match(patch, /href="#lorewalking">Follow Lorewalking/);
  assert.match(patch, /id="lorewalking"/);
  assert.match(patch, /Apprentice Lorewalker Li Li Stormstout/);
});
