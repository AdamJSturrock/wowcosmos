import { escape } from '../src/cartography.js';
import { formatSingleWaypoint } from '../src/gathering.js';
import { questHelpPath } from '../src/library-paths.js';
import { defiasFinalDrop, defiasFinalDropMap, questGuidePathFor } from '../src/quest-help-links.js';
import { questRecordPath } from '../src/quest-record-links.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { chainPath, defiasChain, editions } from './quest-chains.js';
import { defiasArt } from './quest-hub.js';

const title = 'The Defias Brotherhood';
const formatCoord = value => (value / 10).toFixed(1);

function editionLinks(current) {
  return `<nav aria-label="Game edition" class="qc-editions">
    ${editions.map(edition => `<a href="${chainPath(edition)}"${edition === current ? ' aria-current="page"' : ''}>${escape(edition.title)}</a>`).join('')}
  </nav>`;
}

function breadcrumbs(path) {
  return [
    { label: 'WoWCosmos', path: '/' },
    { label: 'Quests', path: questHelpPath },
    { label: title, path },
  ];
}

function renderStops(zoneId, zone, pins) {
  const points = pins.filter(pin => pin.zone === zoneId);
  return `<section class="qc-zone">
    <div class="quest-chain-zone-heading"><h3>${escape(zone.title)}</h3>
      <a class="qc-link" href="${zone.path}">Explore zone <span aria-hidden="true">↗</span></a>
    </div>
    <ul class="qc-pin-list">${points.map(pin => {
      const steps = [...pin.steps];
      return `<li>
        <div><strong>${escape(pin.title)}</strong> <small>${formatCoord(pin.x)}, ${formatCoord(pin.y)}</small></div>
        <div>${steps.map(step => `<a href="#step-${step}" data-pin-steps="${step}" aria-label="${escape(pin.title)}, step ${step}">${step}</a>`).join('')}</div>
      </li>`;
    }).join('')}</ul>
  </section>`;
}

function renderStep(step, zones, edition, count) {
  const helpPath = questGuidePathFor(step.id, edition.id);
  const stops = step.points.map(point => {
    const zone = zones[point.zone];
    const target = point.item ? `${point.item} from ${point.name}` : point.name;
    const coordinates = `${formatCoord(point.x)}, ${formatCoord(point.y)}`;
    return `<li><span>${escape(point.role)}</span> <strong>${escape(target)}</strong>
      <a data-chain-stop href="${escape(zone.path)}?quest=${step.id}" aria-label="Show ${escape(target)} on the map in ${escape(zone.title)} at ${coordinates}">${escape(zone.title)} · ${coordinates} · Map <span aria-hidden="true">↗</span></a></li>`;
  });
  if (step.id === defiasFinalDrop.questId) {
    const { item, source, location } = defiasFinalDrop;
    stops.splice(1, 0, `<li><span>Item drop</span> <strong>${escape(item)} from ${escape(source)}</strong>
      <a href="${escape(defiasFinalDropMap(edition.id, 'en'))}" aria-label="Show ${escape(source)} on the map in Ironclad Cove">${escape(location)} · Map <span aria-hidden="true">↗</span></a></li>`);
  }
  const stepWaypoints = step.points.filter((point, index, points) => {
    const previous = points[index - 1];
    return !previous || point.mapId !== previous.mapId || point.x !== previous.x || point.y !== previous.y;
  }).map(point => formatSingleWaypoint({
    mapId: point.mapId, x: point.x / 1000, y: point.y / 1000, meta: { name: `${point.role} · ${point.name}` },
  })).join('\n');
  return `<li class="qc-step" id="step-${step.number}" data-chain-step="${step.number}" data-step-waypoints="${escape(stepWaypoints)}">
    <header><h3>${escape(step.title)}</h3><label data-chain-control hidden><input type="checkbox" data-chain-check="${step.number}"> Done<span class="qc-sr"> with step ${step.number}</span></label></header>
    <p>${escape(step.text)}</p>
    <ul class="qc-stops">${stops.join('')}</ul>
    <div class="quest-chain-dossier">
      <a class="qc-link" href="${questRecordPath(step.id, edition.id)}">Quest #${step.id} details</a>
      ${helpPath ? `<a class="qc-link" href="${escape(helpPath)}">Find the missing Defias Traitor</a>` : ''}
      ${step.number < count ? `<a class="qc-link" href="#step-${step.number + 1}">Next step <span aria-hidden="true">↓</span></a>` : ''}
    </div>
  </li>`;
}

function makeHead(origin, canonical, path, pageTitle, summary, chain) {
  const card = pageSocialCard(path);
  const image = new URL(card.path, origin).href;
  const routeId = canonical + '#route';
  const guideId = canonical + '#guide';
  return renderEditorialHead({
    origin, path, title: pageTitle + ' · WoWCosmos', socialTitle: pageTitle, description: summary,
    image: card, ogType: 'article', mainEntity: { '@id': guideId },
    keywords: [title, 'World of Warcraft quest chain', 'Westfall', 'Deadmines', 'TomTom waypoints'],
    breadcrumbs: breadcrumbs(path).map(crumb => ({ name: crumb.label, path: crumb.path })),
    schema: [
      { '@type': 'Article', '@id': guideId, headline: pageTitle, description: summary, inLanguage: 'en',
        mainEntityOfPage: { '@id': canonical + '#webpage' }, image, author: { '@type': 'Organization', name: 'WoWCosmos', url: new URL('/', origin).href },
        mainEntity: { '@id': routeId } },
      { '@type': 'ItemList', '@id': routeId, name: 'Quest order', numberOfItems: chain.route.length,
        itemListOrder: 'https://schema.org/ItemListOrderAscending',
        itemListElement: chain.route.map(step => ({
          '@type': 'ListItem', position: step.number, name: step.title, description: step.text, url: canonical + '#step-' + step.number,
        })) },
    ],
  });
}

export function renderQuestChainsPage(origin, edition) {
  const path = chainPath(edition);
  const canonical = new URL(path, origin).href;
  const pageTitle = `${title} Quest Chain in ${edition.title}`;
  const chain = defiasChain(edition);
  const firstStep = chain.route[0];
  const first = firstStep.points[0];
  const summary = `All seven Alliance quests in the Defias Brotherhood chain for ${edition.title}, with starting points, patrol coordinates, and TomTom waypoints.`;
  return renderCataloguePage({
    page: 'Quests',
    basePath: path,
    localized: false,
    head: makeHead(origin, canonical, path, pageTitle, summary, chain),
    assets: `<link rel="stylesheet" href="/src/quest-chains.css">
      <link rel="stylesheet" href="/src/quest-catalog.css">
      <script type="module" src="/src/quest-chains.js"></script>`,
    body: `<article class="qc quest-detail" style="--quest-art:url('${defiasArt}')">
      <header class="qc-hero"><div class="qc-width">
        <nav class="quest-chain-breadcrumb" aria-label="Breadcrumb"><a class="qc-link" href="/">WoWCosmos</a><span aria-hidden="true">›</span><a class="qc-link" href="${questHelpPath}#chains">Quests</a><span aria-hidden="true">›</span><span aria-current="page">${title}</span></nav>
        <h1>${title}</h1>
        <p class="quest-chain-metadata">${escape(edition.title)} · Alliance · Level ${chain.minimumLevel}+ · Seven quests</p>
        <p class="quest-chain-start">Start with <strong>${escape(first.name)}</strong> at Sentinel Hill in Westfall (${formatCoord(first.x)}, ${formatCoord(first.y)}).</p>
        ${editionLinks(edition)}
      </div></header>
      <div class="qc-width qc-route" data-quest-chain="${edition.id}">
        <section class="qc-resume" aria-label="Next quest">
          <p data-chain-next-title aria-live="polite">Step 1 · ${escape(firstStep.title)}</p>
          <div class="qc-resume-actions">
            <a class="qc-action" data-chain-resume href="#step-1">Start step 1</a>
            <a class="qc-link" data-chain-resume-map href="${escape(chain.zones[first.zone].path)}?quest=${firstStep.id}">Open step map</a>
            <button class="qc-action qc-copy-step" type="button" data-copy-step-waypoints hidden>Copy step waypoints</button>
          </div>
          <label class="qc-sr" for="step-waypoints">Current step waypoint commands</label>
          <textarea id="step-waypoints" data-step-waypoint-copy readonly rows="3" spellcheck="false" hidden></textarea>
          <p class="qc-sr" data-copy-step-status role="status"></p>
        </section>
        <nav class="quest-detail-links" aria-label="On this page"><a href="#qc-steps-title">Quest order</a><a href="#qc-maps-title">Route stops</a><a href="#qc-waypoint-title">TomTom waypoints</a></nav>
        <div class="qc-layout">
          <section class="qc-steps" aria-labelledby="qc-steps-title"><header><h2 id="qc-steps-title">Quest order</h2><span data-chain-progress role="status" hidden></span></header>
            <ol>${chain.route.map(step => renderStep(step, chain.zones, edition, chain.route.length)).join('')}</ol>
          </section>
          <aside class="quest-chain-overview">
            <section class="qc-waypoints" aria-labelledby="qc-waypoint-title">
              <div><h2 id="qc-waypoint-title">TomTom waypoints</h2><p>In game, open <code>/ttpaste</code> and paste the list. Check the roads around the messenger’s patrol point.</p></div>
              <button type="button" class="qc-action" data-copy-waypoints hidden>Copy /way list</button>
              <p class="qc-sr" data-copy-status role="status"></p>
              <details data-waypoint-panel><summary>Show waypoint list</summary><label class="qc-sr" for="chain-waypoints">In-game waypoint commands</label><textarea id="chain-waypoints" data-waypoints readonly rows="5" spellcheck="false">${escape(chain.waypoints)}</textarea></details>
            </section>
            <section class="qc-maps" aria-labelledby="qc-maps-title"><h2 id="qc-maps-title">Route stops</h2>
              ${Object.entries(chain.zones).map(([id, zone]) => renderStops(id, zone, chain.pins)).join('')}
            </section>
            <nav class="quest-chain-index" aria-labelledby="qc-contents-title">
              <h2 id="qc-contents-title">Jump to a quest</h2>
              <ol>${chain.route.map(step => `<li><a href="#step-${step.number}">${escape(step.title)}</a></li>`).join('')}</ol>
            </nav>
          </aside>
        </div>
      </div>
    </article>`,
  });
}
