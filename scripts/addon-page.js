import { escape } from '../src/cartography.js';
import { audioTours } from '../src/audio-tours-data.js';
import { deepLoreById } from '../src/lore/index.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { addonPath, atlasRootPath, toursPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

export const ADDON_RELEASE_VERSION = '1.0.0';
export const ADDON_RELEASE_TAG = `addon-v${ADDON_RELEASE_VERSION}`;
export const ADDON_GITHUB_RELEASE_BASE = `https://github.com/AdamJSturrock/wowcosmos/releases/download/${ADDON_RELEASE_TAG}`;
export const ADDON_GITHUB_RELEASE_PAGE = `https://github.com/AdamJSturrock/wowcosmos/releases/tag/${ADDON_RELEASE_TAG}`;

const TOTAL_TOURS = audioTours.length;
const TOTAL_STOPS = audioTours.reduce((sum, t) => sum + (t.stops?.length || 0), 0);
const RAID_TOURS = audioTours.filter(t => t.category === 'raid-chronicle').length;
const CHRONICLE_TOURS = TOTAL_TOURS - RAID_TOURS;
const TOTAL_LORE_ENTRIES = Object.keys(deepLoreById).length;

const PACKS = [
  {
    id: 'core',
    title: 'WoWCosmos (Core Addon)',
    badge: 'Required · ~0.7 MB',
    icon: '/src/addon/icon-400x400.webp',
    iconAlt: 'WoWCosmos World of Warcraft core addon emblem',
    zipFile: `WoWCosmos-${ADDON_RELEASE_VERSION}.zip`,
    summary: 'Ultra-lightweight core addon containing the in-game Atlas window, World Map Lore side drawer, 540 Lore Codex dossiers, exploration discovery tracker, and full audio tour chapter player.',
    bullets: [
      'Retail (Midnight 12.x & The War Within 11.x), Classic Era / Forever, TBC & Mists Classic',
      'Works standalone in full Transcript Mode with zero external libraries required',
      'Native World Map drawer + combat-safe zone & raid entry prompts',
    ],
  },
  {
    id: 'chronicles',
    title: 'Audio Pack: Chronicles & Sagas',
    badge: `Optional · ~89 MB · ${CHRONICLE_TOURS} Tours`,
    icon: '/src/addon/icon-chronicles-400x400.webp',
    iconAlt: 'WoWCosmos Chronicles and Sagas optional audio pack icon',
    zipFile: `WoWCosmos_Audio_Chronicles-${ADDON_RELEASE_VERSION}.zip`,
    summary: 'Narrated MP3 audio chapters and optional atmospheric theme beds for all Expansion Stories, Character Sagas (Arthas, Sylvanas, Thrall, Jaina, Xal’atath…), and World Chronicles.',
    bullets: [
      'Native local PlaySoundFile() playback — zero streaming or external apps',
      'Routes through WoW’s Dialog, Master, or SFX audio channel',
      'Split from core so future UI updates never re-download audio files',
    ],
  },
  {
    id: 'raids',
    title: 'Audio Pack: Raid Lore Tours',
    badge: `Optional · ~149 MB · ${RAID_TOURS} Raids`,
    icon: '/src/addon/icon-raids-400x400.webp',
    iconAlt: 'WoWCosmos Raid Lore Tours optional audio pack icon',
    zipFile: `WoWCosmos_Audio_Raids-${ADDON_RELEASE_VERSION}.zip`,
    summary: 'Complete boss-by-boss narrated audio tours for all 64 World of Warcraft raids — from Molten Core, Black Temple, and Ulduar through Nerub-ar Palace and Midnight.',
    bullets: [
      'Auto-detects raid entry via GetInstanceInfo() with one-click Play prompt',
      'Synced chapter subtitles and completion tracking per raid boss arc',
      '100% free & open source under the MIT license',
    ],
  },
];

const SHOWCASE_SHOTS = [
  {
    src: '/src/addon/screenshot-01-audio-tours.webp',
    alt: 'WoWCosmos in-game Audio Tours player showing Arthas Menethil chapter list, progress bar, and live synced subtitles',
    title: 'In-Game Audio Tour Player & Live Subtitles',
    caption: `Browse all ${TOTAL_TOURS} narrated Warcraft tours by category or search, follow live timing-synced subtitles, and auto-advance across chapters.`,
  },
  {
    src: '/src/addon/screenshot-02-world-map-lore.webp',
    alt: 'WoWCosmos World Map Lore Side Drawer attached to Blizzard World Map displaying Eversong Woods history and book references',
    title: 'Native World Map Lore Side Drawer',
    caption: 'Select any continent or zone on Blizzard’s World Map to read origins, era changes, Warcraft Lore Library citations, and start matching tours.',
  },
  {
    src: '/src/addon/screenshot-03-raid-chronicles.webp',
    alt: 'WoWCosmos combat-safe raid entry toast notification for Icecrown Citadel audio tour',
    title: 'Location-Aware Zone & Raid Entry Prompts',
    caption: 'Step into iconic zones or any of WoW’s 64 raids for an unobtrusive, combat-safe prompt to listen to that location’s narrated chronicle.',
  },
  {
    src: '/src/addon/screenshot-04-cosmos-companion.webp',
    alt: 'Overview of modular WoWCosmos core addon and optional Chronicles and Raid Lore audio packs',
    title: 'Modular Architecture + 3D Web Companion',
    caption: 'Tiny 0.7 MB core addon with optional sound packs, multi-flavor Retail/Classic support, and one-click URL sharing to the 3D globe.',
  },
];

const SLASH_COMMANDS = [
  { cmd: '/wc', action: 'Toggle the main WoWCosmos Atlas & Audio Tours window', notes: 'Aliases: /wowcosmos, /cosmos' },
  { cmd: '/wc tours', action: 'Jump directly to the Audio Tours library', notes: 'Filter by Expansions, Characters, Worlds, or Raids' },
  { cmd: '/wc lore', action: 'Open the searchable Lore Codex', notes: '540+ zones, raids, realms & distant worlds' },
  { cmd: '/wc here', action: 'Inspect lore & tours for your current zone or raid', notes: 'Also shows exploration & chapter progress' },
  { cmd: '/wc play <name>', action: 'Start playing a matching audio tour immediately', notes: 'Omit <name> to play a tour for your current zone' },
  { cmd: '/wc stop | next | prev', action: 'Control active audio narration playback', notes: 'Also accessible via Right-Click on the minimap icon' },
  { cmd: '/wc minimap', action: 'Show or hide the draggable minimap button', notes: 'Retail also registers in the Addon Compartment menu' },
  { cmd: '/wc settings', action: 'Configure audio channel, auto-prompts & inspect installed packs', notes: 'Supports Dialog, Master, and SFX channels' },
];

export function renderAddonPage(origin = 'https://wowcosmos.com', locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(addonPath, locale), origin).href;
  const socialImage = new URL('/src/addon/banner-1200x400.webp', origin).href;
  const title = tr('WoWCosmos World of Warcraft Addon — In-Game Audio Tours & Lore Atlas', locale);
  const description = `Download the free WoWCosmos World of Warcraft addon for Retail (Midnight 12.x / TWW) and Classic: ${TOTAL_TOURS} narrated Audio Tours (${TOTAL_STOPS} chapters), World Map Lore Drawer, and searchable 540-place Lore Codex.`;

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'WoWCosmos — World of Warcraft Addon',
    applicationCategory: 'GameApplication',
    operatingSystem: 'Windows, macOS',
    softwareVersion: ADDON_RELEASE_VERSION,
    url: canonical,
    downloadUrl: `${ADDON_GITHUB_RELEASE_BASE}/WoWCosmos-${ADDON_RELEASE_VERSION}.zip`,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: socialImage,
  }).replace(/</g, '\\u003c');

  const head = `
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${escape(canonical)}">
  ${alternateLinksHtml(addonPath, origin)}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(canonical)}">
  <meta property="og:image" content="${escape(socialImage)}">
  ${ogLocaleMetaHtml(locale)}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(socialImage)}">
  <script type="application/ld+json">${jsonLd}</script>
  `;

  const packCardsHtml = PACKS.map(pack => `
    <article class="addon-pack-card" data-pack="${escape(pack.id)}">
      <img src="${escape(pack.icon)}" alt="${escape(pack.iconAlt)}" width="84" height="84" decoding="async">
      <header>
        <h3>${escape(pack.title)}</h3>
        <p class="addon-pack-meta">${escape(pack.badge)}</p>
      </header>
      <div class="addon-pack-content">
        <p>${escape(pack.summary)}</p>
        <ul>
          ${pack.bullets.map(b => `<li>${escape(b)}</li>`).join('')}
        </ul>
      </div>
      <footer>
        <a class="addon-btn ${pack.id === 'core' ? 'addon-btn--primary' : 'addon-btn--secondary'}" href="${escape(`${ADDON_GITHUB_RELEASE_BASE}/${pack.zipFile}`)}" download>Download ${escape(pack.zipFile)}</a>
      </footer>
    </article>
  `).join('');

  const shotsHtml = SHOWCASE_SHOTS.map(shot => `
    <article class="addon-shot-card">
      <img src="${escape(shot.src)}" alt="${escape(shot.alt)}" width="1600" height="900" loading="lazy" decoding="async">
      <header><h3>${escape(shot.title)}</h3></header>
      <p>${escape(shot.caption)}</p>
    </article>
  `).join('');

  const commandsHtml = SLASH_COMMANDS.map(row => `
    <tr>
      <th scope="row"><code>${escape(row.cmd)}</code></th>
      <td>${escape(row.action)}</td>
      <td>${escape(row.notes)}</td>
    </tr>
  `).join('');

  const body = `
  <div class="addon-page">
    <section class="addon-hero">
      <div>
        <p class="addon-hero-kicker">Official World of Warcraft Addon · v${escape(ADDON_RELEASE_VERSION)} · 100% Free &amp; Open Source</p>
        <h1>WoWCosmos In-Game Atlas &amp; Audio Tours</h1>
        <p class="addon-hero-lead">Listen to all ${TOTAL_TOURS} narrated Warcraft lore &amp; raid audio tours, read deep zone dossiers directly beside Blizzard’s World Map, and track your discoveries across Retail (Midnight 12.x / The War Within), Classic Era / Forever, TBC, and Mists Classic.</p>
      </div>

      <img class="addon-hero-banner" src="/src/addon/banner-1200x400.webp" alt="WoWCosmos World of Warcraft addon banner showcasing 608 voice chapters, 540 lore dossiers, and the World Map side drawer" width="1200" height="400" fetchpriority="high" decoding="async">

      <dl class="addon-stats">
        <div class="addon-stat"><dt>Narrated Tours</dt><dd>${TOTAL_TOURS}</dd></div>
        <div class="addon-stat"><dt>Voice Chapters</dt><dd>${TOTAL_STOPS}</dd></div>
        <div class="addon-stat"><dt>Raid Tours</dt><dd>${RAID_TOURS} / 64</dd></div>
        <div class="addon-stat"><dt>Lore Dossiers</dt><dd>${TOTAL_LORE_ENTRIES}+</dd></div>
      </dl>

      <div class="addon-hero-actions">
        <a class="addon-btn addon-btn--primary" href="${escape(`${ADDON_GITHUB_RELEASE_BASE}/WoWCosmos-${ADDON_RELEASE_VERSION}.zip`)}" download>Download Core Addon (0.7 MB)</a>
        <a class="addon-btn addon-btn--secondary" href="${escape(ADDON_GITHUB_RELEASE_PAGE)}" target="_blank" rel="noopener noreferrer">All Release Files on GitHub</a>
        <a class="addon-btn addon-btn--secondary" href="${escape(localizePath(toursPath, locale))}">Preview Audio Tours in Browser</a>
        <a class="addon-btn addon-btn--secondary" href="${escape(localizePath(atlasRootPath, locale))}">Open 3D Web Atlas</a>
      </div>
    </section>

    <section class="addon-section" aria-labelledby="addon-downloads-heading">
      <h2 id="addon-downloads-heading">Download Core Addon &amp; Optional Audio Packs</h2>
      <p class="addon-section-intro">Inspired by modular voice addons like <em>VoiceOver</em>, WoWCosmos separates the tiny core UI from the voice packs. Install the core addon first, then add either or both optional audio packs for full in-game voice narration.</p>
      <div class="addon-pack-grid">
        ${packCardsHtml}
      </div>
      <div class="addon-directories">
        <a class="addon-btn addon-btn--secondary" href="https://www.curseforge.com/wow/addons/search?search=WoWCosmos" target="_blank" rel="noopener noreferrer">CurseForge Directory</a>
        <a class="addon-btn addon-btn--secondary" href="https://addons.wago.io/search?q=WoWCosmos" target="_blank" rel="noopener noreferrer">Wago Addons</a>
        <a class="addon-btn addon-btn--secondary" href="https://www.wowinterface.com/" target="_blank" rel="noopener noreferrer">WoWInterface</a>
        <a class="addon-btn addon-btn--secondary" href="https://github.com/AdamJSturrock/wowcosmos/tree/main/addon" target="_blank" rel="noopener noreferrer">Inspect Lua Source Code</a>
      </div>
      <p class="addon-note"><strong>Important audio tip:</strong> WoW only indexes newly added <code>.mp3</code> sound files on a cold client start. After extracting an Audio Pack into <code>Interface/AddOns/</code>, fully quit and relaunch World of Warcraft (a simple <code>/reload</code> will not register brand-new audio files).</p>
    </section>

    <section class="addon-section" aria-labelledby="addon-screenshots-heading">
      <h2 id="addon-screenshots-heading">In-Game Features &amp; Showcase</h2>
      <p class="addon-section-intro">Built cleanly in native Lua with zero external library dependencies, full Retail &amp; Classic compatibility, and strict compliance with Blizzard’s UI AddOn Policy.</p>
      <div class="addon-gallery">
        ${shotsHtml}
      </div>
    </section>

    <section class="addon-section" aria-labelledby="addon-install-heading">
      <h2 id="addon-install-heading">Manual Installation Guide</h2>
      <ol class="addon-steps">
        <li>
          <span class="addon-step-num">Step 1</span>
          <h3>Download Core + Packs</h3>
          <p>Download <code>WoWCosmos-${escape(ADDON_RELEASE_VERSION)}.zip</code> and optionally <code>WoWCosmos_Audio_Chronicles</code> and/or <code>WoWCosmos_Audio_Raids</code>.</p>
        </li>
        <li>
          <span class="addon-step-num">Step 2</span>
          <h3>Extract to AddOns</h3>
          <p>Unzip directly into your client’s <code>_retail_/Interface/AddOns/</code> or <code>_classic_era_/Interface/AddOns/</code> folder so each addon sits in its own top-level directory.</p>
        </li>
        <li>
          <span class="addon-step-num">Step 3</span>
          <h3>Relaunch World of Warcraft</h3>
          <p>Fully restart WoW, verify all WoWCosmos entries are enabled in the character-select AddOns menu, and make sure your in-game <strong>Dialog</strong> sound channel is enabled.</p>
        </li>
        <li>
          <span class="addon-step-num">Step 4</span>
          <h3>Explore &amp; Listen</h3>
          <p>Type <code>/wc</code>, click the WoWCosmos minimap icon, or open your World Map (<code>M</code>) to browse lore dossiers and play audio tours as you travel Azeroth.</p>
        </li>
      </ol>
    </section>

    <section class="addon-section" aria-labelledby="addon-commands-heading">
      <h2 id="addon-commands-heading">Slash Commands Reference</h2>
      <div tabindex="0" role="region" aria-labelledby="addon-commands-caption" class="addon-table-wrapper">
        <table class="addon-table">
          <caption id="addon-commands-caption">WoWCosmos in-game slash commands</caption>
          <thead>
            <tr>
              <th scope="col">Command</th>
              <th scope="col">Action</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            ${commandsHtml}
          </tbody>
        </table>
      </div>
    </section>
  </div>
  `;

  return renderCataloguePage({
    page: 'WoW Addon',
    basePath: addonPath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/addon.css">',
    body,
  });
}
