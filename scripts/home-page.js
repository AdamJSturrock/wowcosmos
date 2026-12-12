import { archivesPath } from '../src/archives-catalog.js';
import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  LOCALES,
  localizePath,
  ogLocaleMetaHtml,
  tr,
} from '../src/i18n.js';
import {
  addonPath,
  atlasRootPath,
  AUDIBLE_TRIAL_URL,
  bookPath,
  bossQuizPath,
  communityPath,
  libraryPath,
  merchandisePath,
  modelsPath,
  playPath,
  searchPath,
  shipHuntPath,
  spacePath,
  storeDigitalPath,
  storePath,
  tourPath,
  toursPath,
  triviaPath,
  videosPath,
} from '../src/library-paths.js';
import { audioTours } from '../src/audio-tours-data.js';
import { expansionById, expansions } from '../src/expansion-timeline.js';
import { achievements, totalAchievementPoints } from '../src/achievements-data.js';
import { fallenVessels, sightings } from '../src/celestial-sightings-data.js';
import { communityCreators, communitySites, interactiveMaps } from '../src/community-data.js';
import { creatorById, loreVideos, youtubeThumbUrl } from '../src/lore-videos.js';
import { editions } from '../src/editions.js';
import { dungeonInstances, instanceCatalog, raidInstances } from '../src/instances-data.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { booksById, libraryBooks } from './library-catalog.js';
import { coverPath, downloadableCover } from './library-cover-sources.js';
import { merchandise } from './merchandise-page.js';
import { formatTemplate } from './catalogue-page.js';
import { playerSearchLinks, searchIcon } from './search-page.js';
import { searchCopy } from '../src/search-copy.js';
import { queryLimit } from '../src/site-search.js';
import { renderSiteFooter } from './site-footer.js';
import { renderSiteHeader } from './site-nav.js';
import { SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from './render-social-card.js';

const productionOrigin = 'https://wowcosmos.com';
const socialCardWidth = SOCIAL_CARD_WIDTH;
const socialCardHeight = SOCIAL_CARD_HEIGHT;

export const homeSocialImagePath = '/social/home.png';

const totalAudioChapters = audioTours.reduce((sum, tour) => sum + tour.stops.length, 0);
const expansionTours = audioTours.filter(tour => tour.category === 'expansion-story');
const sagaTourCount = audioTours.filter(tour => tour.category === 'character-saga').length;
const chronicleTourCount = audioTours.filter(tour => tour.category === 'world-chronicle').length;
const raidTourCount = audioTours.filter(tour => tour.category === 'raid-chronicle').length;
const foreverZoneCount = editions.forever.zones.length;
const retailZoneCount = editions.retail.zones.length;
const classicZoneCount = editions.classic.zones.length;
const expansionCount = expansions.length;
const merchCategoryCount = new Set(merchandise.map(item => item.category)).size;
const localeCount = LOCALES.length;
const instanceCount = instanceCatalog.length;
const raidCount = raidInstances.length;
const dungeonCount = dungeonInstances.length;
const boss3DCount = Object.keys(boss3DManifest).length;
const total3DModelCount = new Set([
  ...Object.values(boss3DManifest).map(entry => entry.file),
  ...Object.values(showcase3DManifest).map(entry => entry.file),
]).size;
const shipPipLitCount = Math.min(sightings.length, Math.ceil(sightings.length * 0.56));

const featuredTourIds = [
  'arthas-menethil',
  'expansion-wrath',
  'illidan-stormrage',
  'sylvanas-windrunner',
  'expansion-midnight',
];
const featuredTours = featuredTourIds
  .map(id => audioTours.find(tour => tour.id === id))
  .filter(Boolean);
const activeTours = featuredTours.length ? featuredTours : audioTours.slice(0, 4);

const featuredTourArt = {
  'arthas-menethil': {
    src: '/src/home-tour-arthas.webp',
    alt: 'Frozen obsidian spires of Northrend beneath a pale blue aurora',
  },
  'expansion-wrath': {
    src: '/src/home-tour-arthas.webp',
    alt: 'Icecrown Citadel rising through the northern aurora of Northrend',
    label: 'Wrath',
  },
  'illidan-stormrage': {
    src: '/src/home-tour-illidan.webp',
    alt: 'Ancient dark-stone temple fortress in Outland illuminated by emerald fel skies',
  },
  'sylvanas-windrunner': {
    src: '/src/home-tour-sylvanas.webp',
    alt: 'Golden elven spires at twilight meeting spectral mist along the northern frontier',
  },
  'expansion-midnight': {
    src: '/src/lore-silvermoon.webp',
    alt: 'Silvermoon City and the golden spires of Quel’Thalas beneath a gathering Voidstorm',
    label: 'Midnight',
  },
};

const featuredBookIds = ['arthas-rise-of-the-lich-king', 'chronicle-volume-1', 'beyond-the-dark-portal'];
const featuredBooks = featuredBookIds
  .map(id => booksById.get(id))
  .filter(Boolean);
if (featuredBooks.length < 3) {
  for (const book of libraryBooks) {
    if (featuredBooks.length >= 3) break;
    if (!featuredBooks.includes(book) && book.cover?.url) featuredBooks.push(book);
  }
}

const featuredVideos = loreVideos.slice(0, 4);
const featuredCreators = communityCreators.slice(0, 8);
const featuredMerch = merchandise.filter(item => item.image).slice(0, 4);

function bookCoverSrc(book, optimizedCovers) {
  if (optimizedCovers?.has(book.id) && downloadableCover(book)) {
    return coverPath(book.id, 512);
  }
  return book.cover?.url || '';
}

export function renderHomePage(origin = productionOrigin, locale = DEFAULT_LOCALE, optimizedCovers = undefined) {
  const canonical = new URL(localizePath('/', locale), origin).href;
  const ogImage = new URL(homeSocialImagePath, origin).href;
  const title = formatTemplate(
    'home.title',
    'WoWCosmos · World of Warcraft Atlas, Guides & Lore',
    undefined,
    locale,
  );
  const description = formatTemplate(
    'home.description',
    'Find quests, loot, dungeon routes and lore across Retail Midnight, Classic and Forever. Explore the World of Warcraft atlas with {tours} narrated tours.',
    { tours: audioTours.length, books: libraryBooks.length },
    locale,
  );
  const keywords = formatTemplate(
    'home.keywords',
    'World of Warcraft atlas, WoW interactive map, Azeroth map, Warcraft lore, WoW audio tours, Warcraft books, Midnight, Classic, WoWCosmos',
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'home.imageAlt',
    'WoWCosmos: Choose Your World across Forever, Retail Midnight, and Classic Warcraft atlases',
    undefined,
    locale,
  );

  const locAtlas = localizePath(atlasRootPath, locale);
  const locSearch = localizePath(searchPath, locale);
  const playerTools = playerSearchLinks(locale).filter(({ type }) => type !== 'atlas');
  const journeyCopy = searchCopy(locale);
  const locForever = localizePath('/forever/', locale);
  const locClassic = localizePath('/classic/', locale);
  const locAddon = localizePath(addonPath, locale);
  const locTours = localizePath(toursPath, locale);
  const locModels = localizePath(modelsPath, locale);
  const locPlay = localizePath(playPath, locale);
  const locBossQuiz = localizePath(bossQuizPath, locale);
  const locSpace = localizePath(spacePath, locale);
  const locShipHunt = localizePath(shipHuntPath, locale);
  const locLibrary = localizePath(libraryPath, locale);
  const locVideos = localizePath(videosPath, locale);
  const locArchives = localizePath(archivesPath, locale);
  const locStore = localizePath(storePath, locale);
  const locDigital = localizePath(storeDigitalPath, locale);
  const locMerch = localizePath(merchandisePath, locale);
  const locCommunity = localizePath(communityPath, locale);

  const worldCards = [
    {
      modifier: 'forever',
      href: locForever,
      art: '/src/home-card-forever.webp',
      logo: '/src/era-logo-forever.webp',
      title: 'Forever',
      edition: 'Classic+',
      meta: formatTemplate(
        'home.cardForeverMeta',
        '{zones} Zones · Timeless Azeroth & Zephras Isle',
        { zones: foreverZoneCount },
        locale,
      ),
      cta: tr('Open Atlas', locale),
      lcp: false,
    },
    {
      modifier: 'midnight',
      href: locAtlas,
      art: '/src/home-card-midnight.webp',
      logo: '/src/era-logo-midnight.webp',
      badge: formatTemplate(
        'home.cardMidnightBadge',
        'Full Cosmos · {expansions} Expansions',
        { expansions: expansionCount },
        locale,
      ),
      title: 'Midnight',
      edition: 'Retail',
      meta: formatTemplate(
        'home.cardMidnightMeta',
        '{zones} Zones · {instances} Raids & Dungeons',
        { zones: retailZoneCount, instances: instanceCount },
        locale,
      ),
      cta: tr('Open Atlas', locale),
      lcp: true,
    },
    {
      modifier: 'classic',
      href: locClassic,
      art: '/src/home-card-classic.webp',
      logo: '/src/era-logo-burning-crusade.webp',
      title: 'Classic & TBC',
      edition: 'Classic',
      meta: formatTemplate(
        'home.cardClassicMeta',
        '{zones} Zones · Original Azeroth & Outland',
        { zones: classicZoneCount },
        locale,
      ),
      cta: tr('Open Atlas', locale),
      lcp: false,
    },
  ];

  const firstTour = activeTours[0];
  const orgId = new URL('/#organization', origin).href;
  const websiteId = new URL('/#website', origin).href;
  const webpageId = `${canonical}#webpage`;
  const linkedData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: 'WoWCosmos',
        url: origin,
        logo: {
          '@type': 'ImageObject',
          url: new URL('/brand/icon-512.png', origin).href,
        },
        sameAs: [
          'https://github.com/AdamJSturrock/wowcosmos',
          'https://x.com/ajsturrock',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: 'WoWCosmos',
        url: new URL('/', origin).href,
        description,
        inLanguage: locale,
        publisher: { '@id': orgId },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${new URL(locSearch, origin).href}?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
        hasPart: [
          { '@type': 'WebApplication', name: tr('WoWCosmos Interactive Atlas', locale), url: new URL(locAtlas, origin).href },
          { '@type': 'WebApplication', name: tr('WoWGuesser', locale), url: new URL(locPlay, origin).href },
          { '@type': 'WebApplication', name: tr("Who's That Raid Boss?!", locale), url: new URL(locBossQuiz, origin).href },
          { '@type': 'WebApplication', name: 'WoWCosmos Trivia', url: new URL(triviaPath, origin).href, inLanguage: 'en' },
          { '@type': 'WebApplication', name: tr('Great Dark Beyond', locale), url: new URL(locSpace, origin).href },
          { '@type': 'WebApplication', name: tr('WoWCosmos 3D Model Viewer', locale), url: new URL(locModels, origin).href },
          { '@type': 'SoftwareApplication', name: tr('WoW Addon', locale), url: new URL(locAddon, origin).href },
          ...playerTools.map(({ href, title: name, englishOnly }) => ({
            '@type': 'CollectionPage', name, url: new URL(href, origin).href, inLanguage: englishOnly ? 'en' : locale,
          })),
          { '@type': 'CollectionPage', name: tr('Narrated Audio Tours', locale), url: new URL(locTours, origin).href },
          { '@type': 'CollectionPage', name: tr('Warcraft Lore Library', locale), url: new URL(locLibrary, origin).href },
          { '@type': 'CollectionPage', name: tr('Warcraft Lore Videos', locale), url: new URL(locVideos, origin).href },
          { '@type': 'CollectionPage', name: tr('Warcraft Community Hub', locale), url: new URL(locCommunity, origin).href },
          { '@type': 'CollectionPage', name: tr('WoWCosmos Store', locale), url: new URL(locStore, origin).href },
          { '@type': 'CollectionPage', name: tr('Digital Store', locale), url: new URL(locDigital, origin).href },
          { '@type': 'CollectionPage', name: tr('World of Warcraft Merchandise', locale), url: new URL(locMerch, origin).href },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': webpageId,
        url: canonical,
        name: title,
        description,
        inLanguage: locale,
        isPartOf: { '@id': websiteId },
        about: { '@id': orgId },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: ogImage,
          width: socialCardWidth,
          height: socialCardHeight,
        },
      },
    ],
  };

  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#10101a">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(canonical)}">
${alternateLinksHtml('/', origin).join('\n')}
  <link rel="describedby" href="/llms.txt">
  <link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/brand/icon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" sizes="180x180">
  <link rel="manifest" href="/brand/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(canonical)}">
  <meta property="og:image" content="${escape(ogImage)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="${socialCardWidth}">
  <meta property="og:image:height" content="${socialCardHeight}">
  <meta property="og:image:alt" content="${escape(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(ogImage)}">
  <meta name="twitter:image:alt" content="${escape(imageAlt)}">
  <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>
  <script>if(location.search&&new URLSearchParams(location.search).has('sv')){location.replace(${JSON.stringify(locAtlas)}+location.search+'#retail/world');}</script>
  <link rel="stylesheet" href="/src/home.css">
  <link rel="stylesheet" href="/src/brand-icons.css">
  <link rel="stylesheet" href="/src/site-nav.css">
  <link rel="stylesheet" href="/src/site-footer.css">
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/site-nav.js"></script>
  <script type="module" src="/src/home.js"></script>
</head>
<body>
  ${renderSiteHeader({ page: 'Home', basePath: '/', locale })}

  <main>
    <!-- ── HERO: CHOOSE YOUR WORLD ──────────────────────────────────── -->
    <section class="home-hero" aria-labelledby="hero-heading">
      <div class="home-hero-backdrop" aria-hidden="true">
        <img src="/src/home-hero-cosmos.webp" alt="" width="1920" height="1080" decoding="async">
      </div>
      <div class="home-hero-vfx" aria-hidden="true"></div>

      <div class="home-hero-inner">
        <p class="home-eyebrow">${escape(tr('Interactive Warcraft Observatory', locale))}</p>
        <h1 id="hero-heading">${escape(tr('Choose Your', locale))} <span class="gold-word">${escape(tr('World', locale))}</span></h1>
        <p class="home-hero-lead">${escape(journeyCopy.homeLead)}</p>
        <form class="home-search" action="${escape(locSearch)}" method="get" role="search" aria-label="${escape(journeyCopy.title)}">
          ${searchIcon}
          <input name="q" type="search" autocomplete="off" maxlength="${queryLimit}" enterkeyhint="search" aria-label="${escape(journeyCopy.title)}" placeholder="${escape(journeyCopy.placeholder)}" required>
          <button type="submit">${escape(journeyCopy.search)}</button>
        </form>
        <nav class="home-player-tools" aria-label="${escape(journeyCopy.browseTools)}">
          ${playerTools.map(({ href, title: label, englishOnly }) => `<a href="${escape(href)}"${englishOnly ? ' hreflang="en"' : ''}>${escape(label)}</a>`).join('')}
        </nav>

        <div
          id="home-continuity-bar"
          class="home-continuity-bar"
          hidden
          role="region"
          aria-label="${escape(journeyCopy.continueExploring)}"
          data-atlas-href="${escape(locAtlas)}"
          data-welcome="${escape(journeyCopy.continueExploring)}"
          data-open-atlas="${escape(tr('Open Atlas', locale))}"
          data-continue="${escape(tr('Continue', locale))}"
          data-ships="${escape(tr('Starships', locale))}"
          data-points="${escape(tr('Points', locale))}"
          data-dismiss="${escape(tr('Dismiss', locale))}"
        ></div>

        <div class="world-triptych">
          ${worldCards.map(card => `
          <a class="world-card world-card--${card.modifier}" href="${escape(card.href)}">
            ${card.badge ? `<span class="world-card-badge">${escape(card.badge)}</span>` : ''}
            <div class="world-card-media">
              <img src="${card.art}" alt="" width="720" height="960"${card.lcp ? ' fetchpriority="high"' : ''} decoding="async">
              <video class="world-card-video" data-card-video data-autoplay="true" loop muted playsinline preload="none" poster="${card.art}" aria-hidden="true">
                <source src="/src/home-card-${card.modifier}-loop.webm" type="video/webm">
                <source src="/src/home-card-${card.modifier}-loop.mp4" type="video/mp4">
              </video>
            </div>
            <div class="world-card-sheen" aria-hidden="true"></div>
            <div class="world-card-body">
              <img class="world-card-logo" src="${card.logo}" alt="" width="240" height="96" decoding="async">
              <h2 class="world-card-title">${escape(card.title)}</h2>
              <p class="world-card-edition">${escape(card.edition)}</p>
              <p class="world-card-meta">${escape(card.meta)}</p>
              <span class="world-card-cta">${escape(card.cta)} <span class="arrow" aria-hidden="true">→</span></span>
            </div>
          </a>`).join('')}
        </div>

        <p class="home-addon-link"><a href="${escape(locAddon)}">${escape(tr('Get the WoW Addon', locale))} <span aria-hidden="true">→</span></a></p>

        <div class="cosmos-ribbon" aria-label="${escape(tr('WoWCosmos at a glance', locale))}">
          <div class="cosmos-stat">
            <strong>${expansionCount} + 1</strong>
            <span>${escape(tr('Expansions & Forever', locale))}</span>
          </div>
          <div class="cosmos-stat">
            <strong>${instanceCount}</strong>
            <span>${escape(tr('Dungeons & Raids', locale))}</span>
          </div>
          <div class="cosmos-stat">
            <strong>${audioTours.length}</strong>
            <span>${escape(tr('Narrated Audio Tours', locale))}</span>
          </div>
          <div class="cosmos-stat">
            <strong>${achievements.length}</strong>
            <span>${escape(tr('Achievements', locale))} (${totalAchievementPoints} pts)</span>
          </div>
          <div class="cosmos-stat">
            <strong>${libraryBooks.length}</strong>
            <span>${escape(tr('Warcraft Lore Books', locale))}</span>
          </div>
          <div class="cosmos-stat">
            <strong>${communityCreators.length + communitySites.length}</strong>
            <span>${escape(tr('Creators & Fan Sites', locale))}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ── NARRATED AUDIO TOURS SHOWCASE ────────────────────────────── -->
    <section class="home-section home-section--audio-showcase" aria-labelledby="audio-tours-heading">
      <div class="home-section-inner">
        <header class="section-header reveal-item">
          <p class="section-kicker">${escape(tr('Cinematic Mode & Audio Tours', locale))}</p>
          <h2 id="audio-tours-heading">${escape(tr('Relive Every Expansion & Legendary Saga', locale))}</h2>
          <p>${escape(formatTemplate('home.audioToursLead', 'Listen to {tours} voiced Audio Tours across {chapters} chapters as the WoWCosmos atlas flies camera-first through every World of Warcraft expansion, iconic hero, legendary raid, and cosmic realm.', { tours: audioTours.length, chapters: totalAudioChapters }, locale))}</p>
        </header>

        <article class="spotlight-row reveal-item">
          <div class="spotlight-visual">
            <div class="visual-frame">
              <div class="visual-frame-art">
                <img class="tour-scene-img" data-tour-art
                  src="${escape(featuredTourArt[firstTour.id]?.src || '/src/home-feature-cinematic.webp')}"
                  alt="${escape(tr(featuredTourArt[firstTour.id]?.alt || 'Orbital view of Azeroth framed by silver astrolabe rings', locale))}"
                  width="1280" height="720" loading="lazy" decoding="async">
              </div>
              <div class="tour-hud" data-tour-hud data-playing="false">
                <div class="tour-hud-top">
                  <span class="tour-hud-label">
                    <span class="tour-waveform" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
                    ${escape(tr('Audio Tour Preview', locale))}
                  </span>
                  <a class="tour-hud-link" data-tour-link href="${escape(tourPath(firstTour.id, locale))}">${escape(tr('Open Full Tour', locale))} <span aria-hidden="true">→</span></a>
                </div>
                <div class="tour-player-row">
                  <button type="button" class="tour-play-btn" data-tour-play aria-label="${escape(tr('Play audio preview', locale))}" data-pause-label="${escape(tr('Pause', locale))}">
                    <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>
                  </button>
                  <div class="tour-player-info">
                    <p class="tour-hud-title" data-tour-title>${escape(tr(firstTour.title, locale))}</p>
                    <p class="tour-hud-meta" data-tour-meta>${escape(`Ch. 1: ${firstTour.stops[0]?.title || ''} · ${firstTour.durationLabel}`)}</p>
                    <div class="tour-progress-row">
                      <div class="tour-progress-track" data-tour-progress-track>
                        <div class="tour-progress-fill" data-tour-progress-fill></div>
                      </div>
                      <span class="tour-progress-time" data-tour-time>0:00</span>
                    </div>
                  </div>
                </div>
                <audio preload="none" data-tour-audio src="${escape(firstTour.stops[0]?.audio || '')}"></audio>
                <div class="tour-pills" role="group" aria-label="${escape(tr('Preview featured audio tours', locale))}">
                  ${activeTours.map((tour, index) => {
                    const art = featuredTourArt[tour.id] || { src: '/src/home-feature-cinematic.webp', alt: '' };
                    const stop0 = tour.stops[0];
                    const pillLabel = art.label || tour.character || tour.title;
                    return `
                  <button type="button" class="tour-pill" data-tour-preview
                    aria-pressed="${index === 0 ? 'true' : 'false'}"
                    data-title="${escape(tr(tour.title, locale))}"
                    data-meta="${escape(`Ch. 1: ${stop0?.title || ''} · ${tour.durationLabel}`)}"
                    data-audio="${escape(stop0?.audio || '')}"
                    data-art="${escape(art.src)}"
                    data-art-alt="${escape(tr(art.alt, locale))}"
                    data-href="${escape(tourPath(tour.id, locale))}">
                    ${escape(pillLabel)}
                  </button>`;
                  }).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="spotlight-copy">
            <p class="spotlight-tag spotlight-tag--gold">${escape(tr('Guided Atlas Narration', locale))}</p>
            <h3>${escape(tr('Sit Back as Azeroth Tells Its Own Story', locale))}</h3>
            <p>${escape(tr(`From Onyxia’s court intrigue in Classic to Xal’atath’s Voidstorm over Silvermoon in Midnight, every tour flies the interactive map chapter by chapter with original themes and live synchronized transcripts.`, locale))}</p>
            <div class="home-tour-categories" aria-label="${escape(tr('Audio Tour Categories', locale))}">
              <a class="home-tour-cat" href="${escape(`${locTours}?category=expansion-story`)}">
                <strong>${expansionTours.length}</strong>
                <span>${escape(tr('Expansion Stories', locale))}</span>
              </a>
              <a class="home-tour-cat" href="${escape(`${locTours}?category=character-saga`)}">
                <strong>${sagaTourCount}</strong>
                <span>${escape(tr('Character Sagas', locale))}</span>
              </a>
              <a class="home-tour-cat" href="${escape(`${locTours}?category=world-chronicle`)}">
                <strong>${chronicleTourCount}</strong>
                <span>${escape(tr('World Chronicles', locale))}</span>
              </a>
              <a class="home-tour-cat" href="${escape(`${locTours}?category=raid-chronicle`)}">
                <strong>${raidTourCount}</strong>
                <span>${escape(tr('Raid Lore Tours', locale))}</span>
              </a>
            </div>
            <div class="spotlight-actions">
              <a class="btn-primary" href="${escape(locTours)}">${escape(formatTemplate('home.exploreAllTours', 'Explore All {count} Audio Tours', { count: audioTours.length }, locale))} <span aria-hidden="true">→</span></a>
              <a class="btn-secondary" href="${escape(locAtlas)}">${escape(tr('Launch the Atlas', locale))}</a>
            </div>
            <p class="home-audible-row">
              <a class="home-audible-cta" href="${escape(AUDIBLE_TRIAL_URL)}" target="_blank" rel="sponsored noopener noreferrer">
                ${brandIcon('headphones', { size: 16 })}
                <span>${escape(tr('Explore Warcraft Audiobooks on Audible', locale))}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </p>
          </div>
        </article>

        <div class="home-expansion-strip reveal-item">
          <div class="home-expansion-strip-head">
            <div>
              <p class="home-expansion-strip-kicker">${escape(tr('Every Expansion in Chronological Order', locale))}</p>
              <h3>${escape(formatTemplate('home.expansionStripHeading', '{count} Expansion Story Audio Tours', { count: expansionTours.length }, locale))}</h3>
            </div>
            <a class="btn-secondary" href="${escape(localizePath(toursPath, locale))}">${escape(tr('View All Audio Tours', locale))} <span aria-hidden="true">→</span></a>
          </div>
          <ul class="home-expansion-grid">
            ${expansionTours.map(tour => {
              const exp = expansionById.get(tour.expansion);
              const year = exp?.year || '';
              const name = exp?.name || tour.title;
              return `
            <li>
              <a class="home-expansion-card" href="${escape(tourPath(tour.id, locale))}">
                <div class="home-expansion-card-top">
                  <img class="home-expansion-logo" data-expansion="${escape(tour.expansion)}" src="/src/era-logo-${escape(tour.expansion)}.webp" alt="" width="140" height="58" loading="lazy" decoding="async">
                  ${year ? `<span class="home-expansion-year">${escape(String(year))}</span>` : ''}
                </div>
                <strong class="home-expansion-name">${escape(name)}</strong>
                <span class="home-expansion-meta">${escape(tour.durationLabel)}</span>
                <span class="home-expansion-cta">${escape(tr('Listen & Explore', locale))} <span aria-hidden="true">→</span></span>
              </a>
            </li>`;
            }).join('')}
          </ul>
        </div>
      </div>
    </section>

    <!-- ── PLAYABLE WARCRAFT GAMES ARCADE ────────────────────────────── -->
    <section class="home-section home-section--arcade" aria-labelledby="games-arcade-heading">
      <div class="home-arcade-bg" aria-hidden="true"></div>
      <div class="home-section-inner">
        <header class="section-header reveal-item">
          <p class="section-kicker">${escape(tr('Playable Warcraft Arcade', locale))}</p>
          <h2 id="games-arcade-heading">${escape(tr('Play five free Warcraft games', locale))}</h2>
          <p>${escape(tr('Play Warcraft trivia, guess raid bosses in 3D, pinpoint locations in Azeroth, fly a starship or hunt hidden Draenei vessels.', locale))}</p>
          <div class="arcade-ribbon" aria-label="${escape(tr('Arcade highlights', locale))}">
            <span><strong>5</strong> ${escape(tr('Playable Games', locale))}</span>
            <span><strong>4</strong> ${escape(tr('Quiz Variants', locale))}</span>
            <span><strong>Daily</strong> ${escape(tr('& Ranked Leaderboards', locale))}</span>
            <span><strong>100%</strong> ${escape(tr('Free in Browser', locale))}</span>
          </div>
        </header>

        <div class="games-arcade-grid">
          <article class="arcade-card arcade-card--violet arcade-card--trivia reveal-item" lang="en">
            <div class="arcade-card-backdrop" aria-hidden="true">
              <img src="/src/home-hero-cosmos.webp" alt="" width="1280" height="720" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-stage">
              <img class="arcade-logo" src="/src/trivia-wordmark.webp" alt="" width="768" height="426" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-body">
              <h3>WoWCosmos Trivia</h3>
              <p>Draw cards from six Warcraft decks and earn a seal for each one. Start as a Tavern Regular or take on the Loremaster tier.</p>
              <div class="arcade-actions">
                <a class="arcade-cta arcade-cta--violet" href="${triviaPath}" hreflang="en">Play trivia <span aria-hidden="true">→</span></a>
              </div>
            </div>
          </article>

          <!-- Game 1: Who's That Raid Boss?! -->
          <article class="arcade-card arcade-card--crimson reveal-item">
            <div class="arcade-card-backdrop" aria-hidden="true">
              <img src="/src/home-tour-illidan.webp" alt="" width="1280" height="720" loading="lazy" decoding="async">
              <div class="arcade-card-burst"></div>
            </div>
            <div class="arcade-card-top">
              <span class="arcade-badge arcade-badge--hot">${escape(tr('New · 4 Modes', locale))}</span>
              <span class="arcade-genre">${escape(tr('3D Silhouette Quiz', locale))}</span>
            </div>
            <div class="arcade-card-stage">
              <img class="arcade-logo arcade-logo--quiz" src="/src/quiz-logo-raid-boss.webp" alt="${escape(tr("Who's That Raid Boss?!", locale))}" width="460" height="300" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-body">
              <h3>${escape(tr("Who's That Raid Boss?!", locale))}</h3>
              <p>${escape(tr('Guess blackened 3D Warcraft boss silhouettes before the timer expires, shatter them into cel-shaded Borderlands reveals, and unlock lore, 3D models, and books.', locale))}</p>
              <div class="arcade-stats">
                <span>439 ${escape(tr('Raid Bosses', locale))}</span>
                <span>2,982 ${escape(tr('Battle Pets', locale))}</span>
                <span>${escape(tr('Easy to Insane', locale))}</span>
                <span>${escape(tr('Daily & Ranked', locale))}</span>
              </div>
              <div class="arcade-variants" aria-label="${escape(tr('More quiz variants', locale))}">
                <a class="arcade-variant-chip" href="${escape(`${locBossQuiz}?variant=world-boss`)}" title="${escape(tr("Who's That World Boss?!", locale))}">
                  <img src="/src/quiz-logo-world-boss.webp" alt="${escape(tr("Who's That World Boss?!", locale))}" width="180" height="108" loading="lazy" decoding="async">
                </a>
                <a class="arcade-variant-chip" href="${escape(`${locBossQuiz}?variant=hero`)}" title="${escape(tr("Who's That Hero?!", locale))}">
                  <img src="/src/quiz-logo-hero.webp" alt="${escape(tr("Who's That Hero?!", locale))}" width="180" height="103" loading="lazy" decoding="async">
                </a>
                <a class="arcade-variant-chip" href="${escape(`${locBossQuiz}?variant=battle-pet`)}" title="${escape(tr("Who's That Battle Pet?!", locale))}">
                  <img src="/src/quiz-logo-battle-pet.webp" alt="${escape(tr("Who's That Battle Pet?!", locale))}" width="180" height="149" loading="lazy" decoding="async">
                </a>
              </div>
              <div class="arcade-actions">
                <a class="arcade-cta arcade-cta--crimson" href="${escape(locBossQuiz)}">${escape(tr('Play Boss Quiz', locale))} <span aria-hidden="true">→</span></a>
                <a class="arcade-cta-ghost" href="${escape(`${locBossQuiz}?variant=battle-pet`)}">${escape(tr('Battle Pets Mode', locale))}</a>
              </div>
            </div>
          </article>

          <!-- Game 2: WoWGuesser -->
          <article class="arcade-card arcade-card--gold reveal-item">
            <div class="arcade-card-backdrop" aria-hidden="true">
              <img src="/src/home-feature-wowguesser.webp" alt="" width="1280" height="720" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-top">
              <span class="arcade-badge arcade-badge--gold">${escape(tr('Daily Challenge', locale))}</span>
              <span class="arcade-genre">${escape(tr('360° Geography Game', locale))}</span>
            </div>
            <div class="arcade-card-stage">
              <img class="arcade-logo arcade-logo--guesser" src="/src/wowguesser-logo.webp" alt="${escape(tr('WoWGuesser', locale))}" width="460" height="238" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-body">
              <h3>${escape(tr('WoWGuesser', locale))}</h3>
              <p>${escape(tr('Drop into real 360° Blizzard terrain panoramas across Azeroth and Outland. Pinpoint your exact coordinates on interactive continent maps and outscore Warcraft Lore Rivals.', locale))}</p>
              <div class="arcade-stats">
                <span>${escape(tr('360° Panoramas', locale))}</span>
                <span>${escape(tr('0.01-pt Precision', locale))}</span>
                <span>${escape(tr('Normal · Heroic · Mythic', locale))}</span>
                <span>${escape(tr('Friend Duels', locale))}</span>
              </div>
              <div class="arcade-actions">
                <a class="arcade-cta arcade-cta--gold" href="${escape(locPlay)}">${escape(tr('Play WoWGuesser', locale))} <span aria-hidden="true">→</span></a>
                <a class="arcade-cta-ghost" href="${escape(`${locAtlas}?sv=ek-stormwind-gates#retail/world`)}">${escape(tr('360° Street View', locale))}</a>
              </div>
            </div>
          </article>

          <!-- Game 3: Great Dark Beyond (3D Space Flight Simulator) -->
          <article class="arcade-card arcade-card--cyan reveal-item">
            <div class="arcade-card-backdrop" aria-hidden="true">
              <img src="/src/home-hero-cosmos.webp" alt="" width="1280" height="720" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-top">
              <span class="arcade-badge arcade-badge--cyan">${escape(tr('3D Space Sim', locale))}</span>
              <span class="arcade-genre">${escape(tr('Starship Flight Simulator', locale))}</span>
            </div>
            <div class="arcade-card-stage">
              <img class="arcade-logo arcade-logo--space" src="/src/space-sim-logo.webp" alt="${escape(tr('Great Dark Beyond', locale))}" width="460" height="214" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-body">
              <h3>${escape(tr('Great Dark Beyond', locale))}</h3>
              <p>${escape(tr('Take the helm of The Vindicaar, The Xenedar, Tempest Keep, or The Fel Hammer and warp between Azeroth, Argus, Outland, Draenor, and K’aresh in full 3D.', locale))}</p>
              <div class="arcade-stats">
                <span>${escape(tr('8 Playable Starships', locale))}</span>
                <span>${escape(tr('7 Cosmic Worlds', locale))}</span>
                <span>${escape(tr('Warp & Boost', locale))}</span>
                <span>${escape(tr('3D WebGL Cockpit', locale))}</span>
              </div>
              <div class="arcade-actions">
                <a class="arcade-cta arcade-cta--cyan" href="${escape(locSpace)}">${escape(tr('Launch Space Sim', locale))} <span aria-hidden="true">→</span></a>
                <a class="arcade-cta-ghost" href="${escape(`${locAtlas}#retail/worlds`)}">${escape(tr('Explore Cosmic Map', locale))}</a>
              </div>
            </div>
          </article>

          <!-- Game 4: Draenei Ship Hunt -->
          <article class="arcade-card arcade-card--violet reveal-item">
            <div class="arcade-card-backdrop" aria-hidden="true">
              <img src="/src/home-feature-starships.webp" alt="" width="1280" height="720" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-top">
              <span class="arcade-badge arcade-badge--violet">${escape(tr('Atlas Minigame', locale))}</span>
              <span class="arcade-genre">${escape(tr('Celestial Scavenger Hunt', locale))}</span>
            </div>
            <div class="arcade-card-stage">
              <img class="arcade-logo arcade-logo--hunt" src="/src/ship-hunt-logo.webp" alt="${escape(tr('Draenei Ship Hunt', locale))}" width="460" height="363" loading="lazy" decoding="async">
            </div>
            <div class="arcade-card-body">
              <h3>${escape(tr('Draenei Ship Hunt', locale))}</h3>
              <p>${escape(formatTemplate('home.arcadeHuntLead', 'Decode cryptic lore riddles to track down {ships} hidden starships and {fallen} fallen vessel monuments drifting across Outland, Argus, and Azeroth.', { ships: sightings.length, fallen: fallenVessels.length }, locale))}</p>
              <div class="arcade-stats">
                <span>${sightings.length} ${escape(tr('Celestial Sightings', locale))}</span>
                <span>${achievements.length} ${escape(tr('Achievements', locale))}</span>
                <span>${totalAchievementPoints} ${escape(tr('Points', locale))}</span>
                <span>${escape(tr('Collection Book', locale))}</span>
              </div>
              <div class="arcade-actions">
                <a class="arcade-cta arcade-cta--violet" href="${escape(locShipHunt)}">${escape(tr('Start the Hunt', locale))} <span aria-hidden="true">→</span></a>
                <a class="arcade-cta-ghost" href="${escape(localizePath('/burning-crusade/outland/', locale))}">${escape(tr('Begin in Outland', locale))}</a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ── SIGNATURE ATLAS EXPERIENCES ──────────────────────────────── -->
    <section class="home-section home-section--tinted" aria-labelledby="experiences-heading">
      <div class="home-section-inner">
        <header class="section-header reveal-item">
          <p class="section-kicker">${escape(tr('Built Inside the Atlas', locale))}</p>
          <h2 id="experiences-heading">${escape(tr('More Than a Map. A Living Observatory.', locale))}</h2>
          <p>${escape(tr('Explore multi-floor raids and dungeons with an interactive 3D boss viewer, hunt hidden starships across distant worlds, and unlock achievements across every era.', locale))}</p>
        </header>

        <div class="spotlight-stack">
          <!-- Feature 1: WoWGuesser & 360° Azeroth Street View (Visual Left, Copy Right) -->
          <article class="spotlight-row reveal-item">
            <div class="spotlight-visual">
              <div class="visual-frame">
                <div class="visual-frame-art">
                  <img src="/src/home-feature-wowguesser.webp" alt="${escape(tr('Stormwind City gates framed through a celestial brass astrolabe with glowing Warcraft cartography pins', locale))}" width="1280" height="720" loading="lazy" decoding="async">
                </div>
                <div class="achievement-hud">
                  <div class="achievement-toast-card">
                    <div class="achievement-shield" aria-hidden="true">360°</div>
                    <div class="achievement-toast-copy">
                      <small>${escape(tr('WoWGuesser & Street View', locale))}</small>
                      <strong>${escape(tr('Daily Azeroth Challenge · 5 Rounds', locale))}</strong>
                      <span>${escape(tr('Normal, Heroic & Mythic modes · 0.01-pt yard precision · Lore Rivals', locale))}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="spotlight-copy">
              <p class="spotlight-tag">${escape(tr('360° Geography Game & Street View', locale))}</p>
              <h3>${escape(tr('Play WoWGuesser & Drop Into 360° Azeroth Street View', locale))}</h3>
              <p>${escape(tr('Step inside full 360° Warcraft panoramas built from real Blizzard terrain across Eastern Kingdoms, Kalimdor, Northrend, Outland, Pandaria, and beyond. Pinpoint exact locations on interactive zoomable continent charts, duel Brann, Chromie, Khadgar, and Harrison Jones, or drag the Wayfarer Pegman anywhere on the Interactive Atlas to explore at ground level.', locale))}</p>
              <ul class="spotlight-highlights">
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Daily global 5-round challenges, Endless Continent Streaks, and instant shareable friend-challenge links.', locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Zoomable continent maps with Normal labels, Heroic terrain-only, and Mythic bare-outline difficulty tiers.', locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Drag-and-drop Street View Pegman and 3D elevation relief directly inside the Interactive Atlas.', locale))}</span></li>
              </ul>
              <div class="spotlight-actions">
                <a class="btn-primary" href="${escape(locPlay)}">${escape(tr('Play WoWGuesser', locale))} <span aria-hidden="true">→</span></a>
                <a class="btn-secondary" href="${escape(locBossQuiz)}">${escape(tr("Who's That Raid Boss?!", locale))}</a>
                <a class="btn-secondary" href="${escape(`${locAtlas}?sv=ek-stormwind-gates#retail/world`)}">${escape(tr('Try 360° Street View', locale))}</a>
              </div>
            </div>
          </article>

          <!-- Feature 2: Dungeons, Raids & 3D Boss Viewer (Copy Left, Visual Right) -->
          <article class="spotlight-row spotlight-row--reverse reveal-item">
            <div class="spotlight-visual">
              <div class="visual-frame">
                <div class="visual-frame-art">
                  <img src="/src/audio-tours/art/raid-icecrown-frozen-throne.webp" alt="${escape(tr('Icecrown Citadel rising above the frozen wastes of Northrend', locale))}" width="1200" height="675" loading="lazy" decoding="async">
                </div>
                <div class="achievement-hud">
                  <div class="achievement-toast-card">
                    <div class="achievement-shield" aria-hidden="true">${instanceCount}</div>
                    <div class="achievement-toast-copy">
                      <small>${escape(tr('Dungeons, Raids & 3D Bosses', locale))}</small>
                      <strong>${escape(formatTemplate('home.instancesBadge', '{raids} Raids · {dungeons} Dungeons', { raids: raidCount, dungeons: dungeonCount }, locale))}</strong>
                      <span>${escape(formatTemplate('home.modelsBadge', '{models} interactive 3D boss, hero & starship models in-browser', { models: total3DModelCount }, locale))}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="spotlight-copy">
              <p class="spotlight-tag spotlight-tag--gold">${escape(tr('Dungeons, Raids & 3D Viewer', locale))}</p>
              <h3>${escape(formatTemplate('home.instancesHeading', '{instances} Dungeons & Raids With {models} 3D Models', { instances: instanceCount, models: total3DModelCount }, locale))}</h3>
              <p>${escape(formatTemplate('home.instancesLead', 'Step inside multi-floor maps for {raids} raids and {dungeons} dungeons from Classic to Midnight. Inspect {bosses} animated 3D boss models and iconic heroes right inside the atlas, complete with boss dossiers, portraits, and narrated Raid Lore Tours.', { raids: raidCount, dungeons: dungeonCount, bosses: boss3DCount }, locale))}</p>
              <ul class="spotlight-highlights">
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Multi-floor interior raid and dungeon charts linked directly from Azeroth, Outland, and cosmic realms.', locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Interactive 3D boss viewer with skeletal animations, lighting presets, particle emitters, and PNG snapshots.', locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(formatTemplate('home.raidToursHighlight', '{count} boss-by-boss Raid Lore Audio Tours with official boss portraits and synced transcripts.', { count: raidTourCount }, locale))}</span></li>
              </ul>
              <div class="spotlight-actions">
                <a class="btn-primary" href="${escape(locModels)}">${escape(tr('Open 3D Model Viewer', locale))} <span aria-hidden="true">→</span></a>
                <a class="btn-secondary" href="${escape(locAtlas)}">${escape(tr('Explore Raids in the Atlas', locale))}</a>
                <a class="btn-secondary" href="${escape(`${locTours}?category=raid-chronicle`)}">${escape(tr('Raid Lore Tours', locale))}</a>
              </div>
            </div>
          </article>

          <!-- Feature 3: Hidden Starships & Achievements (Visual Left, Copy Right) -->
          <article class="spotlight-row reveal-item">
            <div class="spotlight-visual">
              <div class="visual-frame">
                <div class="visual-frame-art">
                  <img src="/src/home-feature-starships.webp" alt="${escape(tr('A crystalline Draenei dimensional starship gliding through a violet nebula', locale))}" width="1280" height="720" loading="lazy" decoding="async">
                </div>
                <div class="achievement-hud">
                  <div class="achievement-toast-card">
                    <div class="achievement-shield" aria-hidden="true">${totalAchievementPoints}</div>
                    <div class="achievement-toast-copy">
                      <small>${escape(tr('Achievement System', locale))}</small>
                      <strong>${escape(tr('Explorer of the Great Dark Beyond', locale))}</strong>
                      <span>${achievements.length} ${escape(tr('achievements across exploration, raids, lore sets, audio tours & starships', locale))}</span>
                    </div>
                  </div>
                  <div class="ship-pips">
                    <span>${escape(formatTemplate('home.starshipsCount', 'Hidden Starships Minigame · {count} Celestial Sightings', { count: sightings.length }, locale))}</span>
                    <span class="ship-pip-dots" aria-hidden="true">
                      ${sightings.map((_, index) => `<i${index < shipPipLitCount ? ' class="lit"' : ''}></i>`).join('')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div class="spotlight-copy">
              <p class="spotlight-tag">${escape(tr('Hidden Minigame & Achievements', locale))}</p>
              <h3>${escape(formatTemplate('home.starshipsHeading', 'Hunt {ships} Celestial Sightings & Earn {achievements} Achievements', { ships: sightings.length, achievements: achievements.length }, locale))}</h3>
              <p>${escape(formatTemplate('home.starshipsLead', 'Scattered secretly across Outland, Argus, Azeroth, and the Great Dark Beyond lie {ships} starships and celestial sightings, from Draenei vessels and Tempest Keep to The Fel Hammer and Uluu, plus {fallen} fallen vessel monuments. Follow cryptic lore clues to spot every vessel in the sky and rack up {points} Achievement Points as you chart zones, raids, lore dossiers, and audio tours.', { ships: sightings.length, fallen: fallenVessels.length, points: totalAchievementPoints }, locale))}</p>
              <ul class="spotlight-highlights">
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Dynamic ship hiding spots with indirect lore riddles and a persistent Collection Book.', locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(formatTemplate('home.achievementsPoints', '{count} Warcraft-style achievements worth {points} points, saved locally in your browser.', { count: achievements.length, points: totalAchievementPoints }, locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Unlock regional explorer meta-achievements, raid milestones, lore reader sets, and secret sightings.', locale))}</span></li>
              </ul>
              <div class="spotlight-actions">
                <a class="btn-primary" href="${escape(locShipHunt)}">${escape(tr('Start the Hunt', locale))} <span aria-hidden="true">→</span></a>
                <a class="btn-secondary" href="${escape(localizePath('/burning-crusade/outland/', locale))}">${escape(tr('Begin in Outland', locale))}</a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ── THE WARCRAFT UNIVERSE HUB: LIBRARY, VIDEOS, COMMUNITY, MERCH ─ -->
    <section class="home-section" aria-labelledby="hub-heading">
      <div class="home-section-inner">
        <header class="section-header reveal-item">
          <p class="section-kicker">${escape(tr('Explore Beyond the Map', locale))}</p>
          <h2 id="hub-heading">${escape(tr('The Complete Warcraft Companion', locale))}</h2>
          <p>${escape(tr('Every corner of WoWCosmos connects back to the atlas, from physical chronicles and curated lore videos to the community creators and collectibles that keep Azeroth alive.', locale))}</p>
        </header>

        <div class="spotlight-stack">
          <!-- Hub 1: Warcraft Lore Library (Visual Left, Copy Right) -->
          <article class="spotlight-row reveal-item">
            <div class="spotlight-visual">
              <div class="library-stage">
                ${featuredBooks.map(book => `
                <a class="library-stage-book" href="${escape(localizePath(bookPath(book.id), locale))}" aria-label="${escape(tr(book.title, locale))}">
                  <img src="${escape(bookCoverSrc(book, optimizedCovers))}" alt="${escape(tr(book.title, locale))}" width="256" height="384" loading="lazy" decoding="async" referrerpolicy="no-referrer">
                </a>`).join('')}
              </div>
            </div>

            <div class="spotlight-copy">
              <p class="spotlight-tag spotlight-tag--gold">${escape(tr('Warcraft Lore Library', locale))}</p>
              <h3>${escape(formatTemplate('home.libraryHeading', '{count} Physical Books Mapped to Azeroth', { count: libraryBooks.length }, locale))}</h3>
              <p>${escape(tr('Browse novels, World of Warcraft Chronicle volumes, art books, manga, and RPG sourcebooks by author, era, or category, then jump straight from any chapter to the exact zones and worlds where the story unfolds.', locale))}</p>
              <ul class="spotlight-highlights">
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Direct atlas links connecting every book to its continents, cities, and realms.', locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Reading order guidance, publication editions, and ISBN references.', locale))}</span></li>
              </ul>
              <div class="spotlight-actions">
                <a class="btn-primary" href="${escape(locLibrary)}">${escape(tr('Browse the Library', locale))} <span aria-hidden="true">→</span></a>
              </div>
            </div>
          </article>

          <!-- Hub 2: Warcraft Lore Videos (Copy Left, Visual Right) -->
          <article class="spotlight-row spotlight-row--reverse reveal-item">
            <div class="spotlight-visual">
              <div class="videos-stage">
                ${featuredVideos.map(video => {
                  const creator = creatorById.get(video.creator);
                  return `
                <a class="video-tile" href="${escape(`${locVideos}#video-${video.id}`)}">
                  <div class="video-tile-thumb">
                    <img src="${escape(youtubeThumbUrl(video.id))}" alt="" width="480" height="270" loading="lazy" decoding="async">
                    <div class="video-tile-play" aria-hidden="true">${brandIcon('play', { size: 18 })}</div>
                  </div>
                  <div class="video-tile-meta">
                    <small>${escape(creator ? tr(creator.name, locale) : video.creator)}</small>
                    <strong>${escape(video.title)}</strong>
                  </div>
                </a>`;
                }).join('')}
              </div>
            </div>

            <div class="spotlight-copy">
              <p class="spotlight-tag">${escape(tr('Warcraft Lore Videos', locale))}</p>
              <h3>${escape(formatTemplate('home.videosHeading', '{count} Curated Lore Videos & Animated Shorts', { count: loreVideos.length }, locale))}</h3>
              <p>${escape(tr('Watch hand-picked deep dives, novel recaps, and official Blizzard animated shorts from Nobbel87, PlatinumWoW, The Karazhan Library, Flying Buttress, Doronsmovies, and Hirumaredx, cross-linked to the books and maps they explore.', locale))}</p>
              <ul class="spotlight-highlights">
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Filter by creator, topic, or story collection with fast privacy-friendly embeds.', locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(tr('Includes the Warcraft lore podcast spotlight and direct links to matching Library volumes.', locale))}</span></li>
              </ul>
              <div class="spotlight-actions">
                <a class="btn-secondary" href="${escape(locArchives)}">${escape(tr('Azeroth Archives', locale))} <span aria-hidden="true">→</span></a>
                <a class="btn-primary" href="${escape(locVideos)}">${escape(tr('Watch Lore Videos', locale))} <span aria-hidden="true">→</span></a>
              </div>
            </div>
          </article>

          <!-- Hub 3: Warcraft Community Hub (Visual Left, Copy Right) -->
          <article class="spotlight-row reveal-item">
            <div class="spotlight-visual">
              <div class="community-stage">
                <div class="creator-mosaic">
                  ${featuredCreators.map(creator => `
                  <div class="creator-chip">
                    <img src="${escape(creator.avatar)}" alt="" width="54" height="54" loading="lazy" decoding="async">
                    <span>${escape(creator.name)}</span>
                  </div>`).join('')}
                </div>
                <div class="community-pillars">
                  <div class="community-pillar">
                    <strong>${communityCreators.length}</strong>
                    <span>${escape(tr('Top Creators', locale))}</span>
                  </div>
                  <div class="community-pillar">
                    <strong>${communitySites.length}</strong>
                    <span>${escape(tr('Fan Websites', locale))}</span>
                  </div>
                  <div class="community-pillar">
                    <strong>${interactiveMaps.length}</strong>
                    <span>${escape(tr('Azeroth Maps', locale))}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="spotlight-copy">
              <p class="spotlight-tag spotlight-tag--gold">${escape(tr('Warcraft Community Hub', locale))}</p>
              <h3>${escape(tr('Creators, Fan Websites & Interactive Maps', locale))}</h3>
              <p>${escape(tr('Discover the voices and projects that power the World of Warcraft fandom, from ranked lore historians, raiders, and streamers to essential wikis, guides, databases, and sister interactive map projects.', locale))}</p>
              <ul class="spotlight-highlights">
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(formatTemplate('home.communityCreators', '{count} ranked Warcraft influencers and loretellers across YouTube and Twitch.', { count: communityCreators.length }, locale))}</span></li>
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(formatTemplate('home.communitySitesMaps', '{sites} essential fan websites and {maps} interactive Azeroth cartography projects.', { sites: communitySites.length, maps: interactiveMaps.length }, locale))}</span></li>
              </ul>
              <div class="spotlight-actions">
                <a class="btn-primary" href="${escape(locCommunity)}">${escape(tr('Explore Community Hub', locale))} <span aria-hidden="true">→</span></a>
              </div>
            </div>
          </article>

          <!-- Hub 4: Warcraft Merchandise (Copy Left, Visual Right) -->
          <article class="spotlight-row spotlight-row--reverse reveal-item">
            <div class="spotlight-visual">
              <div class="merch-stage">
                ${featuredMerch.map(item => `
                <a class="merch-tile" href="${escape(`${locMerch}#${item.id}`)}">
                  <div class="merch-tile-media">
                    <img src="${escape(item.image)}" alt="" width="400" height="300" loading="lazy" decoding="async" referrerpolicy="no-referrer">
                    ${item.priceUsd ? `<span class="merch-tile-price">\$${Math.round(item.priceUsd)}</span>` : ''}
                  </div>
                  <div class="merch-tile-meta">
                    <small>${escape(item.brand)}</small>
                    <strong>${escape(tr(item.title, locale))}</strong>
                  </div>
                </a>`).join('')}
              </div>
            </div>

            <div class="spotlight-copy">
              <p class="spotlight-tag">${escape(tr('Official Merchandise', locale))}</p>
              <h3>${escape(tr('Statues, Replicas, Tabletop Games & Gear', locale))}</h3>
              <p>${escape(tr('Explore a hand-curated shelf of official World of Warcraft collector statues, foam weapons, apparel, board games, plushies, and SteelSeries gaming gear, with region-aware links for the Blizzard Gear Store (US & EU) and Amazon.', locale))}</p>
              <ul class="spotlight-highlights">
                <li><span class="bullet" aria-hidden="true"></span><span>${escape(formatTemplate('home.merchCount', '{count} curated collectibles across {categories} categories with instant filtering.', { count: merchandise.length, categories: merchCategoryCount }, locale))}</span></li>
              </ul>
              <div class="spotlight-actions">
                <a class="btn-primary" href="${escape(locMerch)}">${escape(tr('Browse Merchandise', locale))} <span aria-hidden="true">→</span></a>
              </div>
              <p class="spotlight-disclosure">${escape(tr('As an Amazon Associate we earn from qualifying purchases.', locale))}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ── CLOSING CTA ──────────────────────────────────────────────── -->
    <section class="home-closing" aria-labelledby="closing-heading">
      <div class="home-closing-box reveal-item">
        <p class="section-kicker">${escape(tr('Ready to Chart the Cosmos?', locale))}</p>
        <h2 id="closing-heading">${escape(tr('Step Into the WoWCosmos Observatory', locale))}</h2>
        <p>${escape(formatTemplate('home.closingLead', 'Open the full Great Dark Beyond map in Retail Midnight, travel back to Classic Azeroth, or explore World of Warcraft: Forever. Free, fast, and available in {languages} languages.', { languages: localeCount }, locale))}</p>
        <div class="home-closing-actions">
          <a class="btn-primary" href="${escape(locAtlas)}">${escape(tr('Open Interactive Atlas', locale))} <span aria-hidden="true">→</span></a>
          <a class="btn-secondary" href="${escape(locForever)}">${escape(tr('Forever Atlas', locale))}</a>
          <a class="btn-secondary" href="${escape(locClassic)}">${escape(tr('Classic Atlas', locale))}</a>
        </div>
      </div>
    </section>
  </main>

  ${renderSiteFooter({
    locale,
    affiliateDisclosure: true,
    controls: `<button type="button" class="motion-toggle" data-motion-toggle
      aria-pressed="false"
      data-pause-label="${escape(tr('Pause motion', locale))}"
      data-resume-label="${escape(tr('Resume motion', locale))}">
      <span aria-hidden="true">✦</span>
      <span data-motion-label>${escape(tr('Pause motion', locale))}</span>
    </button>`,
  })}
</body>
</html>\n`;
}
