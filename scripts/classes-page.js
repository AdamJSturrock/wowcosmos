import { talentEditionForGuide, talentEntriesForClass } from './talent-catalogue.js';
import { escape } from '../src/cartography.js';
import { archiveWorkById, archiveWorkPath } from '../src/archives-catalog.js';
import { bookPath, guidesPath, talentsPath, videoWatchPath } from '../src/library-paths.js';
import { videoById } from '../src/lore-videos.js';
import { classEditions } from './class-availability.js';
import { classArtPath, classById, classByPath, classRanges, classRoles, classes, classesPath } from './class-catalogue.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { libraryBookForPath } from './library-catalog.js';
import { pageSocialCard } from './page-social-cards.js';

const indexTitle = 'World of Warcraft Classes';
const indexDescription = 'Explore all 13 WoW classes. Compare races, talents and guides across five versions, then discover their lore, order halls and Twitch creators.';
const sectionLinks = [
  ['play', 'Play'], ['story', 'Story'], ['legion', 'Legion'], ['places', 'Atlas'], ['media', 'Read & watch'], ['creators', 'Creators'],
];

function arrow() {
  return '<span aria-hidden="true">↗</span>';
}

function link(label, path, className = 'class-link') {
  return `<a class="${className}" href="${escape(path)}">${escape(label)} ${arrow()}</a>`;
}

function breadcrumbs(crumbs) {
  return `<nav class="class-breadcrumb" aria-label="Breadcrumb"><ol>${crumbs.map(({ name, path }, index) =>
    `<li>${index === crumbs.length - 1 ? `<span aria-current="page">${escape(name)}</span>` : `<a href="${escape(path)}">${escape(name)}</a>`}</li>`).join('')}</ol></nav>`;
}

function roleList(roles) {
  return `<ul class="class-roles" aria-label="Combat roles">${roles.map(role => `<li>${classRoles[role]}</li>`).join('')}</ul>`;
}

function heroPicture(id) {
  const thumb = classArtPath(id, 'portrait');
  const medium = classArtPath(id, 'medium');
  const hero = classArtPath(id);
  return `<picture class="class-hero-art">
    <source media="(max-width: 650px)" srcset="${thumb}">
    <img src="${hero}" srcset="${medium} 896w, ${hero} 1536w" sizes="100vw" width="1536" height="1024" alt="" fetchpriority="high" decoding="async">
  </picture>`;
}

function renderHero(entry, crumbs) {
  const id = entry?.id ?? 'classes';
  const title = entry?.name ?? indexTitle;
  const copy = entry?.deck ?? 'Choose your class, find where you can play it, and follow its story across Azeroth.';
  const actions = entry
    ? link('Check races and talents', '#play', 'class-button') + link('Explore ' + entry.places[0][0], entry.places[0][1], 'class-button class-button-secondary')
    : link('Browse classes', '#class-list', 'class-button') + link('Talent calculators', talentsPath, 'class-button class-button-secondary');
  const facts = entry ? `<div class="class-hero-facts">${roleList(entry.editions[0].roles)}<span>${escape(entry.armour)}</span>
    <span>Introduced in <a href="${escape(entry.debut[2])}">${escape(entry.debut[0])}</a></span></div>` : '';
  return `<header class="class-hero${entry ? '' : ' class-hero-directory'}">
    ${heroPicture(id)}
    <div class="class-width class-hero-shell">
      ${breadcrumbs(crumbs)}
      <div class="class-hero-copy">
        <h1>${escape(title)}</h1>
        <p>${escape(copy)}</p>
        <div class="class-actions">${actions}</div>
        ${facts}
      </div>
      ${entry ? `<a class="class-art-caption" href="${escape(entry.places[0][1])}">${escape(entry.places[0][0])} ${arrow()}</a>` : ''}
    </div>
  </header>`;
}

function renderDirectory(crumbs) {
  return `${renderHero(null, crumbs)}
    <section class="class-width class-section class-directory" id="class-list" aria-labelledby="class-list-title" data-class-directory>
      <h2 id="class-list-title">Find your class</h2>
      <form class="class-filters" role="search" hidden>
        <label>Class or specialization<input name="query" type="search" placeholder="Try Druid or Devourer" aria-controls="class-cards" autocomplete="off"></label>
        <label>Role<select name="role" aria-controls="class-cards"><option value="">All roles</option>
          ${Object.entries(classRoles).map(([id, title]) => `<option value="${id}">${title}</option>`).join('')}
        </select></label>
        <label>Game version<select name="edition" aria-controls="class-cards"><option value="">All game versions</option>
          ${classEditions.map(({ id, title }) => `<option value="${id}">${title}</option>`).join('')}
        </select></label>
        <button class="class-quiet-button" type="reset">Clear filters</button>
      </form>
      <p data-class-results role="status" class="class-results" hidden></p>
      <ul class="class-directory-grid" id="class-cards" role="list">
        ${classes.map(entry => {
          const filterData = Object.fromEntries(entry.editions.filter(edition => edition.races.length).map(edition => [
            edition.id, { roles: edition.roles, specs: edition.specs.map(spec => spec.title) },
          ]));
          return `<li data-class-card data-class-info="${escape(JSON.stringify(filterData))}"
            data-class-keywords="${escape(entry.name + ' ' + entry.aliases)}" style="--class-accent:${entry.accent}">
            <a class="class-directory-card" href="${entry.path}" data-class-path="${entry.path}">
              <img src="${classArtPath(entry.id, 'card')}" alt="" width="432" height="288" loading="lazy" decoding="async">
              <div class="class-directory-copy">
                <h3>${escape(entry.name)}</h3>
                <p>${escape(entry.deck)}</p>
                <span data-card-roles>${entry.editions[0].roles.map(role => classRoles[role]).join(' · ')}</span>
                ${arrow()}
              </div>
            </a>
          </li>`;
        }).join('')}
      </ul>
    </section>`;
}

function renderSpec(edition, spec, calculators) {
  const specGuide = edition.guides.find(guide => !guide.talentPlanner && guide.topic.startsWith(spec.title));
  const calculator = calculators.find(target => target.specName === spec.title);
  return `<article class="class-panel">
    <div class="class-spec-type">${classRoles[spec.role]} <span aria-hidden="true">·</span> ${classRanges[spec.range]}</div>
    <h4>${escape(spec.title)}</h4>
    <p>${escape(spec.description)}</p>
    ${calculator ? link('Plan talents', calculator.path) : ''}
    ${specGuide ? link(specGuide.topic, specGuide.path) : ''}
  </article>`;
}

function renderEdition(entry, edition) {
  const available = entry.editions.filter(version => version.races.length);
  if (!edition.races.length) {
    return `<section class="class-edition class-edition-empty class-panel" id="play-${edition.id}" data-class-edition="${edition.id}" aria-labelledby="edition-${edition.id}">
      <h3 id="edition-${edition.id}">${escape(edition.title)}</h3>
      <p>${escape(entry.name)} isn’t playable in this version. It was introduced in ${escape(entry.debut[0])}.</p>
      <div class="class-actions">
        ${available.map(other => link('See ' + other.label, '#play-' + other.id)).join('')}
        ${link('Browse classes in ' + edition.label, classesPath + '?edition=' + edition.id + '#class-list')}
      </div>
    </section>`;
  }
  const planner = edition.guides.find(guide => guide.talentPlanner);
  const calculators = talentEntriesForClass(talentEditionForGuide(edition.id), entry.name);
  const generalCalculator = calculators.length === 1 ? calculators[0] : null;
  const guides = edition.guides.filter(guide => !guide.talentPlanner);
  const chooseFaction = edition.races.some(group => group.faction === 'Faction choice');
  const alliance = chooseFaction || edition.races.some(group => group.faction === 'Alliance');
  const horde = chooseFaction || edition.races.some(group => group.faction === 'Horde');
  const factions = alliance && horde ? 'Alliance and Horde' : alliance ? 'Alliance' : 'Horde';
  return `<section class="class-edition" id="play-${edition.id}" data-class-edition="${edition.id}" aria-labelledby="edition-${edition.id}">
    <div class="class-edition-title">
      <h3 id="edition-${edition.id}">${escape(edition.title)}</h3>
      <div class="class-actions">
        ${link('Playable races', '#races-' + edition.id)}
        ${generalCalculator ? link('Open Talent Calculator', generalCalculator.path) : edition.overview ? link('Class guide', edition.overview) : ''}
      </div>
    </div>
    <div id="talents-${edition.id}">
      <h4 class="class-subtitle">${escape(edition.talents)}</h4>
      <div class="class-spec-grid">${edition.specs.map(spec => renderSpec(edition, spec, calculators)).join('')}</div>
    </div>
    <div class="class-edition-details">
      <div class="class-panel class-races" id="races-${edition.id}">
        <h4>Playable races</h4>
        <p class="class-faction-summary">${factions}</p>
        <dl>
          ${edition.races.map(({ faction, races }) => `<div><dt>${escape(faction)}</dt><dd>${escape(races.join(', '))}</dd></div>`).join('')}
        </dl>
        ${edition.note ? `<p>${escape(edition.note)}</p>` : ''}
      </div>
      <div class="class-panel class-guide-links">
        <h4>Guides and talents</h4>
        <ul>
          ${planner ? `<li>${link(entry.name + ' talent planner', planner.path)}</li>` : ''}
          ${guides.map(guide => `<li>${link(guide.topic, guide.path)}</li>`).join('')}
          ${edition.overview ? `<li>${link(edition.label + ' class overview', edition.overview)}</li>` : `<li>${link('Explore Classic Era', '/classic/')}</li>`}
        </ul>
      </div>
    </div>
  </section>`;
}

function renderPlay(entry) {
  return `<section class="class-section" id="play" aria-labelledby="class-play-title" data-class-play>
    <div class="class-section-header">
      <h2 id="class-play-title">Play ${escape(entry.name)}</h2>
      <label class="class-version" data-edition-picker hidden>Game version
        <select aria-controls="class-editions">${entry.editions.map(({ id, title }) => `<option value="${id}">${escape(title)}</option>`).join('')}</select>
      </label>
    </div>
    <nav class="class-version-links" aria-label="Game versions" data-edition-links>
      ${entry.editions.map(({ id, label }) => `<a href="#play-${id}">${escape(label)}</a>`).join('')}
    </nav>
    <p class="class-visually-hidden" role="status" data-edition-status></p>
    <div id="class-editions">${entry.editions.map(edition => renderEdition(entry, edition)).join('')}</div>
  </section>`;
}

function renderStory(entry) {
  const [expansion, year, url] = entry.debut;
  return `<section class="class-section class-story" id="story" aria-labelledby="class-story-title">
    <h2 id="class-story-title">${escape(entry.name)} lore</h2>
    <div class="class-story-grid">
      <div class="class-prose">${entry.intro.map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}</div>
      <div class="class-panel class-timeline">
        <h3>Playable history</h3>
        <ol><li><time datetime="${year}">${year}</time> <span>Introduced in <a href="${escape(url)}">${escape(expansion)}</a>.</span></li>
          ${entry.history.map(([date, event]) => `<li><time datetime="${date}">${date}</time> <span>${escape(event)}</span></li>`).join('')}
        </ol>
      </div>
    </div>
    <div class="class-subsection" id="characters">
      <h3>Characters and orders</h3>
      <div class="class-person-grid">${entry.people.map(([name, caption, path]) => `<article class="class-panel"><h4>
        ${path ? link(name, path) : escape(name)}</h4><p>${escape(caption)}</p></article>`).join('')}</div>
    </div>
  </section>`;
}

function renderLegion(entry) {
  const order = entry.legion;
  if (!order) return `<section class="class-section" id="legion" aria-labelledby="class-legion-title">
    <h2 id="class-legion-title">Order hall and artifacts</h2>
    <div class="class-panel class-order">
      <div><h3>The dracthyr’s Forbidden Reach</h3>
        <p>Evokers debuted in Dragonflight, after Legion’s order hall campaigns. Their story begins with the weyrns and training grounds of the Forbidden Reach.</p>
        ${link('Explore the Forbidden Reach', entry.places[0][1])}
      </div>
    </div>
  </section>`;
  return `<section class="class-section" id="legion" aria-labelledby="class-legion-title">
    <h2 id="class-legion-title">Legion order hall and artifacts</h2>
    <div class="class-panel class-order">
      <div><span class="class-spec-type">${escape(order.order)}</span>
        <h3>${escape(order.hall)}</h3>
        <p class="class-order-location">${escape(order.location)}</p>
        <p>${escape(order.story)}</p>
        ${order.map ? link('Explore ' + order.map[0], order.map[1]) : ''}
      </div>
      <a class="class-order-era" href="/legion/">Legion ${arrow()}</a>
    </div>
    <div class="class-subsection">
      <h3>Artifact weapons</h3>
      <div class="class-weapon-grid">${order.artifacts.map(([spec, name, description, model]) => `<article class="class-panel">
        <div class="class-spec-type">${escape(spec)}</div><h4>${escape(name)}</h4><p>${escape(description)}</p>
        ${model ? link('Inspect in 3D', model) : ''}
      </article>`).join('')}</div>
      ${order.note ? `<p class="class-muted">${escape(order.note)}</p>` : ''}
    </div>
  </section>`;
}

function renderPlaces(entry) {
  return `<section class="class-section" id="places" aria-labelledby="class-places-title">
    <h2 id="class-places-title">Places on the Atlas</h2>
    <div class="class-places-grid">
      ${entry.places.map(([name, path, description], index) => `<a class="class-panel class-place" href="${escape(path)}">
        ${index === 0 ? `<img src="${classArtPath(entry.id, 'card')}" alt="" width="432" height="288" loading="lazy" decoding="async">` : ''}
        <div><h3>${escape(name)} ${arrow()}</h3><p>${escape(description)}</p></div>
      </a>`).join('')}
    </div>
  </section>`;
}

function workLink(kind, id) {
  if (kind === 'archive') {
    const work = archiveWorkById.get(id);
    return { title: work.title, type: work.origin === 'fan' ? 'Machinima' : 'From Azeroth Archives', url: archiveWorkPath(id) };
  }
  if (kind === 'video') return { title: videoById.get(id).title, type: 'Cinematic', url: videoWatchPath(id) };
  const url = bookPath(id);
  return { title: libraryBookForPath(url).title, type: 'Book', url };
}

function renderMedia(entry) {
  return `<section class="class-section" id="media" aria-labelledby="class-media-title">
    <h2 id="class-media-title">Read and watch</h2>
    <div class="class-media-grid">
      ${entry.works.map(([kind, id, description]) => {
        const { title, type, url } = workLink(kind, id);
        return `<article class="class-panel"><div class="class-spec-type">${escape(type)}</div>
          <h3>${link(title, url)}</h3><p>${escape(description)}</p></article>`;
      }).join('')}
    </div>
  </section>`;
}

function renderCreators(entry) {
  return `<section class="class-section" id="creators" aria-labelledby="class-creators-title">
    <h2 id="class-creators-title">Watch ${escape(entry.name)} creators</h2>
    <div class="class-creator-grid">${entry.creators.map(([name, handle, focus, description]) =>
      `<article class="class-panel class-creator">
        <div><span class="class-spec-type">${escape(focus)}</span><h3>${escape(name)}</h3><p>${escape(description)}</p></div>
        <a class="class-button class-button-secondary" href="https://www.twitch.tv/${escape(handle)}" target="_blank" rel="noopener noreferrer">Watch on Twitch ${arrow()}<span class="class-visually-hidden"> · ${escape(name)} (opens in a new tab)</span></a>
      </article>`).join('')}</div>
  </section>`;
}

function renderDetail(entry, crumbs) {
  return `${renderHero(entry, crumbs)}
    <nav class="class-jump" aria-label="On this page"><div class="class-width">
      ${sectionLinks.map(([id, label]) => `<a href="#${id}">${escape(label)}</a>`).join('')}
      <a class="class-jump-directory" href="${classesPath}">All classes ${arrow()}</a>
    </div></nav>
    <div class="class-width class-detail">
      ${renderPlay(entry)}
      ${renderStory(entry)}
      ${renderLegion(entry)}
      ${renderPlaces(entry)}
      ${renderMedia(entry)}
      ${renderCreators(entry)}
      <nav class="class-section class-related" aria-labelledby="class-related-title">
        <h2 id="class-related-title">Explore another class</h2>
        <div class="class-actions">${entry.related.map(id => { const related = classById.get(id); return link(related.name, related.path, 'class-button class-button-secondary'); }).join('')}
          ${link('All classes', classesPath)}</div>
      </nav>
    </div>`;
}

export function renderClassesPage(path, origin) {
  const entry = classByPath.get(path);
  if (!entry && path !== classesPath) return null;
  const title = entry ? entry.name + ' Class' : indexTitle;
  const description = entry ? entry.deck + ' Explore ' + entry.name + ' races, talents, lore, artifacts and Twitch creators.' : indexDescription;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Classes', path: classesPath }];
  if (entry) crumbs.push({ name: entry.name, path });
  const keywords = entry
    ? ['WoW ' + entry.name, entry.name + ' races', entry.name + ' talents', entry.name + ' class hall']
    : ['WoW classes', 'World of Warcraft classes', 'WoW races and classes', 'WoW class guides'];
  const listId = new URL(classesPath + '#class-list', origin).href;
  const schema = entry ? [] : [{
    '@type': 'ItemList',
    '@id': listId,
    itemListElement: classes.map((item, index) => ({
      '@type': 'ListItem', position: index + 1, name: item.name, url: new URL(item.path, origin).href,
    })),
  }];
  return renderCataloguePage({
    page: 'Classes',
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title: title + ' | WoWCosmos', description, image: pageSocialCard(path),
      schemaName: title, breadcrumbs: crumbs, keywords, schema, pageType: entry ? 'WebPage' : 'CollectionPage',
      mainEntity: entry ? undefined : { '@id': listId },
    }),
    assets: '<link rel="stylesheet" href="/src/classes.css"><script type="module" src="/src/classes.js"></script>',
    body: `<div class="class-page"${entry ? ` style="--class-accent:${entry.accent}"` : ''}>
      ${entry ? renderDetail(entry, crumbs) : renderDirectory(crumbs)}</div>`,
  });
}
