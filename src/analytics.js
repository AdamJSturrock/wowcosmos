import { isSupportedLocale, loadLocale, localeFromPath, tr } from './i18n.js';

const analyticsUi = {
  fr: {
    'This browser couldn’t save your preference.': 'Ce navigateur n’a pas pu enregistrer votre préférence.',
    'Analytics is off in this browser.': 'Les statistiques sont désactivées dans ce navigateur.',
    'Cookieless analytics is on in this browser.': 'Les statistiques sans cookie sont activées dans ce navigateur.',
  },
  es: {
    'This browser couldn’t save your preference.': 'Este navegador no pudo guardar tu preferencia.',
    'Analytics is off in this browser.': 'La analítica está desactivada en este navegador.',
    'Cookieless analytics is on in this browser.': 'La analítica sin cookies está activa en este navegador.',
  },
  de: {
    'This browser couldn’t save your preference.': 'Dieser Browser konnte deine Einstellung nicht speichern.',
    'Analytics is off in this browser.': 'Analyse ist in diesem Browser deaktiviert.',
    'Cookieless analytics is on in this browser.': 'Cookielose Analyse ist in diesem Browser aktiv.',
  },
  it: {
    'This browser couldn’t save your preference.': 'Questo browser non ha potuto salvare la tua preferenza.',
    'Analytics is off in this browser.': 'Le statistiche sono disattivate in questo browser.',
    'Cookieless analytics is on in this browser.': 'Le statistiche senza cookie sono attive in questo browser.',
  },
};

function analyticsMessage(primary, secondary, locale) {
  if (!locale || locale === 'en') return primary;
  const translated = tr(primary, locale);
  if (translated !== primary) return translated;
  if (secondary) {
    const alt = tr(secondary, locale);
    if (alt !== secondary) return alt;
  }
  return analyticsUi[locale]?.[primary] || primary;
}

const measurementId = 'G-W2Y72CX8DX';
const preferenceKey = 'wowcosmos.analytics';
const onProduction = location.origin === 'https://wowcosmos.com';
const disableKey = `ga-disable-${measurementId}`;
const denied = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
};

let configured = false;
let lastLocation;
let currentView;
let optedOut = readOptOut();
const entryReferrer = document.referrer ? new URL(document.referrer).origin : '';

function readOptOut() {
  try { return localStorage.getItem(preferenceKey) === 'declined'; } catch { return false; }
}

function tag() {
  window.dataLayer.push(arguments);
}

function configureAnalytics() {
  if (configured) return;
  configured = true;
  window.dataLayer ||= [];
  tag('consent', 'default', denied);
  tag('set', 'ads_data_redaction', true);
  tag('js', new Date());
  tag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: currentView.location,
    page_referrer: entryReferrer,
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.append(script);
}

function reportView() {
  if (!onProduction || optedOut || !currentView || currentView.location === lastLocation) return;
  configureAnalytics();
  const referrer = lastLocation || entryReferrer;
  lastLocation = currentView.location;
  tag('event', 'page_view', {
    send_to: measurementId,
    page_title: currentView.title,
    page_location: currentView.location,
    page_referrer: referrer,
  });
}

export function recordAtlasView(path, title) {
  if (!onProduction) return;
  const view = new URL(path, location.origin);
  view.search = '';
  currentView = { location: view.href, title };
  reportView();
}

function applyPreference(disabled) {
  optedOut = disabled;
  if (!onProduction) return;
  window[disableKey] = disabled;
  if (disabled) lastLocation = undefined;
  else reportView();
}

applyPreference(optedOut);
const setting = document.querySelector('#analytics-opt-out');
if (setting) {
  const pathLocale = localeFromPath(location.pathname);
  const metaLocale = document.documentElement.lang;
  const locale = pathLocale !== 'en' ? pathLocale : (isSupportedLocale(metaLocale) ? metaLocale : 'en');
  const localeReady = locale !== 'en' ? loadLocale(locale, ['core']) : Promise.resolve();
  const status = document.querySelector('#analytics-status');
  setting.checked = optedOut;
  setting.disabled = false;
  setting.addEventListener('change', async () => {
    await localeReady;
    const disabled = setting.checked;
    try {
      localStorage.setItem(preferenceKey, disabled ? 'declined' : 'allowed');
    } catch {
      setting.checked = optedOut;
      status.textContent = analyticsMessage('This browser couldn’t save your preference.', undefined, locale);
      return;
    }
    applyPreference(disabled);
    if (disabled && onProduction) {
      for (const name of ['_ga', `_ga_${measurementId.slice(2)}`]) {
        document.cookie = `${name}=; Max-Age=0; Path=/`;
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=wowcosmos.com`;
      }
    }
    status.textContent = disabled
      ? analyticsMessage('Analytics is off in this browser.', 'Analytics is turned off in this browser.', locale)
      : analyticsMessage('Cookieless analytics is on in this browser.', 'Analytics is active in cookieless mode in this browser.', locale);
  });
}

window.addEventListener('storage', event => {
  if (event.key !== preferenceKey && event.key !== null) return;
  applyPreference(readOptOut());
  if (setting) setting.checked = optedOut;
});
