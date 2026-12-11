import { isSupportedLocale, loadLocale, localeFromPath, tr } from './i18n.js';

const previewUi = {
  fr: {
    'Loading preview…': 'Chargement de l’aperçu…',
    'Google Books preview': 'Aperçu Google Livres',
    'Publisher’s book preview': 'Aperçu de l’éditeur',
    'Preview unavailable here. Open it at the source.': 'Aperçu indisponible ici. Ouvrez-le sur la source.',
  },
  es: {
    'Loading preview…': 'Cargando vista previa…',
    'Google Books preview': 'Vista previa de Google Libros',
    'Publisher’s book preview': 'Vista previa de la editorial',
    'Preview unavailable here. Open it at the source.': 'Vista previa no disponible aquí. Ábrela en el origen.',
  },
  de: {
    'Loading preview…': 'Vorschau wird geladen…',
    'Google Books preview': 'Google Books-Vorschau',
    'Publisher’s book preview': 'Buchvorschau des Verlags',
    'Preview unavailable here. Open it at the source.': 'Vorschau hier nicht verfügbar. Bei der Quelle öffnen.',
  },
  it: {
    'Loading preview…': 'Caricamento anteprima…',
    'Google Books preview': 'Anteprima Google Libri',
    'Publisher’s book preview': 'Anteprima dell’editore',
    'Preview unavailable here. Open it at the source.': 'Anteprima non disponibile qui. Aprila alla fonte.',
  },
};

function label(text, locale) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return previewUi[locale]?.[text] || text;
}

const link = document.querySelector('.library-preview-open');
const dialog = document.querySelector('dialog.library-preview');

if (link && dialog?.showModal) {
  const pathLocale = localeFromPath(location.pathname);
  const docLocale = document.documentElement.lang;
  const locale = pathLocale !== 'en' ? pathLocale : (isSupportedLocale(docLocale) ? docLocale : 'en');
  if (locale !== 'en') loadLocale(locale, ['core']);

  const viewer = dialog.querySelector('.library-preview-viewer');
  const status = dialog.querySelector('.library-preview-status');
  let dispose;

  link.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Leave the direct publisher link intact when inline PDFs would only download.
    if (link.dataset.previewProvider === 'pdf' && navigator.pdfViewerEnabled === false) return;
    const google = link.dataset.previewProvider === 'google';
    const source = new URL(link.href);
    if (google) {
      const id = source.searchParams.get('id');
      if (!id) return;
      source.search = new URLSearchParams({ id, lpg: 'PP1', pg: 'PP1', output: 'embed' });
    }

    event.preventDefault();
    if (dialog.open) return;
    dispose?.();
    dialog.showModal();
    viewer.hidden = false;
    viewer.setAttribute('aria-busy', 'true');
    status.textContent = label('Loading preview…', locale);

    const frame = document.createElement('iframe');
    let disposed = false;
    frame.className = 'library-preview-content';
    frame.title = label(google ? 'Google Books preview' : 'Publisher’s book preview', locale);
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const timer = setTimeout(unavailable, 14000);

    function complete(message = '') {
      if (disposed || !dialog.open) return;
      clearTimeout(timer);
      viewer.removeAttribute('aria-busy');
      status.textContent = message;
      viewer.hidden = Boolean(message);
      if (message) frame.remove();
    }

    function unavailable() {
      complete(label('Preview unavailable here. Open it at the source.', locale));
    }

    frame.addEventListener('load', () => complete(), { once: true });
    frame.addEventListener('error', unavailable, { once: true });
    frame.src = source.href;
    viewer.replaceChildren(frame);
    dispose = () => {
      disposed = true;
      clearTimeout(timer);
      frame.remove();
      viewer.removeAttribute('aria-busy');
      status.textContent = '';
      dispose = undefined;
    };
  });

  dialog.addEventListener('close', () => {
    if (!dialog.open) dispose?.();
  });
}
