import { syncCatalogueFilters } from './catalogue-filters.js';

export const transitModeLabels = { boat: 'Ship', zeppelin: 'Zeppelin', tram: 'Tram', airship: 'Airship', portal: 'Portal' };
export const transitQueryKeys = ['edition', 'faction', 'from', 'to'];

export function transitArcsForFaction(arcs, faction) {
  return arcs.filter(arc => arc.faction === faction || arc.faction === 'neutral');
}

export function shortestTransitPath(arcs, from, to) {
  const departures = new Map();
  for (const arc of arcs) {
    const options = departures.get(arc.from) ?? [];
    options.push(arc);
    departures.set(arc.from, options);
  }

  const queue = [{ stop: from, path: [] }];
  const visited = new Set([from]);
  for (let index = 0; index < queue.length; index += 1) {
    const { stop, path } = queue[index];
    if (stop === to) return path;
    for (const arc of departures.get(stop) ?? []) {
      if (visited.has(arc.to)) continue;
      visited.add(arc.to);
      queue.push({ stop: arc.to, path: [...path, arc] });
    }
  }
  return null;
}

function replaceStopOptions(select, stops, selected, placeholder) {
  const option = (label, value) => {
    const node = select.ownerDocument.createElement('option');
    node.textContent = label;
    node.value = value;
    return node;
  };
  select.replaceChildren(option(placeholder, ''), ...stops.map(stop => option(stop.name, stop.id)));
  select.value = stops.some(stop => stop.id === selected) ? selected : '';
}

function routeLeg(doc, arc, stops) {
  const leg = doc.createElement('li');
  const service = doc.createElement('strong');
  service.textContent = `${transitModeLabels[arc.mode]} · ${arc.name}`;
  const stopLink = stop => {
    const link = doc.createElement('a');
    link.href = stop.href;
    link.textContent = stop.name;
    return link;
  };
  const from = stops.get(arc.from);
  const to = stops.get(arc.to);
  const terminals = doc.createElement('span');
  terminals.append('Board at ', stopLink(from), ' → Arrive at ', stopLink(to));
  leg.append(service, terminals);
  return leg;
}

export function enhanceTransitPlanner(planner) {
  const form = planner.querySelector('form');
  const network = JSON.parse(planner.querySelector('[data-transit-network]').textContent);
  const edition = form.elements.namedItem('edition');
  const faction = form.elements.namedItem('faction');
  const from = form.elements.namedItem('from');
  const to = form.elements.namedItem('to');
  const status = planner.querySelector('[data-transit-status]');
  const result = planner.querySelector('[data-transit-legs]');
  let eligible;
  let stops;

  function chooseStops(fromId, toId) {
    const list = network[edition.value].stops;
    eligible = transitArcsForFaction(network[edition.value].arcs, faction.value);
    stops = new Map(list.map(stop => [stop.id, stop]));
    const origins = new Set(eligible.map(arc => arc.from));
    const destinations = new Set(eligible.map(arc => arc.to));
    replaceStopOptions(from, list.filter(stop => origins.has(stop.id)), fromId, 'Choose a departure');
    replaceStopOptions(to, list.filter(stop => destinations.has(stop.id)), toId, 'Choose a destination');
  }

  function showRoute() {
    result.hidden = true;
    result.replaceChildren();
    if (!from.value || !to.value) {
      status.textContent = 'Choose a departure and destination to see the route.';
      return;
    }
    const path = shortestTransitPath(eligible, from.value, to.value);
    if (!path) {
      status.textContent = 'No connected route in the atlas for these stops and faction.';
      return;
    }
    if (!path.length) {
      status.textContent = 'You’re already at this stop.';
      return;
    }
    status.textContent = path.length === 1 ? '1 boarding · Direct' : `${path.length} boardings · ${path.length - 1} ${path.length === 2 ? 'transfer' : 'transfers'}`;
    result.append(...path.map(arc => routeLeg(planner.ownerDocument, arc, stops)));
    result.hidden = false;
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    edition.value = Object.hasOwn(network, params.get('edition')) ? params.get('edition') : 'retail';
    const savedFaction = params.get('faction');
    faction.value = Array.from(faction.options).some(option => option.value === savedFaction) ? savedFaction : 'alliance';
    chooseStops(params.get('from'), params.get('to'));
    showRoute();
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('change', event => {
    if (event.target === edition || event.target === faction) chooseStops(from.value, to.value);
    showRoute();
    syncCatalogueFilters({ edition: edition.value, faction: faction.value, from: from.value, to: to.value });
  });
  window.addEventListener('popstate', restore);
  restore();
  form.hidden = false;
  status.hidden = false;
}
