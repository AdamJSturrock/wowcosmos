import { escape } from './cartography.js';
import { drawPaintedOverlays } from './globe-overlays.js';
import { illustratedRegionAt, loadGameMap, loadPaintedGlobe, whirlpoolWorld } from './game-maps.js';
import { centeredView, initialView, normalizeYaw, projectSphere, textureBounds, unprojectSphere } from './sphere.js';
import { createSurface } from './sphere-surface.js';
import { surfaceCapital } from './capital-layout.js';
import { argusFocus, createArgusSurface } from './argus-surface.js';
import { maskRegion } from './region-mask.js';
import { clipRetailContinent, retailSurfaceRegions } from './retail-continent-coasts.js';
import { overviewTitleRepair, retailDetailReveal, retailOverviewPaint, retailRegionOverview } from './retail-overview.js';
import { clipDraenorArtwork, draenorOceanTint } from './draenor-layout.js';
import { applyContinentTitleRepair, continentTitleRepair } from './map-lettering.js';
import { shorelineOutline } from './shoreline-outline.js';
import { paintedOcean } from './ocean-texture.js';
import { nearbyZones, zoneMosaic } from './zone-mosaic.js';
import { earlierBrokenIsles, removeArgusFromPlate, softenOffworldChart } from './offworld-chart.js';
import { constrainFlatFocus, createFlatMap, flatMapDensity, projectFlat, unprojectFlat } from './flat-map.js';
import { clipMapFragments } from './worlds-fragments.js';
import { drawSeaIllustrations } from './sea-illustrations.js';
import { drawWorldsSky } from './worlds-sky.js';
import { clipDragonIslesSurface, zaralekEntrance } from './dragon-isles-layout.js';
import { focusFor, regionAnchor } from './editions.js';
import { chartPoint, composeChart, composeRetailWorld, localZoneChart, regionChart, retailVortex, retailVortexTexture, targetPath, zoneAt } from './map-projection.js';

const isAzeroth = region => !region.world || region.world === 'azeroth';
const inside = (x, y, [left, top, width, height]) =>
  x >= left && x <= left + width && y >= top && y <= top + height;

function marker(kind, id, label, x, y, path, active = false, coast) {
  const text = escape(label);
  const width = Math.max(44, label.length * (kind === 'region' ? 6.2 : 5.5) + 17);
  return `<g class="map-target globe-${kind}${active ? ' active-zone' : ''}" data-action="${kind}" data-id="${escape(id)}" role="button" tabindex="0" aria-label="${text}">
    ${path ? `<path class="zone-hit" d="${path}" ${coast ? `clip-path="url(#${coast})"` : ''}/>` : ''}
    ${kind === 'zone' ? `<circle class="zone-dot" r="3.7" cx="${x}" cy="${y}"/><circle class="zone-target-dot" r="11" cx="${x}" cy="${y}"/>` : ''}
    <g class="globe-label" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
      <rect x="${-width / 2}" y="-11" width="${width}" height="22" rx="11"/>
      <text y="3.6">${text}</text>
    </g>
  </g>`;
}

function artOverlay(state, project, width, height, scale, coastClips, detailed) {
  const { catalog } = state;
  const selected = catalog.regionById.get(state.region);
  if ((!selected || isAzeroth(selected)) && scale < 1.23) {
    return catalog.regions.filter(isAzeroth).map(region => {
      const [x, y, depth] = project(...regionAnchor(state.edition, region));
      if (depth < .21 || x < 35 || x > width - 35 || y < 42 || y > height - 45) return '';
      if (region.id === 'the-maelstrom') return marker('zone', 'deepholm', region.name, x, y + 31);
      return marker('region', region.id, region.name, x, y);
    }).join('');
  }
  const visibleRegions = selected && !isAzeroth(selected) ? [selected] :
    catalog.regions.filter(isAzeroth);
  return visibleRegions.map(region => regionOverlay(state, region, project, width, height, coastClips.get(region.id)?.id, detailed)).join('');
}

function regionOverlay(state, region, project, width, height, coast, detailed) {
  const { catalog } = state;
  const current = state.city || state.zone;
  const frame = regionChart(region);
  const plazas = state.hubs ? catalog.zones.filter(zone => zone.region === region.id && zone.kind === 'capital' && zone.anchor) : [];
  const hasDetail = target => Boolean(detailed?.has(target.zone.id) && target.detailPaths);
  const orderedTargets = catalog.targets.get(region.id).slice()
    .sort((a, b) => Number(hasDetail(a)) - Number(hasDetail(b)));
  const targets = orderedTargets.map(({ zone, paths, detailPaths, anchor, registered }) => {
    const [x, y, depth] = project(...chartPoint(frame, ...anchor));
    if (depth < .12 || x < 0 || x > width || y < 0 || y > height) return '';
    if (zone.id === zaralekEntrance.id) {
      return `<g class="map-target cave-entrance" data-action="zone" data-id="${zone.id}"
        role="button" tabindex="0" aria-label="${zaralekEntrance.name}" transform="translate(${x},${y})">
        <title>${zaralekEntrance.name}</title><circle r="11"/><path d="${zaralekEntrance.iconPath}"/></g>`;
    }
    const exact = detailed?.has(zone.id) && detailPaths;
    const path = exact || registered ? targetPath(exact || paths, project) : '';
    return marker('zone', zone.id, zone.name, x, y, path, zone.id === current, exact ? undefined : coast);
  }).join('');
  return targets + plazas.map(zone => {
    const layout = zone.layout;
    const parent = layout && state.zone === layout.zone && catalog.zoneById.get(layout.zone);
    const targetFrame = parent ? localZoneChart(region, parent) : frame;
    const anchor = parent ? layout.zoneAnchor : zone.anchor;
    const cityBox = !layout && zone.zone === state.zone && surfaceCapital(zone) ? zone.artBounds || zone.bounds : null;
    const outline = parent ? layout.zoneOutline : layout?.continentOutline || (cityBox && [[
      [cityBox[0], cityBox[1]], [cityBox[2], cityBox[1]], [cityBox[2], cityBox[3]], [cityBox[0], cityBox[3]],
    ]]);
    const [x, y, depth] = project(...chartPoint(targetFrame, ...anchor));
    const path = outline ? targetPath(outline.map(ring => ring.map(point => chartPoint(targetFrame, ...point))), project) : '';
    if (zone.id === current || depth < .13 || x < 0 || x > width || y < 0 || y > height) return '';
    const name = escape(zone.name);
    return `<g class="map-target capital-pin" data-action="city" data-id="${escape(zone.id)}" role="button" tabindex="0" aria-label="${name}">
      <title>${name}</title>${path ? `<path class="capital-hit" d="${path}"/>` : ''}
      <g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
        <circle r="9"/><text y="3.4">★</text>
      </g>
    </g>`;
  }).join('');
}

export function createGlobe(element, state, onSelect, onArtFailure, onAscend) {
  const canvas = element.querySelector('canvas');
  const overlay = element.querySelector('svg');
  const flatCanvas = document.createElement('canvas');
  flatCanvas.className = 'globe-surface';
  flatCanvas.setAttribute('aria-hidden', 'true');
  flatCanvas.hidden = true;
  element.insertBefore(flatCanvas, overlay);
  const flatSurface = createFlatMap(flatCanvas);
  const argusCanvas = document.createElement('canvas');
  argusCanvas.className = 'globe-surface';
  argusCanvas.setAttribute('aria-hidden', 'true');
  argusCanvas.hidden = true;
  element.insertBefore(argusCanvas, overlay);
  const argusChart = document.createElement('img');
  argusChart.className = 'argus-standalone-chart';
  argusChart.alt = '';
  argusChart.hidden = true;
  element.insertBefore(argusChart, overlay);
  const skies = ['space', 'nether', 'skywall'].map(variant => {
    const sky = document.createElement('canvas');
    sky.className = `globe-sky globe-sky-${variant}`;
    sky.setAttribute('aria-hidden', 'true');
    element.insertBefore(sky, canvas);
    return { sky, variant };
  });
  const pointers = new Map();
  const view = { ...initialView };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let cameraMotion;
  let lastFrame = 0;
  let overlayKey;
  let surface;
  let argus;
  let argusArtwork;
  let textureKey;
  const images = new Map();
  const continentMosaics = new Map();
  let drawnContinent;
  let exactTileIds;
  const bases = new Map();
  const regionalLayers = new Map();
  const combinedRegionalLayers = new WeakMap();
  let visibleBase;
  let viewportTimer;
  const worldPreviews = new WeakMap();
  const argusPreviews = new WeakMap();
  let drawnPlace;
  let drawnWide;
  let zoomPause = 0;
  let updateId = 0;
  let requested = false;
  let size = [0, 0];
  let center = [0, 0];
  let radius = 1;
  let flatFocus = [600, 416];
  let flatTransform;
  let dragOrigin;
  let dragged = false;
  let lastAction;

  const currentRegion = () => state.catalog.regionById.get(state.region);
  const flatPixels = region => flatMapDensity(...size, region) * view.scale;
  const isArgus = () => state.region === 'argus';

  const project = (x, y) => {
    if (flatTransform) return projectFlat(x, y, ...flatTransform);
    const [sx, sy, depth] = isArgus() ? argus?.project(x, y, view) || [0, 0, -1] : projectSphere(x, y, view);
    return [center[0] + sx * radius, center[1] - sy * radius, depth];
  };
  const unproject = (x, y) => isArgus() ? argus?.pick(x, y, view) : unprojectSphere(x, y, view);

  function render(now) {
    requested = false;
    if (element.hidden) return;
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    if (cameraMotion) {
      const t = Math.min(1, (now - cameraMotion.started) / (cameraMotion.duration || 540));
      const eased = 1 - (1 - Math.max(0, t)) ** 3;
      const { start, target, distance } = cameraMotion;
      if (cameraMotion.flatPoint) {
        flatFocus = cameraMotion.startPoint.map((value, i) => value + (cameraMotion.flatPoint[i] - value) * eased);
      } else {
        view.yaw = normalizeYaw(start.yaw + distance * eased);
        view.pitch = start.pitch + (target.pitch - start.pitch) * eased;
      }
      view.scale = start.scale + (target.scale - start.scale) * eased;
      if (t >= 1) {
        const complete = cameraMotion.complete;
        cameraMotion = null;
        if (complete) queueMicrotask(complete);
      }
    }
    const region = currentRegion();
    const world = region?.world;
    const plane = region?.projection === 'plane';
    const brokenWorld = isArgus();
    element.dataset.projection = plane ? 'plane' : brokenWorld ? 'fragments' : 'globe';
    flatCanvas.hidden = !plane;
    canvas.hidden = plane || brokenWorld;
    argusCanvas.hidden = !brokenWorld;
    const nether = world === 'outland' || world === 'draenor';
    const skyType = world === 'skywall' ? 'skywall' : nether ? 'nether' : 'space';
    element.dataset.sky = skyType;
    for (const { sky, variant } of skies) {
      if (variant !== 'space' && variant !== skyType || sky.width === width && sky.height === height) continue;
      sky.width = width;
      sky.height = height;
      drawWorldsSky(sky.getContext('2d'), width, height, variant);
    }
    size = [width, height];
    center = [width * .5, height * (width < 580 ? .46 : .49)];
    radius = Math.min(width * .49, height * .463) * view.scale;
    flatTransform = plane ? [flatFocus, center, flatPixels(region)] : undefined;
    if (!plane && !brokenWorld && !surface) surface = createSurface(canvas);
    const clouds = !plane && (state.edition !== 'retail' || state.region === 'draenor') && !reducedMotion.matches && !document.hidden;
    const vortex = state.edition === 'retail' ? retailVortex : whirlpoolWorld;
    const [vortexX, vortexY, vortexDepth] = project(...vortex);
    const vortexVisible = vortexDepth > -.12 && vortexX > -80 && vortexX < width + 80 &&
      vortexY > -80 && vortexY < height + 80;
    const animated = !plane && (state.edition !== 'retail' || !state.region) && element.dataset.texture === 'game' &&
      !reducedMotion.matches && !document.hidden && vortexVisible;
    const camera = plane ? flatFocus : [view.yaw, view.pitch];
    const key = [width, height, ...camera, view.scale, state.factions, state.flights, state.routes, state.hubs, state.route, state.edition, state.region, state.zone, state.city].join();
    if (key !== overlayKey) {
      overlayKey = key;
      overlay.setAttribute('viewBox', `0 0 ${width} ${height}`);
      const azeroth = (state.catalog.regionById.get(state.region)?.world || 'azeroth') === 'azeroth';
      const base = visibleBase?.catalog === state.catalog ? visibleBase : null;
      const coastClips = new Map();
      for (const [id, layer] of base?.regions || []) {
        const [main, ...islands] = layer.shoreline || [];
        if (!main) continue;
        const shape = targetPath([main], project);
        if (shape) coastClips.set(id, { id: `coast-${id}`, path: shape + targetPath(islands, project) });
      }
      const clipDefinitions = coastClips.size ? '<defs>' + [...coastClips.values()].map(clip =>
        `<clipPath id="${clip.id}"><path d="${clip.path}" clip-rule="evenodd"/></clipPath>`).join('') + '</defs>' : '';
      overlay.innerHTML = brokenWorld && !argusChart.hidden ? '' : clipDefinitions + (azeroth ? drawSeaIllustrations(project, width, height, view.scale, state.edition,
          state.region === 'kalimdor' && state.edition !== 'retail' ? regionChart(state.catalog.regionById.get('kalimdor')) : undefined) : '') +
        drawPaintedOverlays(state, project, width, height, view.scale, base,
          artOverlay(state, project, width, height, view.scale, coastClips, view.scale >= 2.6 ? exactTileIds : undefined), coastClips);
      lastFrame = -Infinity;
    }
    if (now - lastFrame >= (plane || brokenWorld ? 0 : surface.frameInterval ?? 0)) {
      if (plane) flatSurface.draw(width, height, center, flatFocus, flatTransform[2], view.scale);
      else if (brokenWorld) argus?.draw(width, height, center, radius, view);
      else {
        const phase = animated ? now % 9200 / 9200 * 2 * Math.PI : -1;
        surface.draw(width, height, center, radius, view, phase, clouds ? now % 42000 / 42000 : 0);
      }
      lastFrame = now;
    }
    if (cameraMotion || animated || clouds) schedule();
  }

  function schedule() {
    if (requested || element.hidden) return;
    requested = true;
    requestAnimationFrame(render);
  }

  function refresh() {
    if (element.hidden) return;
    schedule();
    const key = [state.edition, state.region, state.zone, state.city, state.capitals].join();
    if (textureKey === key) return;
    textureKey = key;
    if (!isArgus()) argusChart.hidden = true;
    clearTimeout(viewportTimer);
    paintGameMap(++updateId);
  }

  function imageAt(url) {
    if (!url) return Promise.reject(new Error('Game map unavailable'));
    if (!images.has(url)) {
      images.set(url, loadGameMap(url).catch(error => {
        images.delete(url);
        throw error;
      }));
    }
    return images.get(url);
  }

  function regionLayer(catalog, region) {
    const key = catalog.id + '/' + region.id;
    if (!regionalLayers.has(key)) {
      const earlier = region.id === 'broken-isles'
        ? imageAt(`/published-map?source=${encodeURIComponent(earlierBrokenIsles)}`).catch(() => null)
        : Promise.resolve(null);
      const repair = continentTitleRepair(catalog.id, region.id);
      const repairImage = repair ? imageAt(repair).catch(() => null) : Promise.resolve(null);
      const layer = Promise.all([imageAt(region.image), earlier, repairImage]).then(([image, oldPlate, titleRepair]) => {
        let artwork = image;
        if (region.id === 'broken-isles') artwork = removeArgusFromPlate(image, oldPlate);
        else if (region.id === 'dragon-isles') artwork = clipDragonIslesSurface(image);
        else if (region.id === 'draenor') artwork = clipDraenorArtwork(image);
        else if (catalog.id === 'retail' && retailSurfaceRegions.includes(region.id)) artwork = clipRetailContinent(image, region.id);
        else if (region.projection === 'plane') artwork = clipMapFragments(image, region.id);
        else if (region.diagram || !isAzeroth(region)) artwork = softenOffworldChart(image, region.id);
        else {
          const [left, top, width, height] = regionChart(region);
          const landRings = catalog.targets.get(region.id).filter(target => target.registered)
            .flatMap(target => target.paths.map(ring => ring.map(([x, y]) => [(x - left) / width, (y - top) / height])));
          artwork = maskRegion(image, region, catalog.id, landRings);
          if (titleRepair) applyContinentTitleRepair(artwork, titleRepair);
        }
        const verifiedCoast = catalog.id !== 'retail' ||
          ['kalimdor', 'eastern-kingdoms', 'dragon-isles', ...retailSurfaceRegions].includes(region.id);
        const isCutout = verifiedCoast || !isAzeroth(region) || Boolean(region.diagram);
        const rect = regionChart(region);
        const shoreline = verifiedCoast ? shorelineOutline(artwork, rect) : [];
        return { image: artwork, rect, shoreline, masked: isCutout,
          reveal: isAzeroth(region) || region.projection === 'plane' ? undefined : [.48, .75] };
      });
      regionalLayers.set(key, layer.catch(error => {
        regionalLayers.delete(key);
        throw error;
      }));
    }
    return regionalLayers.get(key);
  }

  function baseAt(catalog, region) {
    const world = region?.diagram ? region.id : region?.world || 'azeroth';
    const key = catalog.id + '/' + world;
    if (!bases.has(key)) {
      const tint = world === 'draenor' ? draenorOceanTint : world === 'argus' ? [65, 65, 81] :
        region?.surfaceParent ? [37, 71, 77] : [64, 68, 80];
      const base = world !== 'azeroth'
        ? Promise.resolve({ image: region?.projection === 'plane' ? null : paintedOcean({ tint }), regions: new Map(), catalog })
        : canonicalSurface(catalog);
      bases.set(key, base.catch(error => {
        bases.delete(key);
        throw error;
      }));
    }
    return bases.get(key);
  }

  async function canonicalSurface(catalog) {
    const historical = catalog.id !== 'retail';
    const verified = new Set(['kalimdor', 'eastern-kingdoms', 'dragon-isles', ...retailSurfaceRegions]);
    const candidates = catalog.regions.filter(region => verified.has(region.id));
    const loaded = await Promise.all(candidates.map(region => regionLayer(catalog, region)
      .then(layer => [region.id, layer]).catch(() => null)));
    const regions = new Map(loaded.filter(Boolean));
    const ids = new Set(regions.keys());
    let base;
    let worldDetail;
    let layers = [...regions.values()];
    if (historical) base = await loadPaintedGlobe(catalog.image, ids);
    else {
      const [world, repairs] = await Promise.all([imageAt(catalog.image), imageAt(overviewTitleRepair).catch(() => null)]);
      base = composeRetailWorld(world, catalog.regions, ids);
      const paper = repairs && retailOverviewPaint(world, repairs);
      if (paper) {
        const details = [];
        layers = [...regions].map(([id, layer]) => {
          const image = retailRegionOverview(id, layer.image, paper);
          if (image === layer.image) return layer;
          details.push(layer);
          return { ...layer, image };
        });
        if (details.length) worldDetail = {
          image: composeChart(null, details, true),
          rect: textureBounds, masked: true, reveal: retailDetailReveal,
        };
      }
    }
    const image = layers.length ? composeChart(base, layers) : base;
    return { image, regions, catalog, worldDetail };
  }

  function globeDetails(base, layers) {
    if (!base.worldDetail) return layers;
    const [first, ...rest] = layers;
    if (!first || first.reveal) return [base.worldDetail, ...layers];
    if (!combinedRegionalLayers.has(first)) {
      combinedRegionalLayers.set(first, {
        image: composeChart(null, [base.worldDetail, first], true),
        rect: textureBounds, masked: true, reveal: base.worldDetail.reveal,
      });
    }
    return [combinedRegionalLayers.get(first), ...rest];
  }
  async function paintArgus(request, region, place) {
    const image = await imageAt(region.image);
    if (request !== updateId) return;
    argus ??= createArgusSurface(argusCanvas);
    if (argusArtwork !== image) {
      argus.texture(image);
      argusArtwork = image;
    }
    const install = (selected, detail) => {
      argus.zone(selected, detail);
      argusChart.hidden = !selected || Boolean(detail?.detailAnchor);
      if (!argusChart.hidden) argusChart.src = selected.src;
      overlayKey = undefined;
      element.dataset.texture = 'game';
      element.dataset.artLevel = selected ? 'zone' : 'region';
      element.dataset.artPlace = selected ? detail.id : region.id;
      element.dataset.zoneTiles = selected ? 1 : 0;
      lastFrame = -Infinity;
      schedule();
    };
    if (!place || element.dataset.artPlace === region.id || !element.dataset.artPlace) install();
    if (!place) return;
    const selected = await imageAt(place.image);
    if (request === updateId) install(selected, place);
  }

  function loadTile(zone) {
    return imageAt(zone.image).then(image => ({ image, place: zone }), () => null);
  }

  function continentMosaic(catalog, region, shore) {
    if (!continentMosaics.has(region.id)) {
      const targets = catalog.targets.get(region.id);
      const zones = targets.map(target => target.zone).filter(zone => zone.image && zone.kind !== 'portal');
      const loaded = Promise.all(zones.map(loadTile)).then(results => {
        const tiles = results.filter(Boolean);
        const detail = tiles.length ? zoneMosaic(region, targets, tiles, shore, true, catalog.id) : null;
        if (tiles.length !== zones.length) continentMosaics.delete(region.id);
        return { detail, tiles };
      }).catch(error => {
        continentMosaics.delete(region.id);
        throw error;
      });
      continentMosaics.set(region.id, loaded);
    }
    return continentMosaics.get(region.id);
  }

  async function paintGameMap(request, focus) {
    const { catalog } = state;
    const region = catalog.regionById.get(focus?.region || state.region);
    const place = focus || catalog.zoneById.get(state.city || state.zone);
    drawnPlace = place?.id;
    const stitched = catalog.id === 'forever' && region &&
      ['kalimdor', 'eastern-kingdoms'].includes(region.id) && !state.capitals && !place?.kind;
    const wide = region && isAzeroth(region) && !place?.kind && view.scale < 3.55;
    drawnWide = wide;
    const install = (base, layers, stage, count = 0, tiles = [], continent) => {
      if (request !== updateId) return;
      if (region?.projection === 'plane') flatSurface.texture(layers);
      else {
        surface ??= createSurface(canvas);
        surface.texture(base.image, globeDetails(base, layers), catalog.id !== 'retail' ? 'unexplored' : region?.world,
          catalog.id === 'retail' ? retailVortexTexture : undefined);
      }
      visibleBase = base;
      drawnContinent = continent;
      exactTileIds = tiles.length ? new Set(tiles.filter(tile => tile.place.detailOutline).map(tile => tile.place.id)) : undefined;
      overlayKey = undefined;
      element.dataset.texture = 'game';
      element.dataset.artLevel = stage;
      element.dataset.artPlace = stage === 'zone' ? place?.id || '' : region?.id || 'world';
      element.dataset.zoneTiles = count;
      lastFrame = -Infinity;
      schedule();
    };
    try {
      if (region?.id === 'argus') {
        await paintArgus(request, region, place);
        return;
      }
      const base = place?.standaloneChart ? { image: paintedOcean({ tint: [56, 75, 77] }),
        regions: new Map(), catalog } : await baseAt(catalog, region);
      if (request !== updateId) return;
      if (!region) {
        install(base, [], 'world');
        return;
      }
      const canonical = base.regions.get(region.id);
      const portal = region.id === 'the-maelstrom' && place;
      const regional = portal ? null : canonical || await regionLayer(catalog, region).catch(() => null);
      if (request !== updateId) return;
      const layers = canonical || !regional ? [] : [regional];
      if (stitched && regional) {
        if (visibleBase !== base || drawnContinent !== region.id) install(base, layers, 'region');
        const { detail, tiles } = await continentMosaic(catalog, region, regional.image);
        if (request !== updateId) return;
        if (detail && (!place || tiles.some(tile => tile.place.id === place.id))) {
          install(base, [...layers, detail], place ? 'zone' : 'region', tiles.length, tiles, region.id);
          return;
        }
      }
      if (!place || visibleBase !== base || element.dataset.artLevel !== 'zone') install(base, layers, regional ? 'region' : 'world');
      if (!place || place.id === region.id) {
        if (!regional) onArtFailure('The published region artwork could not be loaded.');
        return;
      }
      const targets = catalog.targets.get(region.id);
      const selectedTile = loadTile(place);
      const tilePlaces = nearbyZones(region, place, targets, catalog, wide);
      const focusZone = place.kind === 'capital' ? place.zone : place.id;
      if (state.capitals) {
        tilePlaces.push(...catalog.zones.filter(city => surfaceCapital(city) && city.zone === focusZone));
      }
      const neighborTiles = region.diagram || place.kind === 'portal' ? Promise.resolve([]) :
        Promise.all(tilePlaces
          .filter(zone => zone.id !== place.id).map(loadTile));
      const [selected, neighbors] = await Promise.all([selectedTile, neighborTiles]);
      if (request !== updateId) return;
      if (!selected) {
        onArtFailure('The published zone artwork could not be loaded.');
        return;
      }
      if (region.diagram || place.kind === 'portal' || portal) {
        const artwork = softenOffworldChart(selected.image, portal ? 'deepholm' : 'argus');
        const [x, y, w, h] = localZoneChart(region, place);
        const span = Math.max(w, h);
        const width = span * 1.35;
        const height = width * artwork.height / artwork.width * 1.24;
        const landmark = place.detailAnchor && place.anchor
          ? chartPoint(regionChart(region), ...place.anchor) : [x + w / 2, y + h / 2];
        const [u, v] = place.detailAnchor || [.5, .5];
        const rect = [landmark[0] - width * u, landmark[1] - height * v, width, height];
        install(base, [{ image: artwork, rect, masked: true, reveal: [2.1, 3.25] }], 'zone', 1);
        return;
      }
      const tiles = [...neighbors.filter(Boolean).map(tile => tile.place.layout && tile.place.kind === 'capital'
        ? { ...tile, cityOverlay: true, parentFrame: localZoneChart(region, catalog.zoneById.get(tile.place.zone)) }
        : tile), selected];
      const zoneTargets = targets.map(target => {
        const city = catalog.zones.find(zone => zone.layout?.zone === target.zone.id);
        if (!city) return target;
        const frame = localZoneChart(region, target.zone);
        const outline = city.layout.zoneOutline.map(ring => ring.map(point => chartPoint(frame, ...point)));
        return { ...target, paths: [...target.paths, ...outline] };
      });
      const shore = isAzeroth(region) || region.projection === 'plane' ? regional?.image : null;
      const detail = zoneMosaic(region, zoneTargets, tiles, shore, wide, catalog.id);
      install(base, [...layers, detail], 'zone', tiles.length, tiles);
    } catch {
      if (request !== updateId) return;
      textureKey = undefined;
      onArtFailure('The world artwork could not be loaded.');
    }
  }

  function viewportDetail() {
    clearTimeout(viewportTimer);
    if (view.scale < 2.1 || state.city || state.worlds) return;
    const region = state.catalog.regionById.get(state.region);
    if (region && !isAzeroth(region) && region.projection !== 'plane') return;
    viewportTimer = setTimeout(() => {
      if (pointers.size || cameraMotion) return;
      const coordinates = region?.projection === 'plane' ? flatFocus : unprojectSphere(0, 0, view);
      const place = visibleZoneAt(coordinates, true);
      if (place && place.region !== drawnContinent && place.kind !== 'portal' && (place.id !== drawnPlace || drawnWide !== (view.scale < 3.55))) paintGameMap(++updateId, place);
    }, 180);
  }

  function visibleZoneAt(coordinates, nearest = false) {
    const region = state.catalog.regionById.get(state.region);
    const targets = region && !isAzeroth(region) ? [state.catalog.targets.get(region.id)] :
      state.catalog.regions.filter(isAzeroth).map(region => state.catalog.targets.get(region.id));
    for (const atlas of targets) {
      const place = zoneAt(atlas, ...coordinates, view.scale >= 2.6 ? exactTileIds : undefined);
      if (place) return place;
    }
    if (!nearest) return null;
    let closest = null;
    let distance = 75;
    for (const atlas of targets) for (const { zone, anchor } of atlas) {
      const frame = regionChart(state.catalog.regionById.get(zone.region));
      const point = chartPoint(frame, ...anchor);
      const span = Math.hypot(point[0] - coordinates[0], point[1] - coordinates[1]);
      if (span < distance && zone.kind !== 'portal') {
        distance = span;
        closest = zone;
      }
    }
    return closest;
  }

  function renderPreview(canvas, catalog, yawOffset = 0, light, destination = 'azeroth') {
    if (destination === 'argus') {
      let preview = argusPreviews.get(canvas);
      if (!preview) {
        preview = { surface: createArgusSurface(canvas) };
        argusPreviews.set(canvas, preview);
        imageAt(catalog.regionById.get(destination).image).then(image => {
          preview.surface.texture(image);
          preview.paint?.();
        }).catch(() => argusPreviews.delete(canvas));
      }
      preview.paint = () => preview.surface.draw(248, 248, [121, 120], 113,
        { yaw: -.22 + yawOffset * .8, pitch: .12, scale: 1 }, light);
      preview.paint();
      return;
    }
    let preview = worldPreviews.get(canvas);
    if (!preview) {
      preview = { surface: createSurface(canvas) };
      worldPreviews.set(canvas, preview);
    }
    preview.yawOffset = yawOffset;
    preview.light = light;
    const show = () => {
      const size = 248;
      const yaws = { azeroth: initialView.yaw, draenor: 0 };
      const view = { ...initialView, yaw: yaws[destination] + preview.yawOffset };
      preview.surface.draw(size, size, [size / 2, size / 2], size * .4, view, -1, 0, preview.light);
    };
    if (preview.catalog === catalog) {
      if (preview.ready) show();
      return;
    }
    preview.catalog = catalog;
    preview.ready = false;
    const region = catalog.regionById.get(destination);
    const layers = region ? regionLayer(catalog, region).then(layer => [layer]) : Promise.resolve([]);
    Promise.all([baseAt(catalog, region), layers]).then(([base, details]) => {
      if (preview.catalog !== catalog) return;
      preview.surface.texture(base.image, details, catalog.id !== 'retail' ? 'unexplored' : region?.world);
      preview.ready = true;
      show();
    }).catch(() => {
      if (preview.catalog === catalog) preview.catalog = undefined;
    });
  }

  function reset() {
    cameraMotion = null;
    const region = currentRegion();
    if (region?.world === 'skywall') {
      const { point, scale } = focusFor(region);
      flatFocus = point;
      view.scale = scale;
      schedule();
      return;
    }
    Object.assign(view, isArgus() ? argusFocus(null, initialView.scale) : initialView);
    schedule();
  }

  function focus(point, scale = 1, fromWorlds = false, keepDetailScale = false) {
    const detailScale = keepDetailScale && view.scale >= 2.5 ? view.scale : scale;
    if (point && currentRegion()?.projection === 'plane') {
      if (element.dataset.projection !== 'plane') {
        flatFocus = point;
        view.scale = fromWorlds ? .49 : detailScale;
      }
      if (reducedMotion.matches) {
        cameraMotion = null;
        flatFocus = point;
        view.scale = detailScale;
      } else {
        cameraMotion = { start: { ...view }, target: { ...view, scale: detailScale }, started: performance.now(),
          startPoint: flatFocus, flatPoint: point };
      }
      schedule();
      return;
    }
    const place = state.catalog.zoneById.get(state.zone);
    const target = isArgus() ? argusFocus(point, detailScale, place) : point ? centeredView(...point, detailScale) : initialView;
    if (fromWorlds) Object.assign(view, { ...target, scale: .49 });
    if (reducedMotion.matches) {
      cameraMotion = null;
      Object.assign(view, target);
    } else {
      cameraMotion = { start: { ...view }, target, started: performance.now(), distance: normalizeYaw(target.yaw - view.yaw) };
    }
    schedule();
  }

  function rotate(dx, dy) {
    cameraMotion = null;
    const region = currentRegion();
    if (region?.projection === 'plane') {
      const density = flatPixels(region);
      flatFocus = constrainFlatFocus(region, [flatFocus[0] - dx / density, flatFocus[1] - dy / density]);
      viewportDetail();
      schedule();
      return;
    }
    const sensitivity = 1.42 / Math.max(105, radius);
    view.yaw = normalizeYaw(view.yaw - dx * sensitivity);
    view.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, view.pitch + dy * sensitivity));
    viewportDetail();
    schedule();
  }

  function landAt(clientX, clientY) {
    if (!size[0] || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
    const rect = element.getBoundingClientRect();
    const region = currentRegion();
    if (region?.projection === 'plane') {
      const point = unprojectFlat(clientX - rect.left, clientY - rect.top, flatFocus, center, flatPixels(region));
      if (!flatSurface.contains(...point)) return null;
      const zone = visibleZoneAt(point);
      return zone && zone.id !== (state.city || state.zone) ? ['zone', zone.id] : null;
    }
    const x = (clientX - rect.left - center[0]) / radius;
    const y = (center[1] - clientY + rect.top) / radius;
    if (isArgus() && !argusChart.hidden) return null;
    const coordinates = unproject(x, y);
    if (!coordinates) return null;
    if (!state.region && state.edition === 'retail' && Math.hypot(
      (coordinates[0] - retailVortex[0]) / 64, (coordinates[1] - retailVortex[1]) / 61,
    ) < 1) return ['zone', 'deepholm'];
    if (state.region || view.scale >= 1.27) {
      const zone = visibleZoneAt(coordinates);
      return zone && zone.id !== (state.city || state.zone) ? ['zone', zone.id] : null;
    }
    const atlas = state.catalog.regions.filter(isAzeroth);
    const canonical = visibleBase?.catalog === state.catalog ? visibleBase.regions : null;
    const matched = canonical && atlas.find(region => {
      const layer = canonical.get(region.id);
      if (!layer || !inside(...coordinates, layer.rect)) return false;
      const [left, top, width, height] = layer.rect;
      const { image } = layer;
      const x = Math.floor((coordinates[0] - left) / width * image.width);
      const y = Math.floor((coordinates[1] - top) / height * image.height);
      return image.getContext('2d').getImageData(x, y, 1, 1).data[3] > 160;
    });
    const id = matched?.id ||
      (state.edition === 'retail' ? atlas.find(region => inside(...coordinates, regionChart(region)))?.id :
        !canonical?.size && illustratedRegionAt(...coordinates));
    return id ? ['region', id] : null;
  }

  function zoom(factor, x, y) {
    if (performance.now() < zoomPause) return;
    cameraMotion = null;
    let next = Math.max(.48, Math.min(23, view.scale * factor));
    const region = state.catalog.regionById.get(state.region);
    const place = state.catalog.zoneById.get(state.city || state.zone);
    if (factor < 1 && view.scale > .94 && next < .76) next = .78;
    if (factor < 1 && next <= .70) {
      const toWorlds = region?.world !== 'skywall' && !region?.surfaceParent;
      if (!reducedMotion.matches) {
        const now = performance.now();
        zoomPause = now + 390;
        cameraMotion = { start: { ...view }, target: { ...view, scale: .48 },
          started: now, duration: 350, distance: 0, complete: () => onAscend(toWorlds) };
        schedule();
        return;
      }
      onAscend(toWorlds);
      return;
    }
    if (factor < 1 && place && region && !isAzeroth(region) && next < 1.18) {
      onAscend();
      return;
    }
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const rect = element.getBoundingClientRect();
      if (region?.projection === 'plane') {
        const offset = [x - rect.left, y - rect.top];
        const density = flatPixels(region);
        const before = unprojectFlat(...offset, flatFocus, center, density);
        const after = unprojectFlat(...offset, flatFocus, center, density * next / view.scale);
        flatFocus = constrainFlatFocus(region, flatFocus.map((value, i) => value + before[i] - after[i]));
      } else {
        const sx = (x - rect.left - center[0]) / radius;
        const sy = (center[1] - (y - rect.top)) / radius;
        const before = unproject(sx, sy);
        const after = unproject(sx * view.scale / next, sy * view.scale / next);
        if (before && after && Math.hypot(sx, sy) < .75) {
          const a = isArgus() ? argusFocus(before, next, {}) : centeredView(...before, next);
          const b = isArgus() ? argusFocus(after, next, {}) : centeredView(...after, next);
          view.yaw = normalizeYaw(view.yaw + normalizeYaw(a.yaw - b.yaw));
          view.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, view.pitch + a.pitch - b.pitch));
        }
      }
    }
    view.scale = next;
    viewportDetail();
    schedule();
  }

  function finish(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (!pointers.size) {
      element.classList.remove('dragging');
      if (dragged) viewportDetail();
    }
  }

  element.addEventListener('pointerdown', event => {
    if (event.target.closest('button') || (event.button !== 0 && event.pointerType !== 'touch')) return;
    if (!pointers.size) {
      dragOrigin = [event.clientX, event.clientY];
      lastAction = event.target.closest('[data-action]');
      dragged = false;
    }
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
  });

  element.addEventListener('pointermove', event => {
    const before = pointers.get(event.pointerId);
    const x = event.clientX;
    const y = event.clientY;
    if (!before) {
      if (event.pointerType !== 'touch') {
        element.classList.toggle('over-land', Boolean(event.target.closest('[data-action]') || landAt(x, y)));
      }
      return;
    }
    pointers.set(event.pointerId, [x, y]);
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      const oldDistance = Math.max(1, Math.hypot(before[0] - other[0], before[1] - other[1]));
      dragged = true;
      zoom(Math.hypot(x - other[0], y - other[1]) / oldDistance, (x + other[0]) / 2, (y + other[1]) / 2);
      return;
    }
    if (!dragged && Math.hypot(x - dragOrigin[0], y - dragOrigin[1]) < 5) return;
    dragged = true;
    if (!element.hasPointerCapture(event.pointerId)) element.setPointerCapture(event.pointerId);
    element.classList.add('dragging');
    rotate(x - before[0], y - before[1]);
  });

  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);

  element.addEventListener('click', event => {
    const hit = event.target.closest('[data-action]') || (event.detail ? lastAction : null);
    lastAction = null;
    if (dragged && event.detail && !event.target.closest('button')) return;
    if (hit) onSelect(hit.dataset.action, hit.dataset.id);
    else if (event.detail) {
      const action = landAt(event.clientX, event.clientY);
      if (action) onSelect(...action);
    }
  });

  element.addEventListener('wheel', event => {
    event.preventDefault();
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1;
      rotate(-(event.deltaX || event.deltaY) * factor, 0);
      return;
    }
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1);
    zoom(Math.exp(Math.max(-145, Math.min(145, -delta)) * .00175), event.clientX, event.clientY);
  }, { passive: false });

  element.addEventListener('keydown', event => {
    const hit = event.target.closest('g[data-action]');
    if (hit && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      onSelect(hit.dataset.action, hit.dataset.id);
      return;
    }
    const offset = { ArrowLeft: [34, 0], ArrowRight: [-34, 0], ArrowUp: [0, 34], ArrowDown: [0, -34] }[event.key];
    if (offset) {
      event.preventDefault();
      element.focus();
      rotate(...offset);
    } else if (['+', '=', '-'].includes(event.key)) {
      event.preventDefault();
      zoom(event.key === '-' ? .82 : 1.23);
    }
  });

  new ResizeObserver(schedule).observe(element);
  const redraw = () => {
    lastFrame = -Infinity;
    schedule();
  };
  document.addEventListener('visibilitychange', redraw);
  reducedMotion.addEventListener('change', redraw);
  return { refresh, reset, zoom, focus, renderPreview };
}
