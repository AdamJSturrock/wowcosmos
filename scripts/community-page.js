import { escape } from '../src/cartography.js';
import {
  communityCreators, communitySites, creatorRoleById, creatorRoles,
  interactiveMaps, siteCategories, siteCategoryById,
} from '../src/community-data.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml } from '../src/i18n.js';
import { communityPath, videosPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

const icons = {
  youtube: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>',
  twitch: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4.3 2 2 5.9v14.2h5.2V22h2.9l2.9-2.9h4.4L22 14.5V2H4.3Zm15.6 11.4-2.9 2.9h-4.7l-2.5 2.5v-2.5H5.8V4h14.1v9.4Zm-4.7-6.3h2.1v5.2h-2.1V7.1Zm-5.2 0h2.1v5.2H10V7.1Z"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z"/></svg>',
  globe: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  play: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5.5 4.2 16 10 5.5 15.8V4.2Z"/></svg>',
  external: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h7v7M13 3 6.5 9.5"/></svg>',
};

function socialLinksMarkup(creator) {
  const items = [];
  if (creator.links.youtube) {
    items.push(`<a class="social-pill social-pill--youtube" href="${escape(creator.links.youtube)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(creator.name)} on YouTube">${icons.youtube}<span>YouTube</span></a>`);
  }
  if (creator.links.twitch) {
    items.push(`<a class="social-pill social-pill--twitch" href="${escape(creator.links.twitch)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(creator.name)} on Twitch">${icons.twitch}<span>Twitch</span></a>`);
  }
  if (creator.links.x) {
    items.push(`<a class="social-pill social-pill--x" href="${escape(creator.links.x)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(creator.name)} on X">${icons.x}<span>X</span></a>`);
  }
  if (creator.links.website) {
    items.push(`<a class="social-pill social-pill--web" href="${escape(creator.links.website)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(creator.name)} website">${icons.globe}<span>Site</span></a>`);
  }
  if (creator.links.videos) {
    items.push(`<a class="social-pill social-pill--cosmos" href="${escape(creator.links.videos)}" aria-label="Watch ${escape(creator.name)} videos on WoWCosmos">${icons.play}<span>Lore Videos</span></a>`);
  }
  return items.join('');
}

function creatorCard(creator, index) {
  const roleLabels = creator.roles.map(id => creatorRoleById.get(id)?.label || id);
  const searchTokens = [
    creator.name, creator.handle, creator.focus, creator.bio, creator.knownFor,
    ...roleLabels, ...creator.roles,
  ].join(' ').toLowerCase();
  const isEager = index < 4;
  const imgAttrs = isEager
    ? 'fetchpriority="high" decoding="async"'
    : 'loading="lazy" decoding="async"';

  return `<li class="community-card-item"
    data-creator-card
    data-id="${escape(creator.id)}"
    data-name="${escape(creator.name.toLowerCase())}"
    data-primary-role="${escape(creator.primaryRole)}"
    data-roles="${escape(JSON.stringify(creator.roles))}"
    data-score="${creator.wowcosmosScore}"
    data-popularity="${creator.popularityRank}"
    data-search="${escape(searchTokens)}">
    <article class="creator-card" data-primary-role="${escape(creator.primaryRole)}">
      <header class="creator-card-header">
        <img class="creator-avatar" src="${escape(creator.avatar)}" alt="${escape(creator.name)} profile photo" width="200" height="200" ${imgAttrs}>
        <div class="creator-identity">
          <div class="creator-rank-row">
            <span class="creator-rank" data-rank-badge>#${index + 1}</span>
            <span class="creator-score" title="WoWCosmos Community Score (out of 100)">
              <span class="creator-score-label">Score</span>
              <strong>${creator.wowcosmosScore}</strong>
            </span>
          </div>
          <h3>${escape(creator.name)}</h3>
          <p class="creator-meta">${escape(creator.handle)} · ${escape(creator.focus)}</p>
        </div>
      </header>
      <div class="creator-card-body">
        <ul class="role-badges" aria-label="Creator roles">
          ${creator.roles.map(roleId => {
            const role = creatorRoleById.get(roleId);
            return `<li class="role-badge role-badge--${escape(roleId)}">${escape(role?.label || roleId)}</li>`;
          }).join('')}
        </ul>
        <p class="creator-bio">${escape(creator.bio)}</p>
        <dl class="creator-facts">
          <div>
            <dt>Known for</dt>
            <dd>${escape(creator.knownFor)}</dd>
          </div>
          <div>
            <dt>Reach</dt>
            <dd>${escape(creator.reachLabel)} · Popularity #${creator.popularityRank}</dd>
          </div>
        </dl>
      </div>
      <footer class="creator-card-footer">
        ${socialLinksMarkup(creator)}
      </footer>
    </article>
  </li>`;
}

function siteCard(site) {
  const category = siteCategoryById.get(site.category);
  const searchTokens = [
    site.name, site.domain, site.tagline, site.trafficTier,
    category?.label || site.category, ...site.highlights,
  ].join(' ').toLowerCase();

  return `<li class="site-card-item"
    data-site-card
    data-id="${escape(site.id)}"
    data-name="${escape(site.name.toLowerCase())}"
    data-category="${escape(site.category)}"
    data-popularity="${site.popularityRank}"
    data-score="${site.wowcosmosScore}"
    data-search="${escape(searchTokens)}">
    <article class="site-card" style="--site-accent: ${escape(site.accent)}">
      <header class="site-card-header">
        <div class="site-monogram" aria-hidden="true">${escape(site.monogram)}</div>
        <div class="site-identity">
          <div class="site-rank-row">
            <span class="site-rank" data-site-rank>#${site.popularityRank}</span>
            <span class="site-tier">${escape(site.trafficTier)}</span>
            <span class="site-score" title="WoWCosmos Utility Score">Score <strong>${site.wowcosmosScore}</strong></span>
          </div>
          <h3><a class="card-link" href="${escape(site.url)}" target="_blank" rel="noopener noreferrer">${escape(site.name)}</a></h3>
          <p class="site-domain">${escape(site.domain)} · ${escape(category?.label || site.category)}</p>
        </div>
      </header>
      <div class="site-card-body">
        <p class="site-tagline">${escape(site.tagline)}</p>
        <ul class="site-highlights">
          ${site.highlights.map(item => `<li>${escape(item)}</li>`).join('')}
        </ul>
      </div>
      <footer class="site-card-footer">
        <span class="site-visit-label" aria-hidden="true">Visit ${escape(site.domain)} ${icons.external}</span>
      </footer>
    </article>
  </li>`;
}

function mapCard(item) {
  const linkAttrs = item.internal
    ? `href="${escape(item.url)}"`
    : `href="${escape(item.url)}" target="_blank" rel="noopener noreferrer"`;
  const ctaLabel = item.internal ? 'Open the WoWCosmos Atlas' : 'Explore map';

  return `<li class="map-card-item">
    <article class="map-card${item.internal ? ' map-card--cosmos' : ''}" style="--map-accent: ${escape(item.accent)}">
      <header class="map-card-header">
        <p class="map-card-creator">${escape(item.creator)}</p>
        <h3><a class="card-link" ${linkAttrs}>${escape(item.name)}</a></h3>
        <ul class="map-scope-list" aria-label="Map features">
          ${item.scope.map(tag => `<li>${escape(tag)}</li>`).join('')}
        </ul>
      </header>
      <div class="map-card-body">
        <p>${escape(item.description)}</p>
        <p class="map-best-for"><strong>Best for:</strong> ${escape(item.bestFor)}</p>
      </div>
      <footer class="map-card-footer">
        <span class="map-visit-label" aria-hidden="true">${ctaLabel} ${item.internal ? '→' : icons.external}</span>
      </footer>
    </article>
  </li>`;
}

export function renderCommunityPage(origin, locale = DEFAULT_LOCALE) {
  const url = new URL(localizePath(communityPath, locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const title = 'Warcraft Community Hub · Creators, Fan Sites & Interactive Maps · WoWCosmos';
  const description = `Explore ${communityCreators.length} top World of Warcraft influencers, lore creators, PvE/PvP streamers, ${communitySites.length} ranked community websites like Wowhead and MMO-Champion, and ${interactiveMaps.length} interactive Azeroth maps.`;

  const sortedCreators = [...communityCreators].sort(
    (a, b) => b.wowcosmosScore - a.wowcosmosScore || a.popularityRank - b.popularityRank,
  );
  const sortedSites = [...communitySites].sort((a, b) => a.popularityRank - b.popularityRank);
  const loreCreatorCount = communityCreators.filter(c => c.roles.includes('lore')).length;

  const data = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    url,
    description,
    inLanguage: locale,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: sortedCreators.length + sortedSites.length + interactiveMaps.length,
      itemListElement: [
        ...sortedCreators.map((creator, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: creator.name,
          url: creator.links.youtube || creator.links.twitch || url,
        })),
      ],
    },
  };

  const head = `<title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(communityPath, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:image" content="${escape(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

  return renderCataloguePage({
    page: 'Community',
    basePath: communityPath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/community.css"><script type="module" src="/src/community-page.js"></script>',
    body: `<header class="community-hero">
      <div class="community-hero-inner">
        <div class="community-hero-copy">
          <p class="community-kicker">Azeroth Community Directory</p>
          <h1>Warcraft creators, fan sites &amp; maps</h1>
          <p class="community-hero-lead">A curated guide to the World of Warcraft ecosystem—featuring ${sortedCreators.length} major influencers, lore historians, news reporters, and raid/PvP leaders, ${sortedSites.length} essential fan-made websites ranked by popularity, and ${interactiveMaps.length} interactive Warcraft maps.</p>
          <div class="community-hero-actions">
            <a class="library-button" href="#panel-creators" data-jump-tab="creators">Browse ${sortedCreators.length} Creators</a>
            <a class="community-ghost-button" href="#panel-sites" data-jump-tab="sites">Top ${sortedSites.length} Fan Sites</a>
            <a class="community-ghost-button" href="#panel-maps" data-jump-tab="maps">Interactive Maps</a>
          </div>
        </div>
        <dl class="community-stats" aria-label="Directory summary">
          <div>
            <dt>Creators &amp; Influencers</dt>
            <dd>${sortedCreators.length}</dd>
            <p>${loreCreatorCount} tagged Lore Creators · linked to <a href="${videosPath}">Videos</a></p>
          </div>
          <div>
            <dt>Community &amp; Fan Sites</dt>
            <dd>${sortedSites.length}</dd>
            <p>Ranked from Wowhead &amp; Warcraft Logs to Warcraft Wiki</p>
          </div>
          <div>
            <dt>Interactive Maps</dt>
            <dd>${interactiveMaps.length}</dd>
            <p>Minimap tile explorers, M+ route planners &amp; atlases</p>
          </div>
        </dl>
      </div>
    </header>

    <div class="library-content community-content">
      <div class="community-tabs">
        <div class="community-tablist" role="tablist" focusgroup="tablist nomemory" aria-label="Community directory sections">
          <button type="button" role="tab" id="tab-creators" data-tab-id="creators" aria-selected="true" focusgroupstart>
            <span>Creators &amp; Influencers</span>
            <span class="tab-count">${sortedCreators.length}</span>
          </button>
          <button type="button" role="tab" id="tab-sites" data-tab-id="sites" aria-selected="false">
            <span>Community &amp; Fan Sites</span>
            <span class="tab-count">${sortedSites.length}</span>
          </button>
          <button type="button" role="tab" id="tab-maps" data-tab-id="maps" aria-selected="false">
            <span>Interactive Maps</span>
            <span class="tab-count">${interactiveMaps.length}</span>
          </button>
        </div>

        <section id="panel-creators" role="tabpanel" aria-labelledby="tab-creators" data-tab-panel="creators">
          <div class="community-panel-inner">
            <section class="community-controls" aria-label="Filter and sort Warcraft creators">
              <div class="community-controls-top">
                <div class="library-search">
                  <label for="creator-search">Search creators, handles, specialties, or topics</label>
                  <input id="creator-search" type="search" placeholder="e.g. Bellular, Nobbel87, Lore, Hardcore, Mythic+..." autocomplete="off">
                </div>
                <label class="community-select">
                  <span>Sort by</span>
                  <select id="creator-sort">
                    <option value="score">WoWCosmos Score (Highest)</option>
                    <option value="popularity">Audience Popularity (#1–#${sortedCreators.length})</option>
                    <option value="lore">Lore Creators First</option>
                    <option value="name">Name (A–Z)</option>
                  </select>
                </label>
                <p id="creator-status" class="library-count community-status" role="status">${sortedCreators.length} creators · sorted by WoWCosmos Score</p>
              </div>
              <fieldset class="library-filters community-role-filters">
                <legend>Filter by creator type</legend>
                <button type="button" data-role-filter="all" aria-pressed="true">All (${sortedCreators.length})</button>
                ${creatorRoles.map(role => {
                  const count = sortedCreators.filter(c => c.roles.includes(role.id)).length;
                  return `<button type="button" data-role-filter="${escape(role.id)}" aria-pressed="false" class="filter-pill--${escape(role.id)}">${escape(role.label)} (${count})</button>`;
                }).join('')}
              </fieldset>
            </section>

            <ul id="creators-grid" class="creators-grid">
              ${sortedCreators.map((creator, index) => creatorCard(creator, index)).join('')}
            </ul>
            <p id="creators-empty" class="library-empty" hidden>No creators match that search and filter combination.</p>
          </div>
        </section>

        <section id="panel-sites" role="tabpanel" aria-labelledby="tab-sites" data-tab-panel="sites" hidden="until-found">
          <div class="community-panel-inner">
            <section class="community-controls" aria-label="Filter and sort community websites">
              <div class="community-controls-top">
                <div class="library-search">
                  <label for="site-search">Search fan sites, databases, or tools</label>
                  <input id="site-search" type="search" placeholder="e.g. Wowhead, MMO-Champion, logs, mounts, wiki..." autocomplete="off">
                </div>
                <label class="community-select">
                  <span>Sort by</span>
                  <select id="site-sort">
                    <option value="popularity">Website Popularity (#1–#${sortedSites.length})</option>
                    <option value="score">WoWCosmos Score (Highest)</option>
                    <option value="name">Name (A–Z)</option>
                  </select>
                </label>
                <p id="site-status" class="library-count community-status" role="status">${sortedSites.length} community sites · ranked by website popularity</p>
              </div>
              <fieldset class="library-filters community-site-filters">
                <legend>Category</legend>
                <button type="button" data-site-filter="all" aria-pressed="true">All sites (${sortedSites.length})</button>
                ${siteCategories.map(cat => {
                  const count = sortedSites.filter(s => s.category === cat.id).length;
                  return `<button type="button" data-site-filter="${escape(cat.id)}" aria-pressed="false">${escape(cat.label)} (${count})</button>`;
                }).join('')}
              </fieldset>
            </section>

            <ol id="sites-grid" class="sites-grid">
              ${sortedSites.map(siteCard).join('')}
            </ol>
            <p id="sites-empty" class="library-empty" hidden>No community sites match that search and category.</p>
          </div>
        </section>

        <section id="panel-maps" role="tabpanel" aria-labelledby="tab-maps" data-tab-panel="maps" hidden="until-found">
          <div class="community-panel-inner">
            <div class="maps-intro">
              <h2>Interactive Warcraft Maps &amp; Cartography</h2>
              <p>Azeroth has inspired an incredible ecosystem of fan-built cartography—from raw datamined minimap explorers and Mythic+ route planners to quest-pin databases and lore archives. Here are the best interactive World of Warcraft maps alongside WoWCosmos.</p>
            </div>
            <ul class="maps-grid">
              ${interactiveMaps.map(mapCard).join('')}
            </ul>
          </div>
        </section>
      </div>

      <aside class="community-methodology" aria-labelledby="methodology-title">
        <div>
          <p class="community-kicker">How Rankings Work</p>
          <h2 id="methodology-title">About the WoWCosmos Score &amp; Popularity Rankings</h2>
          <p><strong>WoWCosmos Score (0–100)</strong> is our editorial composite rating balancing Warcraft-specific community impact, lore and educational depth, consistency, and multi-year longevity—so dedicated lore historians like Nobbel87 and PlatinumWoW shine alongside massive variety streamers like Asmongold and Sodapoppin.</p>
          <p><strong>Audience &amp; Website Popularity</strong> ranks creators by combined cross-platform reach (YouTube, Twitch, and X) and ranks fan sites by global World of Warcraft web traffic and player adoption. Want to watch verified lore videos right here? Visit the <a href="${videosPath}">Warcraft Lore Videos</a> page.</p>
        </div>
      </aside>
    </div>`,
  });
}
