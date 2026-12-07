import test from 'node:test';
import assert from 'node:assert/strict';

async function loadAnalyticsWithEnv({
  href = 'https://wowcosmos.com/',
  title = 'WoWCosmos',
  referrer = '',
  optedOut = false,
  isAtlasSpa = false,
} = {}) {
  const url = new URL(href);
  const appendedScripts = [];
  const docListeners = new Map();
  const winListeners = new Map();
  const storage = new Map();
  if (optedOut) storage.set('wowcosmos.analytics', 'declined');

  const fakeWindow = {
    addEventListener(type, fn) {
      winListeners.set(type, fn);
    },
  };
  const fakeDocument = {
    title,
    referrer,
    cookie: '',
    documentElement: { lang: 'en' },
    body: { dataset: isAtlasSpa ? { page: 'atlas' } : {} },
    head: {
      append(el) {
        appendedScripts.push(el);
      },
    },
    createElement(tagName) {
      return { tagName, async: false, src: '' };
    },
    querySelector(selector) {
      if (isAtlasSpa && selector.includes('#atlas-canvas')) return {};
      return null;
    },
    addEventListener(type, fn) {
      docListeners.set(type, fn);
    },
  };
  const fakeLocalStorage = {
    getItem: key => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, val) => storage.set(key, String(val)),
  };

  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    location: globalThis.location,
    localStorage: globalThis.localStorage,
  };

  globalThis.window = fakeWindow;
  globalThis.document = fakeDocument;
  globalThis.location = {
    href: url.href,
    origin: url.origin,
    pathname: url.pathname,
    search: url.search,
  };
  globalThis.localStorage = fakeLocalStorage;

  try {
    const cacheBust = `?t=${Date.now()}-${Math.random()}`;
    const mod = await import(`../src/analytics.js${cacheBust}`);
    return { mod, window: fakeWindow, document: fakeDocument, appendedScripts };
  } finally {
    globalThis.window = prev.window;
    globalThis.document = prev.document;
    globalThis.location = prev.location;
    globalThis.localStorage = prev.localStorage;
  }
}

test('GA4 grants analytics_storage while keeping ad storage denied and sends page_view on wowcosmos.com', async () => {
  const { window: win, appendedScripts } = await loadAnalyticsWithEnv({
    href: 'https://wowcosmos.com/tours/?utm_source=reddit&foo=bar',
    title: 'Audio Tours · WoWCosmos',
  });

  assert.equal(appendedScripts.length, 1);
  assert.equal(appendedScripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-W2Y72CX8DX');
  assert.equal(typeof win.gtag, 'function');

  const calls = win.dataLayer.map(args => Array.from(args));
  const consentCall = calls.find(c => c[0] === 'consent' && c[1] === 'default');
  assert.ok(consentCall, 'sets consent default');
  assert.deepEqual(consentCall[2], {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  const pageView = calls.find(c => c[0] === 'event' && c[1] === 'page_view');
  assert.ok(pageView, 'emits page_view event');
  assert.equal(pageView[2].send_to, 'G-W2Y72CX8DX');
  assert.equal(pageView[2].page_location, 'https://wowcosmos.com/tours/?utm_source=reddit');
  assert.equal(pageView[2].page_type, 'tours');
});

test('GA4 also tracks www.wowcosmos.com and normalizes page_location to apex origin', async () => {
  const { window: win, appendedScripts } = await loadAnalyticsWithEnv({
    href: 'https://www.wowcosmos.com/wowguesser/',
    title: 'WoWGuesser',
  });

  assert.equal(appendedScripts.length, 1);
  const calls = win.dataLayer.map(args => Array.from(args));
  const pageView = calls.find(c => c[0] === 'event' && c[1] === 'page_view');
  assert.ok(pageView, 'emits page_view on www origin');
  assert.equal(pageView[2].page_location, 'https://wowcosmos.com/wowguesser/');
  assert.equal(pageView[2].page_type, 'wowguesser');
});

test('GA4 does not load on non-production origins or when opted out', async () => {
  const local = await loadAnalyticsWithEnv({ href: 'http://localhost:3000/' });
  assert.equal(local.appendedScripts.length, 0);
  assert.equal(local.window.dataLayer, undefined);

  const optedOut = await loadAnalyticsWithEnv({ href: 'https://wowcosmos.com/', optedOut: true });
  assert.equal(optedOut.appendedScripts.length, 0);
  assert.equal(optedOut.window['ga-disable-G-W2Y72CX8DX'], true);
});
