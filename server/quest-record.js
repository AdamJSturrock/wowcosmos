import { escape } from '../src/cartography.js';
import { questHelpPath } from '../src/library-paths.js';
import { questEditionLabels, questIdFromPath, questRecordDataPath, questRecordPath } from '../src/quest-record-links.js';
import { questAvailabilityCopy, questAvailabilityFor, questAvailabilityNote } from '../src/quest-availability.js';
import { questGuidePathFor } from '../src/quest-help-links.js';
import { renderCataloguePage } from '../scripts/catalogue-page.js';
import { renderEditorialHead } from '../scripts/editorial-seo.js';

const contentType = 'text/html; charset=utf-8';
const assets = '<link rel="stylesheet" href="/src/quest-catalog.css">';
const objectiveActions = { kill: 'Defeat', item: 'Collect', obj: 'Interact' };
const factions = { A: 'Alliance', H: 'Horde', N: 'Both factions' };

function renderStops(start, end) {
  function stop(label, [name, zone, x, y, map]) {
    const coordinates = [x, y].every(value => Number.isFinite(value) && value > 0 && value <= 1000)
      ? ` · ${(x / 10).toFixed(1)}, ${(y / 10).toFixed(1)}` : '';
    return `<div><dt>${label}</dt><dd><strong>${escape(name)}</strong><small>${map ? `<a href="${escape(map)}">${escape(zone + coordinates)} <span aria-hidden="true">↗</span></a>` : escape(zone + coordinates)}</small></dd></div>`;
  }

  if (!start && !end) return '';
  return `<section class="quest-record-panel" aria-labelledby="quest-stops-title">
    <h2 id="quest-stops-title">Quest locations</h2>
    <dl>${start ? stop('Start', start) : ''}${end ? stop('Turn in', end) : ''}</dl>
  </section>`;
}

function renderObjectives(description, objectives = []) {
  if (!description && !objectives.length) return '';
  return `<section class="quest-record-panel" aria-labelledby="quest-objectives-title">
    <h2 id="quest-objectives-title">Objectives</h2>
    ${description ? `<p>${escape(description)}</p>` : ''}
    ${objectives.length ? `<ul>${objectives.map(([name, kind]) =>
      `<li>${objectiveActions[kind] ? `<small>${objectiveActions[kind]}</small> ` : ''}${escape(name)}</li>`
    ).join('')}</ul>` : ''}
  </section>`;
}

function renderRelated({ previous, next }, edition) {
  const groups = [['Previous quests', previous], ['Next quests', next]];
  if (!groups.some(([, quests]) => quests.length)) return '';
  return `<nav class="quest-record-panel quest-record-related" aria-labelledby="quest-related-title">
    <h2 id="quest-related-title">Quest chain</h2>
    ${groups.map(([label, quests]) => quests.length ? `<div><h3>${label}</h3><ul>${quests.map(([id, name]) =>
      `<li><a href="${questRecordPath(id, edition)}">${escape(name)} <small>#${id}</small></a></li>`
    ).join('')}</ul></div>` : '').join('')}
  </nav>`;
}

function renderRecord(id, editions, edition, origin) {
  const record = editions[edition];
  const { name, zone, atlas, level, requiredLevel, faction, description, start, end } = record;
  const path = questRecordPath(id);
  const guide = questGuidePathFor(id, edition);
  const copy = questAvailabilityCopy('en');
  const availability = questAvailabilityFor(edition, id);
  const historic = availability.status === 'historic';
  const note = questAvailabilityNote(availability, copy);
  const playableEditions = Object.keys(editions).filter(key => questAvailabilityFor(key, id).status === 'playable');
  const facts = [availability.status === 'playable' && copy.playable, zone, factions[faction], level > 0 && `Quest level ${level}`, requiredLevel > 0 && `Requires level ${requiredLevel}`].filter(Boolean);
  const breadcrumbs = [{ name: 'WoWCosmos', path: '/' }, { name: 'Quests', path: questHelpPath }, { name, path }];
  const questSummary = historic
    ? `${name} is a historical Retail quest. ${note}`
    : `Find objectives, locations and Atlas links for ${name}, quest ${id} in World of Warcraft.`;
  return renderCataloguePage({
    page: 'Quests',
    basePath: path,
    localized: false,
    assets,
    head: renderEditorialHead({
      origin, path, title: `${name} · Quest ${id} · WoWCosmos`, socialTitle: `${name} · Quest ${id}`,
      description: questSummary, pageType: 'ItemPage', schemaName: name, breadcrumbs,
      image: { path: '/social/quests.png', alt: 'WoWCosmos Quests', type: 'image/png', width: 1200, height: 630 },
      mainEntity: { '@type': 'Thing', name, identifier: String(id), description: questSummary },
    }),
    body: `<article class="quest-record">
      <header class="quest-record-header">
        <div class="quest-wrap">
          <nav class="quest-record-crumbs" aria-label="Breadcrumb">
            <a href="/">WoWCosmos</a><span aria-hidden="true">›</span><a href="${questHelpPath}">Quests</a>
            <span aria-hidden="true">›</span><span aria-current="page">#${id}</span>
          </nav>
          <p class="quest-record-kicker">Quest #${id} · ${questEditionLabels.get(edition)}</p>
          <h1>${escape(name)}</h1>
          <p class="quest-record-facts">${escape(historic ? copy.historic : facts.join(' · '))}</p>
          ${note ? `<p class="quest-record-availability">${escape(note)}</p>` : ''}
          <div class="quest-record-actions">
            ${historic ? playableEditions.map(key => `<a href="${questRecordPath(id, key)}">View ${questEditionLabels.get(key)} quest</a>`).join('')
              : `<a href="${escape(atlas)}">Open quest in the Atlas <span aria-hidden="true">↗</span></a>`}
            ${guide ? `<a href="${escape(guide)}">Read quest guide</a>` : ''}
            <button type="button" data-open-report-issue data-correction-entity="quest-${id}" data-correction-edition="${edition}">Report a correction</button>
          </div>
        </div>
      </header>
      <div class="quest-wrap quest-record-content">
        <nav class="quest-record-editions" aria-label="Game editions in the catalog">
          <span>Catalog editions</span>
          ${[...questEditionLabels].filter(([key]) => editions[key]).map(([key, title]) =>
            `<a href="${questRecordPath(id, key)}"${key === edition ? ' aria-current="page"' : ''}>${title}${questAvailabilityFor(key, id).status === 'historic' ? ` · ${escape(copy.historic)}` : ''}</a>`
          ).join('')}
        </nav>
        <div class="quest-record-grid">
          ${renderObjectives(description, record.objectives)}
          ${historic ? '' : renderStops(start, end)}
          ${renderRelated(record, edition)}
        </div>
        <a class="quest-reset" href="${questHelpPath}#browse">Browse all quests</a>
      </div>
    </article>`,
  });
}

function questError(status, method) {
  const title = status === 404 ? 'Quest not found' : 'Quest details are temporarily unavailable';
  const html = renderCataloguePage({
    page: 'Quests', localized: false, assets,
    head: `<title>${title} · WoWCosmos</title><meta name="robots" content="noindex">`,
    body: `<section class="quest-record"><div class="quest-wrap quest-record-content">
      <h1>${title}</h1><a href="${questHelpPath}">Browse quests</a></div></section>`,
  });
  return new Response(method === 'HEAD' ? null : html, {
    status, headers: { 'Content-Type': contentType, 'Cache-Control': 'no-store' },
  });
}

export async function handleQuestRecord(url, method, origin, loadShard) {
  if (method !== 'GET' && method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const id = questIdFromPath(url.pathname);
  if (!id) return questError(404, method);
  const path = questRecordPath(id);
  if (url.pathname !== path) {
    const canonical = new URL(path, url);
    canonical.search = url.search;
    return Response.redirect(canonical, 301);
  }

  let shard;
  try {
    shard = await loadShard(questRecordDataPath(id));
    if (!shard || typeof shard !== 'object' || Array.isArray(shard)) throw new Error('Invalid quest records');
  } catch {
    return questError(503, method);
  }
  const editions = shard[id];
  if (!editions) return questError(404, method);
  const selected = url.searchParams.get('edition');
  const recordedEditions = [...questEditionLabels.keys()].filter(edition => editions[edition]);
  const edition = recordedEditions.includes(selected) ? selected
    : recordedEditions.find(key => questAvailabilityFor(key, id).status === 'playable')
      ?? recordedEditions.find(key => questAvailabilityFor(key, id).status !== 'historic' && !/\[deprecated\]/i.test(editions[key].name))
      ?? recordedEditions[0];
  if (!edition) return questError(404, method);
  if (selected && !recordedEditions.includes(selected)) return Response.redirect(new URL(path, url), 302);
  const html = method === 'HEAD' ? null : renderRecord(id, editions, edition, origin);
  return new Response(html, { headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=3600' } });
}
