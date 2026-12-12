import { raidAudioTours } from './audio-tours-raid-data.js';
import { tourPath } from './library-paths.js';
import { atlasNavigationUrl, instanceBossSearch, instanceFloorSearch } from './atlas-url.js';
import { guideLinkForAtlas } from './guide-links.js';
import { localizePath, tr } from './i18n.js';
import { distinctMappedBosses, instanceById } from './instances.js';
import { socialDestinationForPath, socialPath } from './social-catalog.js';

const artwork = new Map([
  ['lower-blackrock-spire', ['/src/instances/lower-blackrock-spire-guide-art.webp', 'Illustration of a basalt fortress rising above a chasm']],
  ['deadmines-dungeon', ['/src/instances/deadmines-guide-art.webp', 'Illustration of a lantern-lit underground shipyard']],
  ['deadmines', ['/src/instances/deadmines-guide-art.webp', 'Illustration of a lantern-lit underground shipyard']],
]);

const raidTourByInstance = new Map(raidAudioTours.map(tour => [tour.raidId, tour]));

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => entities[character]);

export function instanceOverview(entry, lore, locale, mappedFloors = null) {
  const meta = lore.instanceMeta;
  const instance = meta && instanceById.get(meta.id);
  if (!instance) return null;

  const path = socialPath(entry);
  const title = lore.title || tr(entry.title, locale);
  const summary = lore.lead || tr(entry.loreSummary || entry.description, locale);
  const raidTour = raidTourByInstance.get(instance.id);
  const art = artwork.get(instance.id)
    || (raidTour && [`/src/audio-tours/titles/${raidTour.id}.webp`, title]);
  const image = art ? { href: art[0], alt: tr(art[1], locale), width: 1280, height: 720 } : null;
  const floorHref = (floor, bossId = null) => atlasNavigationUrl(
    entry.hash, instanceBossSearch(instanceFloorSearch('', floor), bossId), locale,
  );
  const floors = (mappedFloors ?? instance.floors).map(({ floor, name }) => ({
    floor,
    name: name && name !== instance.name ? tr(name, locale) : `${tr('Floor', locale)} ${floor}`,
    href: floorHref(floor),
  }));
  const namesByFloor = new Map(floors.map(floor => [floor.floor, floor.name]));
  const encounterIds = new Set(distinctMappedBosses(instance.bosses).map(boss => boss.id));
  const encounters = lore.bosses.filter(boss => encounterIds.has(boss.id)).map(boss => ({
    id: boss.id,
    name: boss.name,
    floor: boss.floor,
    floorName: boss.area || (boss.hasPosition ? namesByFloor.get(boss.floor) : ''),
    href: floorHref(boss.floor, boss.id),
  }));
  const entrance = meta.entrance;
  const routeStart = instance.id === 'black-temple' && locale === 'en' && entrance?.href
    ? encounters.find(boss => boss.id === 1582)
    : null;
  const guide = guideLinkForAtlas(path);
  const related = new Map();
  const addRelated = candidate => {
    if (!candidate) return;
    const target = socialPath(candidate);
    const href = localizePath(target, locale);
    if (target === path || related.has(target) || href === entrance?.href) return;
    related.set(target, { href, name: tr(candidate.title, locale), route: candidate.hash });
  };
  for (const candidate of entry.edition === 'retail' ? instanceById.values() : []) {
    const sameHub = instance.hubId && instance.hubId === candidate.hubId;
    const sameZone = instance.parentZone && instance.parentZone === candidate.parentZone;
    if (candidate.id !== instance.id && (sameHub || sameZone)) {
      addRelated(socialDestinationForPath(`/atlas/retail/${candidate.id}/`));
    }
    if (related.size >= 4) break;
  }
  for (const candidate of lore.related) {
    if (related.size >= 6) break;
    addRelated(candidate);
  }
  return {
    title, summary, image, floors, encounters, entrance, route: entry.hash, instanceId: instance.id,
    guide: guide && { name: tr(guide.label, locale), href: localizePath(guide.href, locale) },
    routeStart,
    tourHref: raidTour ? tourPath(raidTour.id, locale) : null,
    related: [...related.values()], kind: meta.kindLabel, expansion: meta.expansionName,
  };
}

export function renderInstanceOverview({
  title, summary, image, floors, encounters, entrance, guide, route, routeStart, related, kind, expansion, tourHref,
}, locale) {
  const label = text => escape(tr(text, locale));
  const anchor = ({ href, name, route: destination }) =>
    `<a href="${escape(href)}"${destination ? ` data-atlas-route="${escape(destination)}"` : ''}>${escape(name)}</a>`;
  const sections = [
    routeStart && ['instance-route-start', 'Entrance to first boss'],
    floors.length && ['instance-floors', 'Floors'],
    encounters.length && ['instance-encounters', 'Encounters'],
    related.length && ['instance-related', 'Related maps'],
  ].filter(Boolean);
  const destinations = sections.map(([id, heading]) => `<a href="#${id}">${label(heading)}</a>`).join('');
  const floorCards = floors.map(({ name, href, floor }) =>
    `<li><a href="${escape(href)}" data-instance-floor-link="${floor}">
      <span class="instance-guide-floor-number">${floor}</span><span>${escape(name)}</span><span aria-hidden="true">↗</span>
    </a></li>`).join('');
  const bossRows = encounters.map(({ id, name, floor, floorName, href }) =>
    `<li id="instance-encounter-${escape(id)}">
      <a href="${escape(href)}" data-instance-floor-link="${floor}" data-instance-boss-link="${escape(id)}">${escape(name)}</a>
      ${floorName ? `<span>${escape(floorName)}</span>` : ''}
    </li>`).join('');
  const firstFloor = floors[0];
  return `<section id="instance-overview" class="instance-guide" data-instance-route="${escape(route)}" aria-labelledby="instance-overview-title">
    <header class="instance-guide-hero">
      ${image ? `<img src="${escape(image.href)}" alt="${escape(image.alt)}" width="${image.width}" height="${image.height}" loading="lazy" decoding="async">` : ''}
      <div class="instance-guide-hero-copy">
        <p class="instance-guide-context">${escape(kind)} · ${escape(expansion)}</p>
        <h2 id="instance-overview-title">${escape(title)}</h2>
        <div class="instance-guide-actions">
          ${firstFloor ? `<a href="${escape(firstFloor.href)}" class="instance-guide-open-map" data-instance-floor-link="${firstFloor.floor}">${label('Open floor map')}</a>` : ''}
          <button type="button" class="instance-guide-explore" data-instance-open-floor-atlas>${label('3D floor view')}</button>
          ${guide ? anchor(guide) : ''}
          ${tourHref ? `<a href="${escape(tourHref)}">${label('Raid Lore Tour')}</a>` : ''}
        </div>
        ${summary ? `<p>${escape(summary)}</p>` : ''}
      </div>
    </header>
    <dl class="instance-guide-facts">
      ${entrance?.name ? `<div><dt>${label('Entrance area')}</dt><dd>${entrance.href ? anchor({ ...entrance, route: entrance.hash }) : escape(entrance.name)}</dd></div>` : ''}
      <div><dt>${label('Floors')}</dt><dd>${floors.length}</dd></div>
      <div><dt>${label('Encounters')}</dt><dd>${encounters.length}</dd></div>
    </dl>
    ${destinations ? `<nav class="instance-guide-contents" aria-label="${label('Contents')}">${destinations}</nav>` : ''}
    ${routeStart ? `<section id="instance-route-start" class="instance-guide-section instance-guide-route-start">
      <h3>Entrance to first boss</h3>
      <ol>
        <li>
          ${anchor({ ...entrance, route: entrance.hash })}
          <p>Head to the Ruins of Karabor in eastern Shadowmoon Valley. The raid portal is through a breach in the southern wall, below the ruins.</p>
        </li>
        <li>
          <a href="${escape(routeStart.href)}" data-instance-floor-link="${routeStart.floor}" data-instance-boss-link="${escape(routeStart.id)}">${escape(routeStart.name)}</a>
          <p>Enter the Karabor Sewers and pass the Spirit of Olum. Take the tunnel on the right, then turn left. The boss waits in an alcove to your right.</p>
        </li>
      </ol>
    </section>` : ''}
    ${floorCards ? `<section id="instance-floors" class="instance-guide-section"><h3>${label('Floors')}</h3><ol class="instance-guide-floor-list">${floorCards}</ol></section>` : ''}
    ${bossRows ? `<section id="instance-encounters" class="instance-guide-section"><h3>${label('Encounters')}</h3><ul class="instance-guide-encounters">${bossRows}</ul></section>` : ''}
    ${related.length ? `<section id="instance-related" class="instance-guide-section"><h3>${label('Related maps')}</h3><ul class="instance-guide-related">${related.map(item => `<li>${anchor(item)}</li>`).join('')}</ul></section>` : ''}
  </section>`;
}
