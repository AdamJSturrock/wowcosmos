import { talentEditionForGuide, talentEntriesForClass } from './talent-catalogue.js';
import { escape } from '../src/cartography.js';
import { atlasRootPath, classPath, classesPath, faqPath, fieldGuidePath, guidesPath, libraryPath, modelsPath, questHelpPath, talentsPath, toursPath, wowAchievementsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { guideEditions, guideRoutes } from './guide-catalogue.js';
import { instanceDirectoryPath } from './instance-directory-page.js';
import { guideLegacyAnchors } from './guide-legacy-anchors.js';
import { renderGuideClassChooser } from './guide-class-chooser.js';
import { renderMopTalentPlanner, renderTalentClassLinks, talentPlannerId } from './mop-talent-planner-page.js';
import { renderRunAnalysis } from './run-analysis-page.js';

const siteName = 'WoWCosmos';
const hubTitle = 'World of Warcraft Guides';
const hubDescription = 'Plan your next quest, dungeon or raid in Midnight, WoW Forever, Burning Crusade Classic and Mists of Pandaria Classic.';
const hubArt = '/src/lore-silvermoon.webp';
const fieldArt = '/src/social-azeroth-forever.webp';
const formatDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const achievementResource = ['WoW Achievements', wowAchievementsPath, 'Find points, rewards and objectives for Retail achievements.'];
const atlasResources = [
  ['Interactive Atlas', atlasRootPath, 'Find zones, cities and instance entrances.'],
  ['Talent Calculators', talentsPath, 'Plan your build by class, specialization and version.'],
  ['World of Warcraft Classes', classesPath, 'Compare races and talents, and explore class lore, Legion order halls and creators.'],
  ['Warcraft Lore Library', libraryPath, 'Find novels and sourcebooks by era or location.'],
  ['Audio Tours', toursPath, 'Follow Warcraft stories through the places where they happened.'],
  ['Quests', questHelpPath, 'Look up quests, follow a chain in order, or find a missing NPC.'],
  achievementResource,
  ['World of Warcraft FAQ', faqPath, 'Look up editions, travel and questing.'],
  ['Dungeon & raid maps', instanceDirectoryPath, 'Find instance maps and encounters by expansion.'],
];

const categories = [
  ['getting-started', 'Getting started', ['midnight', 'overview', 'leveling', 'skyborne', 'systems']],
  ['group-content', 'Dungeons & raids', ['attunements', 'challenge-modes', 'delves', 'dungeons', 'karazhan', 'mythic-plus', 'mythic-plus-spec-usage', 'onyxia-attunement', 'raids', 'scenarios', 'zulaman']],
  ['progression', 'Gear & professions', ['beast-mastery-hunter-gearing', 'gearing', 'legendary-cloak', 'professions', 'reputation']],
  ['character', 'Classes & PvP', ['beast-mastery-hunter', 'classes', 'proving-grounds', 'pvp', 'talent-planners']],
  ['exploration', 'World & collections', ['flying', 'housing', 'pet-battles', 'prey', 'quests', 'timeless-isle', 'world-map']],
];

function renderLinks(entries, className = 'guide-links') {
  return `<ul class="${className}">${entries.map(([label, href, description]) => `
    <li><a href="${escape(href)}"><span>${escape(label)}</span><span aria-hidden="true">→</span></a>
    ${description ? `<p>${escape(description)}</p>` : ''}</li>`).join('')}</ul>`;
}

function renderBreadcrumbs(crumbs) {
  return `<nav class="guide-breadcrumbs" aria-label="Breadcrumb"><ol>${crumbs.map(([name, href], index) =>
    `<li>${index === crumbs.length - 1 ? `<span aria-current="page">${escape(name)}</span>` : `<a href="${escape(href)}">${escape(name)}</a>`}</li>`).join('')}</ol></nav>`;
}

function renderEditionCards() {
  return `<section class="guide-wrap guide-section guide-edition-section" id="editions" aria-labelledby="guide-editions">
    <h2 id="guide-editions">Choose your edition</h2>
    <div class="guide-edition-grid">${guideEditions.map(edition => `
      <article class="guide-edition" data-edition="${edition.id}">
        <a href="${edition.path}">
          <img src="${edition.art}" alt="" width="800" height="450" loading="lazy" decoding="async">
          <div class="guide-edition-copy"><h3>${escape(edition.title)}</h3>
            <p>${escape(edition.cardDetail)}</p><span class="guide-card-arrow" aria-hidden="true">→</span>
          </div>
        </a>
      </article>`).join('')}</div>
  </section>`;
}

function renderGuideSearch(editions) {
  const slugs = new Set(editions.flatMap(edition => edition.guides.map(guide => guide.slug)));
  return `<form class="guide-controls" data-guide-search hidden role="search" aria-label="Find a guide">
    <label class="guide-search-field" for="guide-query">Search guides
      <input id="guide-query" name="q" type="search" maxlength="140" placeholder="Try Silvermoon, Mythic+ or attunements" autocomplete="off" aria-controls="guide-results">
    </label>
    ${editions.length > 1 ? `<label for="guide-filter">Edition
      <select id="guide-filter" name="edition" aria-controls="guide-results">
        <option value="">All editions</option>
        ${editions.map(edition => `<option value="${edition.id}">${escape(edition.short)}</option>`).join('')}
      </select>
    </label>` : ''}
    <label for="guide-category">Topic
      <select id="guide-category" name="topic" aria-controls="guide-results">
        <option value="">All topics</option>
        ${categories.filter(([, , topics]) => topics.some(slug => slugs.has(slug))).map(([id, label]) =>
          `<option value="${id}">${escape(label)}</option>`).join('')}
      </select>
    </label>
    <button type="submit" class="guide-find-button">Find guides</button>
  </form>`;
}

function renderTopicCard(guide) {
  const category = categories.find(([, , slugs]) => slugs.includes(guide.slug))?.[0] ?? (guide.className ? 'character' : '');
  const keywords = [guide.topic, guide.keywords, ...(guide.sections ?? []).map(section => [
    section.heading, ...(section.links ?? []).map(([label]) => label),
    ...(section.table?.rows ?? []).map(row => row[0]),
  ].join(' '))].join(' ');
  return `<li class="guide-topic" data-guide-topic data-category="${category}" data-keywords="${escape(keywords)}">
    <a href="${guide.path}">
      <h4>${escape(guide.title)}</h4><span class="guide-card-arrow" aria-hidden="true">→</span>
      <p>${escape(guide.summary)}</p>
    </a>
  </li>`;
}

function renderGuideIndex(editions, allEditions = false) {
  return `<section class="guide-wrap guide-section guide-index" id="topics" aria-labelledby="guide-topics">
    <h2 id="guide-topics" tabindex="-1">${allEditions ? 'Find a guide' : 'Browse all guides'}</h2>
    ${renderGuideSearch(editions)}
    <p class="guide-search-status" data-guide-status role="status" hidden></p>
    <div id="guide-results">
      ${editions.map(edition => `<section class="guide-topic-group" data-guide-edition="${edition.id}" data-edition="${edition.id}" aria-labelledby="topics-${edition.id}">
        <h3 id="topics-${edition.id}"${allEditions ? '' : ' class="guide-sr-only"'}>${allEditions
          ? `<a href="${edition.path}">${escape(edition.title)} <span aria-hidden="true">→</span></a>`
          : escape(edition.title)}</h3>
        <ul class="guide-topic-list">${edition.guides.map(renderTopicCard).join('')}</ul>
      </section>`).join('')}
    </div>
    <div class="guide-empty" data-guide-empty hidden>
      <p>Try a shorter search or clear the edition and topic filters.</p>
      <button type="button" data-guide-reset>Clear filters</button>
    </div>
  </section>`;
}

function renderHero({ title, description, crumbs, edition, field = false }) {
  const art = edition?.art ?? (field ? fieldArt : hubArt);
  return `<header class="guide-hero"${edition ? ` data-edition="${edition.id}"` : ''}>
    <img class="guide-hero-image" src="${art}" alt="" fetchpriority="high">
    <div class="guide-wrap guide-hero-content">
      ${renderBreadcrumbs(crumbs)}
      ${edition ? `<p class="guide-meta">${escape(edition.scope)}</p>` : ''}
      <h1>${escape(title)}</h1>
      <p class="guide-summary">${escape(description)}</p>
      <div class="guide-hero-actions">
        <a class="guide-button" href="#topics">${field ? 'Browse entries' : 'Find a guide'} <span aria-hidden="true">↓</span></a>
        ${edition ? `<a class="guide-hero-secondary" href="${edition.atlas[1]}">${escape(edition.atlas[0])} <span aria-hidden="true">→</span></a>`
          : field ? '' : `<a class="guide-hero-secondary" href="${fieldGuidePath}">Warcraft Field Guide <span aria-hidden="true">→</span></a>`}
      </div>
    </div>
  </header>`;
}

function renderHub(crumbs) {
  return `${renderHero({ title: hubTitle, description: 'Find quest routes, dungeon entrances, boss strategies and the gear to get you there.', crumbs })}
    ${renderEditionCards()}
    ${renderGuideIndex(guideEditions, true)}
    <section class="guide-wrap guide-section guide-connected" aria-labelledby="guide-resources">
      <h2 id="guide-resources">Explore the Atlas</h2>
      ${renderLinks(atlasResources)}
    </section>`;
}

function renderEdition(edition, crumbs) {
  const calculator = talentEditionForGuide(edition.id);
  const featured = edition.featured.map(slug => edition.guides.find(guide => slug === guide.slug)).filter(Boolean);
  return `${renderHero({ title: `${edition.title} Guides`, description: edition.description, crumbs, edition })}
    <section class="guide-wrap guide-section guide-featured-section" data-edition="${edition.id}" aria-labelledby="guide-featured">
      <h2 id="guide-featured">Start with these guides</h2>
      <div class="guide-featured-grid">${featured.map(guide => `<article class="guide-featured-card">
        <a href="${guide.path}">
          <img src="${escape(guide.art?.src ?? edition.art)}" alt="" width="560" height="315" loading="lazy" decoding="async">
          <div><h3>${escape(guide.title)}</h3><span class="guide-card-arrow" aria-hidden="true">→</span></div>
        </a>
      </article>`).join('')}</div>
    </section>
    ${renderGuideIndex([edition])}
    <section class="guide-wrap guide-section guide-connected" aria-labelledby="guide-more">
      <h2 id="guide-more">Explore ${escape(edition.short)}</h2>
      ${renderLinks([edition.atlas, edition.cinematic, ...(calculator ? [['Talent Calculator', calculator.path]] : []), ...(edition.id === 'retail' ? [achievementResource] : []), ...guideEditions.filter(other => other !== edition)
        .map(other => [`${other.title} guides`, other.path])])}
    </section>`;
}

function outlineFor(sections, legacyAnchors) {
  const used = new Set();
  return sections.map((section, index) => {
    const slug = section.heading.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    let id = section.id ?? slug;
    if (!id || used.has(id)) id = `section-${index + 1}-${id}`;
    used.add(id);
    return { ...section, id, aliases: legacyAnchors?.[id] ?? [] };
  });
}

export function guideSearchChapters(path) {
  const route = guideRoutes.get(path);
  const article = route?.guide ?? route?.entry;
  return outlineFor(article?.sections ?? [], guideLegacyAnchors[path]);
}

function renderList(items, tag) {
  return items?.length ? `<${tag}>${items.map(item => `<li>${escape(item)}</li>`).join('')}</${tag}>` : '';
}

function renderChecklist(checklist) {
  return `<section class="guide-checklist" id="guide-start" aria-labelledby="guide-start-title" data-guide-checklist>
    <div class="guide-checklist-header">
      <h2 id="guide-start-title">Start here</h2>
      <p data-guide-progress role="status" hidden></p>
    </div>
    <ol>${checklist.map(step => `<li><label>
      <input type="checkbox" data-guide-step hidden>
      <span>${escape(step)}</span>
    </label></li>`).join('')}</ol>
    <button type="button" data-guide-reset-checklist hidden>Reset checklist</button>
  </section>`;
}

function renderFigure(art, hero = false) {
  return `<figure class="guide-figure${hero ? ' guide-figure--hero' : ''}">
    <img src="${escape(art.src)}" alt="${escape(art.alt ?? '')}" width="${art.width ?? 800}" height="${art.height ?? 450}" ${hero ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
    ${art.caption || art.credit ? `<figcaption>${[art.caption, art.credit].filter(Boolean).map(escape).join(' · ')}</figcaption>` : ''}
  </figure>`;
}

function renderTable({ caption, columns, rows }, id) {
  return `<div class="guide-table-frame">
    <p class="guide-table-hint">Scroll for more columns <span aria-hidden="true">→</span></p>
    <div class="guide-table" data-guide-table data-columns="${columns.length}" aria-labelledby="${id}-caption">
    <table>
      <caption id="${id}-caption">${escape(caption)}</caption>
      <thead><tr>${columns.map(column => `<th scope="col">${escape(column)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([name, ...values]) => `<tr><th scope="row">${escape(name)}</th>${values.map(value => `<td>${escape(value)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
  </div></div>`;
}

function renderSection(section) {
  const id = escape(section.id);
  return `<section class="guide-chapter" id="${id}">
    ${section.aliases.map(alias => `<span id="${escape(alias)}" class="guide-anchor-alias" aria-hidden="true"></span>`).join('')}
    <h2>${escape(section.heading)} <a class="guide-permalink" href="#${id}" aria-label="Link to ${escape(section.heading)}">#</a></h2>
    ${section.paragraphs?.map(paragraph => `<p>${escape(paragraph)}</p>`).join('') ?? ''}
    ${renderList(section.steps, 'ol')}${renderList(section.bullets, 'ul')}
    ${section.table ? renderTable(section.table, id) : ''}
    ${section.art ? renderFigure(section.art) : ''}
    ${section.links?.length ? renderLinks(section.links, 'guide-context-links') : ''}
  </section>`;
}

function renderArticle({ title, summary, sections, checklist, crumbs, path, edition, topic, art, updated, quickLink, tool, feature, chooser = '', connections = [] }) {
  const outline = outlineFor(sections, guideLegacyAnchors[path]);
  const jumpLinks = [
    ...(checklist?.length ? [{ id: 'guide-start', heading: 'Start here' }] : []),
    ...(tool ? [{ id: tool.id, heading: tool.heading }] : []),
    ...(chooser ? [{ id: 'class-finder', heading: 'Class and spec finder' }] : []),
    ...outline,
    ...connections.map(({ id, heading }) => ({ id, heading })),
  ];
  return `<article class="guide-article"${edition ? ` data-edition="${edition.id}"` : ''}>
    <header class="guide-article-head">
      <div class="guide-wrap">
        ${renderBreadcrumbs(crumbs)}
        <div class="guide-article-intro">
          <div>
            <p class="guide-meta">${escape(edition?.scope ?? 'Warcraft Field Guide')}${topic && topic !== edition?.short ? ` <span aria-hidden="true">/</span> ${escape(topic)}` : ''}</p>
            <h1>${escape(title)}</h1>
            <p class="guide-summary">${escape(summary)}</p>
            <div class="guide-article-actions">
              ${quickLink ? `<a class="guide-map-shortcut" href="${escape(quickLink[1])}">${escape(quickLink[0])} <span aria-hidden="true">→</span></a>` : ''}
              ${updated ? `<p class="guide-updated">Updated <time datetime="${escape(updated)}">${formatDate.format(new Date(updated))}</time></p>` : ''}
            </div>
          </div>
          ${art ? renderFigure(art, true) : ''}
        </div>
      </div>
    </header>
    <div class="guide-wrap guide-reading-layout">
      <aside class="guide-rail">
        <nav class="guide-toc" aria-label="On this page">
          <details open data-guide-outline>
            <summary>On this page</summary>
            <ul>${jumpLinks.map(section => `<li><a href="#${escape(section.id)}">${escape(section.heading)}</a></li>`).join('')}</ul>
          </details>
        </nav>
      </aside>
      <div class="guide-prose">
        ${checklist?.length ? renderChecklist(checklist) : ''}
        ${feature ? `<p class="guide-feature"><a href="${escape(feature[1])}">${escape(feature[0])} <span aria-hidden="true">→</span></a></p>` : ''}
        ${tool?.markup ?? ''}
        ${chooser ? `<div class="guide-article-tool">${chooser}</div>` : ''}
        ${outline.map(renderSection).join('')}
        ${connections.map(({ id, heading, links }) => `<section class="guide-connected" id="${id}" aria-labelledby="${id}-title">
          <h2 id="${id}-title">${escape(heading)}</h2>
          ${renderLinks(links)}
        </section>`).join('')}
      </div>
    </div>
  </article>`;
}

function articleTool(guide, edition) {
  if (guide?.talentPlanner) return {
    id: talentPlannerId(guide.className),
    heading: 'Plan your talents',
    markup: renderMopTalentPlanner(guide.talentPlanner, edition.guides.filter(item => item.talentPlanner)),
    assets: '<link rel="stylesheet" href="/src/mop-talent-planner.css"><script type="module" src="/src/mop-talent-planner.js"></script>',
  };

  if (guide?.tool === 'spec-usage') return {
    id: 'mythic-spec-usage',
    heading: 'Analyze your runs',
    markup: renderRunAnalysis(),
    assets: '<link rel="stylesheet" href="/src/run-analysis.css"><script type="module" src="/src/run-analysis.js"></script>',
  };

  if (guide?.comparisons?.length) return {
    id: 'guide-gear-targets',
    heading: 'Gear targets by source',
    markup: `<section id="guide-gear-targets" aria-labelledby="guide-gear-heading">
      <h2 id="guide-gear-heading">Gear targets by source</h2>
      <table class="guide-gear-table" role="table" aria-labelledby="guide-gear-heading">
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Item</th><th scope="col" role="columnheader">Where to get it</th><th scope="col" role="columnheader">When to use it</th></tr></thead>
        <tbody role="rowgroup">${guide.comparisons.map(({ item, source, why }) => `<tr role="row">
          <th scope="row" role="rowheader">${escape(item)}</th>
          <td role="cell"><span class="guide-gear-label" aria-hidden="true">Source</span>${escape(source)}</td>
          <td role="cell"><span class="guide-gear-label" aria-hidden="true">When to use it</span>${escape(why)}</td>
        </tr>`).join('')}</tbody>
      </table>
    </section>`,
  };
}

function renderTalentDirectory(edition, directory, crumbs) {
  const planners = edition.guides.filter(guide => guide.talentPlanner);
  return `${renderHero({ title: directory.title, description: directory.summary, crumbs, edition })}
    <section class="guide-wrap guide-section" id="topics" data-edition="${edition.id}" aria-labelledby="talent-directory-heading">
      <h2 id="talent-directory-heading">Choose your class</h2>
      ${renderTalentClassLinks(planners)}
      <p class="guide-directory-related"><a href="${edition.guides.find(guide => guide.slug === 'classes').path}">Compare classes and roles</a> · <a href="${talentsPath}">Talent calculators for every supported version</a></p>
    </section>`;
}

function renderGuide(edition, guide, crumbs, tool) {
  const related = guide.related.map(slug => {
    const target = edition.guides.find(item => item.slug === slug);
    return [target.title, target.path];
  });
  const otherEditions = guideEditions.filter(other => other !== edition).flatMap(other => {
    const counterpart = other.guides.find(item => item.slug === guide.slug);
    return counterpart ? [[`${guide.topic} in ${other.title}`, counterpart.path]] : [];
  });
  const contextualLinks = edition.links[guide.slug] ?? [];
  const resources = [...contextualLinks, edition.atlas];
  if (['reputation', 'classes', 'raids'].includes(guide.slug)) resources.push(['Warcraft Field Guide', fieldGuidePath]);
  const quickLink = guide.quickLink ?? edition.quickLinks?.[guide.slug] ?? guide.sections.flatMap(section => section.links ?? [])
    .find(([label]) => /map\b/i.test(label)) ?? resources[0];
  const talentDirectory = edition.guides.find(item => item.type === 'talent-directory');
  const feature = talentDirectory && (guide.slug === 'classes' || guide.talentPlanner)
    ? ['Browse Mists Classic talent planners', talentDirectory.path]
    : contextualLinks.find(([, href]) => guideRoutes.get(href)?.guide);
  const calculator = talentEditionForGuide(edition.id);
  const targets = talentEntriesForClass(calculator, guide.className);
  if (!guide.talentPlanner) {
    if (guide.slug === 'classes' && calculator && !talentDirectory) resources.unshift(['Open the Talent Calculator', calculator.path]);
    for (const target of targets) {
      if (!target.specName || guide.title.startsWith(target.specName + ' ')) {
        resources.unshift([`${target.specName ?? target.className} Talent Calculator`, target.path]);
      }
    }
  }
  const chooser = guide.slug === 'classes' ? renderGuideClassChooser(edition.id, edition.guides) : '';
  return renderArticle({
    ...guide, crumbs, edition, quickLink, chooser, tool, feature,
    connections: [
      { id: 'related-guides', heading: 'Related guides', links: related },
      { id: 'linked-atlas', heading: 'Explore on WoWCosmos', links: resources },
      ...(otherEditions.length ? [{ id: 'other-editions', heading: 'Other editions', links: otherEditions }] : []),
    ],
  });
}

const fieldGuideClassLinks = {
  khadgar: ['Mage', classPath('mage')],
  'chen-stormstout': ['Monk', classPath('monk')],
  'taran-zhu': ['Monk', classPath('monk')],
  'lady-liadrin': ['Paladin', classPath('paladin')],
  'lorthemar-theron': ['Hunter traditions', classPath('hunter')],
};

function renderFieldGuide(crumbs, fieldGuide, entry, collection) {
  if (entry) {
    const classLink = fieldGuideClassLinks[entry.slug];
    const links = classLink ? [...entry.links, classLink] : entry.links;
    return renderArticle({
      ...entry, crumbs, topic: collection.title, quickLink: entry.links.find(([label]) => /map\b/i.test(label)),
      connections: [{ id: 'linked-atlas', heading: 'Explore on WoWCosmos', links }],
    });
  }
  return `${renderHero({ title: fieldGuide.title, description: fieldGuide.description, crumbs, field: true })}
    <div class="guide-wrap guide-section" id="topics">
      ${fieldGuide.collections.map(({ id, title, entries }) => `<section class="guide-field-section" aria-labelledby="field-guide-${id}">
        <h2 id="field-guide-${id}">${escape(title)}</h2>
        <div class="guide-edition-grid">${entries.map(item => `<article class="guide-edition guide-field-card">
          <a href="${item.path}">
            <img src="${escape(item.art.src)}" alt="" width="800" height="450" loading="lazy" decoding="async">
            <div class="guide-edition-copy"><h3>${escape(item.title)}</h3><span class="guide-card-arrow" aria-hidden="true">→</span><p>${escape(item.summary)}</p></div>
          </a>
          ${item.art.credit ? `<small class="guide-art-credit">${escape(item.art.credit)}</small>` : ''}
        </article>`).join('')}</div>
      </section>`).join('')}
      <section class="guide-connected" aria-labelledby="field-guide-atlas">
        <h2 id="field-guide-atlas">Explore the Atlas</h2>
        ${renderLinks([atlasResources[0], ['3D model dossiers', modelsPath, 'Inspect the characters and creatures of Warcraft.'], ...atlasResources.slice(1, 3)])}
      </section>
    </div>`;
}

function renderStructuredData({ canonical, origin, title, description, art, crumbs, article, directory, edition, fieldGuide }) {
  const absolute = path => new URL(path, origin).href;
  const breadcrumbId = `${canonical}#breadcrumbs`;
  const listId = `${canonical}#guide-list`;
  const organization = { '@type': 'Organization', name: siteName, url: absolute('/') };
  const items = (directory ? edition.guides.filter(guide => guide.talentPlanner) : edition?.guides) ?? fieldGuide?.collections.flatMap(collection => collection.entries)
    ?? [...guideEditions, guideRoutes.get(fieldGuidePath).fieldGuide];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': article ? 'Article' : 'CollectionPage',
        '@id': article ? `${canonical}#article` : canonical,
        url: canonical, description, inLanguage: 'en',
        image: { '@type': 'ImageObject', url: absolute(art.src), ...(art.caption ? { caption: art.caption } : {}) },
        ...(article ? {
          headline: title,
          author: organization,
          publisher: organization,
          mainEntityOfPage: { '@id': canonical },
          articleSection: article.topic ?? 'Warcraft Field Guide',
          ...(article.updated ? { dateModified: article.updated } : {}),
        } : {
          name: title,
          breadcrumb: { '@id': breadcrumbId },
          mainEntity: { '@id': listId },
        }),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: crumbs.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(href) })),
      },
      ...(article ? [{
        '@type': 'WebPage', '@id': canonical, url: canonical, name: title, inLanguage: 'en',
        breadcrumb: { '@id': breadcrumbId }, mainEntity: { '@id': `${canonical}#article` },
      }] : [{
        '@type': 'ItemList', '@id': listId,
        itemListElement: items.map(({ title: name, path }, index) => ({ '@type': 'ListItem', position: index + 1, name, url: absolute(path) })),
      }]),
    ],
  };
}

export function renderGuidesPage(path, origin) {
  const route = guideRoutes.get(path);
  if (!route) return null;
  const { edition, guide, fieldGuide, entry, collection } = route;
  const directory = guide?.type === 'talent-directory' ? guide : null;
  const article = directory ? null : guide ?? entry;
  const tool = articleTool(guide, edition);
  const title = directory?.title ?? article?.title ?? fieldGuide?.title ?? (edition ? `${edition.title} Guides` : hubTitle);
  const description = directory?.summary ?? article?.summary ?? fieldGuide?.description ?? edition?.description ?? hubDescription;
  const arts = article?.art ?? { src: edition?.art ?? (fieldGuide ? fieldArt : hubArt) };
  const crumbs = [['Home', '/'], ['WoW Guides', guidesPath]];
  if (edition) crumbs.push([edition.title, edition.path]);
  if (guide) crumbs.push([guide.topic, guide.path]);
  if (fieldGuide) crumbs.push([fieldGuide.title, fieldGuide.path]);
  if (entry) crumbs.push([entry.title, entry.path]);

  const canonical = new URL(path, origin).href;
  const socialTitle = `${title} · ${siteName}`;
  const keywords = [edition?.title ?? 'World of Warcraft', guide?.topic ?? entry?.title ?? 'WoW guides'];
  const structured = renderStructuredData({ canonical, origin, title, description, art: arts, crumbs, article, directory, edition, fieldGuide });

  let body;
  if (directory) body = renderTalentDirectory(edition, directory, crumbs);
  else if (guide) body = renderGuide(edition, guide, crumbs, tool);
  else if (edition) body = renderEdition(edition, crumbs);
  else if (fieldGuide) body = renderFieldGuide(crumbs, fieldGuide, entry, collection);
  else body = renderHub(crumbs);

  return renderCataloguePage({
    page: 'WoW Guides',
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title: socialTitle, description, image: pageSocialCard(path),
      ogType: article ? 'article' : 'website', schemaName: title, keywords, schema: structured,
    }) + (article?.updated ? `
<meta property="article:modified_time" content="${escape(article.updated)}">` : ''),
    assets: `<link rel="stylesheet" href="/src/guides.css">
      <script type="module" src="/src/guides.js"></script>
      ${guide?.slug === 'classes' ? '<link rel="stylesheet" href="/src/guide-class-chooser.css"><script type="module" src="/src/guide-class-chooser.js"></script>' : ''}
      ${directory ? '<link rel="stylesheet" href="/src/mop-talent-planner.css">' : ''}
      ${tool?.assets ?? ''}`,
    body: `<div class="guide-page">${body}</div>`,
  });
}
