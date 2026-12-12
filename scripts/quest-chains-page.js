import { escape } from '../src/cartography.js';
import { questChainsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { chainPath, defiasChain, editions } from './quest-chains.js';
import { questGuidePathFor } from '../src/quest-help-links.js';

const questTitle = 'The Defias Brotherhood';
const title = 'Quest Chains';
const description = 'Follow World of Warcraft quest chains in order, find their mapped stops, and copy in-game waypoints.';
const formatCoord = value => (value / 10).toFixed(1);

function editionLinks(current) {
  return `<nav aria-label="Game edition" class="qc-editions">
  ${editions.map(edition => `<a href="${chainPath(edition)}"${edition === current ? ' aria-current="page"' : ''}>${escape(edition.title)}</a>`).join('')}
</nav>`;
}

function renderMap(zoneId, zone, pins) {
  const points = pins.filter(pin => pin.zone === zoneId);
  return `<section class="qc-zone">
    <h3>${escape(zone.title)}</h3>
    <div class="qc-plot" role="group" aria-label="${escape(zone.title)} coordinate plot">
      ${points.map(pin => {
        const steps = [...pin.steps];
        return `<a class="qc-pin" href="#step-${steps[0]}" style="--point-x:${formatCoord(pin.x)}%;--point-y:${formatCoord(pin.y)}%" data-pin-steps="${steps.join(' ')}" aria-label="${escape(pin.title)}, step ${steps[0]}">${steps[0]}</a>`;
      }).join('')}
    </div>
    <ul class="qc-pin-list">${points.map(pin => `<li><strong>${escape(pin.title)}</strong>
      ${[...pin.steps].map(step => `<a href="#step-${step}" aria-label="${escape(pin.title)}, step ${step}">${step}</a>`).join('')}
    </li>`).join('')}</ul>
    <a class="qc-link" href="${zone.path}">Open ${escape(zone.title)} in the atlas</a>
  </section>`;
}

function renderStep(step, zones, edition) {
  const helpPath = questGuidePathFor(step.id, edition.id);
  return `<li class="qc-step" id="step-${step.number}" data-chain-step="${step.number}">
    <header><h3>${escape(step.title)}</h3><label data-chain-control hidden><input type="checkbox" data-chain-check="${step.number}"> Done<span class="qc-sr"> with step ${step.number}</span></label></header>
    <p>${escape(step.text)}</p>
    <ul class="qc-stops">${step.points.map(point => `<li><span>${point.role}</span> <strong>${escape(point.name)}</strong> <a href="${zones[point.zone].path}">${escape(zones[point.zone].title)}</a> <small>${formatCoord(point.x)}, ${formatCoord(point.y)}</small></li>`).join('')}</ul>
    ${helpPath ? `<a class="qc-link" href="${escape(helpPath)}">Help finding the Defias Traitor</a>` : ''}
    ${step.indoor ? '<a class="qc-link" href="/atlas/retail/deadmines/">Open the Deadmines map</a>' : ''}
  </li>`;
}

export function renderQuestChainsPage(origin, edition) {
  const path = edition ? chainPath(edition) : questChainsPath;
  const canonical = new URL(path, origin).href;
  const pageTitle = edition ? `${questTitle} Quest Chain in ${edition.title}` : `World of Warcraft ${title}`;
  const chain = edition ? defiasChain(edition) : null;
  const summary = edition ? `Follow all seven Alliance quests from Sentinel Hill to the Deadmines in ${edition.title}. Includes map coordinates and copyable /way commands.` : description;
  const linkedData = {
    '@context': 'https://schema.org',
    '@type': edition ? 'Article' : 'CollectionPage',
    name: pageTitle,
    description: summary,
    url: canonical,
    inLanguage: 'en',
    ...(edition ? { headline: pageTitle, mainEntityOfPage: canonical } : {}),
  };
  return renderCataloguePage({
    page: 'Quest Chains',
    basePath: path,
    localized: false,
    head: `<title>${escape(pageTitle)} · WoWCosmos</title>
      <meta name="description" content="${escape(summary)}">
      <link rel="canonical" href="${escape(canonical)}">
      <meta property="og:type" content="website">
      <meta property="og:title" content="${escape(pageTitle)}">
      <meta property="og:description" content="${escape(summary)}">
      <meta property="og:url" content="${escape(canonical)}">
      <meta property="og:image" content="${escape(new URL('/social/home.png', origin).href)}">
      <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>`,
    assets: `<link rel="stylesheet" href="/src/quest-chains.css">
      ${edition ? '<script type="module" src="/src/quest-chains.js"></script>' : ''}`,
    body: `<div class="qc">
      <header class="qc-hero"><div class="qc-width">
        ${edition ? `<a class="qc-link" href="${questChainsPath}">Quest Chains</a>` : ''}
        <h1>${escape(edition ? questTitle : title)}</h1>
        <p>${escape(edition ? `${edition.title} · Alliance · Level ${chain.minimumLevel}+ · Seven quests` : description)}</p>
        ${edition ? editionLinks(edition) + '<p><a class="qc-link" href="#qc-maps-title">See mapped stops</a></p>' : ''}
      </div></header>
      ${edition ? `<div class="qc-width qc-route" data-quest-chain="${edition.id}">
        <section class="qc-waypoints" aria-labelledby="qc-waypoint-title">
          <div><h2 id="qc-waypoint-title">In-game waypoints</h2><p>With TomTom installed, open <code>/ttpaste</code> and paste the list. The messenger pin shows a sighting along its patrol.</p></div>
          <button type="button" class="qc-action" data-copy-waypoints hidden>Copy /way list</button>
          <p class="qc-sr" data-copy-status role="status"></p>
          <details data-waypoint-panel><summary>Show waypoint list</summary><label class="qc-sr" for="chain-waypoints">In-game waypoint commands</label><textarea id="chain-waypoints" data-waypoints readonly rows="5" spellcheck="false">${escape(chain.waypoints)}</textarea></details>
        </section>
        <div class="qc-layout">
          <section class="qc-steps" aria-labelledby="qc-steps-title"><header><h2 id="qc-steps-title">Quest order</h2><span data-chain-progress role="status" hidden></span></header>
            <ol>${chain.route.map(step => renderStep(step, chain.zones, edition)).join('')}</ol>
          </section>
          <section class="qc-maps" aria-labelledby="qc-maps-title"><h2 id="qc-maps-title">Coordinate maps</h2><p>Choose a numbered stop to jump to its quest. Each grid shows coordinates within one zone.</p>
            ${Object.entries(chain.zones).map(([id, zone]) => renderMap(id, zone, chain.pins)).join('')}
          </section>
        </div>
      </div>` : `<section class="qc-width qc-index" aria-labelledby="qc-index-title">
        <article class="qc-waypoints"><div><h2 id="qc-index-title">${questTitle}</h2><p>Track the Defias from Sentinel Hill through Lakeshire and Stormwind, then face Edwin VanCleef in the Deadmines.</p></div>${editionLinks()}</article>
      </section>`}
    </div>`,
  });
}
