import { escape } from '../src/cartography.js';
import { newsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderTaleboundNews, taleboundStory } from './talebound-news.js';

export { newsPath };

const newsTitle = 'World of Warcraft news';
const story = {
  path: `${newsPath}wow-forever-raid-entrances-hotfixes/`,
  title: 'WoW: Forever raid entrances',
  subtitle: '& December 10–11 hotfixes',
  shortTitle: 'Raid entrances and hotfixes',
  description: 'Find Barrow Deeps, Hyjal Summit and Onyxia’s Lair. Check the latest encounter and consumable changes before your next run.',
  published: '2026-12-12',
  byline: 'WoWCosmos',
  imageAlt: 'Fantasy illustration of an ancient tree above a lantern-lit mountain trail at dusk',
  images: [
    { path: '/src/news-forever-raids-wide.webp', width: 1280, height: 720 },
    { path: '/src/news-forever-raids-standard.webp', width: 960, height: 720 },
    { path: '/src/news-forever-raids-square.webp', width: 720, height: 720 },
  ],
};

const mobileStoryImage = '/src/news-forever-raids-mobile.webp';
const stories = [taleboundStory, story];
const headlineFor = entry => `${entry.title} ${entry.subtitle}`;

export const newsPaths = [newsPath, ...stories.map(({ path }) => path)];
export const newsImagePaths = [...stories.flatMap(entry => entry.images.map(({ path }) => path)), mobileStoryImage];

const sections = [
  ['raid-entrances', 'Raid entrances'],
  ['encounter-changes', 'Encounter changes'],
  ['consumables', 'Consumables'],
];

const mountHyjal = '/forever/kalimdor/mount-hyjal/';
const raidGuide = '/guides/forever/raids/';
const professionsGuide = '/guides/forever/professions/';
const raids = [
  {
    id: 'barrow-deeps',
    name: 'Barrow Deeps',
    group: '10 players · 8 bosses',
    detail: 'Choose one entrance and share it with your group.',
    routes: [
      ['Tainted Foothills', 'Mount Hyjal map · Take the northern ramp', mountHyjal],
      ['Lake Kel’Theril', 'Winterspring map · Ruins west of Everlook', '/forever/kalimdor/winterspring/'],
      ['Blackmaw Hold', 'Azshara map · Through the dungeon', '/forever/kalimdor/azshara/'],
    ],
  },
  {
    id: 'hyjal-summit',
    name: 'Hyjal Summit',
    group: '20 players · 13 bosses',
    detail: 'Meet near Nordrassil at the summit of Mount Hyjal.',
    waypoint: '/way 89.0 32.0 Hyjal Summit',
    routes: [['Nordrassil', 'Mount Hyjal map · 89.0, 32.0', mountHyjal]],
  },
  {
    id: 'onyxias-lair',
    name: 'Onyxia’s Lair',
    group: '40 players · 1 boss',
    detail: 'Look for the dragon-mouth cave in southern Dustwallow Marsh.',
    requirement: 'Bring the Drakefire Amulet in your bags.',
    routes: [['Wyrmbog', 'Dustwallow Marsh map', '/forever/kalimdor/dustwallow-marsh/']],
    more: ['Onyxia attunement steps', '/faq/#onyxia-attunement-forever'],
  },
];

const encounterChanges = [
  ['Barrow Deeps', [
    ['Chillhowl', 'Health drops 20% and Blizzard deals 10% less damage. A single Stalagmite Upheaval can only hit each player once.'],
    ['Deepscar Brutes', 'Cleave hits up to 3 targets instead of 5 and deals 40% less damage. War Stomp and Execute both deal 30% less.'],
    ['Elder Tangleclaw', 'The boss, all four totems and Crushing Waters have 20% less health.'],
  ]],
  ['Hyjal Summit', [
    ['Bandalar', 'Bandalar and the treants have 20% less health. Thorns deals 15% less damage.'],
    ['Snow Giants', 'Frostbolt Volley comes less often and hits up to 10 targets, down from 15. Each hit deals 20% more damage. Frost Nova deals 50% less.'],
    ['Anara Chillwind', 'Starfall marks its impact location at the end of the cast and lands half a second later than before. Anara has 20% less health.'],
  ]],
];

const consumableChanges = [
  ['Stat elixirs that lasted 30 min', '30 min', '60 min'],
  ['Winterfall and Distilled Firewater', '20 min', '30 min'],
  ['Flask of the Titans', '30 Gromsblood, 10 Stonescale Oil', '20 Gromsblood, 6 Stonescale Oil'],
  ['Flask of Distilled Wisdom', '30 Dreamfoil, 10 Icecap', '20 Dreamfoil, 6 Icecap'],
  ['Flask of Supreme Power', '30 Dreamfoil, 10 Mountain Silversage', '20 Dreamfoil, 6 Mountain Silversage'],
  ['Flask of Chromatic Resistance', '30 Icecap, 10 Mountain Silversage', '20 Icecap, 6 Mountain Silversage'],
];

const related = [
  ['Forever Kalimdor atlas', 'Find your route between zones.', '/forever/kalimdor/'],
  ['Forever raid guide', 'Plan your run and get the Drakefire Amulet.', raidGuide],
  ['Forever professions guide', 'Brush up on Alchemy and gathering.', professionsGuide],
];

function publicationDate(entry) {
  const date = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(entry.published));
  return `<time datetime="${entry.published}">${date}</time>`;
}

function storyImage(image, attributes = '', alt = story.imageAlt) {
  return `<img src="${image.path}" width="${image.width}" height="${image.height}" alt="${escape(alt)}" ${attributes}>`;
}

function renderRaid({ id, name, group, detail, routes, waypoint, requirement, more }) {
  return `<li class="atlas-news-raid" id="${id}">
    <div class="atlas-news-raid-intro">
      <p class="atlas-news-label">${escape(group)}</p>
      <h3>${escape(name)}</h3>
      <p>${escape(detail)}</p>
    </div>
    <ul class="atlas-news-routes" aria-label="${escape(name)} atlas maps">
      ${routes.map(([label, landmark, href]) => `<li>
        <a href="${escape(href)}">
          <span><strong>${escape(label)}</strong><small>${escape(landmark)}</small></span>
          <span aria-hidden="true">→</span>
        </a>
      </li>`).join('')}
    </ul>
    ${waypoint ? `<p class="atlas-news-waypoint"><code>${escape(waypoint)}</code></p>` : ''}
    ${requirement ? `<p class="atlas-news-requirement">${escape(requirement)}</p>` : ''}
    ${more ? `<a class="atlas-news-text-link" href="${escape(more[1])}">${escape(more[0])} <span aria-hidden="true">→</span></a>` : ''}
  </li>`;
}

function articleBody() {
  return `
    <article class="atlas-news">
      <header class="atlas-news-hero">
        <div class="atlas-news-width atlas-news-masthead">
          <div class="atlas-news-intro">
            <nav class="atlas-news-breadcrumb" aria-label="Breadcrumb">
              <ol>
                <li><a href="${newsPath}">${newsTitle}</a></li>
                <li aria-current="page">${escape(story.shortTitle)}</li>
              </ol>
            </nav>
            <h1>${escape(story.title)} <span>${escape(story.subtitle)}</span></h1>
            <p class="atlas-news-lead">${escape(story.description)}</p>
            <p class="atlas-news-meta">${publicationDate(story)} <span aria-hidden="true">·</span> By ${escape(story.byline)}</p>
          </div>
          <figure class="atlas-news-art">
            <picture>
              <source media="(max-width: 44rem)" srcset="${mobileStoryImage}">
              ${storyImage(story.images[0], 'fetchpriority="high"')}
            </picture>
            <figcaption>Mount Hyjal · Illustration</figcaption>
          </figure>
        </div>
      </header>
      <div class="atlas-news-width atlas-news-layout">
        <nav class="atlas-news-jumps" aria-label="On this page">
          <p>On this page</p>
          <ul>
            ${sections.map(([id, label]) => `<li><a href="#${id}">${label}<span aria-hidden="true">↓</span></a></li>`).join('')}
          </ul>
        </nav>
        <div class="atlas-news-content">
          <section id="raid-entrances" aria-labelledby="raid-entrances-title" tabindex="-1">
            <h2 id="raid-entrances-title">Find your raid entrance</h2>
            <p class="atlas-news-section-lead">All three raids require level 60.</p>
            <ul class="atlas-news-raids">${raids.map(renderRaid).join('')}</ul>
          </section>
          <section id="encounter-changes" aria-labelledby="encounter-changes-title" tabindex="-1">
            <p class="atlas-news-label">December 10–11</p>
            <h2 id="encounter-changes-title">Encounter changes</h2>
            <div class="atlas-news-callout">
              <strong>−25%</strong>
              <p><b>Enemy melee damage</b><br>Applies to all enemies in Barrow Deeps and Hyjal Summit.</p>
            </div>
            <div class="atlas-news-encounters">
              ${encounterChanges.map(([raid, changes]) => `<div class="atlas-news-encounter">
                <h3>${escape(raid)}</h3>
                <dl>${changes.map(([label, detail]) => `<div><dt>${escape(label)}</dt><dd>${escape(detail)}</dd></div>`).join('')}</dl>
              </div>`).join('')}
            </div>
            <div class="atlas-news-followup">
              <h3>December 11 follow-up</h3>
              <ul>
                <li><strong>Hyjal Summit</strong> Anara’s Starfall and Singularity deal 35% less damage and can now be resisted. Her first Starfall comes 2 seconds later.</li>
                <li><strong>Barrow Deeps</strong> Two enemies were removed from directly outside the Winterspring portal.</li>
              </ul>
            </div>
          </section>
          <section id="consumables" aria-labelledby="consumables-title" tabindex="-1">
            <p class="atlas-news-label"><time datetime="2026-12-11">December 11</time></p>
            <h2 id="consumables-title">Consumables and raid prep</h2>
            <p class="atlas-news-section-lead">Plan your buff refreshes and check the new ingredient counts before crafting.</p>
            <table class="atlas-news-table" aria-label="Selected consumable changes">
              <thead><tr><th scope="col">Consumable</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
              <tbody>${consumableChanges.map(([label, before, after]) => `<tr>
                <th scope="row">${escape(label)}</th><td>${escape(before)}</td><td>${escape(after)}</td>
              </tr>`).join('')}</tbody>
            </table>
            <p class="atlas-news-crate"><strong>Damaged Undermine Supply Crate</strong> now yields more materials, including Dark Rune and Death Lotus.</p>
          </section>
          <section class="atlas-news-related" aria-labelledby="atlas-news-related-title">
            <h2 id="atlas-news-related-title">More for your run</h2>
            <ul>${related.map(([label, detail, href]) => `<li><a href="${escape(href)}">
              <span><strong>${escape(label)}</strong><small>${escape(detail)}</small></span><span aria-hidden="true">→</span>
            </a></li>`).join('')}</ul>
          </section>
        </div>
      </div>
    </article>`;
}

function hubBody() {
  return `
    <div class="atlas-news">
      <header class="atlas-news-hub-header">
        <div class="atlas-news-width">
          <h1>${newsTitle}</h1>
          <p class="atlas-news-lead">Raid updates, hotfixes and atlas routes for your next run.</p>
        </div>
      </header>
      <section class="atlas-news-width atlas-news-index" aria-label="Latest stories">
        ${stories.map(entry => `<article>
          <a class="atlas-news-feature" href="${entry.path}">
            ${storyImage(entry.images[1] ?? entry.images[0], '', '')}
            <div>
              <p class="atlas-news-label">${publicationDate(entry)}</p>
              <h2>${escape(headlineFor(entry))}</h2>
              <p>${escape(entry.description)}</p>
              <span class="atlas-news-feature-action">Read the article <span aria-hidden="true">→</span></span>
            </div>
          </a>
        </article>`).join('')}
      </section>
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
    return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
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
    },
    {
      ...article,
      description,
      inLanguage: 'en',
      datePublished: entry.published,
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
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
}

export function renderAtlasNewsPage(path, origin) {
  const entry = stories.find(item => item.path === path);
  if (!entry && path !== newsPath) return null;

  const canonical = new URL(path, origin).href;
  const { images, imageAlt } = entry ?? stories[0];
  const { path: imagePath, width, height } = images[0];
  const image = new URL(imagePath, origin).href;
  const pageTitle = entry ? headlineFor(entry) : newsTitle;
  const description = entry?.description ?? 'World of Warcraft raid updates, hotfixes and atlas routes for your next run.';
  const title = `${pageTitle} · WoWCosmos`;

  return renderCataloguePage({
    page: 'Warcraft News',
    basePath: path,
    localized: false,
    head: `
      <title>${escape(title)}</title>
      <meta name="description" content="${escape(description)}">
      <link rel="canonical" href="${escape(canonical)}">
      <meta property="og:site_name" content="WoWCosmos">
      <meta property="og:type" content="${entry ? 'article' : 'website'}">
      <meta property="og:title" content="${escape(pageTitle)}">
      <meta property="og:description" content="${escape(description)}">
      <meta property="og:url" content="${escape(canonical)}">
      <meta property="og:image" content="${escape(image)}">
      <meta property="og:image:width" content="${width}">
      <meta property="og:image:height" content="${height}">
      <meta property="og:image:alt" content="${escape(imageAlt)}">
      ${entry ? `<meta property="article:published_time" content="${entry.published}">` : ''}
      <meta name="twitter:card" content="summary_large_image">
      <meta name="twitter:image" content="${escape(image)}">
      <meta name="twitter:image:alt" content="${escape(imageAlt)}">
      <script type="application/ld+json">${newsSchema(entry, origin, canonical, description)}</script>`,
    assets: '<link rel="stylesheet" href="/src/atlas-news.css">',
    body: entry === taleboundStory ? renderTaleboundNews(publicationDate(entry)) : entry ? articleBody() : hubBody(),
  });
}
