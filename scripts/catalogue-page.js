import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, t } from '../src/i18n.js';
import { renderSiteFooter } from './site-footer.js';
import { renderSiteHeader } from './site-nav.js';

export function formatTemplate(key, fallback, vars = undefined, locale = DEFAULT_LOCALE) {
  const result = locale && locale !== DEFAULT_LOCALE ? t(key, vars, locale) : key;
  if (result !== key) return result;
  if (!vars) return fallback;
  return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

export function renderCataloguePage({ page, basePath = '/', locale = DEFAULT_LOCALE, localized = true, head, assets = '', body }) {
  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#14101c">
  ${head.trimStart()}
  <link rel="describedby" href="/llms.txt">
  <link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/brand/icon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" sizes="180x180">
  <link rel="manifest" href="/brand/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="/src/library.css">
  <link rel="stylesheet" href="/src/site-nav.css">
  <link rel="stylesheet" href="/src/site-footer.css">
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/site-nav.js"></script>
  ${assets}
</head>
<body>
  ${renderSiteHeader({ page, basePath, locale, localized })}
  <main>${body}</main>
  ${renderSiteFooter({ locale, basePath, affiliateDisclosure: true })}
</body>
</html>\n`;
}
