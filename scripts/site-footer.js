import { archivesPath } from '../src/archives-catalog.js';
import { atlasNavigationUrl } from '../src/atlas-url.js';
import { escape } from '../src/cartography.js';
import { searchCopy } from '../src/search-copy.js';
import { DEFAULT_LOCALE, localizePath, tr } from '../src/i18n.js';
import {
  addonPath,
  atlasRootPath,
  bossQuizPath,
  communityPath,
  dataAtlasPath,
  expansionsPath,
  faqPath,
  fieldGuidePath,
  galleryPath,
  guidesPath,
  itemsPath,
  libraryPath,
  modelsPath,
  newsPath,
  playPath,
  questChainsPath,
  questHelpPath,
  shipHuntPath,
  spacePath,
  storePath,
  tourPath,
  toursPath,
  triviaPath,
  videosPath,
  wowAchievementsPath,
} from '../src/library-paths.js';
import { CHANNEL_URL } from './youtube/lib/paths.mjs';

const footerGroups = [
  {
    heading: 'Atlas & Places',
    links: [
      ['Interactive Atlas', atlasRootPath],
      ['Midnight Atlas', '/midnight/'],
      ['Classic Atlas', '/classic/'],
      ['Forever Atlas', '/forever/'],
      ['Silvermoon City', atlasNavigationUrl('#retail/quelthalas/eversong-woods/silvermoon-city', '', DEFAULT_LOCALE)],
      ['Icecrown Citadel', atlasNavigationUrl('#retail/icecrown-citadel', '', DEFAULT_LOCALE)],
      ['Stormwind City', atlasNavigationUrl('#classic/eastern-kingdoms/elwynn-forest/stormwind-city', '', DEFAULT_LOCALE)],
      ['Zephras Isle', atlasNavigationUrl('#zephras-isle', '', DEFAULT_LOCALE)],
    ],
  },
  {
    heading: 'Guides & Tools',
    links: [
      ['WoW Guides', guidesPath, { englishOnly: true }],
      ['WoW Achievements', wowAchievementsPath, { englishOnly: true }],
      ['Expansions & Patch History', expansionsPath, { englishOnly: true }],
      ['Azeroth by the Numbers', dataAtlasPath, { englishOnly: true }],
      ['Warcraft Field Guide', fieldGuidePath, { englishOnly: true }],
      ['Quest Help', questHelpPath],
      ['Quest Chains', questChainsPath, { englishOnly: true }],
      ['Items & Mounts', itemsPath, { englishOnly: true }],
      ['3D Model Viewer', modelsPath],
      ['WoW Addons', addonPath],
      ['WoW FAQ', faqPath, { englishOnly: true }],
    ],
  },
  {
    heading: 'Lore & Community',
    links: [
      ['Azeroth Archives', archivesPath],
      ['Audio Tours', toursPath],
      ['The Story of Arthas', tourPath('arthas-menethil')],
      ['Library', libraryPath],
      ['Videos', videosPath],
      ['Gallery', galleryPath],
      ['Warcraft News', newsPath, { englishOnly: true }],
      ['Community', communityPath],
    ],
  },
  {
    heading: 'Games & Experiences',
    links: [
      ['WoWGuesser', playPath],
      ["Who's That Raid Boss?!", bossQuizPath],
      ['WoWCosmos Trivia', triviaPath, { englishOnly: true }],
      ['360° Street View', `${atlasRootPath}?sv=ek-stormwind-gates#retail/world`],
      ['Draenei Ship Hunt', shipHuntPath],
      ['Great Dark Beyond Space Sim', spacePath],
    ],
  },
];

const socialProfiles = [
  {
    label: 'YouTube',
    href: CHANNEL_URL,
    icon: '<path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/>',
  },
  {
    label: 'Adam Sturrock on X',
    href: 'https://x.com/ajsturrock',
    icon: '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z"/>',
  },
  {
    label: 'Adam Sturrock on LinkedIn',
    href: 'https://www.linkedin.com/in/adamsturrock/',
    icon: '<path d="M20 2H4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2ZM8.1 19H5.2V9.6h2.9V19ZM6.65 8.25a1.68 1.68 0 1 1 0-3.36 1.68 1.68 0 0 1 0 3.36ZM19 19h-2.9v-4.6c0-1.1-.02-2.51-1.53-2.51-1.53 0-1.77 1.2-1.77 2.43V19H9.9V9.6h2.78v1.28h.04a3.05 3.05 0 0 1 2.74-1.5c2.93 0 3.47 1.93 3.47 4.43V19Z"/>',
  },
  {
    label: 'GitHub',
    href: 'https://github.com/AdamJSturrock/wowcosmos',
    icon: '<path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58l-.02-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.67-.31-5.47-1.34-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.17 0 0 1.01-.32 3.3 1.23a11.51 11.51 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.87.12 3.17.77.84 1.23 1.91 1.23 3.22 0 4.6-2.81 5.62-5.49 5.92.43.37.82 1.1.82 2.22l-.01 3.3c0 .32.22.69.83.58A12 12 0 0 0 12 0Z"/>',
  },
];

export function renderSiteFooter({
  locale = DEFAULT_LOCALE,
  basePath = '/',
  affiliateDisclosure = false,
  controls = '',
} = {}) {
  const translate = text => escape(tr(text, locale));
  const currentPath = localizePath(basePath, locale);
  const attribution = translate('WoWCosmos is an independent fan project. World of Warcraft, its expansion logos, and Blizzard game artwork belong to Blizzard Entertainment.');
  const link = (label, path, { englishOnly = false } = {}) => {
    const href = localizePath(path, englishOnly ? DEFAULT_LOCALE : locale);
    const current = href === currentPath ? ' aria-current="page"' : '';
    const language = englishOnly ? ' lang="en" hreflang="en"' : '';
    return `<a href="${escape(href)}"${current}${language}>${englishOnly ? escape(label) : translate(label)}</a>`;
  };

  return `<footer class="site-footer">
    <div class="site-footer-inner">
      <div class="site-footer-grid">
        <div class="site-footer-brand">
          <a class="site-footer-logo" href="${escape(localizePath('/', locale))}" aria-label="${translate('WoWCosmos home')}">
            <img src="/src/brand-masthead.webp" width="204" height="68" alt="" loading="lazy" decoding="async">
          </a>
          <p>${translate('Explore Azeroth and the Warcraft cosmos in an interactive fan-made atlas.')}</p>
          <nav class="site-footer-social" aria-label="${translate('Social profiles')}">
            ${socialProfiles.map(({ label, href, icon }) => `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer" aria-label="${translate(label)}" title="${translate(label)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">${icon}</svg></a>`).join('\n            ')}
          </nav>
        </div>
        <nav class="site-footer-groups" aria-label="${translate('Site information')}">
          ${footerGroups.map(({ heading, links }) => `<div class="site-footer-group">
            <h2>${translate(heading)}</h2>
            <ul>
              ${links.map(([label, path, options]) => `<li>${link(label, path, options)}</li>`).join('\n              ')}
            </ul>
          </div>`).join('\n          ')}
        </nav>
      </div>
      <div class="site-footer-bottom">
        <div class="site-footer-notices">
          <p>${attribution} ${translate('Other artwork belongs to its respective rights holders.')}</p>
          ${affiliateDisclosure ? `<p>${translate('As an Amazon Associate we earn from qualifying purchases.')} ${translate('WoWCosmos also participates in the Awin affiliate network.')}</p>` : ''}
        </div>
        <div class="site-footer-utilities">
          ${link('Store', storePath)}
          <button type="button" class="footer-report-issue" data-open-report-issue aria-haspopup="dialog" aria-controls="report-issue-dialog">${translate('Report an issue')}</button>
          <nav aria-label="${translate('Site policies')}">
            ${link(searchCopy(locale).title, '/search/')}
            ${link('Terms', '/terms/')}
            ${link('Privacy', '/privacy/')}
            ${link('Analytics settings', '/privacy/#analytics')}
          </nav>
          ${controls}
        </div>
      </div>
    </div>
  </footer>`;
}
