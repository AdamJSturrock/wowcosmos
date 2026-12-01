import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, tr } from '../src/i18n.js';
import {
  atlasRootPath, communityPath, storeLibraryPath, toursPath,
} from '../src/library-paths.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';

export function renderNotFoundPage(origin, locale = DEFAULT_LOCALE) {
  const title = formatTemplate(
    'site.title.notFound',
    '404 · Lost in the Twisting Nether · WoWCosmos',
    undefined,
    locale,
  );
  const description = 'This coordinate fell off the edge of the World of Warcraft atlas. Cast Hearthstone or open a portal back to charted Azeroth.';
  const homeHref = localizePath('/', locale);
  const atlasHref = localizePath(atlasRootPath, locale);
  const toursHref = localizePath(toursPath, locale);
  const libraryHref = localizePath(storeLibraryPath, locale);
  const communityHref = localizePath(communityPath, locale);

  const head = `
  <meta name="robots" content="noindex">
  <meta name="description" content="${escape(description)}">
  <title>${escape(title)}</title>
  <link rel="stylesheet" href="/src/not-found.css">
  <script type="module" src="/src/not-found.js"></script>`;

  const body = `
    <section class="nf-hero">
      <div class="nf-hero-inner">
        <div class="nf-copy">
          <p class="nf-kicker">Error 404 · Uncharted Coordinate</p>
          <h1>Lost in the Twisting Nether</h1>
          <p class="nf-lead">Our goblin cartographer swears this island was right here a patch ago. Either the Cataclysm moved it, a mage misfired a portal to Ancient Dalaran, or a Murloc ate the map.</p>
          <p class="nf-coord" id="nf-coord" hidden>Last charted coordinate: <code id="nf-path"></code></p>

          <div class="nf-actions">
            <button type="button" class="library-button nf-hearth-btn" id="nf-hearth-btn" data-home-href="${escape(homeHref)}">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 5 7l-1 9 8 6 8-6-1-9-7-5Z"/><path d="M9.5 11.5c0-1.6 1.1-2.8 2.5-2.8s2.5 1.2 2.5 2.8c0 2.1-2.5 3.7-2.5 3.7s-2.5-1.6-2.5-3.7Z"/></svg>
              Cast Hearthstone
            </button>
            <a class="nf-secondary-btn" href="${escape(atlasHref)}">${escape(tr('Explore the Atlas', locale))}</a>
            <button type="button" class="nf-ghost-btn" id="nf-roll-btn">/roll 100 for excuse</button>
          </div>

          <div class="nf-cast" id="nf-cast" hidden>
            <div class="nf-cast-header">
              <label for="nf-cast-bar">Casting Hearthstone · Bound to WoWCosmos</label>
              <span id="nf-cast-time">2.2s</span>
            </div>
            <progress class="nf-cast-bar" id="nf-cast-bar" max="100" value="0"></progress>
          </div>

          <div class="nf-log" role="status" aria-live="polite">
            <span class="nf-log-meta" id="nf-log-meta">Cartographer’s Field Note</span>
            <p class="nf-log-quote" id="nf-log-quote">“You took a mage’s portal to Ancient Dalaran Crater. Classic.”</p>
          </div>

          <div class="nf-achievement" id="nf-achievement" role="status" aria-live="polite" hidden>
            <img src="/src/ach-icon-compass.webp" alt="" width="44" height="44" loading="lazy" fetchpriority="low">
            <div>
              <span class="nf-achievement-eyebrow">Achievement Earned · 10 pts</span>
              <strong class="nf-achievement-title">Off the Edge of the Map</strong>
              <span class="nf-achievement-desc">Consulted a deeply unqualified Goblin cartographer in the Twisting Nether.</span>
            </div>
          </div>
        </div>

        <figure class="nf-art-wrap">
          <button type="button" class="nf-art-trigger" id="nf-art-trigger" aria-label="Poke the lost Goblin cartographer and Murloc for another Warcraft excuse">
            <img src="/src/not-found-nether.webp" alt="A bewildered Goblin cartographer floating in the starry Twisting Nether holding an upside-down smoking map, while a mischievous Murloc in a tiny captain's hat floats beside a crooked wooden 404 signpost." width="1200" height="896" fetchpriority="high">
          </button>
          <figcaption>Tip: click the cartographer (or roll above) to interrogate the expedition crew.</figcaption>
        </figure>
      </div>
    </section>

    <section class="nf-portals">
      <h2>Emergency Escape Portals</h2>
      <ul class="nf-portal-grid" role="list">
        <li>
          <a class="nf-portal-card" href="${escape(atlasHref)}">
            <strong>${escape(tr('Atlas', locale))}</strong>
            <span>Return to the interactive Great Dark Beyond, Azeroth, Outland, and Shadowlands maps.</span>
          </a>
        </li>
        <li>
          <a class="nf-portal-card" href="${escape(toursHref)}">
            <strong>${escape(tr('Audio Tours', locale))}</strong>
            <span>Let a narrated lorewalker guide you across Azeroth’s eras without getting lost.</span>
          </a>
        </li>
        <li>
          <a class="nf-portal-card" href="${escape(libraryHref)}">
            <strong>${escape(tr('Library', locale))}</strong>
            <span>Browse Warcraft novels, Chronicles, and illustrated lore companions.</span>
          </a>
        </li>
        <li>
          <a class="nf-portal-card" href="${escape(communityHref)}">
            <strong>${escape(tr('Community', locale))}</strong>
            <span>Visit WoW creators, wikis, secret-finding groups, and community maps.</span>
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
