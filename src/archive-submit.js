import { GITHUB_NEW_ISSUE_URL } from './report-issue.js';

const formats = ['Machinima or video', 'Comic', 'Artwork or cosplay', 'Audio or music', 'Community event', 'Other'];

export function archiveOriginalUrl(value) {
  try {
    const url = new URL(value.trim());
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function archiveSuggestionDraft({ title, source, format, credit, place }) {
  const url = new URL(GITHUB_NEW_ISSUE_URL);
  const details = [`Original link: ${source}`, `Format: ${formats[Number(format) - 1]}`];
  if (credit.trim()) details.push(`Creator credit: ${credit.trim()}`);
  if (place.trim()) details.push(`Atlas location: ${place.trim()}`);
  url.searchParams.set('title', `[Azeroth Archives] ${title.trim()}`);
  url.searchParams.set('body', details.join('\n'));
  return url.href;
}

const form = typeof document !== 'undefined' && document.querySelector('[data-archive-suggestion]');

if (form) {
  const sourceInput = form.elements.namedItem('url');
  form.addEventListener('input', () => sourceInput.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const source = archiveOriginalUrl(fields.get('url'));
    if (!source) {
      sourceInput.setCustomValidity(form.dataset.invalidLink);
      sourceInput.reportValidity();
      return;
    }
    const draftUrl = archiveSuggestionDraft({
      title: fields.get('title'),
      source,
      format: fields.get('format'),
      credit: fields.get('credit'),
      place: fields.get('place'),
    });
    if (draftUrl.length > 6000) {
      sourceInput.setCustomValidity(form.dataset.longDraft);
      sourceInput.reportValidity();
      return;
    }
    window.open(draftUrl, '_blank', 'noopener,noreferrer');
  });
  form.hidden = false;
  document.querySelector('[data-archive-fallback]').hidden = true;
}
