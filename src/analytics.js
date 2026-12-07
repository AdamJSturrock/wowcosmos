import { isSupportedLocale, loadLocale, localeFromPath, tr } from './i18n.js';

const analyticsUi = {
  fr: {
    'This browser couldn’t save your preference.': 'Ce navigateur n’a pas pu enregistrer votre préférence.',
    'Analytics is off in this browser.': 'Les statistiques sont désactivées dans ce navigateur.',
    'Analytics is on in this browser.': 'Les statistiques sont activées dans ce navigateur.',
  },
  es: {
    'This browser couldn’t save your preference.': 'Este navegador no pudo guardar tu preferencia.',
    'Analytics is off in this browser.': 'La analítica está desactivada en este navegador.',
    'Analytics is on in this browser.': 'La analítica está activa en este navegador.',
  },
  de: {
    'This browser couldn’t save your preference.': 'Dieser Browser konnte deine Einstellung nicht speichern.',
    'Analytics is off in this browser.': 'Analyse ist in diesem Browser deaktiviert.',
    'Analytics is on in this browser.': 'Analyse ist in diesem Browser aktiv.',
  },
  it: {
    'This browser couldn’t save your preference.': 'Questo browser non ha potuto salvare la tua preferenza.',
    'Analytics is off in this browser.': 'Le statistiche sono disattivate in questo browser.',
    'Analytics is on in this browser.': 'Le statistiche sono attive in questo browser.',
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
const productionOrigin = 'https://wowcosmos.com';
const productionOrigins = new Set([productionOrigin, 'https://www.wowcosmos.com']);
const onProduction = productionOrigins.has(location.origin);
const disableKey = `ga-disable-${measurementId}`;
const campaignParams = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
]);
const defaultConsent = {
  analytics_storage: 'granted',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
};

let configured = false;
let lastLocation;
let currentView;
let optedOut = readOptOut();
const entryReferrer = (() => {
  try {
    return document.referrer ? new URL(document.referrer).origin : '';
  } catch {
    return '';
  }
})();

function readOptOut() {
  try { return localStorage.getItem(preferenceKey) === 'declined'; } catch { return false; }
}

function detectLocale() {
  const pathLocale = localeFromPath(location.pathname);
  const metaLocale = document.documentElement?.lang;
  return pathLocale !== 'en' ? pathLocale : (isSupportedLocale(metaLocale) ? metaLocale : 'en');
}

function inferPageType(pathname) {
  const normalized = (pathname || '/').replace(/^\/(?:fr|es|de|it)(?=\/|$)/, '') || '/';
  if (normalized === '/') return 'home';
  if (normalized === '/tours' || normalized.startsWith('/tours/')) return 'tours';
  if (normalized === '/videos' || normalized.startsWith('/videos/')) return 'videos';
  if (normalized === '/community' || normalized.startsWith('/community/')) return 'community';
  if (normalized === '/wowguesser' || normalized.startsWith('/wowguesser/')) return 'wowguesser';
  if (normalized === '/boss-quiz' || normalized.startsWith('/boss-quiz/')) return 'boss_quiz';
  if (normalized === '/space' || normalized.startsWith('/space/')) return 'space';
  if (normalized === '/models' || normalized.startsWith('/models/')) return 'models';
  if (normalized === '/gallery' || normalized.startsWith('/gallery/')) return 'gallery';
  if (normalized === '/addon' || normalized.startsWith('/addon/')) return 'addon';
  if (normalized === '/privacy' || normalized.startsWith('/privacy/')) return 'privacy';
  if (normalized === '/terms' || normalized.startsWith('/terms/')) return 'terms';
  if (normalized === '/store/digital' || normalized.startsWith('/store/digital/')) return 'digital';
  if (
    normalized === '/merchandise'
    || normalized.startsWith('/merchandise/')
    || normalized === '/store/merchandise'
    || normalized.startsWith('/store/merchandise/')
  ) return 'merchandise';
  if (
    normalized === '/library'
    || normalized.startsWith('/library/')
    || normalized === '/store/library'
    || normalized.startsWith('/store/library/')
  ) return 'library';
  if (normalized === '/store' || normalized.startsWith('/store/')) return 'store';
  return 'atlas';
}

function sanitizeLocation(rawPath) {
  const view = new URL(rawPath, location.origin);
  if (onProduction && view.origin !== productionOrigin) {
    view.protocol = 'https:';
    view.host = 'wowcosmos.com';
  }
  const kept = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(location.search)) {
    const lower = key.toLowerCase();
    if (campaignParams.has(lower)) kept.set(lower, value);
  }
  for (const [key, value] of view.searchParams) {
    const lower = key.toLowerCase();
    if (campaignParams.has(lower)) kept.set(lower, value);
  }
  const query = kept.toString();
  view.search = query ? `?${query}` : '';
  return view.href;
}

function tag() {
  window.dataLayer.push(arguments);
}

function configureAnalytics() {
  if (configured) return;
  configured = true;
  window.dataLayer ||= [];
  window.gtag ||= tag;
  tag('consent', 'default', defaultConsent);
  tag('set', 'ads_data_redaction', true);
  tag('js', new Date());
  tag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: currentView?.location || sanitizeLocation(location.href),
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
    page_type: currentView.pageType,
    locale: currentView.locale,
  });
}

export function trackEvent(name, params = {}) {
  if (!onProduction || optedOut || !name) return;
  configureAnalytics();
  tag('event', name, {
    send_to: measurementId,
    ...params,
  });
}

window.wowcosmosTrack = trackEvent;

export function recordAtlasView(path, title) {
  if (!onProduction) return;
  const href = sanitizeLocation(path);
  const url = new URL(href);
  currentView = {
    location: href,
    title,
    pageType: inferPageType(url.pathname),
    locale: detectLocale(),
  };
  reportView();
}

export { recordAtlasView as trackAtlasView };

export function recordAudioTourEvent(eventName, params = {}) {
  trackEvent(eventName, params);
}

function affiliateNetworkForUrl(url) {
  const host = url.hostname.toLowerCase();
  if (host.includes('audible.')) return 'audible';
  if (host.includes('amazon.')) {
    if (url.pathname.toLowerCase().includes('/audible/') || url.searchParams.get('i') === 'audible') {
      return 'audible';
    }
    return 'amazon';
  }
  if (host === 'awin1.com' || host.endsWith('.awin1.com')) return 'awin';
  if (host === 'g2a.com' || host.endsWith('.g2a.com')) return 'g2a';
  if (host === 'gear.blizzard.com') return 'blizzard_gear';
  if (host === 'shop.battle.net') return 'battle_net';
  return null;
}

function inferAffiliatePlacement(link, pageType) {
  if (link.dataset.placement) return link.dataset.placement;
  if (link.hasAttribute('data-store-amazon-cta') || link.hasAttribute('data-store-audible-cta')) return 'store_hero_cta';
  if (link.hasAttribute('data-library-audible-cta')) return 'library_hero_cta';
  if (link.hasAttribute('data-book-audible-link')) return 'book_detail_audible';
  if (link.hasAttribute('data-digital-amazon-link')) return 'digital_card_amazon';
  if (link.closest('[data-store-card]')) return 'store_hub_card';
  if (link.closest('[data-digital-card]')) return 'digital_store_card';
  if (link.closest('.merch-card')) return 'merchandise_card';
  if (link.closest('.library-book')) return 'library_shelf_card';
  if (link.closest('.book-detail, .book-retailers')) return 'book_detail';
  return pageType;
}

function inferAffiliateItemName(link) {
  if (link.dataset.itemName) return link.dataset.itemName.slice(0, 120);
  const card = link.closest('[data-store-card], [data-digital-card], .merch-card, .library-book, article');
  const heading = card?.querySelector('h1, h2, h3, .store-card-title, .digital-card-title, .merch-title, .book-title');
  const label = heading?.textContent?.trim() || link.getAttribute('aria-label')?.trim() || link.textContent?.trim() || '';
  return label.replace(/\s+/g, ' ').slice(0, 120);
}

function applyPreference(disabled) {
  optedOut = disabled;
  if (!onProduction) return;
  window[disableKey] = disabled;
  if (configured) {
    tag('consent', 'update', {
      analytics_storage: disabled ? 'denied' : 'granted',
    });
  }
  if (disabled) lastLocation = undefined;
  else reportView();
}

const isAtlasSpa = Boolean(
  document.querySelector('#atlas-canvas, .workspace') || document.body?.dataset?.page === 'atlas',
);
if (!isAtlasSpa) {
  currentView = {
    location: sanitizeLocation(location.href),
    title: document.title,
    pageType: inferPageType(location.pathname),
    locale: detectLocale(),
  };
}

applyPreference(optedOut);

document.addEventListener('click', event => {
  const link = event.target?.closest?.('a[href]');
  if (!link) return;
  let url;
  try {
    url = new URL(link.href, location.href);
  } catch {
    return;
  }
  const network = affiliateNetworkForUrl(url);
  if (!network) return;
  const pageType = inferPageType(location.pathname);
  trackEvent('affiliate_click', {
    affiliate_network: network,
    placement: inferAffiliatePlacement(link, pageType),
    item_name: inferAffiliateItemName(link),
    outbound_url: url.href,
    page_type: pageType,
    locale: detectLocale(),
  });
});

document.addEventListener('change', event => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) return;
  if (target.id !== 'store-region' && target.id !== 'merch-region' && target.id !== 'digital-g2a-store') return;
  trackEvent('store_region_change', {
    control_id: target.id,
    region: target.value,
    page_type: inferPageType(location.pathname),
    locale: detectLocale(),
  });
});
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
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.wowcosmos.com`;
      }
    }
    status.textContent = disabled
      ? analyticsMessage('Analytics is off in this browser.', 'Analytics is turned off in this browser.', locale)
      : analyticsMessage('Analytics is on in this browser.', undefined, locale);
  });
}

window.addEventListener('storage', event => {
  if (event.key !== preferenceKey && event.key !== null) return;
  applyPreference(readOptOut());
  if (setting) setting.checked = optedOut;
});
