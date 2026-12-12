import { escape } from '../src/cartography.js';
import { classPath, expansionsPath, guidesPath, talentsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { mopClassIconOrder } from './guides/mop-talent-icon-order.js';
import { pageSocialCard } from './page-social-cards.js';
import { talentClassId, talentEditions, talentEntriesForClass, talentRoutes } from './talent-catalogue.js';

const hubTitle = 'WoW Talent Calculators';
const hubDescription = 'Choose your version of World of Warcraft, explore class talents, and share your build.';
const editionDetails = {
  point: 'Spend points across talent trees and see which ranks and prerequisites you have unlocked.',
  retail: 'Build your class and specialization trees and choose your Hero talents.',
  tier: 'Compare the talents in each row and save your choices for the next encounter.',
};

function targetName(entry) {
  if (!entry.specName) return entry.name;
  return entry.name.toLowerCase().includes(entry.className.toLowerCase())
    ? entry.name : `${entry.specName} ${entry.className}`;
}

function classIcon(name) {
  const id = talentClassId(name);
  const index = mopClassIconOrder.indexOf(id);
  if (index >= 0) {
    return `<span class="talent-class-icon" aria-hidden="true" style="--talent-icon-x:${index * 10}%"></span>`;
  }
  if (id === 'demon-hunter' || id === 'evoker') {
    return `<img class="talent-class-icon talent-class-icon-image" src="/src/talent-class-${id}.webp" width="56" height="56" alt="">`;
  }
  return '';
}

function versionBadge(edition) {
  return `<span class="talent-version-badge">Patch ${escape(edition.patch)}</span>`;
}

function breadcrumbsHtml(crumbs) {
  return `<nav class="talent-breadcrumbs" aria-label="Breadcrumb"><ol>${crumbs.map(([name, path], index) =>
    index === crumbs.length - 1
      ? `<li aria-current="page">${escape(name)}</li>`
      : `<li><a href="${escape(path)}">${escape(name)}</a></li>`
  ).join('')}</ol></nav>`;
}

function editionCards() {
  return `<ul class="talent-edition-list" role="list">${talentEditions.map(edition => {
    const count = new Set(edition.entries.map(entry => entry.className)).size;
    return `<li><a class="talent-edition-card" href="${escape(edition.path)}" data-talent-edition="${escape(edition.id)}">
      <img src="${escape(edition.art)}" alt="" width="640" height="360" loading="lazy" decoding="async">
      <div class="talent-edition-card-copy">
        ${versionBadge(edition)}
        <h2>${escape(edition.title)}</h2>
        <p>${count} classes</p>
      </div>
      <span class="talent-edition-arrow" aria-hidden="true">↗</span>
    </a></li>`;
  }).join('')}</ul>`;
}

function classGroupList(edition) {
  const classNames = [...new Set(edition.entries.map(entry => entry.className))];
  classNames.sort((left, right) => left.localeCompare(right, 'en'));
  return `<ul class="talent-class-index" role="list">${classNames.map(name => {
    const entries = talentEntriesForClass(edition, name);
    const id = talentClassId(name);
    const head = `${classIcon(name)}<h2>${escape(name)}</h2>`;
    return `<li class="talent-class-group" id="class-${escape(id)}" data-talent-class="${escape(id)}">${entries.length === 1 && !entries[0].specName
      ? `<a class="talent-class-group-head talent-class-group-link" href="${escape(entries[0].path)}">${head}<span aria-hidden="true">↗</span></a>`
      : `<div class="talent-class-group-head">${head}</div>
        <ul class="talent-spec-options" role="list">${entries.map(entry =>
          `<li><a href="${escape(entry.path)}">${escape(entry.specName ?? entry.name)}</a></li>`
        ).join('')}</ul>`}</li>`;
  }).join('')}</ul>`;
}

function editionSwitcher(edition) {
  if (!edition) return '';
  return `<details class="talent-switcher talent-edition-switcher">
    <summary>Switch version</summary>
    <ul role="list">${talentEditions.map(version =>
      `<li><a href="${escape(version.path)}"${version === edition ? ' aria-current="true"' : ''}>${escape(version.title)}</a></li>`
    ).join('')}</ul>
  </details>`;
}

function classSwitcher(edition, entry) {
  const currentClass = talentClassId(entry.className);
  const sameClass = talentEntriesForClass(edition, entry.className);
  const classNames = [...new Set(edition.entries.map(target => target.className))]
    .sort((left, right) => left.localeCompare(right, 'en'));
  return `<details class="talent-switcher talent-spec-switcher">
    <summary>${entry.specName ? 'Switch class or spec' : 'Switch class'}</summary>
    ${sameClass.length > 1 ? `<ul class="talent-current-class-options" aria-label="Specializations" role="list">${sameClass.map(target =>
      `<li><a href="${escape(target.path)}"${target === entry ? ' aria-current="page"' : ''}>${escape(target.specName)}</a></li>`
    ).join('')}</ul>` : ''}
    <ul aria-label="Classes" role="list">${classNames.map(name => {
      const id = talentClassId(name);
      const [target, other] = talentEntriesForClass(edition, name);
      const href = other ? edition.path + '#class-' + id : target.path;
      return `<li><a href="${escape(href)}"${id === currentClass ? ' aria-current="true"' : ''}>
        ${classIcon(name)}${escape(name)}</a></li>`;
    }).join('')}</ul>
  </details>`;
}

function toolForEdition(edition, entry) {
  return `<section class="talent-tool-section" aria-label="Talent tree">
    <div data-talent-workbench data-rule="${escape(edition.model)}" data-workbench-src="${escape(entry.dataPath)}">
      <p class="talent-loading" role="status">Loading talent tree…</p>
      <noscript><p>Enable JavaScript to choose talents and share a build.</p></noscript>
    </div>
  </section>`;
}

function renderRelated(edition, entry) {
  const links = [[hubTitle, talentsPath], ['WoW Guides', guidesPath]];
  if (entry) links.unshift([`${entry.className} class guide`, classPath(talentClassId(entry.className))]);
  if (edition?.guidePath) links.push([`${edition.title} class guide`, edition.guidePath]);
  if (edition?.expansions?.length) {
    links.push(['Expansion and patch history', expansionsPath + edition.expansions[0] + '/']);
  }
  return `<nav class="talent-related" aria-label="Related pages">${links.map(([label, href]) =>
    `<a href="${escape(href)}">${escape(label)} <span aria-hidden="true">↗</span></a>`
  ).join('')}</nav>`;
}

function listSchema(origin, path, items) {
  return {
    '@type': 'ItemList',
    '@id': new URL(path, origin).href + '#calculators',
    itemListElement: items.map(({ name, path: href }, index) => ({
      '@type': 'ListItem', position: index + 1, name, url: new URL(href, origin).href,
    })),
  };
}

export function renderTalentPage(path, origin) {
  const route = talentRoutes.get(path);
  if (!route) return null;
  const { edition, entry } = route;
  const title = entry ? `${targetName(entry)} Talent Calculator` : edition ? `${edition.title} Talent Calculator` : hubTitle;
  const description = entry
    ? `Plan and share a ${targetName(entry)} talent build for ${edition.title} patch ${edition.patch}.`
    : edition?.summary || (edition ? editionDetails[edition.model] : hubDescription);
  const crumbs = [['Home', '/'], [hubTitle, talentsPath]];
  if (edition) crumbs.push([edition.title, edition.path]);
  if (entry) crumbs.push([targetName(entry), entry.path]);
  const schema = entry ? {
    '@type': 'WebApplication',
    name: title,
    description,
    url: new URL(path, origin).href,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
  } : listSchema(origin, path, edition ? edition.entries : talentEditions.map(({ title: name, path }) => ({ name, path })));

  const bannerArt = entry || !edition ? '' : `<img class="talent-heading-art" src="${escape(edition.art)}" alt="" fetchpriority="high">`;
  return renderCataloguePage({
    page: 'Talent Calculators',
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title: title + ' · WoWCosmos', description,
      image: pageSocialCard(talentsPath),
      schema, pageType: entry ? 'WebPage' : 'CollectionPage',
      breadcrumbs: crumbs.map(([name, path]) => ({ name, path })),
      keywords: ['WoW', 'talent calculator', 'talent build', edition?.title, entry?.className, entry?.specName].filter(Boolean),
    }),
    assets: '<link rel="stylesheet" href="/src/talent-pages.css">'
      + (entry ? '<link rel="stylesheet" href="/src/talent-workbench.css"><script type="module" src="/src/talent-workbench.js"></script>' : ''),
    body: `<div class="talent-page${entry ? ' talent-page-tool' : ' talent-page-directory'}">
      <header class="talent-heading${bannerArt ? ' talent-heading-with-art' : ''}">
        ${bannerArt}
        <div class="talent-heading-inner">
          ${breadcrumbsHtml(crumbs)}
          <div class="talent-heading-main">
            ${entry ? classIcon(entry.className) : ''}
            <div>
              ${edition ? `<p class="talent-heading-version">${entry ? `<a href="${escape(edition.path)}">${escape(edition.title)}</a>` : ''}${versionBadge(edition)}</p>` : ''}
              <h1>${escape(title)}</h1>
              ${entry ? '' : `<p class="talent-heading-copy">${escape(description)}</p>`}
            </div>
          </div>
          ${edition ? `<nav class="talent-switchers" aria-label="Calculator versions and classes">${editionSwitcher(edition)}${entry ? classSwitcher(edition, entry) : ''}</nav>` : ''}
        </div>
      </header>
      <div class="talent-page-body">
        ${entry ? toolForEdition(edition, entry) : edition ? classGroupList(edition) : editionCards()}
        ${renderRelated(edition, entry)}
      </div>
    </div>`,
  });
}
