import { isSupportedLocale, loadLocale, localeFromPath, tr } from './i18n.js';
import { STORE_REGIONS } from './library-paths.js';

const shareUi = {
  fr: 'Lien sélectionné. Utilisez la commande de copie de votre appareil.',
  es: 'Enlace seleccionado. Usa el comando de copia de tu dispositivo.',
  de: 'Link markiert. Verwende den Kopierbefehl deines Geräts.',
  it: 'Link selezionato. Usa il comando di copia del tuo dispositivo.',
};

const share = document.querySelector('.book-share');

if (share) {
  const pathLocale = localeFromPath(location.pathname);
  const docLocale = document.documentElement.lang;
  const locale = pathLocale !== 'en' ? pathLocale : (isSupportedLocale(docLocale) ? docLocale : 'en');
  const localeReady = locale !== 'en' ? loadLocale(locale, ['core']) : Promise.resolve();

  const button = share.querySelector('button');
  const status = share.querySelector('[role="status"]');
  const selection = share.querySelector('input');
  const url = document.querySelector('link[rel="canonical"]').href;
  const title = document.querySelector('main h1').textContent;
  share.hidden = false;

  button.addEventListener('click', async () => {
    await localeReady;
    status.textContent = '';
    selection.hidden = true;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      const primary = tr('Link copied.', locale);
      status.textContent = primary !== 'Link copied.' ? primary : (locale === 'en' ? 'Link copied.' : tr('Link copied', locale));
    } catch {
      selection.value = url;
      selection.hidden = false;
      selection.focus();
      selection.select();
      const fallback = 'Link selected. Use your device’s copy command.';
      const translated = tr(fallback, locale);
      status.textContent = translated !== fallback ? translated : (shareUi[locale] || fallback);
    }
  });
}

const regionSelect = document.querySelector('#book-store-region');
const amazonLink = document.querySelector('[data-book-amazon-link]');
if (regionSelect && amazonLink) {
  const STORAGE_KEY = 'wowcosmos-store-region';
  const defaultRegion = regionSelect.dataset.defaultRegion || 'uk';
  const query = amazonLink.dataset.isbn || amazonLink.dataset.title || '';

  function detectRegion() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && STORE_REGIONS[saved]) return saved;
    } catch { /* ignore */ }
    if (defaultRegion === 'uk') {
      const lang = (navigator.language || '').toLowerCase();
      if (lang === 'en-us') return 'us';
      if (lang === 'en-ca' || lang === 'fr-ca') return 'ca';
    }
    return defaultRegion;
  }

  function applyBookRegion(code) {
    const region = STORE_REGIONS[code] || STORE_REGIONS.uk;
    if (!query) return;
    const url = new URL(`https://${region.amazonHost}/s`);
    url.searchParams.set('k', query);
    amazonLink.href = url.href;
    amazonLink.innerHTML = `Find on ${region.amazonName} <span aria-hidden="true">↗</span>`;
  }

  const initial = detectRegion();
  regionSelect.value = initial;
  if (initial !== defaultRegion) applyBookRegion(initial);
  regionSelect.addEventListener('change', () => {
    const next = regionSelect.value;
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
    applyBookRegion(next);
  });
}
