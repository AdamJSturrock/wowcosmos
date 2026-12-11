import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import {
  atlasRootPath, communityPath, libraryPath, toursPath,
} from '../src/library-paths.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';

export function renderNotFoundPage(origin, locale = DEFAULT_LOCALE) {
  const title = formatTemplate(
    'site.title.notFound',
    '404 · Lost in the Twisting Nether · WoWCosmos',
    undefined,
    locale,
  );
  const description = formatTemplate(
    'notFound.description',
    'This coordinate fell off the edge of the World of Warcraft atlas. Cast Hearthstone or open a portal back to charted Azeroth.',
    undefined,
    locale,
  );
  const keywords = formatTemplate(
    'notFound.keywords',
    'WoWCosmos, World of Warcraft atlas, 404, Azeroth map, Twisting Nether',
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'site.imageAlt.home',
    'The WoWCosmos crest above the full Retail Great Dark Beyond galaxy map',
    undefined,
    locale,
  );
  const homeHref = localizePath('/', locale);
  const homeUrl = new URL(homeHref, origin).href;
  const image = new URL('/social/home.png', origin).href;
  const atlasHref = localizePath(atlasRootPath, locale);
  const toursHref = localizePath(toursPath, locale);
  const libraryHref = localizePath(libraryPath, locale);
  const communityHref = localizePath(communityPath, locale);

  const head = `
  <meta name="robots" content="noindex">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(homeUrl)}">
  <meta property="og:image" content="${escape(image)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escape(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(image)}">
  <meta name="twitter:image:alt" content="${escape(imageAlt)}">
  <link rel="stylesheet" href="/src/not-found.css">
  <script type="module" src="/src/not-found.js"></script>`;

  const body = `
    <section class="nf-hero">
      <div class="nf-hero-inner">
        <div class="nf-copy">
          <p class="nf-kicker">${escape(tr('Error 404 · Uncharted Coordinate', locale))}</p>
          <h1>${escape(tr('Lost in the Twisting Nether', locale))}</h1>
          <p class="nf-lead">${escape(tr('Our goblin cartographer swears this island was right here a patch ago. Either the Cataclysm moved it, a mage misfired a portal to Ancient Dalaran, or a Murloc ate the map.', locale))}</p>
          <p class="nf-coord" id="nf-coord" hidden>${escape(tr('Last charted coordinate:', locale))} <code id="nf-path"></code></p>

          <div class="nf-actions">
            <a class="library-button nf-hearth-btn" id="nf-hearth-btn" href="${escape(homeHref)}" data-home-href="${escape(homeHref)}">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 5 7l-1 9 8 6 8-6-1-9-7-5Z"/><path d="M9.5 11.5c0-1.6 1.1-2.8 2.5-2.8s2.5 1.2 2.5 2.8c0 2.1-2.5 3.7-2.5 3.7s-2.5-1.6-2.5-3.7Z"/></svg>
              <span id="nf-hearth-label">${escape(tr('Cast Hearthstone', locale))}</span>
            </a>
            <a class="nf-secondary-btn" href="${escape(atlasHref)}">${escape(tr('Explore the Atlas', locale))}</a>
            <button type="button" class="nf-ghost-btn" id="nf-roll-btn">${escape(tr('/roll 100 for excuse', locale))}</button>
          </div>

          <div class="nf-cast" id="nf-cast" hidden>
            <div class="nf-cast-header">
              <label for="nf-cast-bar">${escape(tr('Casting Hearthstone · Bound to WoWCosmos', locale))}</label>
              <span id="nf-cast-time">2.2s</span>
            </div>
            <progress class="nf-cast-bar" id="nf-cast-bar" max="100" value="0"></progress>
          </div>

          <div class="nf-log" role="status" aria-live="polite">
            <span class="nf-log-meta" id="nf-log-meta">${escape(tr('Cartographer’s Field Note', locale))}</span>
            <p class="nf-log-quote" id="nf-log-quote">${escape(tr('“You took a mage’s portal to Ancient Dalaran Crater. Classic.”', locale))}</p>
          </div>

          <div class="nf-achievement" id="nf-achievement" role="status" aria-live="polite" hidden>
            <img src="/src/ach-icon-compass.webp" alt="" width="44" height="44" loading="lazy" fetchpriority="low">
            <div>
              <span class="nf-achievement-eyebrow">${escape(tr('Achievement Earned · 10 pts', locale))}</span>
              <strong class="nf-achievement-title">${escape(tr('Off the Edge of the Map', locale))}</strong>
              <span class="nf-achievement-desc">${escape(tr('Consulted a deeply unqualified Goblin cartographer in the Twisting Nether.', locale))}</span>
            </div>
          </div>
        </div>

        <figure class="nf-art-wrap">
          <button type="button" class="nf-art-trigger" id="nf-art-trigger" aria-label="${escape(tr('Poke the lost Goblin cartographer and Murloc for another Warcraft excuse', locale))}">
            <img src="/src/not-found-nether.webp" alt="${escape(tr("A bewildered Goblin cartographer floating in the starry Twisting Nether holding an upside-down smoking map, while a mischievous Murloc in a tiny captain's hat floats beside a crooked wooden 404 signpost.", locale))}" width="1200" height="896" fetchpriority="high">
          </button>
          <figcaption>${escape(tr('Tip: click the cartographer (or roll above) to interrogate the expedition crew.', locale))}</figcaption>
        </figure>
      </div>
    </section>

    <section class="nf-portals">
      <h2>${escape(tr('Emergency Escape Portals', locale))}</h2>
      <ul class="nf-portal-grid" role="list">
        <li>
          <a class="nf-portal-card" href="${escape(atlasHref)}">
            <strong>${escape(tr('Atlas', locale))}</strong>
            <span>${escape(tr('Return to the interactive Great Dark Beyond, Azeroth, Outland, and Shadowlands maps.', locale))}</span>
          </a>
        </li>
        <li>
          <a class="nf-portal-card" href="${escape(toursHref)}">
            <strong>${escape(tr('Audio Tours', locale))}</strong>
            <span>${escape(tr('Let a narrated lorewalker guide you across Azeroth’s eras without getting lost.', locale))}</span>
          </a>
        </li>
        <li>
          <a class="nf-portal-card" href="${escape(libraryHref)}">
            <strong>${escape(tr('Library', locale))}</strong>
            <span>${escape(tr('Browse Warcraft novels, Chronicles, and illustrated lore companions.', locale))}</span>
          </a>
        </li>
        <li>
          <a class="nf-portal-card" href="${escape(communityHref)}">
            <strong>${escape(tr('Community', locale))}</strong>
            <span>${escape(tr('Visit WoW creators, wikis, secret-finding groups, and community maps.', locale))}</span>
          </a>
        </li>
      </ul>
    </section>`;

  return renderCataloguePage({
    page: '404',
    basePath: '/',
    locale,
    head,
    body,
  });
}
