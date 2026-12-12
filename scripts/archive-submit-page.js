import { archivesPath, archiveSubmitPath } from '../src/archives-catalog.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath } from '../src/i18n.js';
import { GITHUB_NEW_ISSUE_URL } from '../src/report-issue.js';
import { archiveSubmitCopy } from './archive-submit-copy.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';

export function renderArchiveSubmitPage(origin, locale = DEFAULT_LOCALE) {
  const copy = archiveSubmitCopy(locale);
  const title = `${copy.title} · Azeroth Archives · WoWCosmos`;
  const formatOptions = copy.formats.map((label, index) =>
    `<option value="${index + 1}">${escape(label)}</option>`
  ).join('');

  return renderCataloguePage({
    page: 'Archives',
    basePath: archiveSubmitPath,
    locale,
    head: renderEditorialHead({
      origin, path: archiveSubmitPath, locale, localized: true, title, description: copy.description,
      image: { ...pageSocialCard(archiveSubmitPath), alt: copy.title + ' · Azeroth Archives · WoWCosmos' },
      schemaName: copy.title, keywords: [copy.title, 'Azeroth Archives'],
      breadcrumbs: [
        { name: 'Azeroth Archives', path: localizePath(archivesPath, locale) },
        { name: copy.title, path: localizePath(archiveSubmitPath, locale) },
      ],
    }),
    assets: `
      <link rel="stylesheet" href="/src/archive-submit.css">
      <script type="module" src="/src/archive-submit.js"></script>`,
    body: `
      <div class="archive-submit">
        <div class="archive-submit-intro">
          <a class="archive-submit-return" href="${escape(localizePath('/archives/', locale))}"><span aria-hidden="true">←</span> Azeroth Archives</a>
          <h1>${escape(copy.title)}</h1>
          <p>${escape(copy.description)}</p>
        </div>
        <div class="archive-submit-panel">
          <form class="archive-submit-form" data-archive-suggestion data-invalid-link="${escape(copy.invalidLink)}" data-long-draft="${escape(copy.longDraft)}" hidden>
            <label class="archive-submit-field">
              <span>${escape(copy.name)}</span>
              <input name="title" type="text" required maxlength="110" pattern=".*\\S.*">
            </label>
            <label class="archive-submit-field">
              <span>${escape(copy.source)}</span>
              <input name="url" type="url" inputmode="url" required maxlength="1500">
            </label>
            <label class="archive-submit-field">
              <span>${escape(copy.type)}</span>
              <select name="format" required>
                <option value="">${escape(copy.select)}</option>
                ${formatOptions}
              </select>
            </label>
            <label class="archive-submit-field">
              <span>${escape(copy.credit)} <small>${escape(copy.optional)}</small></span>
              <input name="credit" type="text" maxlength="100">
            </label>
            <label class="archive-submit-field">
              <span>${escape(copy.place)} <small>${escape(copy.optional)}</small></span>
              <input name="place" type="text" aria-describedby="archive-place-help" maxlength="140">
              <small id="archive-place-help">${escape(copy.atlasHelp)}</small>
            </label>
            <button type="submit" class="library-button" aria-describedby="archive-posting-note">${escape(copy.submit)} <span aria-hidden="true">↗</span></button>
          </form>
          <p id="archive-posting-note">${escape(copy.disclosure)}</p>
          <a class="archive-submit-fallback" data-archive-fallback href="${escape(GITHUB_NEW_ISSUE_URL)}" target="_blank" rel="noopener noreferrer">${escape(copy.fallback)} <span aria-hidden="true">↗</span></a>
        </div>
      </div>`,
  });
}
