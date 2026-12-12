import { archiveCollectionPath, archiveDestinationPath, archiveWorks } from '../src/archives-catalog.js';
import { archiveText } from '../src/archives-copy.js';
import { escape } from '../src/cartography.js';
import {
  communityCreators, communitySites, creatorRoleById, creatorRoles,
  interactiveMaps, siteCategories, siteCategoryById,
} from '../src/community-data.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml, tr } from '../src/i18n.js';
import { booksById } from './library-catalog.js';
import { bookPath, communityPath, videosPath } from '../src/library-paths.js';
import { formatTemplate, renderCataloguePage } from './catalogue-page.js';
import { renderArchivesShelf } from './archives-shelf.js';

const icons = {
  youtube: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>',
  twitch: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4.3 2 2 5.9v14.2h5.2V22h2.9l2.9-2.9h4.4L22 14.5V2H4.3Zm15.6 11.4-2.9 2.9h-4.7l-2.5 2.5v-2.5H5.8V4h14.1v9.4Zm-4.7-6.3h2.1v5.2h-2.1V7.1Zm-5.2 0h2.1v5.2H10V7.1Z"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z"/></svg>',
  globe: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  play: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5.5 4.2 16 10 5.5 15.8V4.2Z"/></svg>',
  external: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h7v7M13 3 6.5 9.5"/></svg>',
};

function localizeInternalUrl(href, locale) {
  if (!href || !href.startsWith('/')) return href;
  const [pathPart, queryPart] = href.split('?');
  const localized = localizePath(pathPart, locale);
  return queryPart ? `${localized}?${queryPart}` : localized;
}

function socialLinksMarkup(creator, locale = DEFAULT_LOCALE) {
  const items = [];
  if (creator.links.youtube) {
    const label = formatTemplate('community.onPlatform', '{name} on {platform}', { name: creator.name, platform: 'YouTube' }, locale);
    items.push(`<a class="social-pill social-pill--youtube" href="${escape(creator.links.youtube)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(label)}">${icons.youtube}<span>YouTube</span></a>`);
  }
  if (creator.links.twitch) {
    const label = formatTemplate('community.onPlatform', '{name} on {platform}', { name: creator.name, platform: 'Twitch' }, locale);
    items.push(`<a class="social-pill social-pill--twitch" href="${escape(creator.links.twitch)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(label)}">${icons.twitch}<span>Twitch</span></a>`);
  }
  if (creator.links.x) {
    const label = formatTemplate('community.onPlatform', '{name} on {platform}', { name: creator.name, platform: 'X' }, locale);
    items.push(`<a class="social-pill social-pill--x" href="${escape(creator.links.x)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(label)}">${icons.x}<span>X</span></a>`);
  }
  if (creator.links.website) {
    const label = `${tr('Site', locale)} · ${creator.name}`;
    items.push(`<a class="social-pill social-pill--web" href="${escape(creator.links.website)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(label)}">${icons.globe}<span>${escape(tr('Site', locale))}</span></a>`);
  }
  if (creator.links.videos) {
    const label = `${tr('Lore Videos', locale)} · ${creator.name}`;
    items.push(`<a class="social-pill social-pill--cosmos" href="${escape(localizeInternalUrl(creator.links.videos, locale))}" aria-label="${escape(label)}">${icons.play}<span>${escape(tr('Lore Videos', locale))}</span></a>`);
  }
  return items.join('');
}

const worksByCreator = new Map();
for (const work of archiveWorks) {
  if (!work.creatorId) continue;
  const works = worksByCreator.get(work.creatorId) || [];
  works.push(work);
  worksByCreator.set(work.creatorId, works);
}

function creatorArchiveLinks(creator, locale) {
  const works = worksByCreator.get(creator.id);
  if (!works) return '';
  const label = archiveText('Works in the Archives', locale);
  const films = works.filter(work => work.kind === 'machinima');
  const sharedCredit = films[0]?.credit;
  const catalogue = films.length > 2 && sharedCredit && films.every(work => work.credit === sharedCredit)
    ? archiveCollectionPath('machinima', locale) + '?' + new URLSearchParams({ creator: sharedCredit })
    : '';
  return `<div class="creator-archive-picks">
    <strong>${escape(label)}</strong>
    <ul class="creator-archive-works">
      ${works.slice(0, 2).map(work => `<li><a href="${escape(archiveDestinationPath(work, locale))}">${escape(archiveText(work.title, locale))} <span aria-hidden="true">→</span></a></li>`).join('')}
      ${catalogue ? `<li><a href="${escape(catalogue)}">${escape(archiveText('Browse more films', locale))} <span aria-hidden="true">→</span></a></li>` : ''}
    </ul>
  </div>`;
}

function creatorCard(creator, index, locale = DEFAULT_LOCALE) {
  const focus = tr(creator.focus, locale);
  const bio = tr(creator.bio, locale);
  const knownFor = tr(creator.knownFor, locale);
  const reachLabel = tr(creator.reachLabel, locale);
  const roleLabels = creator.roles.map(id => tr(creatorRoleById.get(id)?.label || id, locale));
  const rawRoleLabels = creator.roles.map(id => creatorRoleById.get(id)?.label || id);
  const searchTokens = [
    creator.name, creator.handle, focus, creator.focus, bio, creator.bio, knownFor, creator.knownFor,
    ...roleLabels, ...rawRoleLabels, ...creator.roles,
  ].join(' ').toLowerCase();
  const isEager = index < 4;
  const imgAttrs = isEager
    ? 'fetchpriority="high" decoding="async"'
    : 'loading="lazy" decoding="async"';
  const avatarAlt = formatTemplate('community.avatarAlt', '{name} profile photo', { name: creator.name }, locale);
  const reachFact = formatTemplate(
    'community.reachPopularity',
    '{reach} · Popularity #{rank}',
    { reach: reachLabel, rank: creator.popularityRank },
    locale,
  );

  return `<li class="community-card-item" id="creator-${escape(creator.id)}"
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
        <img class="creator-avatar" src="${escape(creator.avatar)}" alt="${escape(avatarAlt)}" width="200" height="200" ${imgAttrs}>
        <div class="creator-identity">
          <div class="creator-rank-row">
            <span class="creator-rank" data-rank-badge>#${index + 1}</span>
            <span class="creator-score" title="${escape(tr('WoWCosmos Community Score (out of 100)', locale))}">
              <span class="creator-score-label">${escape(tr('Score', locale))}</span>
              <strong>${creator.wowcosmosScore}</strong>
            </span>
          </div>
          <h3>${escape(creator.name)}</h3>
          <p class="creator-meta">${escape(creator.handle)} · ${escape(focus)}</p>
        </div>
      </header>
      <div class="creator-card-body">
        <ul class="role-badges" aria-label="${escape(tr('Creator roles', locale))}">
          ${creator.roles.map(roleId => {
            const role = creatorRoleById.get(roleId);
            return `<li class="role-badge role-badge--${escape(roleId)}">${escape(tr(role?.label || roleId, locale))}</li>`;
          }).join('')}
        </ul>
        <p class="creator-bio">${escape(bio)}</p>
        <dl class="creator-facts">
          <div>
            <dt>${escape(tr('Known for', locale))}</dt>
            <dd>${escape(knownFor)}</dd>
          </div>
          <div>
            <dt>${escape(tr('Reach', locale))}</dt>
            <dd>${escape(reachFact)}</dd>
          </div>
        </dl>
        ${creatorArchiveLinks(creator, locale)}
        ${creator.bookIds?.length ? `<div class="creator-facts"><strong>${escape(tr('Books', locale))}</strong>
          <ul class="creator-archive-works">${creator.bookIds.map(id => `<li><a href="${escape(bookPath(id, locale))}">${escape(tr(booksById.get(id).title, locale))}</a></li>`).join('')}</ul></div>` : ''}
      </div>
      <footer class="creator-card-footer">
        ${socialLinksMarkup(creator, locale)}
      </footer>
    </article>
  </li>`;
}

function siteCard(site, locale = DEFAULT_LOCALE) {
  const category = siteCategoryById.get(site.category);
  const categoryLabel = tr(category?.label || site.category, locale);
  const trafficTier = tr(site.trafficTier, locale);
  const tagline = tr(site.tagline, locale);
  const highlights = site.highlights.map(item => tr(item, locale));
  const searchTokens = [
    site.name, site.domain, tagline, site.tagline, trafficTier, site.trafficTier,
    categoryLabel, category?.label || site.category, ...highlights, ...site.highlights,
  ].join(' ').toLowerCase();
  const visitLabel = formatTemplate('community.visitDomain', 'Visit {domain}', { domain: site.domain }, locale);
  const previewAlt = formatTemplate('community.sitePreviewAlt', '{name} homepage preview', { name: site.name }, locale);

  return `<li class="site-card-item"
    data-site-card
    data-id="${escape(site.id)}"
    data-name="${escape(site.name.toLowerCase())}"
    data-category="${escape(site.category)}"
    data-popularity="${site.popularityRank}"
    data-score="${site.wowcosmosScore}"
    data-search="${escape(searchTokens)}">
    <article class="site-card" style="--site-accent: ${escape(site.accent)}">
      <img class="site-preview" src="${escape(site.preview)}" alt="${escape(previewAlt)}" width="720" height="405" loading="lazy" decoding="async">
      <header class="site-card-header">
        <img class="site-favicon" src="${escape(site.icon)}" alt="" width="48" height="48" loading="lazy" decoding="async">
        <div class="site-identity">
          <div class="site-rank-row">
            <span class="site-rank" data-site-rank>#${site.popularityRank}</span>
            <span class="site-tier">${escape(trafficTier)}</span>
            <span class="site-score" title="${escape(tr('WoWCosmos Utility Score', locale))}">${escape(tr('Score', locale))} <strong>${site.wowcosmosScore}</strong></span>
          </div>
          <h3><a class="card-link" href="${escape(site.url)}" target="_blank" rel="noopener noreferrer">${escape(site.name)}</a></h3>
          <p class="site-domain">${escape(site.domain)} · ${escape(categoryLabel)}</p>
        </div>
      </header>
      <div class="site-card-body">
        <p class="site-tagline">${escape(tagline)}</p>
        <ul class="site-highlights">
          ${highlights.map(item => `<li>${escape(item)}</li>`).join('')}
        </ul>
      </div>
      <footer class="site-card-footer">
        <span class="site-visit-label" aria-hidden="true">${escape(visitLabel)} ${icons.external}</span>
      </footer>
    </article>
  </li>`;
}

function mapCard(item, locale = DEFAULT_LOCALE) {
  const href = item.internal ? localizeInternalUrl(item.url, locale) : item.url;
  const linkAttrs = item.internal
    ? `href="${escape(href)}"`
    : `href="${escape(href)}" target="_blank" rel="noopener noreferrer"`;
  const ctaLabel = tr(item.internal ? 'Open the WoWCosmos Atlas' : 'Explore map', locale);
  const highlights = (item.highlights || []).map(point => tr(point, locale));
  const mapName = tr(item.name, locale);
  const previewAlt = formatTemplate('community.mapPreviewAlt', '{name} interactive map preview', { name: mapName }, locale);

  return `<li class="map-card-item">
    <article class="map-card${item.internal ? ' map-card--cosmos' : ''}" style="--map-accent: ${escape(item.accent)}">
      <img class="map-preview" src="${escape(item.preview)}" alt="${escape(previewAlt)}" width="720" height="405" loading="lazy" decoding="async">
      <header class="map-card-header">
        <div class="map-card-brand-row">
          <img class="map-favicon" src="${escape(item.icon)}" alt="" width="44" height="44" loading="lazy" decoding="async">
          <div class="map-card-heading">
            <div class="map-card-meta-row">
              <p class="map-card-creator">${escape(tr(item.creator, locale))}</p>
              ${item.useCase ? `<span class="map-use-case">${escape(tr(item.useCase, locale))}</span>` : ''}
            </div>
            <h3><a class="card-link" ${linkAttrs}>${escape(mapName)}</a></h3>
          </div>
        </div>
        <ul class="map-scope-list" aria-label="${escape(tr('Map features', locale))}">
          ${item.scope.map(tag => `<li>${escape(tr(tag, locale))}</li>`).join('')}
        </ul>
      </header>
      <div class="map-card-body">
        <p>${escape(tr(item.description, locale))}</p>
        ${highlights.length ? `<ul class="map-highlights" aria-label="${escape(tr('What it is good for', locale))}">
          ${highlights.map(point => `<li>${escape(point)}</li>`).join('')}
        </ul>` : ''}
        <p class="map-best-for"><strong>${escape(tr('Best for:', locale))}</strong> ${escape(tr(item.bestFor, locale))}</p>
      </div>
      <footer class="map-card-footer">
        <span class="map-visit-label" aria-hidden="true">${escape(ctaLabel)} ${item.internal ? '→' : icons.external}</span>
      </footer>
    </article>
  </li>`;
}

export function renderCommunityPage(origin, locale = DEFAULT_LOCALE) {
  const url = new URL(localizePath(communityPath, locale), origin).href;
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const image = new URL('/social/community.png', origin).href;
  const localizedVideosPath = localizePath(videosPath, locale);

  const sortedCreators = [...communityCreators].sort(
    (a, b) => b.wowcosmosScore - a.wowcosmosScore || a.popularityRank - b.popularityRank,
  );
  const sortedSites = [...communitySites].sort((a, b) => a.popularityRank - b.popularityRank);
  const loreCreatorCount = communityCreators.filter(c => c.roles.includes('lore')).length;

  const title = formatTemplate(
    'community.title',
    'Warcraft Community Hub · Creators, Sites & Maps · WoWCosmos',
    undefined,
    locale,
  );
  const description = formatTemplate(
    'community.description',
    'Explore {creators} top World of Warcraft creators, lore historians & streamers, {sites} ranked fan sites like Wowhead, and {maps} interactive Azeroth maps.',
    { creators: sortedCreators.length, sites: sortedSites.length, maps: interactiveMaps.length },
    locale,
  );
  const keywords = formatTemplate(
    'community.keywords',
    'World of Warcraft community, WoW creators, Warcraft lore YouTubers, Wowhead, WoW fan sites, interactive Azeroth maps, WoWCosmos',
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'community.imageAlt',
    'Warcraft Community Hub · Creators, Fan Sites & Maps on WoWCosmos',
    undefined,
    locale,
  );

  const breadcrumbId = `${url}#breadcrumbs`;
  const creatorsListId = `${url}#creators-list`;
  const sitesListId = `${url}#sites-list`;
  const mapsListId = `${url}#maps-list`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        name: title,
        url,
        description,
        inLanguage: locale,
        breadcrumb: { '@id': breadcrumbId },
        hasPart: [
          { '@id': creatorsListId },
          { '@id': sitesListId },
          { '@id': mapsListId },
        ],
        isPartOf: { '@type': 'WebSite', name: 'WoWCosmos', url: homeUrl },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'WoWCosmos', item: homeUrl },
          { '@type': 'ListItem', position: 2, name: tr('Community', locale), item: url },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': creatorsListId,
        name: tr('Creators & Influencers', locale),
        numberOfItems: sortedCreators.length,
        itemListElement: sortedCreators.map((creator, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: creator.name,
          url: creator.links.youtube || creator.links.twitch || url,
        })),
      },
      {
        '@type': 'ItemList',
        '@id': sitesListId,
        name: tr('Community & Fan Sites', locale),
        numberOfItems: sortedSites.length,
        itemListElement: sortedSites.map((site, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: site.name,
          url: site.url,
        })),
      },
      {
        '@type': 'ItemList',
        '@id': mapsListId,
        name: tr('Interactive Maps', locale),
        numberOfItems: interactiveMaps.length,
        itemListElement: interactiveMaps.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: tr(item.name, locale),
          url: item.internal ? new URL(localizeInternalUrl(item.url, locale), origin).href : item.url,
        })),
      },
    ],
  };

  const head = `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(url)}">
${alternateLinksHtml(communityPath, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(url)}">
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
  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

  const heroLead = formatTemplate(
    'community.heroLead',
    'A curated guide to the World of Warcraft ecosystem, featuring {creators} major influencers, lore historians, news reporters, and raid/PvP leaders, {sites} essential fan-made websites ranked by popularity, and {maps} interactive Warcraft maps.',
    { creators: sortedCreators.length, sites: sortedSites.length, maps: interactiveMaps.length },
    locale,
  );
  const browseCreatorsLabel = formatTemplate('community.browseCreators', 'Browse {count} Creators', { count: sortedCreators.length }, locale);
  const topSitesLabel = formatTemplate('community.topSites', 'Top {count} Fan Sites', { count: sortedSites.length }, locale);
  const loreCreatorsNote = formatTemplate(
    'community.loreCreatorsNote',
    '{count} tagged Lore Creators · linked to {videosLink}',
    { count: loreCreatorCount, videosLink: `<a href="${escape(localizedVideosPath)}">${escape(tr('Videos', locale))}</a>` },
    locale,
  );
  const popOptionCreators = formatTemplate(
    'community.sortPopularityCreators',
    'Audience Popularity (#1–#{count})',
    { count: sortedCreators.length },
    locale,
  );
  const popOptionSites = formatTemplate(
    'community.sortPopularitySites',
    'Website Popularity (#1–#{count})',
    { count: sortedSites.length },
    locale,
  );
  const initialCreatorStatus = formatTemplate(
    'community.creatorsStatus',
    '{count} creators · sorted by {sort}',
    { count: sortedCreators.length, sort: tr('WoWCosmos Score', locale) },
    locale,
  );
  const initialSiteStatus = formatTemplate(
    'community.sitesStatus',
    '{count} community sites · sorted by {sort}',
    { count: sortedSites.length, sort: tr('website popularity', locale) },
    locale,
  );
  const methodologyP1 = formatTemplate(
    'community.methodologyScore',
    '{heading} is our editorial composite rating balancing Warcraft-specific community impact, lore and educational depth, consistency, and multi-year longevity, so dedicated lore historians like Nobbel87 and PlatinumWoW shine alongside massive variety streamers like Asmongold and Sodapoppin.',
    { heading: `<strong>${escape(tr('WoWCosmos Score (0–100)', locale))}</strong>` },
    locale,
  );
  const methodologyP2 = formatTemplate(
    'community.methodologyPopularity',
    '{heading} ranks creators by combined cross-platform reach (YouTube, Twitch, and X) and ranks fan sites by global World of Warcraft web traffic and player adoption. Want to watch verified lore videos right here? Visit the {videosLink} page.',
    {
      heading: `<strong>${escape(tr('Audience & Website Popularity', locale))}</strong>`,
      videosLink: `<a href="${escape(localizedVideosPath)}">${escape(tr('Warcraft Lore Videos', locale))}</a>`,
    },
    locale,
  );

  return renderCataloguePage({
    page: 'Community',
    basePath: communityPath,
    locale,
    head,
    assets: '<link rel="stylesheet" href="/src/community.css"><link rel="stylesheet" href="/src/archives-shelf.css"><script type="module" src="/src/community-page.js"></script>',
    body: `<header class="community-hero">
      <div class="community-hero-inner">
        <div class="community-hero-copy">
          <p class="community-kicker">${escape(tr('Azeroth Community Directory', locale))}</p>
          <h1>${escape(tr('Warcraft creators, fan sites & maps', locale))}</h1>
          <p class="community-hero-lead">${escape(heroLead)}</p>
          <div class="community-hero-actions">
            <a class="library-button" href="#panel-creators" data-jump-tab="creators">${escape(browseCreatorsLabel)}</a>
            <a class="community-ghost-button" href="#panel-sites" data-jump-tab="sites">${escape(topSitesLabel)}</a>
            <a class="community-ghost-button" href="#panel-maps" data-jump-tab="maps">${escape(tr('Interactive Maps', locale))}</a>
          </div>
        </div>
        <dl class="community-stats" aria-label="${escape(tr('Directory summary', locale))}">
          <div>
            <dt>${escape(tr('Creators & Influencers', locale))}</dt>
            <dd class="community-stat-value">${sortedCreators.length}</dd>
            <dd class="community-stat-note">${loreCreatorsNote}</dd>
          </div>
          <div>
            <dt>${escape(tr('Community & Fan Sites', locale))}</dt>
            <dd class="community-stat-value">${sortedSites.length}</dd>
            <dd class="community-stat-note">${escape(tr('Ranked from Wowhead & Warcraft Logs to Warcraft Wiki', locale))}</dd>
          </div>
          <div>
            <dt>${escape(tr('Interactive Maps', locale))}</dt>
            <dd class="community-stat-value">${interactiveMaps.length}</dd>
            <dd class="community-stat-note">${escape(tr('Minimap tile explorers, M+ route planners & atlases', locale))}</dd>
          </div>
        </dl>
      </div>
    </header>

    <div class="library-content community-content">
      ${renderArchivesShelf('community', locale)}
      <div class="community-tabs">
        <div class="community-tablist" role="tablist" focusgroup="tablist nomemory" aria-label="${escape(tr('Community directory sections', locale))}">
          <button type="button" role="tab" id="tab-creators" data-tab-id="creators" aria-controls="panel-creators" aria-selected="true" focusgroupstart>
            <span>${escape(tr('Creators & Influencers', locale))}</span>
            <span class="tab-count">${sortedCreators.length}</span>
          </button>
          <button type="button" role="tab" id="tab-sites" data-tab-id="sites" aria-controls="panel-sites" aria-selected="false">
            <span>${escape(tr('Community & Fan Sites', locale))}</span>
            <span class="tab-count">${sortedSites.length}</span>
          </button>
          <button type="button" role="tab" id="tab-maps" data-tab-id="maps" aria-controls="panel-maps" aria-selected="false">
            <span>${escape(tr('Interactive Maps', locale))}</span>
            <span class="tab-count">${interactiveMaps.length}</span>
          </button>
        </div>

        <section id="panel-creators" role="tabpanel" aria-labelledby="tab-creators" data-tab-panel="creators">
          <div class="community-panel-inner">
            <section class="community-controls" aria-label="${escape(tr('Filter and sort Warcraft creators', locale))}">
              <div class="community-controls-top">
                <div class="library-search">
                  <label for="creator-search">${escape(tr('Search creators, handles, specialties, or topics', locale))}</label>
                  <input id="creator-search" type="search" placeholder="${escape(tr('e.g. Bellular, Nobbel87, Lore, Hardcore, Mythic+...', locale))}" autocomplete="off">
                </div>
                <label class="community-select">
                  <span>${escape(tr('Sort by', locale))}</span>
                  <select id="creator-sort">
                    <option value="score">${escape(tr('WoWCosmos Score (Highest)', locale))}</option>
                    <option value="popularity">${escape(popOptionCreators)}</option>
                    <option value="lore">${escape(tr('Lore Creators First', locale))}</option>
                    <option value="name">${escape(tr('Name (A–Z)', locale))}</option>
                  </select>
                </label>
                <p id="creator-status" class="library-count community-status" role="status">${escape(initialCreatorStatus)}</p>
              </div>
              <fieldset class="library-filters community-role-filters">
                <legend>${escape(tr('Filter by creator type', locale))}</legend>
                <button type="button" data-role-filter="all" aria-pressed="true">${escape(tr('All', locale))} (${sortedCreators.length})</button>
                ${creatorRoles.map(role => {
                  const count = sortedCreators.filter(c => c.roles.includes(role.id)).length;
                  return `<button type="button" data-role-filter="${escape(role.id)}" aria-pressed="false" class="filter-pill--${escape(role.id)}">${escape(tr(role.label, locale))} (${count})</button>`;
                }).join('')}
              </fieldset>
            </section>

            <ul id="creators-grid" class="creators-grid">
              ${sortedCreators.map((creator, index) => creatorCard(creator, index, locale)).join('')}
            </ul>
            <p id="creators-empty" class="library-empty" hidden>${escape(tr('No creators match that search and filter combination.', locale))}</p>
          </div>
        </section>

        <section id="panel-sites" role="tabpanel" aria-labelledby="tab-sites" data-tab-panel="sites" hidden="until-found">
          <div class="community-panel-inner">
            <section class="community-controls" aria-label="${escape(tr('Filter and sort community websites', locale))}">
              <div class="community-controls-top">
                <div class="library-search">
                  <label for="site-search">${escape(tr('Search fan sites, databases, or tools', locale))}</label>
                  <input id="site-search" type="search" placeholder="${escape(tr('e.g. Wowhead, MMO-Champion, logs, mounts, wiki...', locale))}" autocomplete="off">
                </div>
                <label class="community-select">
                  <span>${escape(tr('Sort by', locale))}</span>
                  <select id="site-sort">
                    <option value="popularity">${escape(popOptionSites)}</option>
                    <option value="score">${escape(tr('WoWCosmos Score (Highest)', locale))}</option>
                    <option value="name">${escape(tr('Name (A–Z)', locale))}</option>
                  </select>
                </label>
                <p id="site-status" class="library-count community-status" role="status">${escape(initialSiteStatus)}</p>
              </div>
              <fieldset class="library-filters community-site-filters">
                <legend>${escape(tr('Category', locale))}</legend>
                <button type="button" data-site-filter="all" aria-pressed="true">${escape(tr('All sites', locale))} (${sortedSites.length})</button>
                ${siteCategories.map(cat => {
                  const count = sortedSites.filter(s => s.category === cat.id).length;
                  return `<button type="button" data-site-filter="${escape(cat.id)}" aria-pressed="false">${escape(tr(cat.label, locale))} (${count})</button>`;
                }).join('')}
              </fieldset>
            </section>

            <ol id="sites-grid" class="sites-grid">
              ${sortedSites.map(site => siteCard(site, locale)).join('')}
            </ol>
            <p id="sites-empty" class="library-empty" hidden>${escape(tr('No community sites match that search and category.', locale))}</p>
          </div>
        </section>

        <section id="panel-maps" role="tabpanel" aria-labelledby="tab-maps" data-tab-panel="maps" hidden="until-found">
          <div class="community-panel-inner">
            <div class="maps-intro">
              <h2>${escape(tr('Interactive Warcraft Maps & Cartography', locale))}</h2>
              <p>${escape(tr('Azeroth has inspired an incredible ecosystem of fan-built cartography, from raw datamined minimap explorers and Mythic+ route planners to quest-pin databases and lore archives. Here are the best interactive World of Warcraft maps alongside WoWCosmos.', locale))}</p>
            </div>
            <ul class="maps-grid">
              ${interactiveMaps.map(item => mapCard(item, locale)).join('')}
            </ul>
          </div>
        </section>
      </div>

      <aside class="community-methodology" aria-labelledby="methodology-title">
        <div>
          <p class="community-kicker">${escape(tr('How Rankings Work', locale))}</p>
          <h2 id="methodology-title">${escape(tr('About the WoWCosmos Score & Popularity Rankings', locale))}</h2>
          <p>${methodologyP1}</p>
          <p>${methodologyP2}</p>
        </div>
      </aside>
    </div>`,
  });
}
