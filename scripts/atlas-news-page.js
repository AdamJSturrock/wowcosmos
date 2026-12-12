import { escape } from '../src/cartography.js';
import { newsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { renderTaleboundNews, taleboundStory } from './talebound-news.js';

export { newsPath };

const newsTitle = 'World of Warcraft news';
const story = {
  path: `${newsPath}wow-forever-raid-entrances-hotfixes/`,
  title: 'WoW: Forever raid entrances',
  subtitle: '& December 10–11 hotfixes',
  shortTitle: 'Raid entrances and hotfixes',
  edition: 'forever',
  tasks: ['hotfixes', 'raid-entrances'],
  description: 'Level 60 entrance routes for Barrow Deeps, Hyjal Summit and Onyxia’s Lair, with the December 10–11 boss and consumable changes.',
  published: '2026-12-12',
  modified: '2026-12-12',
  byline: 'WoWCosmos',
  imageAlt: 'Fantasy illustration of an ancient tree above a lantern-lit mountain trail at dusk',
  images: [
    { path: '/src/news-forever-raids-wide.webp', width: 1280, height: 720 },
    { path: '/src/news-forever-raids-standard.webp', width: 960, height: 720 },
    { path: '/src/news-forever-raids-square.webp', width: 720, height: 720 },
  ],
};

const stories = [taleboundStory, story];
const headlineFor = entry => `${entry.title} ${entry.subtitle}`;
const mobileStoryImage = '/src/news-forever-raids-mobile.webp';

export const newsPaths = [newsPath, ...stories.map(({ path }) => path)];
export const newsImagePaths = [...stories.flatMap(entry => entry.images.map(({ path }) => path)), mobileStoryImage];

const sections = [
  ['raid-entrances', 'Entrances'],
  ['encounter-changes', 'Hotfixes'],
  ['consumables', 'Consumables'],
];

const mountHyjal = '/forever/kalimdor/mount-hyjal/';
const raidGuide = '/guides/forever/raids/';
const newsEditionLabels = { retail: 'Retail', forever: 'WoW: Forever' };
const newsTaskLabels = { hotfixes: 'Hotfixes', 'raid-entrances': 'Raid entrances', rewards: 'Rewards' };
const professionsGuide = '/guides/forever/professions/';
const raids = [
  {
    id: 'barrow-deeps',
    name: 'Barrow Deeps',
    players: 10,
    bosses: 8,
    routes: [
      ['Tainted Foothills', 'Mount Hyjal', 'Take the ramp in the northern foothills. Meet near 70, 62.', mountHyjal, '/way 70 62 Barrow Deeps'],
      ['Lake Kel’Theril', 'Winterspring', 'Ride west from Everlook to the ruins by the lake. Meet near 53, 40.', '/forever/kalimdor/winterspring/', '/way 53 40 Barrow Deeps'],
      ['Blackmaw Hold', 'Azshara', 'Find the portal behind Varrox Bleakhoof inside the dungeon.', '/forever/kalimdor/azshara/'],
    ],
  },
  {
    id: 'hyjal-summit',
    name: 'Hyjal Summit',
    players: 20,
    bosses: 13,
    routes: [['Nordrassil · 89.0, 32.0', 'Mount Hyjal', 'Meet near the World Tree at the summit.', mountHyjal, '/way 89.0 32.0 Hyjal Summit']],
  },
  {
    id: 'onyxias-lair',
    name: 'Onyxia’s Lair',
    players: 40,
    bosses: 1,
    routes: [['Wyrmbog', 'Dustwallow Marsh', 'Look for the dragon-mouth cave near 56, 71 in the south of the zone.', '/forever/kalimdor/dustwallow-marsh/', '/way 56 71 Onyxia’s Lair']],
    factions: [
      ['Alliance', '#section-2-alliance-route-to-the-drakefire-amulet'],
      ['Horde', '#section-3-horde-route-to-the-drakefire-amulet'],
    ],
  },
];

const encounterChanges = [
  ['barrow-deeps', 'Barrow Deeps', [
    ['Chillhowl', 'Health drops 20% and Blizzard deals 10% less damage. A single Stalagmite Upheaval can hit each player only once.'],
    ['Deepscar Brutes', 'Cleave hits up to 3 targets instead of 5 and deals 40% less damage. War Stomp and Execute both deal 30% less.'],
    ['Elder Tangleclaw', 'The boss, all four totems and Crushing Waters have 20% less health.'],
    ['Winterspring entrance', 'Two enemies outside the portal were removed.', '2026-12-11'],
  ]],
  ['hyjal-summit', 'Hyjal Summit', [
    ['Bandalar', 'Bandalar and the treants have 20% less health. Thorns deals 15% less damage.'],
    ['Snow Giants', 'Frostbolt Volley comes less often and hits up to 10 targets, down from 15. Each hit deals 20% more damage. Frost Nova deals 50% less.'],
    ['Anara Chillwind', 'Starfall locks onto the target’s position when the cast ends. A marker shows the landing spot, and impact comes half a second later. Anara has 20% less health.', '2026-12-10'],
    ['Anara Chillwind follow-up', 'Starfall and Singularity deal 35% less damage and can now be resisted. Starfall’s initial cooldown is 2 seconds longer.', '2026-12-11'],
    ['The Wild King', 'Dreamfall deals 10% less damage. The boss can now cast Dreamfall and Convoke the Spirits in situations where they previously failed to fire.'],
  ]],
];

const consumableChanges = [
  ['Affected stat elixirs', ['30 min'], ['60 min']],
  ['Winterfall and Distilled Firewater', ['20 min'], ['30 min']],
  ['Flask of the Titans', ['30 Gromsblood', '10 Stonescale Oil'], ['20 Gromsblood', '6 Stonescale Oil']],
  ['Flask of Distilled Wisdom', ['30 Dreamfoil', '10 Icecap'], ['20 Dreamfoil', '6 Icecap']],
  ['Flask of Supreme Power', ['30 Dreamfoil', '10 Mountain Silversage'], ['20 Dreamfoil', '6 Mountain Silversage']],
  ['Flask of Chromatic Resistance', ['30 Icecap', '10 Mountain Silversage'], ['20 Icecap', '6 Mountain Silversage']],
  ['Major Mana Potion', ['3 Dreamfoil', '2 Icecap'], ['2 Dreamfoil', '1 Icecap']],
  ['Distilled Firewater recipe', ['2 Gromsblood'], ['1 Gromsblood']],
];

const related = [
  ['Forever world map guide', 'Find your route between zones.', '/guides/forever/world-map/'],
  ['Forever raid guide', 'Plan your run and get the Drakefire Amulet.', raidGuide],
  ['Forever progression guide', 'Plan your post-60 upgrades.', '/guides/forever/systems/'],
];

function formatDate(value) {
  const date = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
  return `<time datetime="${value}">${date}</time>`;
}

function changeAnchor(groupId, label) {
  return `${groupId}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}`;
}

function storyImage(image, attributes = '', alt = story.imageAlt) {
  return `<img src="${image.path}" width="${image.width}" height="${image.height}" alt="${escape(alt)}" ${attributes}>`;
}

function sectionLinks(prefix = '') {
  return sections.map(([id, label]) => `<li><a href="${prefix}#${id}">${label}</a></li>`).join('');
}

function raidLinks(prefix = '') {
  return raids.map(({ id, name, players }) => `<li><a href="${prefix}#${id}">
    <span><strong>${escape(name)}</strong><small>${players} players</small></span><span aria-hidden="true">↓</span>
  </a></li>`).join('');
}

function renderWaypoint(waypoint, label) {
  return `<div class="atlas-news-waypoint" data-news-copy-group>
    <code>${escape(waypoint)}</code>
    <button type="button" data-news-copy aria-label="Copy waypoint for ${escape(label)}" hidden>Copy</button>
    <span role="status"></span>
  </div>`;
}

function renderRaid({ id, name, players, bosses, routes, factions }) {
  return `<article class="atlas-news-raid atlas-news-raid--${id}" id="${id}" tabindex="-1" aria-labelledby="${id}-title">
    ${factions ? '<img class="atlas-news-raid-art" src="/src/audio-tours/titles/raid-onyxias-lair.webp" alt="" loading="lazy" decoding="async">' : ''}
    <header class="atlas-news-raid-head">
      <h3 id="${id}-title">${escape(name)}</h3>
      <p class="atlas-news-label">${players} players <span aria-hidden="true">·</span> ${bosses} ${bosses === 1 ? 'boss' : 'bosses'}</p>
    </header>
    <ul class="atlas-news-routes" aria-label="${escape(name)} entrances">
      ${routes.map(([landmark, zone, directions, href, waypoint]) => `<li><a href="${escape(href)}">
        <span><small>${escape(zone)}</small><strong>${escape(landmark)}</strong><span>${escape(directions)}</span></span>
        <span class="atlas-news-map-action">Open map <span aria-hidden="true">→</span></span>
      </a>${waypoint ? renderWaypoint(waypoint, `${name} from ${zone}`) : ''}</li>`).join('')}
    </ul>
    ${id === 'barrow-deeps' ? `<div class="atlas-news-raid-note">
      <p><strong>Opening the last three bosses.</strong> The first five drop fragments for the Brooch of the Wardens. The brooch and Watchers reputation unlock the final encounters.</p>
      <a href="#barrow-deeps-changes">Barrow Deeps hotfixes <span aria-hidden="true">→</span></a>
    </div>` : ''}
    ${factions ? `<div class="atlas-news-attunement">
      <p><strong>Drakefire Amulet required.</strong> Keep it in your bags.</p>
      <ul aria-label="Onyxia attunement walkthroughs">${factions.map(([label, fragment]) => `<li><a href="${raidGuide}${fragment}">${label} attunement <span aria-hidden="true">→</span></a></li>`).join('')}</ul>
    </div>` : ''}
    <button class="atlas-news-correction" type="button" data-open-report-issue data-correction-entity="raid-${id}" data-correction-edition="forever">Copy correction details</button>
  </article>`;
}

function articleBody() {
  return `
    <article class="atlas-news atlas-news-article">
      <header class="atlas-news-hero">
        <figure class="atlas-news-art">
          <picture>
            <source media="(max-width: 48rem)" srcset="${mobileStoryImage}">
            ${storyImage(story.images[0], 'fetchpriority="high"')}
          </picture>
          <figcaption>Mount Hyjal illustration</figcaption>
        </figure>
        <div class="atlas-news-width atlas-news-intro">
          <nav class="atlas-news-breadcrumb" aria-label="Breadcrumb"><ol>
            <li><a href="${newsPath}">${newsTitle}</a></li>
            <li aria-current="page">${escape(story.shortTitle)}</li>
          </ol></nav>
          <h1>${escape(story.title)} <span>${escape(story.subtitle)}</span></h1>
          <p class="atlas-news-lead">Find five approaches to three level 60 raids.</p>
          <p class="atlas-news-meta">Updated ${formatDate(story.modified)} <span aria-hidden="true">·</span> By ${escape(story.byline)}</p>
          <nav class="atlas-news-raid-index" aria-label="Jump to a raid"><ul>${raidLinks()}</ul></nav>
        </div>
      </header>
      <nav class="atlas-news-jumps" aria-label="On this page">
        <ul class="atlas-news-width">${sectionLinks()}</ul>
      </nav>
      <div class="atlas-news-width atlas-news-content">
        <section id="raid-entrances" aria-labelledby="raid-entrances-title" tabindex="-1">
          <div class="atlas-news-section-head">
            <h2 id="raid-entrances-title">Raid entrances</h2>
            <a href="/forever/kalimdor/">Kalimdor atlas <span aria-hidden="true">→</span></a>
          </div>
          <div class="atlas-news-raids">${raids.map(renderRaid).join('')}</div>
        </section>
        <section id="encounter-changes" aria-labelledby="encounter-changes-title" tabindex="-1">
          <p class="atlas-news-label">December 10–11</p>
          <h2 id="encounter-changes-title">Selected raid hotfixes</h2>
          <div class="atlas-news-callout">
            <strong>−25%</strong>
            <p><b>Enemy melee damage</b><br>Applies to all enemies in Barrow Deeps and Hyjal Summit.</p>
          </div>
          <div class="atlas-news-encounters">
            ${encounterChanges.map(([id, raid, changes]) => `<section class="atlas-news-encounter" id="${id}-changes" tabindex="-1" aria-labelledby="${id}-changes-title">
              <header class="atlas-news-section-head"><h3 id="${id}-changes-title">${escape(raid)}</h3><a href="#${id}">Entrances <span aria-hidden="true">↑</span></a></header>
              <dl>${changes.map(([label, detail, date]) => {
                const change = changeAnchor(id, label);
                return `<div id="${change}" data-hotfix-edition="forever"${date ? ` data-hotfix-date="${date}"` : ''}>
                  <dt><a href="#${change}">${escape(label)}</a>${date ? ` <time datetime="${date}">Dec ${date.slice(-2)}</time>` : ''}</dt><dd>${escape(detail)}</dd>
                </div>`;
              }).join('')}</dl>
            </section>`).join('')}
          </div>
        </section>
        <section id="consumables" aria-labelledby="consumables-title" tabindex="-1">
          <p class="atlas-news-label"><time datetime="2026-12-11">December 11</time></p>
          <h2 id="consumables-title">Consumables and raid prep</h2>
          <p class="atlas-news-section-lead">Stat elixirs that lasted 30 minutes now last an hour. Four raid flasks use fewer ingredients.</p>
          <table class="atlas-news-table" aria-label="Selected consumable changes">
            <thead><tr><th scope="col">Consumable</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
            <tbody>${consumableChanges.map(([label, before, after]) => `<tr id="${changeAnchor('forever-consumable', label)}" data-hotfix-edition="forever" data-hotfix-date="2026-12-11"><th scope="row">${escape(label)}</th>
              <td>${before.map(part => `<span>${escape(part)}</span>`).join(' ')}</td>
              <td>${after.map(part => `<span>${escape(part)}</span>`).join(' ')}</td></tr>`).join('')}</tbody>
          </table>
          <p class="atlas-news-crate"><strong>Damaged Undermine Supply Crate</strong> now yields more materials, including Dark Rune and Death Lotus.</p>
          <a class="atlas-news-inline-link" href="${professionsGuide}">Forever Alchemy and gathering guide <span aria-hidden="true">→</span></a>
        </section>
        <section class="atlas-news-related" aria-labelledby="atlas-news-related-title">
          <h2 id="atlas-news-related-title">Plan your next run</h2>
          <ul>${related.map(([label, detail, href]) => `<li><a href="${escape(href)}">
            <span><strong>${escape(label)}</strong><small>${escape(detail)}</small></span><span aria-hidden="true">→</span>
          </a></li>`).join('')}</ul>
        </section>
      </div>
    </article>`;
}

function renderNewsFilters() {
  const select = (id, label, values, labels, all) => `<label for="news-${id}">${label}
    <select id="news-${id}" name="${id}"><option value="">${all}</option>
      ${[...new Set(values)].map(value => `<option value="${value}">${labels[value]}</option>`).join('')}
    </select>
  </label>`;
  return `<form class="atlas-news-filters" data-news-filters hidden>
    ${select('edition', 'Edition', stories.map(entry => entry.edition), newsEditionLabels, 'All editions')}
    ${select('task', 'Topic', stories.flatMap(entry => entry.tasks), newsTaskLabels, 'All topics')}
  </form><p class="atlas-news-filter-status" data-news-status role="status" hidden></p>`;
}

function storyFilterAttributes(entry) {
  return `data-news-edition="${entry.edition}" data-news-tasks="${entry.tasks.join(' ')}"`;
}

function hubBody() {
  return `<div class="atlas-news atlas-news-hub">
    <div class="atlas-news-width atlas-news-index">
      <header class="atlas-news-hub-header">
        <h1>${newsTitle}</h1>
        <p class="atlas-news-lead">Raid updates, hotfixes and atlas routes.</p>
      </header>
      <nav class="atlas-news-raid-index atlas-news-shortcuts" aria-label="Raid entrance routes"><ul>${raidLinks(story.path)}</ul></nav>
      ${renderNewsFilters()}
      <section class="atlas-news-feature-grid" aria-label="Latest stories">
        <article class="atlas-news-feature" aria-labelledby="atlas-news-talebound-title" ${storyFilterAttributes(taleboundStory)}>
          <a class="atlas-news-feature-image" href="${taleboundStory.path}" aria-labelledby="atlas-news-talebound-title">
            ${storyImage(taleboundStory.images[0], '', '')}
          </a>
          <div class="atlas-news-feature-copy">
            <p class="atlas-news-label">${newsEditionLabels[taleboundStory.edition]} <span aria-hidden="true">·</span> ${formatDate(taleboundStory.published)}</p>
            <h2 id="atlas-news-talebound-title"><a href="${taleboundStory.path}">${escape(taleboundStory.title)} <span>${escape(taleboundStory.subtitle)}</span></a></h2>
            <p>${escape(taleboundStory.description)}</p>
          </div>
        </article>
      <article class="atlas-news-feature" aria-labelledby="atlas-news-feature-title" ${storyFilterAttributes(story)}>
        <a class="atlas-news-feature-image" href="${story.path}" aria-labelledby="atlas-news-feature-title">
          <picture>
            <source media="(max-width: 48rem)" srcset="${mobileStoryImage}">
            ${storyImage(story.images[1], '', '')}
          </picture>
        </a>
        <div class="atlas-news-feature-copy">
          <p class="atlas-news-label">${newsEditionLabels[story.edition]} <span aria-hidden="true">·</span> ${formatDate(story.published)}</p>
          <h2 id="atlas-news-feature-title"><a href="${story.path}">${escape(story.title)} <span>${escape(story.subtitle)}</span></a></h2>
          <p>Level 60 entrances for ${new Intl.ListFormat('en').format(raids.map(({ id, name }) => `<a href="${story.path}#${id}">${escape(name)}</a>`))}. See what changed for your next run.</p>
          <nav aria-label="Jump into the raid article"><ul>${sectionLinks(story.path)}</ul></nav>
        </div>
      </article>
      </section>
    </div>
  </div>`;
}

function articleSummary(entry, origin) {
  const url = new URL(entry.path, origin).href;
  return { '@type': 'NewsArticle', '@id': `${url}#article`, headline: headlineFor(entry), url };
}

function newsSchema(entry, origin, canonical, description) {
  const homeUrl = new URL('/', origin).href;
  const newsUrl = new URL(newsPath, origin).href;
  const organizationId = `${homeUrl}#organization`;
  const collectionId = `${newsUrl}#webpage`;
  const collection = { '@type': 'CollectionPage', '@id': collectionId, name: newsTitle, url: newsUrl };
  if (!entry) {
    const articles = stories.map(item => articleSummary(item, origin));
    const graph = [
      { ...collection, description, inLanguage: 'en', hasPart: articles.map(item => ({ '@id': item['@id'] })) },
      ...articles,
    ];
    return graph;
  }

  const headline = headlineFor(entry);
  const organization = { '@id': organizationId };
  const article = articleSummary(entry, origin);
  const graph = [
    {
      '@type': 'Organization',
      ...organization,
      name: entry.byline,
      url: homeUrl,
      logo: new URL('/brand/icon-512.png', origin).href,
    },
    collection,
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      name: headline,
      url: canonical,
      inLanguage: 'en',
      isPartOf: { '@id': collectionId },
      mainEntity: { '@id': article['@id'] },
      breadcrumb: { '@id': `${canonical}#breadcrumb` },
      primaryImageOfPage: new URL(entry.images[0].path, origin).href,
    },
    {
      ...article,
      description,
      inLanguage: 'en',
      datePublished: entry.published,
      ...(entry.modified ? { dateModified: entry.modified } : {}),
      articleSection: newsTitle,
      author: organization,
      publisher: organization,
      mainEntityOfPage: { '@id': `${canonical}#webpage` },
      image: entry.images.map(({ path, width, height }) => ({
        '@type': 'ImageObject', url: new URL(path, origin).href, width, height,
      })),
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonical}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: newsTitle, item: newsUrl },
        { '@type': 'ListItem', position: 2, name: entry.shortTitle, item: canonical },
      ],
    },
  ];
  return graph;
}

export function renderAtlasNewsPage(path, origin) {
  const entry = stories.find(item => item.path === path);
  if (!entry && path !== newsPath) return null;

  const canonical = new URL(path, origin).href;
  const image = entry === story
    ? { ...entry.images[0], alt: entry.imageAlt, type: 'image/webp' }
    : pageSocialCard(path);
  const pageTitle = entry ? headlineFor(entry) : newsTitle;
  const description = entry?.description ?? 'Get World of Warcraft hotfixes, raid entrance maps and event reward routes for Retail and WoW: Forever.';
  const title = `${pageTitle} · WoWCosmos`;

  return renderCataloguePage({
    page: 'Warcraft News',
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title, socialTitle: pageTitle, description, image,
      ogType: entry ? 'article' : 'website',
      keywords: entry === story
        ? ['WoW Forever hotfixes', 'Barrow Deeps', 'Hyjal Summit', 'Onyxia’s Lair']
        : entry === taleboundStory
          ? ['WoW Talebound hotfix', 'Traveling Raven', 'Silvermoon City rewards', 'Normal tales']
          : ['World of Warcraft news', 'WoW hotfixes', 'raid entrances'],
      breadcrumbs: [{ name: 'WoWCosmos', path: '/' }, { name: newsTitle, path: newsPath }],
      schema: newsSchema(entry, origin, canonical, description),
    }) + (entry ? '<meta property="article:published_time" content="' + entry.published + '">' : ''),
    assets: `<link rel="stylesheet" href="/src/atlas-news.css">
      <script type="module" src="/src/atlas-news.js"></script>`,
    body: entry === taleboundStory ? renderTaleboundNews(formatDate(entry.published)) : entry ? articleBody() : hubBody(),
  });
}
