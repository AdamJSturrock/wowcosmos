import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { addonPath, bossQuizPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

export const ADDON_RELEASE_VERSION = '1.1.2';
export const ADDON_RELEASE_TAG = `addon-v${ADDON_RELEASE_VERSION}`;
export const ADDON_GITHUB_RELEASE_BASE = `https://github.com/AdamJSturrock/wowcosmos/releases/download/${ADDON_RELEASE_TAG}`;
export const ADDON_GITHUB_RELEASE_PAGE = `https://github.com/AdamJSturrock/wowcosmos/releases/tag/${ADDON_RELEASE_TAG}`;

export const WTRB_RELEASE_VERSION = '1.1.0';
export const WTRB_RELEASE_TAG = `wtrb-v${WTRB_RELEASE_VERSION}`;
export const WTRB_GITHUB_RELEASE_BASE = `https://github.com/AdamJSturrock/wowcosmos/releases/download/${WTRB_RELEASE_TAG}`;
export const WTRB_GITHUB_RELEASE_PAGE = `https://github.com/AdamJSturrock/wowcosmos/releases/tag/${WTRB_RELEASE_TAG}`;
const WTRB_CURSEFORGE_PROJECT = 'https://www.curseforge.com/wow/addons/whos-that-raid-boss';
export const WTRB_ZIP_FILE = `WhosThatRaidBoss-${WTRB_RELEASE_VERSION}.zip`;

// These counts belong to the published ZIPs linked above. Update them when the downloads change.
const TOTAL_TOURS = 106;
const TOTAL_STOPS = 619;
const RAID_TOURS = 64;
const CHRONICLE_TOURS = TOTAL_TOURS - RAID_TOURS;
const TOTAL_LORE_ENTRIES = 541;
const WTRB_TOTAL_MODELS = 3550;

const PACKS = [
  {
    id: 'core',
    title: 'WoWCosmos (Core Addon)',
    badge: 'Required for all players',
    icon: '/src/addon/icon-400x400.webp',
    iconAlt: 'WoWCosmos World of Warcraft core addon emblem',
    zipFile: `WoWCosmos-${ADDON_RELEASE_VERSION}.zip`,
    summary: `In-game atlas, World Map lore drawer, ${TOTAL_LORE_ENTRIES} lore dossiers, exploration progress and an audio tour player.`,
    bullets: [
      'Retail (Midnight 12.x & The War Within 11.x), Classic Era / Forever, TBC & Mists Classic',
      'Works standalone in full Transcript Mode with zero external libraries required',
      'Native World Map drawer + combat-safe zone & raid entry prompts',
    ],
  },
  {
    id: 'chronicles',
    title: 'Audio Pack: Chronicles & Sagas',
    badge: `Optional · ${CHRONICLE_TOURS} Tours`,
    icon: '/src/addon/icon-chronicles-400x400.webp',
    iconAlt: 'WoWCosmos Chronicles and Sagas optional audio pack icon',
    zipFile: `WoWCosmos_Audio_Chronicles-${ADDON_RELEASE_VERSION}.zip`,
    summary: 'Narrated MP3 audio chapters and optional atmospheric theme beds for all Expansion Stories, Character Sagas (Arthas, Sylvanas, Thrall, Jaina, Xal’atath…), and World Chronicles.',
    bullets: [
      'Native local PlaySoundFile() playback — zero streaming or external apps',
      'Routes through WoW’s Dialog, Master, or SFX audio channel',
      'Install separately from the core add-on',
    ],
  },
  {
    id: 'raids',
    title: 'Audio Pack: Raid Lore Tours',
    badge: `Optional · ${RAID_TOURS} Raids`,
    icon: '/src/addon/icon-raids-400x400.webp',
    iconAlt: 'WoWCosmos Raid Lore Tours optional audio pack icon',
    zipFile: `WoWCosmos_Audio_Raids-${ADDON_RELEASE_VERSION}.zip`,
    summary: `Boss-by-boss narration for ${RAID_TOURS} raids, from Molten Core, Black Temple and Ulduar through Nerub-ar Palace and Midnight.`,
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
    alt: 'Illustrated WoWCosmos tour library with character covers and the Arthas Menethil chapter player',
    title: 'Audio Tours',
    caption: `Browse all ${TOTAL_TOURS} narrated Warcraft tours by category or search, follow live timing-synced subtitles, and auto-advance across chapters.`,
  },
  {
    src: '/src/addon/screenshot-02-world-map-lore.webp',
    alt: 'WoWCosmos World Map lore drawer with an illustration and lore for Eversong Woods',
    title: 'World Map Lore',
    caption: 'Select any continent or zone on Blizzard’s World Map to read origins, era changes, Warcraft Lore Library citations, and start matching tours.',
  },
  {
    src: '/src/addon/screenshot-03-raid-chronicles.webp',
    alt: 'WoWCosmos raid entry prompt with Icecrown Citadel artwork and a button to play its audio tour',
    title: 'Raid Lore',
    caption: `Enter a covered zone or one of the ${RAID_TOURS} featured raids to see a prompt for its tour.`,
  },
  {
    src: '/src/addon/screenshot-04-cosmos-companion.webp',
    alt: 'WoWCosmos Here & Now window with an illustrated location, local lore and tour actions, and discovery progress',
    title: 'Here & Now',
    caption: 'Open the atlas to see your current location, launch its tour, and track the places and chapters you’ve explored.',
  },
  {
    src: '/src/addon/screenshot-05-settings.webp',
    alt: 'WoWCosmos settings with illustrated audio pack cards, checkboxes, and the open narration channel dropdown',
    title: 'Settings & Audio Packs',
    caption: 'Choose a narration channel, manage location prompts, and see which audio packs are installed.',
  },
];

const SLASH_COMMANDS = [
  { cmd: '/wc', action: 'Toggle the main WoWCosmos Atlas & Audio Tours window', notes: 'Aliases: /wowcosmos, /cosmos' },
  { cmd: '/wc tours', action: 'Jump directly to the Audio Tours library', notes: 'Filter by Expansions, Characters, Worlds, or Raids' },
  { cmd: '/wc lore', action: 'Open the searchable Lore Codex', notes: `${TOTAL_LORE_ENTRIES} zones, raids, realms & distant worlds` },
  { cmd: '/wc here', action: 'Inspect lore & tours for your current zone or raid', notes: 'Also shows exploration & chapter progress' },
  { cmd: '/wc play <name>', action: 'Start playing a matching audio tour immediately', notes: 'Omit <name> to play a tour for your current zone' },
  { cmd: '/wc stop | next | prev', action: 'Control active audio narration playback', notes: 'Also accessible via Right-Click on the minimap icon' },
  { cmd: '/wc minimap', action: 'Show or hide the draggable minimap button', notes: 'Retail also registers in the Addon Compartment menu' },
  { cmd: '/wc settings', action: 'Configure audio channel, auto-prompts & inspect installed packs', notes: 'Supports Dialog, Master, and SFX channels' },
];

const WTRB_SLASH_COMMANDS = [
  { cmd: '/wtrb', action: 'Toggle the Who’s That Raid Boss?! 3D quiz stage', notes: 'Aliases: /raidboss, /bossquiz' },
  { cmd: '/wtrb party', action: 'Open directly to Live In-Game Party Mode', notes: 'Join or host live Guild, Raid, Party & Instance quiz lobbies' },
  { cmd: '/wtrb host', action: 'Host a Live Party in your current group or guild', notes: 'Syncs 3D rounds, leader banners & podium awards automatically' },
  { cmd: '/wtrb webparty', action: 'Copy the wowcosmos.com/boss-quiz/party/ link', notes: 'Invite friends outside WoW to a live browser party' },
  { cmd: '/wtrb daily | ranked | endless | chill', action: 'Launch directly into a specific solo game mode', notes: 'Daily 5 uses a shared UTC seed across all players' },
  { cmd: '/wtrb raid | world | hero | pet', action: 'Switch quiz variant and start immediately', notes: '439 Raid Bosses, 80 World Bosses, 103 Heroes, 2,928 Pets' },
  { cmd: '/wtrb minimap', action: 'Show or hide the draggable minimap button', notes: 'Also registered in Retail’s Addon Compartment menu' },
  { cmd: '/wtrb sound', action: 'Mute or unmute quiz sound effects', notes: 'Instant combat, boss encounter & queue-pop auto-pause always stays active' },
  { cmd: '/wtrb web', action: 'Copy the wowcosmos.com/boss-quiz/ browser link', notes: 'Play the full web edition & ranked leaderboards' },
];

export function renderAddonPage(origin = 'https://wowcosmos.com', locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(addonPath, locale), origin).href;
  const socialImage = new URL('/src/addon/banner-1200x400.webp', origin).href;
  const title = tr('WoWCosmos World of Warcraft Addons — Atlas, Audio Tours & Who’s That Raid Boss?!', locale);
  const description = `Download free World of Warcraft addons from WoWCosmos: the In-Game Atlas & ${TOTAL_TOURS} Audio Tours plus Who’s That Raid Boss?!, a standalone 3D silhouette quiz with ${WTRB_TOTAL_MODELS.toLocaleString('en-US')}+ bosses, heroes & battle pets.`;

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
  ${alternateLinksHtml(addonPath, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(canonical)}">
  <meta property="og:image" content="${escape(socialImage)}">
  ${ogLocaleMetaHtml(locale).join('\n')}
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
        <a class="addon-btn ${pack.id === 'core' ? 'addon-btn--primary' : 'addon-btn--secondary'}" href="${escape(`${ADDON_GITHUB_RELEASE_BASE}/${pack.zipFile}`)}" target="_blank" rel="noopener noreferrer" download>${pack.id === 'core' ? 'Download Core Addon' : 'Download Audio Pack'}</a>
      </footer>
    </article>
  `).join('');

  const shotsHtml = SHOWCASE_SHOTS.map(shot => `
    <article class="addon-shot-card">
      <a href="${escape(shot.src)}" target="_blank" rel="noopener" aria-label="${escape(`View full-size preview of ${shot.title}`)}">
        <img src="${escape(shot.src)}" alt="${escape(shot.alt)}" width="1600" height="900" loading="lazy" decoding="async">
      </a>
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

  const wtrbCommandsHtml = WTRB_SLASH_COMMANDS.map(row => `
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
        <p class="addon-hero-kicker">Free World of Warcraft Addon · v${escape(ADDON_RELEASE_VERSION)}</p>
        <h1>WoWCosmos In-Game Atlas &amp; Audio Tours</h1>
        <p class="addon-hero-lead">Explore an illustrated atlas inside World of Warcraft. Discover the lore of your current zone, read beside the World Map, and listen to ${TOTAL_TOURS} narrated tours across Retail and Classic.</p>
      </div>

      <div class="addon-hero-actions">
        <a class="addon-btn addon-btn--primary" href="${escape(`${ADDON_GITHUB_RELEASE_BASE}/WoWCosmos-${ADDON_RELEASE_VERSION}.zip`)}" target="_blank" rel="noopener noreferrer" download>Download Core Add-on</a>
        <a class="addon-btn addon-btn--secondary" href="#addon-downloads-heading">Choose audio packs</a>
        <a class="addon-btn addon-btn--secondary" href="#addon-install-heading">Installation by client</a>
        <a class="addon-btn addon-btn--crimson" href="#whos-that-raid-boss">New: Who’s That Raid Boss?! Addon</a>
      </div>

      <img class="addon-hero-banner" src="/src/addon/banner-1200x400.webp" alt="" width="1200" height="400" fetchpriority="high" decoding="async">

      <dl class="addon-stats">
        <div class="addon-stat"><dt>Narrated Tours</dt><dd>${TOTAL_TOURS}</dd></div>
        <div class="addon-stat"><dt>Voice Chapters</dt><dd>${TOTAL_STOPS}</dd></div>
        <div class="addon-stat"><dt>Raid Tours</dt><dd>${RAID_TOURS}</dd></div>
        <div class="addon-stat"><dt>Lore Dossiers</dt><dd>${TOTAL_LORE_ENTRIES}</dd></div>
      </dl>

    </section>

    <section class="addon-section" aria-labelledby="addon-downloads-heading">
      <h2 id="addon-downloads-heading">Download Core Addon &amp; Optional Audio Packs</h2>
      <p class="addon-section-intro">Start with the core add-on for maps, lore, and transcripts. Choose Chronicles &amp; Sagas for expansion and character stories, Raid &amp; Dungeon Tours for instance routes, or both.</p>
      <div class="addon-pack-grid">
        ${packCardsHtml}
      </div>
      <div class="addon-directories">
        <a href="${escape(ADDON_GITHUB_RELEASE_PAGE)}" target="_blank" rel="noopener noreferrer">Release files on GitHub</a>
        <a href="https://github.com/AdamJSturrock/wowcosmos/tree/main/addon" target="_blank" rel="noopener noreferrer">Source code</a>
      </div>
      <p class="addon-note"><strong>Important audio tip:</strong> WoW only indexes newly added <code>.mp3</code> sound files on a cold client start. After extracting an Audio Pack into <code>Interface/AddOns/</code>, fully quit and relaunch World of Warcraft (a simple <code>/reload</code> will not register brand-new audio files).</p>
    </section>

    <section class="addon-section addon-wtrb-showcase" id="whos-that-raid-boss" aria-labelledby="wtrb-addon-heading">
      <div class="addon-wtrb-header">
        <img class="addon-wtrb-icon" src="/src/addon/wtrb-icon-400x400.webp" alt="Who’s That Raid Boss?! World of Warcraft standalone addon icon" width="88" height="88" loading="lazy" decoding="async">
        <div>
          <p class="addon-hero-kicker">Standalone 3D Trivia &amp; Silhouette Quiz Addon · v${escape(WTRB_RELEASE_VERSION)}</p>
          <h2 id="wtrb-addon-heading">Who’s That Raid Boss?! — In-Game 3D Silhouette Quiz</h2>
          <p class="addon-section-intro">Challenge yourself and your guild anytime right inside World of Warcraft. Guess <strong>${WTRB_TOTAL_MODELS.toLocaleString('en-US')}+ live 3D Warcraft Raid Bosses, World Bosses, Heroes &amp; Battle Pets</strong> from their native in-game 3D silhouettes, then burst them into full color with 360° drag rotation.</p>
        </div>
      </div>

      <img class="addon-hero-banner" src="/src/addon/wtrb-banner-1200x400.webp" alt="Who’s That Raid Boss?! standalone World of Warcraft addon banner" width="1200" height="400" loading="lazy" decoding="async">

      <div class="addon-hero-actions">
        <a class="addon-btn addon-btn--crimson" href="${escape(`${WTRB_GITHUB_RELEASE_BASE}/${WTRB_ZIP_FILE}`)}" target="_blank" rel="noopener noreferrer" download>Download Who’s That Raid Boss?! (v${escape(WTRB_RELEASE_VERSION)})</a>
        <a class="addon-btn addon-btn--secondary" href="${escape(localizePath(bossQuizPath, locale))}">Play in Browser Now →</a>
        <a class="addon-btn addon-btn--secondary" href="${escape(WTRB_GITHUB_RELEASE_PAGE)}" target="_blank" rel="noopener noreferrer">Release on GitHub</a>
        <a class="addon-btn addon-btn--secondary" href="${escape(WTRB_CURSEFORGE_PROJECT)}" target="_blank" rel="noopener noreferrer">View on CurseForge</a>
        <a class="addon-btn addon-btn--secondary" href="https://github.com/AdamJSturrock/wowcosmos/tree/main/addon/WhosThatRaidBoss" target="_blank" rel="noopener noreferrer">View Addon Source</a>
      </div>

      <div class="addon-wtrb-grid">
        <article class="addon-shot-card">
          <a href="/src/addon/wtrb-screenshot-01-ingame.webp" target="_blank" rel="noopener" aria-label="View full-size in-game silhouette stage preview of Who’s That Raid Boss?! addon">
            <img src="/src/addon/wtrb-screenshot-01-ingame.webp" alt="Who’s That Raid Boss?! in-game addon showing the official mashup logo, live 3D Illidan silhouette on the cyan-crimson split sunburst stage, Guild Leaderboard, and Brann Bronzebeard Lore Rival" width="1600" height="900" loading="lazy" decoding="async">
          </a>
          <header><h3>Live In-Game 3D Silhouettes &amp; Instant Play</h3></header>
          <p>Renders WoW’s own local 3D models via <code>PlayerModel</code> as crisp silhouettes over the electric cyan-crimson sunburst dais. Launch anytime with <code>/wtrb</code>, with instant combat-safe auto-pause and optional queue tracking.</p>
        </article>
        <article class="addon-shot-card">
          <a href="/src/addon/wtrb-screenshot-02-reveal.webp" target="_blank" rel="noopener" aria-label="View full-size dramatic 3D reveal preview of Who’s That Raid Boss?! addon">
            <img src="/src/addon/wtrb-screenshot-02-reveal.webp" alt="Who’s That Raid Boss?! full-color 3D reveal state showing Illidan Stormrage illuminated with +1,420 PTS, green answer confirmation, 360-degree drag rotation, and Lore Rival reaction" width="1600" height="900" loading="lazy" decoding="async">
          </a>
          <header><h3>Full-Color 3D Reveal &amp; 360° Model Inspection</h3></header>
          <p>Lock in your guess to burst the boss into full 3D studio lighting with Battle Roar animations, magical particle effects, drag-to-spin 360° camera controls, and live Guild &amp; Party leaderboard updates.</p>
        </article>
        <article class="addon-shot-card">
          <a href="/src/addon/wtrb-screenshot-03-variants.webp" target="_blank" rel="noopener" aria-label="View full-size 4 playable variants preview of Who’s That Raid Boss?! addon">
            <img src="/src/addon/wtrb-screenshot-03-variants.webp" alt="All 4 official Pokémon x Warcraft mashup logos inside the Who’s That Raid Boss?! addon: 439 Raid Bosses, 80 World Bosses, 103 Iconic Heroes, and 2,928 Battle Pets" width="1600" height="900" loading="lazy" decoding="async">
          </a>
          <header><h3>4 Official Variants · 3,550+ Native 3D Models</h3></header>
          <p>Swap seamlessly between Raid Bosses, World Bosses, Iconic Heroes, and Battle Pets — complete with all 4 official mashup logos, Daily 5 UTC seeds, Ranked 10, Endless Survival, and untimed Chill Mode.</p>
        </article>
        <article class="addon-pack-card addon-wtrb-features">
          <header>
            <h3>Everything Packed Into One Standalone Addon</h3>
            <p class="addon-pack-meta">Zero Dependencies · Retail &amp; Classic · /wtrb</p>
          </header>
          <div class="addon-pack-content">
            <ul>
              <li><strong>NEW — Live In-Game Party Mode (<code>/wtrb party</code>):</strong> Host synchronized multiplayer lobbies in <strong>Guild, Raid, Party, or Instance</strong> chat with Gold/Silver/Bronze podiums, WHO’S IN THE LEAD banners, and Mario Party Glory &amp; Shame awards (<em>Speed Demon</em>, <em>Bloodlust Active</em>, <em>Leeroy Jenkins</em>, <em>Standing in Fire</em>)!</li>
              <li><strong>100% Native In-Game 3D Models:</strong> Uses WoW’s local client models via <code>SetDisplayInfo()</code> &amp; <code>SetModel()</code> — zero bloated model packs required.</li>
              <li><strong>4 Playable Variants:</strong> 439 Raid Bosses, 80 World Bosses, 103 Iconic Heroes &amp; 2,928 Battle Pets with all 4 official mashup logos.</li>
              <li><strong>Guild &amp; Party Ladder + 3D Rivals:</strong> Live addon channel sync (<code>WTRB1</code>), one-click chat score &amp; podium sharing, and animated 3D portraits of Brann, Chromie, Khadgar, Cho &amp; Millhouse.</li>
              <li><strong>Midnight 12.0 Encounter-Safe &amp; WoW Forever Ready:</strong> Auto-pauses cleanly on boss pulls, Mythic+ keys, combat, and queue pops — supports Retail (12.0.1), Classic Era / WoW Forever (<code>16001</code> / <code>11508</code>), TBC &amp; Mists Classic.</li>
              <li><strong>Slash Commands:</strong> <code>/wtrb</code>, <code>/wtrb party</code>, <code>/wtrb host</code>, <code>/wtrb webparty</code>, <code>/wtrb daily</code>, <code>/wtrb raid|world|hero|pet</code>.</li>
            </ul>
          </div>
        </article>
      </div>
    </section>

    <section class="addon-section" aria-labelledby="addon-screenshots-heading">
      <h2 id="addon-screenshots-heading">Illustrated Interface Previews</h2>
      <div class="addon-gallery">
        ${shotsHtml}
      </div>
    </section>

    <section class="addon-section" aria-labelledby="addon-install-heading">
      <h2 id="addon-install-heading">Manual Installation Guide</h2>
      <ol class="addon-steps">
        <li>
          <span class="addon-step-num">Step 1</span>
          <h3>Download Your Addons</h3>
          <p>Download <code>WoWCosmos-${escape(ADDON_RELEASE_VERSION)}.zip</code> (plus optional audio packs) and/or standalone <code>${escape(WTRB_ZIP_FILE)}</code>.</p>
        </li>
        <li>
          <span class="addon-step-num">Step 2</span>
          <h3>Extract to AddOns</h3>
          <p>Open the installation for the game client you launch and extract each ZIP into its <code>Interface/AddOns/</code> folder. Retail commonly uses <code>_retail_</code> and Classic Era uses <code>_classic_era_</code>. For other clients, open that client’s installation folder and use its own <code>Interface/AddOns/</code>. Keep the core and each audio pack in separate top-level folders.</p>
        </li>
        <li>
          <span class="addon-step-num">Step 3</span>
          <h3>Relaunch World of Warcraft</h3>
          <p>Fully restart WoW, verify your addons are enabled in the character-select AddOns menu, and make sure your in-game <strong>Dialog</strong> sound channel is enabled for narrated tours.</p>
        </li>
        <li>
          <span class="addon-step-num">Step 4</span>
          <h3>Explore, Listen &amp; Play</h3>
          <p>Type <code>/wc</code> or open the World Map (<code>M</code>) for WoWCosmos lore &amp; audio tours, or type <code>/wtrb</code> anytime to jump into Who’s That Raid Boss?!.</p>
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

      <div tabindex="0" role="region" aria-labelledby="wtrb-commands-caption" class="addon-table-wrapper addon-table-wrapper--spaced">
        <table class="addon-table">
          <caption id="wtrb-commands-caption">Who’s That Raid Boss?! in-game slash commands</caption>
          <thead>
            <tr>
              <th scope="col">Command</th>
              <th scope="col">Action</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            ${wtrbCommandsHtml}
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
