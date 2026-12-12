import { escape } from '../src/cartography.js';
import { newsPath } from '../src/library-paths.js';

const silvermoon = '/midnight/quelthalas/eversong-woods/silvermoon-city/';

export const taleboundStory = {
  path: `${newsPath}talebound-december-11-hotfix/`,
  title: 'Talebound’s December 11 hotfix',
  subtitle: 'What changed and where to claim rewards',
  shortTitle: 'Talebound’s December 11 hotfix',
  description: 'See what changed in all four Talebound stories, how to start a Normal run, and where to find the Traveling Raven in Silvermoon City.',
  published: '2026-12-12',
  byline: 'WoWCosmos',
  imageAlt: 'Silvermoon City on the WoWCosmos Atlas',
  images: [{ path: '/social/retail--quelthalas--eversong-woods--silvermoon-city.png', width: 1200, height: 630 }],
};

const tales = [
  ['Darkhaven', 'Witch’s Coven no longer resets Alexandre Dozsenc during his phase change. Guard blocks the crowd control from Wicked Dive. Move out of Massed Push.'],
  ['Greenthistle Wood', 'On Normal, Venomous Hop, Clobber, and Charge lose their crowd control. Granny’s Grasping Vines and Fungal Bloom are now staggered, and Mobog leaves more time between attacks.'],
  ['Greywake’s Expedition', 'On Normal, Zzyg’th loses Spiral Cyclone and Chathoa casts Gifts from Beyond three times, down from four. Chathoa pauses Spatial Tear while Gifts from Beyond is active.'],
  ['Grove of the Night Court', 'The entrance ambush bug is fixed. On Normal, Maernok’s Dread barrier is weaker, and Tilywth summons fewer Faerie Courtiers and Dryads.'],
];

const jumps = [
  ['start-a-tale', 'Start a tale'],
  ['tale-changes', 'What changed'],
  ['traveling-raven', 'Claim rewards'],
];

export function renderTaleboundNews(date) {
  const { title, subtitle, description, byline } = taleboundStory;
  return `
    <article class="atlas-news">
      <header class="atlas-news-hero">
        <div class="atlas-news-width atlas-news-masthead">
          <div class="atlas-news-intro">
            <nav class="atlas-news-breadcrumb" aria-label="Breadcrumb">
              <ol><li><a href="${newsPath}">World of Warcraft news</a></li><li aria-current="page">${escape(title)}</li></ol>
            </nav>
            <h1>${escape(title)} <span>${escape(subtitle)}</span></h1>
            <p class="atlas-news-lead">${escape(description)}</p>
            <p class="atlas-news-meta">${date} <span aria-hidden="true">·</span> By ${escape(byline)}</p>
          </div>
          <nav class="atlas-news-trail" aria-label="From a first tale to the Silvermoon reward">
            <ol>
              <li><a href="#start-a-tale"><strong>Character select</strong><small>Switch to Talebound mode</small></a></li>
              <li><a href="#tale-changes"><strong>Quillgrave</strong><small>Choose and complete a tale</small></a></li>
              <li><a href="#traveling-raven"><strong>Silvermoon City</strong><small>Visit the Traveling Raven in Retail</small></a></li>
            </ol>
          </nav>
        </div>
      </header>
      <div class="atlas-news-width atlas-news-layout">
        <nav class="atlas-news-jumps" aria-label="On this page">
          <p>On this page</p>
          <ul>${jumps.map(([id, label]) => `<li><a href="#${id}">${label}<span aria-hidden="true">↓</span></a></li>`).join('')}</ul>
        </nav>
        <div class="atlas-news-content">
          <section id="start-a-tale" aria-labelledby="start-a-tale-title" tabindex="-1">
            <h2 id="start-a-tale-title">How to start a Normal tale</h2>
            <p class="atlas-news-section-lead">At the WoW character screen, open the <strong>Mode</strong> menu and select <strong>World of Warcraft: Talebound</strong>. Create a Talebound character, finish Red Hollow, and choose a tale on Normal from Quillgrave. Talebound requires an active subscription.</p>
          </section>
          <section id="tale-changes" aria-labelledby="tale-changes-title" tabindex="-1">
            <h2 id="tale-changes-title">What changed in each tale</h2>
            <p class="atlas-news-section-lead">The December 11 hotfix eases several Normal fights and fixes encounter bugs.</p>
            <div class="atlas-news-encounters atlas-news-tales">
              ${tales.map(([name, change]) => `<div class="atlas-news-encounter">
                <h3>${escape(name)}</h3><p>${escape(change)}</p>
              </div>`).join('')}
            </div>
          </section>
          <section id="traveling-raven" aria-labelledby="traveling-raven-title" tabindex="-1">
            <h2 id="traveling-raven-title">Where to claim Talebound rewards</h2>
            <p class="atlas-news-section-lead">Complete any tale on Normal to unlock the Cache of Champion Treasures. Switch back to regular World of Warcraft at character select, then find the Traveling Raven outside the bank near Silvermoon City’s Trading Post. Talk to it to see which achievement rewards you’ve unlocked.</p>
            <ul class="atlas-news-routes">
              <li><a href="${silvermoon}"><span><strong>Open the Silvermoon City map</strong><small>Traveling Raven near the Trading Post</small></span><span aria-hidden="true">→</span></a></li>
            </ul>
            <p class="atlas-news-waypoint">Approximate TomTom waypoint <code>/way #2393 49.5 65.5 Traveling Raven</code></p>
          </section>
        </div>
      </div>
    </article>`;
}
