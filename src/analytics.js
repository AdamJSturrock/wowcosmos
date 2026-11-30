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
  const status = document.querySelector('#analytics-status');
  setting.checked = optedOut;
  setting.disabled = false;
  setting.addEventListener('change', () => {
    const disabled = setting.checked;
    try {
      localStorage.setItem(preferenceKey, disabled ? 'declined' : 'allowed');
    } catch {
      setting.checked = optedOut;
      status.textContent = 'This browser couldn’t save your preference.';
      return;
    }
    applyPreference(disabled);
    if (disabled && onProduction) {
      for (const name of ['_ga', `_ga_${measurementId.slice(2)}`]) {
        document.cookie = `${name}=; Max-Age=0; Path=/`;
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=wowcosmos.com`;
      }
    }
    status.textContent = disabled ? 'Analytics is off in this browser.' : 'Cookieless analytics is on in this browser.';
  });
}

window.addEventListener('storage', event => {
  if (event.key !== preferenceKey && event.key !== null) return;
  applyPreference(readOptOut());
  if (setting) setting.checked = optedOut;
});
