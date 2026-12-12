import assert from 'node:assert/strict';
import test from 'node:test';
import { faqAnswers, faqCategories } from '../scripts/faq-data.js';
import { renderFaqPage } from '../scripts/faq-page.js';
import { itemPaths } from '../scripts/items-page.js';
import { questHelpPaths } from '../scripts/quest-help-content.js';
import { renderSiteHeader } from '../scripts/site-nav.js';
import { escape } from '../src/cartography.js';
import { faqQueryWords, faqSearchWords } from '../src/faq.js';
import { bookPath, faqPath, storePath } from '../src/library-paths.js';
import { questChainPaths } from '../scripts/quest-chains.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';

test('every FAQ answer is present in the HTML with a stable link and valid atlas destinations', () => {
  const origin = 'https://atlas.example';
  const html = renderFaqPage(origin);
  const canonicalPaths = new Set([
    faqPath,
    '/atlas/',
    storePath,
    bookPath('chronicle-volume-1'),
    ...itemPaths,
    ...questHelpPaths,
    ...questChainPaths,
    ...canonicalSocialEntries().map(socialPath),
    ...canonicalModelEntries.map(entry => `/models/${entry.slug}/`),
  ]);
  const ids = new Set([...faqCategories, ...faqAnswers].map(({ id }) => id));
  assert.equal(ids.size, faqCategories.length + faqAnswers.length);
  assert.ok(html.includes(`rel="canonical" href="${origin}${faqPath}"`));
  assert.ok(html.includes('src="/src/faq.js"'));
  assert.doesNotMatch(html, /class="faq-sources"|aria-label="Sources"/);
  for (const { id, category, question, answer, explore = [], actions = [], details } of faqAnswers) {
    assert.ok(faqCategories.some(group => group.id === category), category);
    assert.ok(html.includes(`id="${id}" data-faq-answer`), id);
    assert.ok(html.includes(`href="#${id}"`), id);
    assert.ok(html.includes(`<summary>${escape(question)}</summary>`), question);
    assert.ok(html.includes(`<p data-faq-text>${escape(answer)}</p>`), id);
    for (const [label, href] of actions) {
      assert.equal(new URL(href).protocol, 'https:');
      assert.ok(html.includes(`href="${escape(href)}" target="_blank" rel="noopener noreferrer"`), label);
    }
    if (details) {
      assert.ok(html.includes(`<summary>${escape(details.heading)}</summary>`));
      assert.ok(details.table.rows.length >= 12);
    }
    const related = [...explore, ...(details?.table.rows.map(row => [row.label, row.href]) || [])];
    for (const [, href] of related) {
      const url = new URL(href, origin);
      assert.equal(url.origin, origin);
      assert.ok(canonicalPaths.has(url.pathname), href);
      if (url.pathname === faqPath && url.hash) assert.ok(ids.has(url.hash.slice(1)), href);
    }
  }
});

test('localized menus link to the English FAQ and search handles slash commands and punctuation', () => {
  const nav = renderSiteHeader({ locale: 'fr' });
  assert.ok(nav.includes(`href="${faqPath}" lang="en" hreflang="en"`));
  assert.ok(!nav.includes(`href="/fr${faqPath}"`));
  assert.deepEqual(faqSearchWords('  /WAY, Zul’Aman, Éxile’s Reach  '), ['way', 'zulaman', 'exiles', 'reach']);
});

test('natural-language subscription questions match the Forever access answer', () => {
  const answer = faqAnswers.find(entry => entry.id === 'wow-forever-subscription');
  const words = faqSearchWords([answer.question, answer.answer, answer.terms].join(' '));
  const query = faqQueryWords('Does World of Warcraft Forever need a different subscription to play?');
  assert.ok(query.every(term => words.some(word => word.startsWith(term))));
  assert.deepEqual(faqQueryWords('How do I use /way?'), ['use', 'way']);
});


test('edition choices link to setup, access, multiplayer and first maps on the FAQ', () => {
  const html = renderFaqPage('https://atlas.example');
  const choices = html.match(/<section class="faq-editions"[\s\S]*?<\/section>/)?.[0] || '';
  assert.match(choices, /Which WoW should I play\?/);
  assert.match(choices, /href="#can-you-play-wow-for-free"/);
  assert.match(choices, /href="#play-wow-forever-with-friends"/);
  assert.match(choices, /href="#install-wow-forever"/);
  assert.match(choices, /href="\/atlas\/#classic\/world"/);
  assert.match(html, /data-correction-entity="faq-wow-forever-subscription"/);
});
