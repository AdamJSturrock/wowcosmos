const measurementId = 'G-W2Y72CX8DX';
const preferenceKey = 'wowcosmos.analytics';
const onProduction = location.protocol === 'https:' && location.hostname === 'wowcosmos.com';
const notice = document.querySelector('#analytics-notice');
const settings = document.querySelector('#analytics-settings');
const disableKey = `ga-disable-${measurementId}`;
const denied = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
};

let preference;
let configured = false;
let lastLocation;
let currentView;
const entryReferrer = document.referrer ? new URL(document.referrer).origin : '';

function tag() {
  window.dataLayer.push(arguments);
}

function enableAnalytics() {
  window[disableKey] = false;
  if (configured) {
    tag('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  configured = true;
  window.dataLayer ||= [];
  tag('consent', 'default', denied);
  tag('consent', 'update', { ...denied, analytics_storage: 'granted' });
  tag('js', new Date());
  tag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.append(script);
}

function disableAnalytics() {
  window[disableKey] = true;
  if (configured) tag('consent', 'update', denied);
  lastLocation = undefined;
  for (const entry of document.cookie.split(';')) {
    const name = entry.split('=')[0].trim();
    if (name !== '_ga' && name !== `_ga_${measurementId.slice(2)}`) continue;
    document.cookie = `${name}=; Max-Age=0; Path=/`;
    document.cookie = `${name}=; Max-Age=0; Path=/; Domain=wowcosmos.com`;
  }
}

function reportView() {
  if (preference !== 'allowed' || !currentView || currentView.location === lastLocation) return;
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
  currentView = { location: new URL(path, location.origin).href, title };
  reportView();
}

if (onProduction) {
  try {
    preference = localStorage.getItem(preferenceKey);
  } catch {
    // The choice still applies for the current visit if storage is disabled.
  }
  if (preference === 'allowed') enableAnalytics();
  settings.hidden = false;
  notice.hidden = preference === 'allowed' || preference === 'declined';

  settings.addEventListener('click', () => {
    document.querySelector('#about-dialog').close();
    notice.hidden = false;
    requestAnimationFrame(() => notice.querySelector('button').focus());
  });

  notice.addEventListener('click', event => {
    const choice = event.target.closest('button[data-analytics-choice]')?.dataset.analyticsChoice;
    if (!choice) return;
    preference = choice;
    try {
      localStorage.setItem(preferenceKey, preference);
    } catch {
      // Continue using the choice in memory.
    }
    if (preference === 'allowed') enableAnalytics();
    else disableAnalytics();
    reportView();
    notice.hidden = true;
  });
}
