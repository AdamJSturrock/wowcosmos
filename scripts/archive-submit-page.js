import { archiveSubmitPath } from '../src/archives-catalog.js';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml } from '../src/i18n.js';
import { GITHUB_NEW_ISSUE_URL } from '../src/report-issue.js';
import { archiveSubmitCopy } from './archive-submit-copy.js';
import { renderCataloguePage } from './catalogue-page.js';

export function renderArchiveSubmitPage(origin, locale = DEFAULT_LOCALE) {
  const copy = archiveSubmitCopy(locale);
  const title = `${copy.title} · Azeroth Archives · WoWCosmos`;
  const url = new URL(localizePath(archiveSubmitPath, locale), origin).href;
  const image = new URL('/src/store-library-banner.webp', origin).href;
  const formatOptions = copy.formats.map((label, index) =>
    `<option value="${index + 1}">${escape(label)}</option>`
  ).join('');

  return renderCataloguePage({
    page: 'Archives',
    basePath: archiveSubmitPath,
    locale,
    head: `
      <title>${escape(title)}</title>
      <meta name="description" content="${escape(copy.description)}">
      <link rel="canonical" href="${escape(url)}">
      ${alternateLinksHtml(archiveSubmitPath, origin).join('\n')}
      <meta property="og:type" content="website">
      <meta property="og:title" content="${escape(title)}">
      <meta property="og:description" content="${escape(copy.description)}">
      <meta property="og:url" content="${escape(url)}">
      <meta property="og:image" content="${escape(image)}">
      ${ogLocaleMetaHtml(locale).join('\n')}`,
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
          <a class="archive-submit-fallback" data-archive-fallback href="${escape(GITHUB_NEW_ISSUE_URL)}">${escape(copy.fallback)} <span aria-hidden="true">↗</span></a>
        </div>
      </div>`,
  });
}
