import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, renderLanguageSwitcher, tr } from '../src/i18n.js';
import {
  addonPath,
  atlasRootPath,
  bossQuizPath,
  communityPath,
  galleryPath,
  libraryPath,
  modelsPath,
  playPath,
  shipHuntPath,
  spacePath,
  storePath,
  toursPath,
  videosPath,
} from '../src/library-paths.js';

export const SITE_GAMES_ITEMS = [
  {
    key: 'Ship Hunt',
    label: 'Draenei Ship Hunt',
    desc: 'Hunt hidden starships across the cosmos',
    path: shipHuntPath,
    badge: 'Atlas',
  },
  {
    key: 'Play',
    label: 'WoWGuesser',
    desc: '360° Azeroth geography challenge',
    path: playPath,
    badge: 'Daily',
  },
  {
    key: 'Boss Quiz',
    label: "Who's That Raid Boss?!",
    desc: '3D silhouette & Borderlands reveal quiz',
    path: bossQuizPath,
    badge: 'New',
  },
  {
    key: 'Space Sim',
    label: 'Great Dark Beyond',
    desc: '3D Warcraft space flight simulator',
    path: spacePath,
    badge: '3D',
  },
];

export const SITE_NAV_ITEMS = [
  { key: 'Atlas', label: 'Interactive Atlas', path: atlasRootPath, cta: true },
  { key: 'Audio Tours', label: 'Audio Tours', path: toursPath },
  { key: '3D Models', label: '3D Models', path: modelsPath },
  { key: 'WoW Addon', label: 'WoW Addon', path: addonPath },
  { key: 'Library', label: 'Library', path: libraryPath },
  { key: 'Videos', label: 'Videos', path: videosPath },
  { key: 'Gallery', label: 'Gallery', path: galleryPath },
  { key: 'Games', label: 'Games', id: 'site-games-menu', children: SITE_GAMES_ITEMS },
  { key: 'Community', label: 'Community', path: communityPath },
  { key: 'Store', label: 'Store', path: storePath },
];

export function renderSiteHeader({ page, basePath = '/', locale = DEFAULT_LOCALE } = {}) {
  const homeHref = localizePath('/', locale);
  const itemsHtml = SITE_NAV_ITEMS.map((item) => {
    if (Array.isArray(item.children)) {
      const submenuId = item.id || 'site-games-menu';
      const hasCurrent = item.children.some((child) => child.key === page);
      const childrenHtml = item.children.map((child) => {
        const href = localizePath(child.path, locale);
        const currentAttr = page === child.key ? ' aria-current="page"' : '';
        const badgeHtml = child.badge
          ? `<span class="site-nav-game-badge${child.badge === 'New' ? ' site-nav-game-badge--new' : ''}">${escape(tr(child.badge, locale))}</span>`
          : '';
        return `<li>
              <a class="site-nav-dropdown-link" href="${escape(href)}"${currentAttr}>
                <span class="site-nav-game-row">
                  <span class="site-nav-game-title">${escape(tr(child.label, locale))}</span>
                  ${badgeHtml}
                </span>
                ${child.desc ? `<span class="site-nav-game-desc">${escape(tr(child.desc, locale))}</span>` : ''}
              </a>
            </li>`;
      }).join('\n            ');

      return `<li class="site-nav-dropdown" data-nav-dropdown>
            <button
              type="button"
              class="site-nav-dropdown-trigger"
              aria-expanded="false"
              aria-controls="${escape(submenuId)}"
              popovertarget="${escape(submenuId)}"${hasCurrent ? ' data-has-current="true"' : ''}
            >
              <span>${escape(tr(item.label, locale))}</span>
              <svg class="site-nav-chevron" viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2.5 4.25 6 7.75l3.5-3.5"/>
              </svg>
            </button>
            <ul id="${escape(submenuId)}" class="site-nav-dropdown-list">
              ${childrenHtml}
            </ul>
          </li>`;
    }

    const { key, label, path, cta } = item;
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
