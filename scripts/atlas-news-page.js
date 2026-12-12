import { escape } from '../src/cartography.js';
import { newsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';

export { newsPath };

const story = {
  path: `${newsPath}wow-forever-raid-entrances-hotfixes/`,
  title: 'WoW: Forever raid entrances and December 10–11 hotfixes',
  description: 'Find the entrances to Barrow Deeps, Hyjal Summit and Onyxia’s Lair, then see what changed for bosses and consumables after launch.',
  published: '2026-12-12',
  byline: 'WoWCosmos',
  image: '/social/kalimdor--mount-hyjal.png',
  imageAlt: 'The WoWCosmos atlas map of Mount Hyjal in WoW: Forever',
};

export const newsPaths = [newsPath, story.path];

const mountHyjal = '/forever/kalimdor/mount-hyjal/';
const raids = [
  {
    name: 'Barrow Deeps',
    group: '10 players · 8 bosses',
    detail: 'Agree on an entrance before you travel. All three approaches lead into the same raid.',
    routes: [
      ['Mount Hyjal map', mountHyjal],
      ['Winterspring map', '/forever/kalimdor/winterspring/'],
      ['Azshara map for Blackmaw Hold', '/forever/kalimdor/azshara/'],
    ],
  },
  {
    name: 'Hyjal Summit',
    group: '20 players · 13 bosses',
    detail: 'Meet near Nordrassil at 89.0, 32.0 on the Forever Mount Hyjal map.',
    routes: [['Mount Hyjal map', mountHyjal]],
  },
  {
    name: 'Onyxia’s Lair',
    group: '40 players',
    detail: 'Meet in Dustwallow Marsh. Every player needs to carry the Drakefire Amulet, which can stay unequipped.',
    routes: [['Dustwallow Marsh map', '/forever/kalimdor/dustwallow-marsh/']],
  },
];

const encounterChanges = [
  ['Both raids', 'Enemies in Barrow Deeps and Hyjal Summit deal 25% less melee damage.'],
  ['Chillhowl · Barrow Deeps', 'Chillhowl has 20% less health, and a single Stalagmite Upheaval can no longer hit a player twice.'],
  ['Deepscar Brutes · Barrow Deeps', 'Cleave now chains to three targets instead of five and deals 40% less damage.'],
  ['Bandalar · Hyjal Summit', 'Bandalar and the treants each have 20% less health. The Thorns aura deals 15% less damage.'],
  ['Snow Giants · Hyjal Summit', 'Frostbolt Volley hits up to 10 targets, down from 15. It comes less often and deals 20% more damage when it lands.'],
  ['Anara Chillwind · Hyjal Summit', 'Starfall now shows where it will land, and its impact comes half a second later.'],
];

function publicationDate() {
  const date = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(story.published));
  return `<time datetime="${story.published}">${date}</time>`;
}

function articleBody() {
  return `
    <article class="atlas-news">
      <header class="atlas-news-hero">
        <div class="atlas-news-width">
          <nav class="atlas-news-breadcrumb" aria-label="Breadcrumb"><a href="${newsPath}">World of Warcraft news</a></nav>
          <h1>${escape(story.title)}</h1>
          <p class="atlas-news-lead">${escape(story.description)}</p>
          <p class="atlas-news-meta">${publicationDate()} · By ${escape(story.byline)}</p>
        </div>
      </header>
      <div class="atlas-news-width atlas-news-content">
        <nav class="atlas-news-jumps" aria-label="In this article">
          <a href="#raid-entrances">Raid entrances</a>
          <a href="#encounter-changes">Encounter changes</a>
          <a href="#consumables">Consumables</a>
        </nav>
        <section id="raid-entrances" aria-labelledby="raid-entrances-title">
          <h2 id="raid-entrances-title">Choose your raid entrance</h2>
          <p class="atlas-news-prose">All three raids are open to level 60 players in WoW: Forever.</p>
          <ul class="atlas-news-raids">
            ${raids.map(({ name, group, detail, routes }) => `<li>
              <h3>${escape(name)}</h3>
              <p class="atlas-news-meta">${escape(group)}</p>
              <p>${escape(detail)}</p>
              <ul class="atlas-news-routes" aria-label="${escape(name)} atlas maps">
                ${routes.map(([label, href]) => `<li><a href="${escape(href)}">${escape(label)} <span aria-hidden="true">↗</span></a></li>`).join('')}
              </ul>
            </li>`).join('')}
          </ul>
        </section>
        <section id="encounter-changes" aria-labelledby="encounter-changes-title">
          <h2 id="encounter-changes-title">What changed on December 10</h2>
          <p class="atlas-news-prose">Barrow Deeps and Hyjal Summit now put less pressure on tanks through melee damage. In Hyjal, check the Snow Giant pulls and update your Starfall callout before your next run.</p>
          <dl class="atlas-news-changes">
            ${encounterChanges.map(([label, detail]) => `<div><dt>${escape(label)}</dt><dd>${escape(detail)}</dd></div>`).join('')}
          </dl>
        </section>
        <section id="consumables" class="atlas-news-prose" aria-labelledby="consumables-title">
          <h2 id="consumables-title">What changed for raid prep on December 11</h2>
          <p>Stat elixirs that previously lasted 30 minutes now last an hour. Winterfall Firewater and Distilled Firewater went from 20 to 30 minutes.</p>
          <p>If you’re farming for Flask of the Titans, budget 20 Gromsblood and 6 Stonescale Oil per flask. The old recipe took 30 and 10. The Damaged Undermine Supply Crate now yields more materials, with Dark Rune and Death Lotus added to its loot pool.</p>
        </section>
      </div>
    </article>`;
}

function hubBody() {
  return `
    <div class="atlas-news">
      <header class="atlas-news-hero">
        <div class="atlas-news-width">
          <h1>World of Warcraft news</h1>
          <p class="atlas-news-lead">Find out what changed in Azeroth, where to go and what to bring.</p>
        </div>
      </header>
      <section class="atlas-news-width atlas-news-content atlas-news-index" aria-label="Latest stories">
        <article>
          <p class="atlas-news-meta">${publicationDate()}</p>
          <h2><a href="${story.path}">${escape(story.title)}</a></h2>
          <p>${escape(story.description)}</p>
        </article>
      </section>
    </div>`;
}

export function renderAtlasNewsPage(path, origin) {
  const isArticle = path === story.path;
  if (!isArticle && path !== newsPath) return null;

  const canonical = new URL(path, origin).href;
  const newsUrl = new URL(newsPath, origin).href;
  const homeUrl = new URL('/', origin).href;
  const image = new URL(story.image, origin).href;
  const pageTitle = isArticle ? story.title : 'World of Warcraft news';
  const description = isArticle ? story.description : 'World of Warcraft raid, zone and patch updates with map links and practical details for your next run.';
  const title = `${pageTitle} · WoWCosmos`;
  const organization = { '@type': 'Organization', name: story.byline, url: homeUrl };
  const schema = isArticle ? {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: story.title,
    url: canonical,
    description,
    image,
    inLanguage: 'en',
    datePublished: story.published,
    author: organization,
    publisher: organization,
    mainEntityOfPage: canonical,
    isPartOf: { '@type': 'CollectionPage', name: 'World of Warcraft news', url: newsUrl },
  } : {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: pageTitle,
    url: canonical,
    description,
    inLanguage: 'en',
    hasPart: { '@type': 'NewsArticle', headline: story.title, url: new URL(story.path, origin).href },
  };
  const linkedData = JSON.stringify(schema).replaceAll('<', '\\u003c');

  return renderCataloguePage({
    page: 'Warcraft News',
    basePath: path,
    localized: false,
    head: `
      <title>${escape(title)}</title>
      <meta name="description" content="${escape(description)}">
      <link rel="canonical" href="${escape(canonical)}">
      <meta property="og:site_name" content="WoWCosmos">
      <meta property="og:type" content="${isArticle ? 'article' : 'website'}">
      <meta property="og:title" content="${escape(pageTitle)}">
      <meta property="og:description" content="${escape(description)}">
      <meta property="og:url" content="${escape(canonical)}">
      <meta property="og:image" content="${escape(image)}">
      <meta property="og:image:alt" content="${escape(story.imageAlt)}">
      ${isArticle ? `<meta property="article:published_time" content="${story.published}">` : ''}
      <meta name="twitter:card" content="summary_large_image">
      <script type="application/ld+json">${linkedData}</script>`,
    assets: '<link rel="stylesheet" href="/src/atlas-news.css">',
    body: isArticle ? articleBody() : hubBody(),
  });
}
