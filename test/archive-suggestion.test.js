import assert from 'node:assert/strict';
import test from 'node:test';
import { renderArchiveSubmitPage } from '../scripts/archive-submit-page.js';
import { renderGalleryPage } from '../scripts/gallery-page.js';
import { archiveOriginalUrl, archiveSuggestionDraft } from '../src/archive-submit.js';
import { LOCALES, localizePath } from '../src/i18n.js';

const origin = 'https://wowcosmos.example';

test('an archive suggestion prepares an editable GitHub issue with the original URL intact', () => {
  const source = archiveOriginalUrl(' https://example.com/comic?issue=1&lang=fr ');
  const draft = new URL(archiveSuggestionDraft({
    title: ' The gryphon & the tower ',
    source,
    format: 2,
    credit: 'Le Créateur',
    place: ' Suramar ',
  }));
  assert.equal(draft.origin, 'https://github.com');
  assert.equal(draft.pathname, '/AdamJSturrock/wowcosmos/issues/new');
  assert.equal(draft.searchParams.get('title'), '[Azeroth Archives] The gryphon & the tower');
  assert.equal(draft.searchParams.get('body'), [
    'Original link: https://example.com/comic?issue=1&lang=fr',
    'Format: Comic',
    'Creator credit: Le Créateur',
    'Atlas location: Suramar',
  ].join('\n'));

  for (const invalid of ['javascript:alert(1)', 'file:///test', '//example.com/work', 'https://a:b@example.com/work']) {
    assert.equal(archiveOriginalUrl(invalid), null, invalid);
  }
});

test('the submission page and Gallery entry points resolve in every site language', () => {
  for (const locale of LOCALES) {
    const submitPath = localizePath('/archives/submit/', locale);
    const form = renderArchiveSubmitPage(origin, locale);
    assert.ok(form.includes(`<html lang="${locale}">`));
    assert.ok(form.includes(`href="${origin}${submitPath}"`));
    assert.match(form, /name="title" type="text" required/);
    assert.match(form, /name="url" type="url" inputmode="url" required/);
    assert.match(form, /aria-describedby="archive-posting-note"/);
    assert.match(form, /data-archive-fallback href="https:\/\/github\.com\/AdamJSturrock\/wowcosmos\/issues\/new" target="_blank" rel="noopener noreferrer"/);

    const gallery = renderGalleryPage(origin, locale);
    assert.ok(gallery.includes(`href="${submitPath}"`));
    assert.ok(gallery.includes(`href="${localizePath('/archives/collections/community/', locale)}"`));
  }
});
