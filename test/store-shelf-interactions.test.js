import assert from 'node:assert/strict';
import test from 'node:test';

function fixture(t, name, { category, otherCategory, lang }) {
  const search = Object.assign(new EventTarget(), { value: '' });
  const status = {};
  const notice = { textContent: 'Local partner disclosure' };
  const region = Object.assign(new EventTarget(), { value: 'all' });
  const empty = {};
  const shelves = [{ id: category }, { id: otherCategory }];
  const links = shelves.map(({ id }) => ({ hash: '#' + id }));
  const nav = { children: [{ textContent: 'Categories' }, ...links], querySelectorAll: () => links };
  const cards = [
    { dataset: { category, region: 'EU / DE', search: 'lich king' } },
    { dataset: { category: otherCategory, region: 'US', search: 'illidan' } },
  ].map(card => ({ ...card, querySelector: () => null, querySelectorAll: () => [] }));
  const controls = {
    dataset: { defaultRegion: 'de', defaultG2aStore: 'de' },
    querySelector: key => ({
      [`#${name}-search`]: search, [`#${name}-status`]: status, [`#${name}-region`]: region,
    })[key] ?? null,
    querySelectorAll: () => [],
  };
  const doc = globalThis.document;
  t.after(() => { if (doc) globalThis.document = doc; else delete globalThis.document; });
  globalThis.document = {
    documentElement: { lang },
    querySelector: key => ({
      [`.${name}-controls`]: controls, [`#${name}-empty`]: empty,
      [`.${name}-hero nav`]: nav, [`#${name}-notice`]: notice,
    })[key] ?? null,
    querySelectorAll: key => ({
      [`[data-${name}-section]`]: shelves, [`[data-${name}-card]`]: cards,
    })[key] ?? [],
  };
  return { search, status, notice, region, empty, shelves, links, nav };
}

test('merchandise filters hide dead category links and keep counts and disclosures in the current language', async t => {
  const { search, status, notice, region, empty, shelves, links, nav } = fixture(t, 'merch', {
    category: 'figures', otherCategory: 'gaming', lang: 'de',
  });
  await import('../src/merchandise-page.js');
  assert.equal(status.textContent, '2 Produkte');
  assert.equal(region.value, 'de');
  assert.equal(notice.textContent, 'Local partner disclosure');
  search.value = 'lich';
  search.dispatchEvent(new Event('input'));
  assert.equal(status.textContent, '1 Produkt');
  assert.deepEqual(shelves.map(shelf => shelf.hidden), [false, true]);
  assert.deepEqual(links.map(link => link.hidden), [false, true]);
  search.value = 'unknown product';
  search.dispatchEvent(new Event('input'));
  assert.equal(empty.hidden, false);
  assert.equal(nav.hidden, true);
  search.value = '';
  search.dispatchEvent(new Event('input'));
  assert.equal(nav.hidden, false);
  assert.deepEqual(links.map(link => link.hidden), [false, false]);
});

test('digital key region filters keep category links and French item counts in sync', async t => {
  const { status, region, shelves, links } = fixture(t, 'digital', {
    category: 'gift-cards', otherCategory: 'warcraft-expansions', lang: 'fr',
  });
  await import('../src/digital-store-page.js');
  assert.equal(status.textContent, '2 produits numériques');
  region.value = 'eu';
  region.dispatchEvent(new Event('change'));
  assert.deepEqual(links.map(link => link.hidden), [false, true]);
  region.value = 'us';
  region.dispatchEvent(new Event('change'));
  assert.equal(status.textContent, '1 produit numérique');
  assert.deepEqual(shelves.map(shelf => shelf.hidden), [true, false]);
  assert.deepEqual(links.map(link => link.hidden), [true, false]);
});
