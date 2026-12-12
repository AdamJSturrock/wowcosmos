import assert from 'node:assert/strict';
import test from 'node:test';
import { escape } from '../src/cartography.js';
import { loadAllLocales, LOCALES, localizePath } from '../src/i18n.js';
import { questGuidePathFor, questGuides, questHelpPath, questHelpPaths } from '../src/quest-help-links.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { questCopy } from '../scripts/quest-help-content.js';
import { renderQuestHelpPage } from '../scripts/quest-help-page.js';
import { siteDiscovery } from '../scripts/site-discovery.js';

const origin = 'https://atlas.example';
await loadAllLocales(['core', 'catalogue']);

test('quest pages are readable and discoverable in every supported language', () => {
  const englishKeys = Object.keys(questCopy.en).sort();
  for (const locale of LOCALES) {
    assert.deepEqual(Object.keys(questCopy[locale]).sort(), englishKeys);
    const sitemap = siteDiscovery.get('/sitemap-' + locale + '.xml').render(origin);
    for (const path of questHelpPaths) {
      const canonical = origin + localizePath(path, locale);
      const html = renderQuestHelpPage(path, origin, locale);
      assert.ok(html.includes('<html lang="' + locale + '">'));
      assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
      assert.ok(sitemap.includes('<loc>' + canonical + '</loc>'));
      for (const alternate of LOCALES) {
        assert.ok(html.includes('hreflang="' + alternate + '" href="' + origin + localizePath(path, alternate) + '"'));
      }

      const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
      const guide = questGuides.find(item => item.path === path);
      const copy = questCopy[locale];
      assert.ok(html.includes('<h1>' + escape(guide ? copy[guide.key + 'Title'] : copy.hub) + '</h1>'));
      assert.ok(schema['@graph'].some(node => node['@type'] === 'BreadcrumbList'));
      assert.ok(schema['@graph'].some(node => node['@type'] === (guide ? 'Article' : 'CollectionPage')));
      if (guide) {
        assert.ok(html.includes(escape(copy[guide.key + 'Answer'])));
        for (const map of guide.maps) {
          assert.ok(html.includes('href="' + escape(localizePath(map.path, locale)) + '"'));
        }
      }
    }
  }

  assert.equal(renderQuestHelpPage(questHelpPath + 'missing/', origin, 'en'), null);
});

test('quest guide map links target canonical zones and only supported editions link back', () => {
  const zones = new Set(canonicalSocialEntries().map(socialPath));
  for (const guide of questGuides) {
    for (const map of guide.maps) {
      const url = new URL(map.path, origin);
      assert.ok(zones.has(url.pathname), map.path);
      assert.equal(url.searchParams.get('quest'), String(guide.id));
      assert.equal(questGuidePathFor(guide.id, map.edition), guide.path);
    }
  }
  assert.equal(questGuidePathFor(4921, 'retail'), null);
  assert.equal(questGuidePathFor(979999, 'classic'), null);
});
