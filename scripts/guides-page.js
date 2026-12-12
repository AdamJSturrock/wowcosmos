import { escape } from '../src/cartography.js';
import { atlasRootPath, faqPath, fieldGuidePath, guidesPath, libraryPath, modelsPath, questHelpPath, toursPath, wowAchievementsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { guideEditions, guideRoutes } from './guide-catalogue.js';
import { renderGuideClassChooser } from './guide-class-chooser.js';
import { renderMopTalentPlanner, talentPlannerId } from './mop-talent-planner-page.js';
import { renderRunAnalysis } from './run-analysis-page.js';

const siteName = 'WoWCosmos';
const hubTitle = 'World of Warcraft Guides';
const hubDescription = 'Find guides for Retail Midnight, WoW Forever, Burning Crusade Classic and Mists of Pandaria Classic.';
const achievementResource = ['WoW Achievements', wowAchievementsPath, 'Find points, rewards and objectives for Retail achievements.'];
const atlasResources = [
  achievementResource,
  ['Interactive Atlas', atlasRootPath, 'See zones, cities and dungeon entrances in their game era.'],
  ['Warcraft Lore Library', libraryPath, 'Find novels and sourcebooks by story, era or location.'],
  ['Audio Tours', toursPath, 'Follow Warcraft’s stories through the places where they happened.'],
  ['Quest help', questHelpPath, 'Find objectives, missing NPCs, and help with quests that get stuck.'],
  ['World of Warcraft FAQ', faqPath, 'Look up answers about editions, travel and questing.'],
];

function renderLinks(entries) {
  return `<ul class="guide-links">${entries.map(([label, href, description]) => `
    <li><a href="${escape(href)}"><span>${escape(label)}</span><span aria-hidden="true">↗</span></a>
    ${description ? `<p>${escape(description)}</p>` : ''}</li>`).join('')}</ul>`;
}

function renderBreadcrumbs(crumbs) {
  return `<nav class="guide-breadcrumbs" aria-label="Breadcrumb"><ol>${crumbs.map(([name, href], index) =>
    `<li>${index === crumbs.length - 1 ? `<span aria-current="page">${escape(name)}</span>` : `<a href="${escape(href)}">${escape(name)}</a>`}</li>`).join('')}</ol></nav>`;
}

function renderCard(edition) {
  const links = edition.featured.map(slug => {
    const guide = edition.guides.find(item => item.slug === slug);
    return [guide.topic, guide.path];
  });
  return `<article class="guide-edition" data-edition="${edition.id}">
    <img src="${edition.art}" alt="" width="800" height="450" loading="lazy" decoding="async">
    <div class="guide-edition-copy">
      <h3><a href="${edition.path}">${escape(edition.title)}</a></h3>
      <p>${escape(edition.description)}</p>
      <ul class="guide-quicklinks" aria-label="${escape(edition.title)} highlights">${links.map(([label, href]) =>
        `<li><a href="${href}">${escape(label)}</a></li>`).join('')}</ul>
    </div>
  </article>`;
}

function renderGuideSearch(editions) {
  return `<form class="guide-controls" data-guide-search hidden role="search">
    <label class="guide-search-field" for="guide-query">Search guides
      <input id="guide-query" name="q" type="search" maxlength="140" placeholder="Try Mythic+, Skyborne or attunements" autocomplete="off" aria-controls="guide-results">
    </label>
    ${editions.length > 1 ? `<label for="guide-filter">Game edition
      <select id="guide-filter" name="edition" aria-controls="guide-results">
        <option value="">All editions</option>
        ${editions.map(edition => `<option value="${edition.id}">${escape(edition.title)}</option>`).join('')}
      </select>
    </label>` : ''}
    <button type="submit" class="guide-find-button">Find guides</button>
  </form>`;
}

function renderGuideIndex(editions, allEditions = false) {
  return `<section class="guide-wrap guide-section" id="topics" aria-labelledby="guide-topics">
    <div class="guide-section-head">
      <h2 id="guide-topics" tabindex="-1">${allEditions ? 'Browse by topic' : 'Explore the guides'}</h2>
      ${allEditions ? '' : renderGuideSearch(editions)}
    </div>
    <p class="guide-search-status" data-guide-status role="status" hidden></p>
    <div id="guide-results">
      ${editions.map(edition => `<section class="guide-topic-group" data-guide-edition="${edition.id}" aria-label="${escape(edition.title)}">
        ${allEditions ? `<h3><a href="${edition.path}">${escape(edition.title)}</a></h3>` : ''}
        <ul class="guide-topic-list">${edition.guides.map(guide => `<li class="guide-topic" data-guide-topic data-keywords="${escape([
          edition.title, guide.topic, guide.keywords, ...(guide.sections ?? []).map(section => section.heading), ...(guide.checklist ?? []),
        ].join(' '))}">
          <a href="${guide.path}">${escape(guide.title)} <span aria-hidden="true">→</span></a>
          <p>${escape(guide.summary)}</p>
        </li>`).join('')}</ul>
      </section>`).join('')}
    </div>
    <div class="guide-empty" data-guide-empty hidden>
      <p>Try a shorter search or choose another edition.</p>
      <button type="button" data-guide-reset>Clear filters</button>
    </div>
  </section>`;
}

function renderHero({ title, description, crumbs, edition, field = false, search = '' }) {
  return `<header class="guide-hero${edition ? ' guide-hero--edition' : ''}"${edition ? ` data-edition="${edition.id}"` : ''}>
    <img class="guide-hero-image" src="${edition?.art ?? (field ? '/src/social-azeroth-forever.webp' : '/src/social-galaxy-midnight.webp')}" alt="" fetchpriority="high">
    <div class="guide-wrap guide-hero-content">
      ${renderBreadcrumbs(crumbs)}
      <h1>${escape(title)}</h1>
      <p>${escape(description)}</p>
      ${edition ? `<a class="guide-button" href="${edition.atlas[1]}">${escape(edition.atlas[0])} <span aria-hidden="true">↗</span></a>`
        : `<div class="guide-hero-actions">
          <a class="guide-button" href="#topics"${field ? '' : ' data-guide-browse'}>${field ? 'Explore entries' : 'Find a guide'} <span aria-hidden="true">↓</span></a>
          ${field ? '' : `<a class="guide-hero-secondary" href="${fieldGuidePath}">Warcraft Field Guide <span aria-hidden="true">→</span></a>`}
        </div>`}
      ${search}
    </div>
  </header>`;
}

function renderHub(crumbs, fieldGuide) {
  return `${renderHero({ title: hubTitle, description: hubDescription, crumbs, search: renderGuideSearch(guideEditions) })}
    <section class="guide-wrap guide-section" aria-labelledby="guide-editions" data-guide-edition-cards>
      <div class="guide-section-head"><h2 id="guide-editions">Choose your game edition</h2></div>
      <div class="guide-edition-grid">${guideEditions.map(renderCard).join('')}</div>
    </section>
    ${renderGuideIndex(guideEditions, true)}
    <section class="guide-wrap guide-section guide-connected" aria-labelledby="guide-resources">
      <h2 id="guide-resources">Explore the world behind the game</h2>
      ${renderLinks([fieldGuide, ...atlasResources])}
    </section>`;
}

function renderEdition(edition, crumbs) {
  return `${renderHero({ title: `${edition.title} Guides`, description: edition.description, crumbs, edition })}
    ${renderGuideIndex([edition])}
    <section class="guide-wrap guide-section guide-connected" aria-labelledby="guide-more">
      <h2 id="guide-more">Explore ${escape(edition.short)}</h2>
      ${renderLinks([edition.atlas, edition.cinematic, ...(edition.id === 'retail' ? [achievementResource] : []), ...guideEditions.filter(other => other !== edition)
        .map(other => [`${other.title} guides`, other.path])])}
    </section>`;
}

function sectionId(heading, index) {
  const slug = heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `section-${index + 1}${slug ? `-${slug}` : ''}`;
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

function renderArticle({ title, summary, sections, checklist, crumbs, edition, art, quickLink, tool, beforeSections = '', afterSections = '' }) {
  const outline = sections.map((section, index) => ({ ...section, id: sectionId(section.heading, index) }));
  const jumpLinks = [
    ...(checklist?.length ? [{ id: 'guide-start', heading: 'Start here' }] : []),
    ...(tool ? [{ id: tool.id, heading: tool.heading }] : []),
    ...outline,
  ];
  return `<article class="guide-article"${edition ? ` data-edition="${edition.id}"` : ''}>
    <header class="guide-article-head">
      ${edition ? `<img class="guide-hero-image" src="${edition.art}" alt="" fetchpriority="high">` : ''}
      <div class="guide-wrap guide-article-intro">${renderBreadcrumbs(crumbs)}
        <h1>${escape(title)}</h1><p>${escape(summary)}</p>
        ${edition?.scope ? `<p class="guide-version">${escape(edition.scope)}</p>` : ''}
      </div>
    </header>
    <div class="guide-wrap guide-reading-layout">
      <aside class="guide-rail">
        <nav class="guide-toc" aria-label="On this page">
          <details open data-guide-outline>
            <summary>On this page</summary>
            <ul>${jumpLinks.map(section => `<li><a href="#${section.id}">${escape(section.heading)}</a></li>`).join('')}</ul>
          </details>
        </nav>
        ${quickLink ? `<a class="guide-map-shortcut" href="${escape(quickLink[1])}">${escape(quickLink[0])} <span aria-hidden="true">↗</span></a>` : ''}
      </aside>
      <div class="guide-prose">
        ${checklist?.length ? renderChecklist(checklist) : ''}
        ${art ? `<figure class="guide-figure">
          <img src="${escape(art.src)}" alt="${escape(art.caption)}" width="800" height="450" decoding="async">
          <figcaption>${escape(art.caption)} · ${escape(art.credit)}</figcaption>
        </figure>` : ''}
        ${beforeSections}
        ${tool?.markup ?? ''}
        ${outline.map(section => `<section id="${section.id}"><h2>${escape(section.heading)}</h2>
          ${section.paragraphs?.map(paragraph => `<p>${escape(paragraph)}</p>`).join('') ?? ''}
          ${renderList(section.steps, 'ol')}${renderList(section.bullets, 'ul')}
        </section>`).join('')}
        ${afterSections}
      </div>
    </div>
  </article>`;
}

function renderTalentDirectory(edition, directory, crumbs) {
  return `<header class="guide-article-head" data-edition="${edition.id}">
    <img class="guide-hero-image" src="${edition.art}" alt="" fetchpriority="high">
    <div class="guide-wrap guide-article-intro">${renderBreadcrumbs(crumbs)}
      <h1>${escape(directory.title)}</h1><p>${escape(directory.summary)}</p>
    </div>
  </header>
  <section class="guide-wrap guide-section" aria-labelledby="talent-directory-heading" data-edition="${edition.id}">
    <h2 id="talent-directory-heading">Choose your class</h2>
    <ul class="guide-links guide-talent-directory">${edition.guides.filter(guide => guide.talentPlanner)
      .map(guide => `<li><a href="${escape(guide.path)}">${escape(guide.className)} <span aria-hidden="true">→</span></a></li>`).join('')}</ul>
    <p class="guide-directory-related"><a href="${edition.guides.find(guide => guide.slug === 'classes').path}">Compare classes and roles</a></p>
  </section>`;
}

function articleTool(guide) {
  if (guide?.talentPlanner) return {
    id: talentPlannerId(guide.className),
    heading: 'Plan your talents',
    markup: renderMopTalentPlanner(guide.talentPlanner),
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

function renderGuide(edition, guide, crumbs, fieldGuide, tool) {
  const related = guide.related.map(slug => {
    const target = edition.guides.find(item => item.slug === slug);
    return [target.title, target.path];
  });
  const otherEditions = guideEditions.filter(other => other !== edition).flatMap(other => {
    const counterpart = other.guides.find(item => item.slug === guide.slug);
    return counterpart ? [[`${guide.topic} in ${other.title}`, counterpart.path]] : [];
  });
  const contextualLinks = edition.links[guide.slug] ?? [];
  const featuredGuide = contextualLinks.find(([, href]) => guideRoutes.get(href)?.guide);
  const resources = [...contextualLinks.filter(link => link !== featuredGuide), edition.atlas];
  if (guide.slug === 'reputation' || guide.slug === 'classes' || guide.slug === 'raids') resources.push(fieldGuide);

  const quickLink = resources.find(([label]) => label.endsWith('map')) ?? edition.atlas;
  const talentDirectory = edition.guides.find(item => item.type === 'talent-directory');
  const feature = talentDirectory && (guide.slug === 'classes' || guide.talentPlanner)
    ? ['Browse Mists Classic talent planners', talentDirectory.path]
    : featuredGuide;
  const featuredLink = feature
    ? `<p class="guide-feature"><a href="${escape(feature[1])}">${escape(feature[0])}</a></p>`
    : '';
  const classChooser = guide.slug === 'classes' ? renderGuideClassChooser(edition.id, edition.guides) : '';
  return renderArticle({ ...guide, crumbs, edition, quickLink, tool, beforeSections: featuredLink + classChooser, afterSections: `
    <section class="guide-connected" aria-labelledby="related-guides">
      <h2 id="related-guides">Keep reading</h2>
      ${renderLinks(related)}
    </section>
    <section class="guide-connected" aria-labelledby="linked-atlas">
      <h2 id="linked-atlas">Explore on WoWCosmos</h2>
      ${renderLinks(resources)}
    </section>
    ${otherEditions.length ? `<section class="guide-connected" aria-labelledby="other-editions">
      <h2 id="other-editions">Other editions</h2>
      ${renderLinks(otherEditions)}
    </section>` : ''}` });
}

function renderFieldGuide(crumbs, fieldGuide, entry) {
  if (entry) return renderArticle({ ...entry, crumbs, afterSections: `
    <section class="guide-connected" aria-labelledby="linked-atlas">
      <h2 id="linked-atlas">Explore on WoWCosmos</h2>
      ${renderLinks(entry.links)}
    </section>` });

  return `${renderHero({ title: fieldGuide.title, description: fieldGuide.description, crumbs, field: true })}
    <div class="guide-wrap guide-section" id="topics">
      ${fieldGuide.collections.map(collection => `<section class="guide-topic-group" aria-labelledby="field-guide-${collection.id}">
        <h2 id="field-guide-${collection.id}">${escape(collection.title)}</h2>
        <div class="guide-edition-grid">${collection.entries.map(item => `<article class="guide-edition">
          <img src="${escape(item.art.src)}" alt="" width="800" height="450" loading="lazy" decoding="async">
          <div class="guide-edition-copy"><h3><a href="${item.path}">${escape(item.title)}</a></h3>
          <p>${escape(item.summary)}</p><small class="guide-art-credit">${escape(item.art.credit)}</small></div>
        </article>`).join('')}</div>
      </section>`).join('')}
      <section class="guide-connected" aria-labelledby="field-guide-atlas">
        <h2 id="field-guide-atlas">Explore the Atlas</h2>
        ${renderLinks([atlasResources[0], ['3D model dossiers', modelsPath, 'Inspect the characters and creatures of Warcraft in 3D.'], ...atlasResources.slice(1, 3)])}
      </section>
    </div>`;
}

export function renderGuidesPage(path, origin) {
  const route = guideRoutes.get(path);
  if (!route) return null;

  const { edition, guide, fieldGuide, entry } = route;
  const fieldGuideLink = ['Warcraft Field Guide', fieldGuidePath];
  const title = guide?.title ?? entry?.title ?? fieldGuide?.title ?? (edition ? `${edition.title} Guides` : hubTitle);
  const description = guide?.summary ?? entry?.summary ?? fieldGuide?.description ?? edition?.description ?? hubDescription;
  const crumbs = [['Home', '/'], ['WoW Guides', guidesPath]];
  if (edition) crumbs.push([edition.title, edition.path]);
  if (guide) crumbs.push([guide.topic, guide.path]);
  if (fieldGuide) crumbs.push([fieldGuide.title, fieldGuide.path]);
  if (entry) crumbs.push([entry.title, entry.path]);

  const canonical = new URL(path, origin).href;
  const socialTitle = `${title} · ${siteName}`;
  const image = new URL(entry?.art.src ?? edition?.art ?? (fieldGuide ? '/src/social-azeroth-forever.webp' : '/src/social-galaxy-midnight.webp'), origin).href;
  const pageType = (guide && guide.type !== 'talent-directory') || entry ? 'Article' : 'CollectionPage';
  const tool = articleTool(guide);
  const keywords = [
    edition?.title || 'World of Warcraft',
    guide?.topic || (entry ? entry.title : fieldGuide ? 'Warcraft Field Guide' : 'WoW guides'),
    ...(guide ? ['WoW ' + guide.topic.toLowerCase() + ' guide'] : []),
  ];
  const structured = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': pageType,
        '@id': canonical + (pageType === 'Article' ? '#article' : '#webpage'),
        ...(pageType === 'Article' ? {
          headline: title, image,
          author: { '@type': 'Organization', name: siteName, url: new URL('/', origin).href },
          mainEntityOfPage: canonical,
          ...((guide ?? entry).reviewed ? { dateModified: (guide ?? entry).reviewed } : {}),
        } : { name: title }),
        url: canonical,
        description,
        inLanguage: 'en',
        keywords: [...new Set(keywords)].join(', '),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': canonical + '#breadcrumbs',
        itemListElement: crumbs.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: new URL(href, origin).href })),
      },
    ],
  };

  let body;
  if (guide?.type === 'talent-directory') body = renderTalentDirectory(edition, guide, crumbs);
  else if (guide) body = renderGuide(edition, guide, crumbs, fieldGuideLink, tool);
  else if (edition) body = renderEdition(edition, crumbs);
  else if (fieldGuide) body = renderFieldGuide(crumbs, fieldGuide, entry);
  else body = renderHub(crumbs, fieldGuideLink);

  return renderCataloguePage({
    page: 'WoW Guides',
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title: socialTitle, description, image: pageSocialCard(path),
      ogType: pageType === 'Article' ? 'article' : 'website',
      schemaName: title, keywords, schema: structured,
      breadcrumbs: crumbs.map(([name, path]) => ({ name, path })),
      mainEntity: pageType === 'Article' ? { '@id': canonical + '#article' } : undefined,
    }),
    assets: `<link rel="stylesheet" href="/src/guides.css">
      <script type="module" src="/src/guides.js"></script>
      ${guide?.slug === 'classes' ? '<link rel="stylesheet" href="/src/guide-class-chooser.css"><script type="module" src="/src/guide-class-chooser.js"></script>' : ''}
      ${tool?.assets ?? ''}`,
    body: `<div class="guide-page">${body}</div>`,
  });
}
