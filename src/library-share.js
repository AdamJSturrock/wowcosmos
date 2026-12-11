import { isSupportedLocale, loadLocale, localeFromPath, tr } from './i18n.js';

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
  if (locale !== 'en') loadLocale(locale, ['core']);

  const button = share.querySelector('button');
  const status = share.querySelector('[role="status"]');
  const selection = share.querySelector('input');
  const url = document.querySelector('link[rel="canonical"]').href;
  const title = document.querySelector('main h1').textContent;
  let nativeShareOpen = false;
  share.hidden = false;

  button.addEventListener('click', async () => {
    if (nativeShareOpen) return;
    // Web Share and clipboard writes need the activation from this click.
    status.textContent = '';
    selection.hidden = true;
    if (typeof navigator.share === 'function') {
      nativeShareOpen = true;
      button.setAttribute('aria-disabled', 'true');
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError' || error.name === 'InvalidStateError') return;
      } finally {
        nativeShareOpen = false;
        button.removeAttribute('aria-disabled');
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
