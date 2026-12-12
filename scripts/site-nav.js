import { archivesPath } from '../src/archives-catalog.js';
import { escape } from '../src/cartography.js';
import { searchCopy } from '../src/search-copy.js';
import { renderSearchDialog } from './search-dialog.js';
import { DEFAULT_LOCALE, localizePath, renderLanguageSwitcher, tr } from '../src/i18n.js';
import {
  addonPath,
  atlasRootPath,
  bossQuizPath,
  communityPath,
  dataAtlasPath,
  faqPath,
  guidesPath,
  talentsPath,
  classesPath,
  galleryPath,
  itemsPath,
  libraryPath,
  modelsEmbedDocsPath,
  modelsPath,
  newsPath,
  playPath,
  questHelpPath,
  shipHuntPath,
  spacePath,
  storePath,
  toursPath,
  triviaPath,
  videosPath,
  wowAchievementsPath,
} from '../src/library-paths.js';

const NAV_DROPDOWN_ICONS = {
  headphones: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11a6.5 6.5 0 0 1 13 0"/><rect x="2.5" y="11" width="3.2" height="5.5" rx="1.2"/><rect x="14.3" y="11" width="3.2" height="5.5" rx="1.2"/></svg>',
  trophy: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h8V8a4 4 0 0 1-8 0V3.5ZM6 5H3.5v1.5a3 3 0 0 0 3 3M14 5h2.5v1.5a3 3 0 0 1-3 3M10 12v4m-3 0h6"/></svg>',
  book: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5h5.2A2.8 2.8 0 0 1 10 5.3v11a2.4 2.4 0 0 0-1.8-.8H3V4.5Z"/><path d="M17 4.5h-5.2A2.8 2.8 0 0 0 10 5.3v11a2.4 2.4 0 0 1 1.8-.8H17V4.5Z"/></svg>',
  video: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4.25" width="15" height="11.5" rx="2.2"/><path d="m8.25 7.4 4.75 2.6-4.75 2.6V7.4Z" fill="currentColor" stroke="none"/></svg>',
  gallery: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2"/><circle cx="7.2" cy="7.8" r="1.35"/><path d="m3.5 14 3.8-3.6 2.9 2.7 2.4-2.2 3.9 3.6"/></svg>',
  cube: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5 16.5 6.2v7.6L10 17.5 3.5 13.8V6.2L10 2.5Z"/><path d="M10 10v7.5M10 10 16.5 6.2M10 10 3.5 6.2"/></svg>',
  code: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 6.5-3.75 3.5L7 13.5M13 6.5l3.75 3.5L13 13.5M11.2 4.75l-2.4 10.5"/></svg>',
  addon: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 3.25a1.75 1.75 0 1 1 3 0H14a1.5 1.5 0 0 1 1.5 1.5v2.5a1.75 1.75 0 1 1 0 3v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.75 1.75 0 1 0-3 0H4.5A1.5 1.5 0 0 1 3 14.25v-4a1.75 1.75 0 1 0 0-3v-2.5a1.5 1.5 0 0 1 1.5-1.5h4Z"/></svg>',
};

export const SITE_LORE_ITEMS = [
  {
    key: 'Warcraft News',
    label: 'Warcraft News',
    desc: 'Game updates and the places they affect',
    path: newsPath,
    englishOnly: true,
    icon: 'book',
    accent: 'gold',
  },
  {
    key: 'Audio Tours',
    label: 'Audio Tours',
    desc: '106 narrated lore journeys & boss-by-boss raid tours',
    path: toursPath,
    icon: 'headphones',
    accent: 'gold',
  },
  {
    key: 'Archives',
    label: 'Azeroth Archives',
    desc: 'Comics, machinima, audio stories & player culture',
    path: archivesPath,
    icon: 'book',
    accent: 'gold',
  },
  {
    key: 'Library',
    label: 'Library',
    desc: 'Warcraft novels, Chronicles & canonical reading order',
    path: libraryPath,
    icon: 'book',
    accent: 'violet',
  },
  {
    key: 'Videos',
    label: 'Videos',
    desc: 'Official cinematics, Harbingers & Warbringers shorts',
    path: videosPath,
    icon: 'video',
    accent: 'crimson',
  },
  {
    key: 'Gallery',
    label: 'Gallery',
    desc: 'Blizzard concept art & WoWCosmos illustration archive',
    path: galleryPath,
    icon: 'gallery',
    accent: 'cyan',
  },
];

export const SITE_GAMES_ITEMS = [
  {
    key: 'WoWCosmos Trivia',
    label: 'WoWCosmos Trivia',
    desc: 'Draw cards. Earn six Warcraft seals.',
    path: triviaPath,
    englishOnly: true,
    badge: 'Quiz',
    logo: '/src/trivia-wordmark.webp',
    accent: 'violet',
  },
  {
    key: 'Ship Hunt',
    label: 'Draenei Ship Hunt',
    desc: 'Hunt hidden draenei starships',
    path: shipHuntPath,
    badge: 'Atlas',
    logo: '/src/ship-hunt-logo.webp',
    accent: 'violet',
  },
  {
    key: 'Play',
    label: 'WoWGuesser',
    desc: '360° Azeroth geography duels',
    path: playPath,
    badge: 'Daily',
    logo: '/src/wowguesser-logo.webp',
    accent: 'gold',
  },
  {
    key: 'Boss Quiz',
    label: "Who's That Raid Boss?!",
    desc: 'Guess bosses, heroes & pets',
    path: bossQuizPath,
    badge: 'Silhouette',
    logo: '/src/quiz-logo-raid-boss.webp',
    accent: 'crimson',
  },
  {
    key: 'Space Sim',
    label: 'Great Dark Beyond',
    desc: 'Pilot starships across seven systems',
    path: spacePath,
    badge: '3D Sim',
    logo: '/src/space-sim-logo.webp',
    accent: 'cyan',
  },
];

const SITE_TOOLS_GROUPS = [
  {
    id: 'models',
    label: '3D Models',
    accent: 'cyan',
    items: [
      {
        key: '3D Models',
        label: '3D Model Viewer',
        desc: 'Inspect 5,000+ live 3D raid bosses, heroes, mounts & pets',
        path: modelsPath,
        icon: 'cube',
      },
      {
        key: '3D Model Embed',
        label: '3D Model Embeds',
        desc: 'Embed live 3D Warcraft models on websites, wikis & guides',
        path: modelsEmbedDocsPath,
        icon: 'code',
      },
    ],
  },
  {
    id: 'gameplay',
    label: 'Gameplay',
    accent: 'gold',
    items: [
      {
        key: 'Talent Calculators',
        label: 'Talent Calculators',
        desc: 'Build and share talents by WoW version',
        path: talentsPath,
        englishOnly: true,
        icon: 'book',
      },
      {
        key: 'Items',
        label: 'Items & Mounts',
        desc: 'Find loot sources, routes and 3D appearances',
        path: itemsPath,
        englishOnly: true,
        icon: 'cube',
      },
      {
        key: 'Quests',
        label: 'Quests',
        desc: 'Find quests, walkthroughs and waypoints',
        path: questHelpPath,
        icon: 'book',
      },
      {
        key: 'WoW Achievements',
        label: 'WoW Achievements',
        desc: 'Look up in-game objectives, points and rewards',
        path: wowAchievementsPath,
        englishOnly: true,
        icon: 'trophy',
      },
      {
        key: 'WoW Addon',
        label: 'WoW Addons',
        desc: 'In-game Atlas, Audio Tours & Who’s That Raid Boss?!',
        path: addonPath,
        icon: 'addon',
      },
    ],
  },
  {
    id: 'reference',
    label: 'Reference',
    accent: 'violet',
    items: [
      {
        key: 'WoW FAQ',
        label: 'WoW FAQ',
        desc: 'Find answers about quests, maps and Warcraft lore',
        path: faqPath,
        englishOnly: true,
        icon: 'book',
      },
      {
        key: 'Azeroth by the Numbers',
        label: 'Azeroth by the Numbers',
        desc: 'Explore city populations, world records and changes across eras',
        path: dataAtlasPath,
        englishOnly: true,
        icon: 'book',
      },
    ],
  },
];

export const SITE_TOOLS_ITEMS = SITE_TOOLS_GROUPS.flatMap(group => group.items);

export const SITE_NAV_ITEMS = [
  { key: 'Atlas', label: 'Interactive Atlas', path: atlasRootPath, cta: true },
  { key: 'WoW Guides', label: 'Guides', path: guidesPath, englishOnly: true },
  { key: 'Classes', label: 'Classes', path: classesPath, englishOnly: true },
  { key: 'Lore', label: 'Lore', id: 'site-lore-menu', layout: 'list', children: SITE_LORE_ITEMS },
  { key: 'Games', label: 'Games', id: 'site-games-menu', layout: 'games', children: SITE_GAMES_ITEMS },
  { key: 'Tools', label: 'Tools', id: 'site-tools-menu', layout: 'list', children: SITE_TOOLS_ITEMS, groups: SITE_TOOLS_GROUPS },
  { key: 'Community', label: 'Community', path: communityPath },
  { key: 'Store', label: 'Store', path: storePath },
];

export function renderSiteHeader({ page, basePath = '/', locale = DEFAULT_LOCALE, localized = true } = {}) {
  const homeHref = localizePath('/', locale);
  const itemsHtml = SITE_NAV_ITEMS.map((item) => {
    if (Array.isArray(item.children)) {
      const submenuId = item.id || 'site-games-menu';
      const layout = item.layout || 'games';
      const hasCurrent = item.children.some((child) => child.key === page);
      const renderChild = (child) => {
        const href = child.englishOnly ? child.path : localizePath(child.path, locale);
        const languageAttr = child.englishOnly ? ' lang="en" hreflang="en"' : '';
        const currentAttr = page === child.key ? ' aria-current="page"' : '';
        const accentAttr = child.accent ? ` data-game-accent="${escape(child.accent)}"` : '';
        const badgeHtml = child.badge
          ? `<span class="site-nav-game-badge">${escape(tr(child.badge, locale))}</span>`
          : '';
        const mediaHtml = child.logo
          ? `<span class="site-nav-game-logo-wrap" aria-hidden="true"><img class="site-nav-game-logo" src="${escape(child.logo)}" alt="" width="220" height="120" loading="lazy" decoding="async"></span>`
          : (child.icon && NAV_DROPDOWN_ICONS[child.icon]
            ? `<span class="site-nav-item-icon" aria-hidden="true">${NAV_DROPDOWN_ICONS[child.icon]}</span>`
            : '');
        return `<li>
              <a class="site-nav-dropdown-link" href="${escape(href)}"${languageAttr}${currentAttr}${accentAttr}>
                ${mediaHtml}
                <span class="site-nav-game-copy">
                  <span class="site-nav-game-title">${escape(tr(child.label, locale))}</span>
                  ${child.desc ? `<span class="site-nav-game-desc">${escape(tr(child.desc, locale))}</span>` : ''}
                </span>
                ${badgeHtml}
              </a>
            </li>`;
      };
      const childrenHtml = item.groups
        ? item.groups.map((group) => {
          const labelId = `${submenuId}-${group.id}`;
          return `<li class="site-nav-tool-group" data-game-accent="${escape(group.accent)}">
              <p class="site-nav-tool-label" id="${escape(labelId)}">${escape(tr(group.label, locale))}</p>
              <ul class="site-nav-tool-links" aria-labelledby="${escape(labelId)}">
                ${group.items.map(renderChild).join('\n                ')}
              </ul>
            </li>`;
        }).join('\n            ')
        : item.children.map(renderChild).join('\n            ');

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
            <ul id="${escape(submenuId)}" class="site-nav-dropdown-list" data-dropdown-layout="${escape(layout)}">
              ${childrenHtml}
            </ul>
          </li>`;
    }

    const { key, label, path, cta, englishOnly } = item;
    const href = englishOnly ? path : localizePath(path, locale);
    const languageAttr = englishOnly ? ' lang="en" hreflang="en"' : '';
    const classAttr = cta ? ' class="site-nav-atlas-cta"' : '';
    const currentAttr = page === key ? ' aria-current="page"' : '';
    return `<li><a${classAttr} href="${escape(href)}"${languageAttr}${currentAttr}>${escape(tr(label, locale))}</a></li>`;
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
        <a class="site-search-trigger" data-site-search href="${escape(localizePath('/search/', locale))}" aria-label="${escape(searchCopy(locale).title)}" title="${escape(searchCopy(locale).title)}"${page === 'Search' ? ' aria-current="page"' : ''}>
          <svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="8.75" cy="8.75" r="5.25"/><path d="m12.6 12.6 4 4"/></svg>
          <span data-search-label>${escape(searchCopy(locale).search)}</span>
          <kbd data-search-shortcut aria-hidden="true"></kbd>
        </a>
        <button
          type="button"
          class="site-report-issue-btn"
          data-open-report-issue
          aria-haspopup="dialog"
          aria-controls="report-issue-dialog"
          aria-label="${escape(tr('Report an issue', locale))}"
          title="${escape(tr('Report an issue', locale))}"
        >
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6.5 7.5a3.5 3.5 0 0 1 7 0v4.25a3.5 3.5 0 0 1-7 0V7.5Z"/>
            <path d="M8 4.4 6.5 2.75M12 4.4l1.5-1.65M3 9.25h3.5M13.5 9.25H17M3.75 13l2.75-1.25M16.25 13l-2.75-1.25M3.75 5.75 6.5 7M16.25 5.75 13.5 7"/>
          </svg>
        </button>
        ${localized ? renderLanguageSwitcher({ basePath, locale, variant: 'catalogue' }) : ''}
      </nav>
    </div>
  </header>
  ${renderSearchDialog(locale)}`;
}
