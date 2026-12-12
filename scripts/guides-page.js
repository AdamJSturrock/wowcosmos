import { escape } from '../src/cartography.js';
import { atlasRootPath, faqPath, fieldGuidePath, guidesPath, libraryPath, modelsPath, questHelpPath, toursPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { guideEditions, guideRoutes } from './guide-catalogue.js';
import { renderGuideClassChooser } from './guide-class-chooser.js';

const siteName = 'WoWCosmos';
const hubTitle = 'World of Warcraft Guides';
const hubDescription = 'Find guides for Retail Midnight, WoW Forever, Burning Crusade Classic and Mists of Pandaria Classic.';
const atlasResources = [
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

function renderGuideIndex(editions, allEditions = false) {
  return `<section class="guide-wrap guide-section" id="topics" aria-labelledby="guide-topics">
    <div class="guide-section-head">
      <h2 id="guide-topics">${allEditions ? 'Browse by topic' : 'Explore the guides'}</h2>
      <div class="guide-controls" data-guide-search hidden role="search">
        <label for="guide-query">Search guides</label>
        <input id="guide-query" type="search" placeholder="Try leveling or raids" autocomplete="off" aria-controls="guide-results">
        ${allEditions ? `<label for="guide-filter">Game edition</label>
        <select id="guide-filter" aria-controls="guide-results">
          <option value="">All editions</option>
          ${editions.map(edition => `<option value="${edition.id}">${escape(edition.title)}</option>`).join('')}
        </select>` : ''}
      </div>
    </div>
    <p class="guide-search-status" data-guide-status role="status" hidden></p>
    <div id="guide-results">
      ${editions.map(edition => `<section class="guide-topic-group" data-guide-edition="${edition.id}" aria-label="${escape(edition.title)}">
        ${allEditions ? `<h3><a href="${edition.path}">${escape(edition.title)}</a></h3>` : ''}
        <ul class="guide-topic-list">${edition.guides.map(guide => `<li class="guide-topic" data-guide-topic data-keywords="${escape(`${edition.title} ${guide.topic} ${guide.keywords}`)}">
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

function renderHero({ title, description, crumbs, edition, field = false }) {
  return `<header class="guide-hero${edition ? ' guide-hero--edition' : ''}"${edition ? ` data-edition="${edition.id}"` : ''}>
    <img class="guide-hero-image" src="${edition?.art ?? (field ? '/src/social-azeroth-forever.webp' : '/src/social-galaxy-midnight.webp')}" alt="" fetchpriority="high">
    <div class="guide-wrap guide-hero-content">
      ${renderBreadcrumbs(crumbs)}
      <h1>${escape(title)}</h1>
      <p>${escape(description)}</p>
      ${edition ? `<a class="guide-button" href="${edition.atlas[1]}">${escape(edition.atlas[0])} <span aria-hidden="true">↗</span></a>`
        : `<div class="guide-hero-actions">
          <a class="guide-button" href="#topics">${field ? 'Explore entries' : 'Find a guide'} <span aria-hidden="true">↓</span></a>
          ${field ? '' : `<a class="guide-hero-secondary" href="${fieldGuidePath}">Warcraft Field Guide <span aria-hidden="true">→</span></a>`}
        </div>`}
    </div>
  </header>`;
}

function renderHub(crumbs, fieldGuide) {
  return `${renderHero({ title: hubTitle, description: hubDescription, crumbs })}
    <section class="guide-wrap guide-section" aria-labelledby="guide-editions">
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
      ${renderLinks([edition.atlas, edition.cinematic, ...guideEditions.filter(other => other !== edition)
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

function renderArticle({ title, summary, sections, crumbs, edition, art, beforeSections = '', afterSections = '' }) {
  const outline = sections.map((section, index) => ({ ...section, id: sectionId(section.heading, index) }));
  return `<article class="guide-article"${edition ? ` data-edition="${edition.id}"` : ''}>
    <header class="guide-article-head">
      ${edition ? `<img class="guide-hero-image" src="${edition.art}" alt="" fetchpriority="high">` : ''}
      <div class="guide-wrap guide-article-intro">${renderBreadcrumbs(crumbs)}
        <h1>${escape(title)}</h1><p>${escape(summary)}</p>
      </div>
    </header>
    <div class="guide-wrap guide-reading-layout">
      <nav class="guide-toc" aria-label="On this page">
        <h2>On this page</h2>
        <ul>${outline.map(section => `<li><a href="#${section.id}">${escape(section.heading)}</a></li>`).join('')}</ul>
      </nav>
      <div class="guide-prose">
        ${art ? `<figure class="guide-figure">
          <img src="${escape(art.src)}" alt="${escape(art.caption)}" width="800" height="450" decoding="async">
          <figcaption>${escape(art.caption)} · ${escape(art.credit)}</figcaption>
        </figure>` : ''}
        ${beforeSections}
        ${outline.map(section => `<section id="${section.id}"><h2>${escape(section.heading)}</h2>
          ${section.paragraphs?.map(paragraph => `<p>${escape(paragraph)}</p>`).join('') ?? ''}
          ${renderList(section.steps, 'ol')}${renderList(section.bullets, 'ul')}
        </section>`).join('')}
        ${afterSections}
      </div>
    </div>
  </article>`;
}

function renderGuide(edition, guide, crumbs, fieldGuide) {
  const related = guide.related.map(slug => {
    const target = edition.guides.find(item => item.slug === slug);
    return [target.title, target.path];
  });
  const otherEditions = guideEditions.filter(other => other !== edition).flatMap(other => {
    const counterpart = other.guides.find(item => item.slug === guide.slug);
    return counterpart ? [[`${guide.topic} in ${other.title}`, counterpart.path]] : [];
  });
  const resources = [...(edition.links[guide.slug] ?? []), edition.atlas];
  if (guide.slug === 'reputation' || guide.slug === 'classes' || guide.slug === 'raids') resources.push(fieldGuide);

  return renderArticle({ ...guide, crumbs, edition, beforeSections: guide.slug === 'classes' ? renderGuideClassChooser(edition.id) : '', afterSections: `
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
  const pageType = guide || entry ? 'Article' : 'CollectionPage';
  const structured = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': pageType,
        ...(pageType === 'Article' ? {
          headline: title, image,
          author: { '@type': 'Organization', name: siteName, url: new URL('/', origin).href },
          mainEntityOfPage: canonical,
        } : { name: title }),
        url: canonical,
        description,
        inLanguage: 'en',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: new URL(href, origin).href })),
      },
    ],
  };

  let body;
  if (guide) body = renderGuide(edition, guide, crumbs, fieldGuideLink);
  else if (edition) body = renderEdition(edition, crumbs);
  else if (fieldGuide) body = renderFieldGuide(crumbs, fieldGuide, entry);
  else body = renderHub(crumbs, fieldGuideLink);

  return renderCataloguePage({
    page: 'WoW Guides',
    basePath: path,
    localized: false,
    head: `
      <title>${escape(socialTitle)}</title>
      <meta name="description" content="${escape(description)}">
      <link rel="canonical" href="${escape(canonical)}">
      <meta property="og:type" content="${pageType === 'Article' ? 'article' : 'website'}">
      <meta property="og:site_name" content="${siteName}">
      <meta property="og:title" content="${escape(socialTitle)}">
      <meta property="og:description" content="${escape(description)}">
      <meta property="og:url" content="${escape(canonical)}">
      <meta property="og:image" content="${escape(image)}">
      <meta name="twitter:card" content="summary_large_image">
      <script type="application/ld+json">${JSON.stringify(structured).replaceAll('<', '\\u003c')}</script>`,
    assets: `<link rel="stylesheet" href="/src/guides.css">
      <script type="module" src="/src/guides.js"></script>
      ${guide?.slug === 'classes' ? '<link rel="stylesheet" href="/src/guide-class-chooser.css"><script type="module" src="/src/guide-class-chooser.js"></script>' : ''}`,
    body: `<div class="guide-page">${body}</div>`,
  });
}
