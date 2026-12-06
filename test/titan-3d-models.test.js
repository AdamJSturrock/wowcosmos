import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { titanEntries } from '../src/celestial-catalog.js';
import { getShowcase3DEntry } from '../src/showcase-3d-manifest.js';
import { resolveShowcase3DModel } from '../src/boss-viewer-3d.js';
import { locationLore, renderLocationLore } from '../src/location-lore.js';
import { socialDestination } from '../src/social-catalog.js';

test('all 7 Titan Pantheon & Sargeras entries have live 3D in-game models beside their planet and in the lore modal', async () => {
  const expectedTitans = ['amanthul', 'eonar', 'norgannon', 'khazgoroth', 'golganneth', 'aggramar', 'sargeras'];
  assert.equal(titanEntries.length, expectedTitans.length);

  for (const id of expectedTitans) {
    const titan = titanEntries.find(t => t.id === id);
    assert.ok(titan?.model3d?.slug === id, `Missing model3d metadata on titanEntries.${id}`);

    const manifestEntry = getShowcase3DEntry(id);
    assert.ok(manifestEntry?.url === `https://models.wowcosmos.com/showcase/${id}.glb`, `Missing R2 showcase GLB for ${id}`);
    assert.ok(manifestEntry.animations?.includes('Stand'), `Expected Stand animation for ${id}`);

    const resolved = await resolveShowcase3DModel(id);
    assert.equal(resolved?.url, `https://models.wowcosmos.com/showcase/${id}.glb`);

    const dest = socialDestination(`#retail/worlds/world/${id}`);
    const lore = locationLore(dest, 'en');
    assert.equal(lore.titanModel?.slug, id, `locationLore missing titanModel for ${id}`);

    const html = renderLocationLore(lore, 'en');
    assert.match(html, new RegExp(`class="lore-titan-showcase"[^>]*data-titan-slug="${id}"`));
    assert.match(html, /class="lore-titan-stage-host"/);
    assert.match(html, new RegExp(`/models/\\?model=${id}`));
  }

  // Localized lore modal labels render cleanly in French
  const frLore = locationLore(socialDestination('#retail/worlds/world/amanthul'), 'fr');
  const frHtml = renderLocationLore(frLore, 'fr');
  assert.match(frHtml, /Modèle du Titan en jeu/);
  assert.match(frHtml, /\/fr\/models\/\?model=amanthul/);

  // Celestial detail mounts Titan 3D model next to the planet with lazy 0 KB import
  const celestialDetailJs = readFileSync(new URL('../src/celestial-detail.js', import.meta.url), 'utf8');
  assert.match(celestialDetailJs, /class="celestial-titan-model"/);
  assert.match(celestialDetailJs, /import\('\.\/boss-viewer-3d-ui\.js'\)/);
  assert.doesNotMatch(celestialDetailJs, /^\s*import\s+[^;]*?(boss-viewer-3d|showcase-3d-manifest|boss-3d-manifest|boss-3d-engine)/m);

  const celestialFocusCss = readFileSync(new URL('../src/celestial-focus.css', import.meta.url), 'utf8');
  assert.match(celestialFocusCss, /\[data-has-titan-model="true"\]/);
  const viewerCss = readFileSync(new URL('../src/boss-viewer-3d.css', import.meta.url), 'utf8');
  assert.match(viewerCss, /\.lore-titan-showcase\s*\{/);
});
