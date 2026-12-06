import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, renderLanguageSwitcher, tr } from '../src/i18n.js';
import {
  addonPath,
  atlasRootPath,
  communityPath,
  galleryPath,
  libraryPath,
  modelsPath,
  playPath,
  storePath,
  toursPath,
  videosPath,
} from '../src/library-paths.js';

export const SITE_NAV_ITEMS = [
  { key: 'Atlas', label: 'Interactive Atlas', path: atlasRootPath, cta: true },
  { key: 'Audio Tours', label: 'Audio Tours', path: toursPath },
  { key: '3D Models', label: '3D Models', path: modelsPath },
  { key: 'WoW Addon', label: 'WoW Addon', path: addonPath },
  { key: 'Library', label: 'Library', path: libraryPath },
  { key: 'Videos', label: 'Videos', path: videosPath },
  { key: 'Gallery', label: 'Gallery', path: galleryPath },
  { key: 'Play', label: 'WoWGuesser', path: playPath },
  { key: 'Community', label: 'Community', path: communityPath },
  { key: 'Store', label: 'Store', path: storePath },
];

export function renderSiteHeader({ page, basePath = '/', locale = DEFAULT_LOCALE } = {}) {
  const homeHref = localizePath('/', locale);
  const itemsHtml = SITE_NAV_ITEMS.map(({ key, label, path, cta }) => {
    const href = localizePath(path, locale);
    const classAttr = cta ? ' class="site-nav-atlas-cta"' : '';
    const currentAttr = page === key ? ' aria-current="page"' : '';
    return `<li><a${classAttr} href="${escape(href)}"${currentAttr}>${escape(tr(label, locale))}</a></li>`;
  }).join('\n          ');

  return `<header class="site-masthead">
    <div class="site-masthead-inner">
      <a class="site-brand" href="${escape(homeHref)}" aria-label="${escape(tr('WoWCosmos home', locale))}"${page === 'Home' ? ' aria-current="page"' : ''}>
        <img src="/src/brand-masthead.webp" width="138" height="46" alt="">
      </a>
      <nav class="site-nav" aria-label="WoWCosmos">
        <button
          type="button"
          class="site-menu-toggle"
          popovertarget="site-nav-menu"
          popovertargetaction="toggle"
          aria-controls="site-nav-menu"
          aria-expanded="false"
        >
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13"/>
          </svg>
          <span>${escape(tr('Menu', locale))}</span>
        </button>
        <ul id="site-nav-menu" class="site-nav-menu" popover="auto">
          ${itemsHtml}
        </ul>
        ${renderLanguageSwitcher({ basePath, locale, variant: 'catalogue' })}
      </nav>
    </div>
  </header>`;
}
