import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { availableAtExpansion, expansionById, worldsForExpansion, worldsExploreNext } from '../src/expansion-timeline.js';
import { portalDestination, portalLinksFor } from '../src/world-portals.js';
import { projectWorldLayout, worldCameraDistance, worldDepthFor, worldDepthIndex } from '../src/worlds-camera.js';
import { everdrifterPose } from '../src/worlds-everdrifter.js';
import { distantWorldPlacements, sharedTerrainLinks } from '../src/distant-world-placements.js';
import { distantWorldCatalog } from '../src/distant-world-catalog.js';
import { stellarLayout } from '../src/worlds-stellar-layout.js';
import { hasCosmicPreview } from '../src/cosmic-previews.js';
import { maelstromHallAnchor } from '../src/retail-maelstrom.js';

const home = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 };

test('Uluu reverses along a vertical drift west of Bonich', () => {
  for (const compact of [false, true]) {
    const arrival = everdrifterPose(0, compact);
    const bottom = everdrifterPose(11000, compact);
    const top = everdrifterPose(33000, compact);
    assert.ok(arrival.placement[0] < (compact ? .053 : .095));
    assert.equal(bottom.placement[0], top.placement[0]);
    assert.ok(top.placement[1] < arrival.placement[1] && arrival.placement[1] < bottom.placement[1]);
    assert.ok(bottom.wakeOpacity < .01 && top.wakeOpacity < .01);
    assert.equal(everdrifterPose(22000, compact).wakeAngle, -90);
    assert.deepEqual(everdrifterPose(44000, compact), arrival);
  }
});

test('Explore next keeps the main Worlds links available from their first playable era onward', () => {
  const ids = places => places.map(place => place.id);
  const retail = era => worldsExploreNext(editions.retail, expansionById.get(era));
  assert.deepEqual(ids(worldsExploreNext(editions.classic, expansionById.get('classic')).worlds), ['azeroth']);
  assert.deepEqual(ids(retail('burning-crusade').worlds), ['azeroth', 'outland']);
  assert.deepEqual(ids(retail('warlords').worlds), ['azeroth', 'draenor', 'outland']);
  assert.deepEqual(ids(retail('legion').worlds), ['azeroth', 'draenor', 'outland', 'argus']);
  assert.deepEqual(ids(retail('shadowlands').worlds), ['azeroth', 'shadowlands', 'draenor', 'outland', 'argus']);
  assert.deepEqual(ids(retail('midnight').worlds), ids(retail('shadowlands').worlds));
});

test('Worlds highlights follow the selected expansion and omit repeated world links', () => {
  const featured = (era, catalog = editions.retail) =>
    worldsExploreNext(catalog, expansionById.get(era)).featured.map(place => place.id);
  assert.deepEqual(featured('burning-crusade'), []);
  assert.deepEqual(featured('legion'), ['broken-isles', 'mardum']);
  assert.deepEqual(featured('shadowlands'), []);
  assert.deepEqual(featured('dragonflight'), ['dragon-isles', 'emerald-dream']);
  assert.deepEqual(featured('the-war-within'), ['khaz-algar', 'karesh']);
  assert.deepEqual(featured('midnight'), ['quelthalas', 'zulaman', 'harandar', 'predacea']);
  assert.deepEqual(featured('forever', editions.forever), ['zephras-isle']);
});

test('charted sightings open documented lore records', () => {
  const records = new Map(distantWorldCatalog.map(record => [record.id, record]));
  for (const { id } of distantWorldPlacements) {
    const record = records.get(id);
    assert.ok(record?.name && record.realm && record.description, id);
    assert.ok(record.source?.[0] && record.source[1]?.startsWith('https://'), id);
  }
});

test('Khaliiq and Irik-tu’s worlds sit among distant worlds in both atlas layouts', () => {
  const worlds = ['unnamed-khaliiq-world', 'unnamed-iriktu-world'];
  const neighbors = ['frachtorn', 'telogrus-rift', 'invasion-naigtal'];
  for (const [view, aspect, anchors] of [
    ['desktop', 1.48, { helheim: [.886, .746, .100], 'telogrus-rift': [.745, .844, .091], 'invasion-naigtal': [.893, .863, .033] }],
    ['compact', .53, { helheim: [.807, .778, .102], 'telogrus-rift': [.813, .855, .082], 'invasion-naigtal': [.956, .679, .033] }],
  ]) {
    const placements = distantWorldPlacements.filter(({ id }) => worlds.includes(id) || id === 'frachtorn');
    const layout = Object.fromEntries(placements.map(placement => [placement.id, placement[view]]));
    const chart = projectWorldLayout({ azeroth: [.445, .423, .24], ...anchors, ...layout }, home, aspect);
    for (const id of worlds) {
      const [x, y, , depth] = chart[id];
      const distanceTo = other => Math.hypot((x - chart[other][0]) * aspect, y - chart[other][1]);
      assert.ok(neighbors.some(neighbor => distanceTo(neighbor) < distanceTo('helheim')), `${id}: ${view}`);
      assert.equal(depth, chart.frachtorn[3]);
      assert.ok(depth < chart.helheim[3]);
    }
  }
});

test('the Maelstrom approach and rift share the hall marker west of the vortex', () => {
  const state = { catalog: editions.retail, edition: 'retail', expansion: expansionById.get('legion') };
  const rift = editions.retail.zoneById.get('the-maelstrom-rift');
  assert.ok(maelstromHallAnchor[0] < rift.anchor[0]);
  for (const id of ['the-maelstrom', 'the-maelstrom-rift']) {
    const hall = portalLinksFor(state, id).find(link => link.destination === 'heart-of-azeroth');
    assert.deepEqual(hall?.anchor, maelstromHallAnchor);
  }
  assert.equal(editions.retail.regionById.get('telogrus-rift').standaloneChart, true);
});

test('shared-map sightings sit near their Legion charts in both Worlds layouts', () => {
  const worlds = { draenor: [.15, .20], argus: [.9, .12], 'invasion-aurinor': [.92, .57], 'invasion-val': [.08, .39] };
  for (const compact of [false, true]) {
    const layout = stellarLayout(worlds, compact);
    for (const { id, invasion } of sharedTerrainLinks) {
      const [x, y] = layout[id], [invasionX, invasionY] = worlds[invasion];
      assert.ok(Math.hypot(x - invasionX, y - invasionY) < .14);
      assert.notDeepEqual([x, y], [invasionX, invasionY]);
      if (id === 'chills-reach') assert.ok(x < invasionX);
    }
  }
});

test('the three Order Halls on the Worlds scene use the illustrated preview renderer', () => {
  for (const id of ['skyhold', 'netherlight-temple', 'dreadscar-rift']) assert.equal(hasCosmicPreview(id), true, id);
});

test('the Worlds camera preserves home alignment and projects depth through an orbit', () => {
  const layout = { azeroth: [.5, .5, .3], argus: [.87, .16, .13], karesh: [.32, .71, .1] };
  const initial = projectWorldLayout(layout, home, 1.5);
  for (const [id, coordinates] of Object.entries(layout)) {
    assert.ok(coordinates.every((number, index) => Math.abs(number - initial[id][index]) < 1e-12));
  }
  const turned = projectWorldLayout(layout, { ...home, yaw: Math.PI, pitch: .1, zoom: 1.1 }, 1.5);
  assert.ok(turned.argus[0] < turned.azeroth[0]);
  assert.ok(turned.argus[3] > initial.argus[3]);
  assert.ok(turned.karesh[0] > turned.azeroth[0]);
  const panned = projectWorldLayout(layout, { ...home, panX: .1, panY: -.1 }, 1.5);
  assert.deepEqual(panned.azeroth.slice(0, 2), [.6, .4]);
});

test('Exploded 3D Cosmos mode distributes distant worlds across foreground and background shells', () => {
  const sampleIds = distantWorldPlacements.slice(0, 24).map(p => p.id);
  const flatDepths = new Set(sampleIds.map(id => worldDepthFor(id, 0)));
  const explodedDepths = sampleIds.map(id => worldDepthFor(id, 1));
  assert.equal(flatDepths.size, 1);
  assert.ok(explodedDepths.some(z => z > .35), 'expected foreground worlds in exploded 3D mode');
  assert.ok(explodedDepths.some(z => z < -.55), 'expected deep background worlds in exploded 3D mode');
  const layout = {
    azeroth: [.5, .5, .24],
    ...Object.fromEntries(distantWorldPlacements.slice(0, 24).map(p => [p.id, p.desktop])),
  };
  // Home alignment is still preserved at yaw = 0, pitch = 0
  const atHome = projectWorldLayout(layout, { ...home, explode: 1 }, 1.6);
  for (const [id, coords] of Object.entries(layout)) {
    assert.ok(coords.every((n, i) => Math.abs(n - atHome[id][i]) < 1e-11), id);
  }
  // At 90° side orbit (yaw = Math.PI / 2), worlds spread across wide horizontal 3D volume instead of collapsing to a flat plane
  const sideFlat = projectWorldLayout(layout, { ...home, yaw: Math.PI / 2, explode: 0 }, 1.6);
  const side3d = projectWorldLayout(layout, { ...home, yaw: Math.PI / 2, explode: 1 }, 1.6);
  const spread = proj => {
    const xs = sampleIds.map(id => proj[id][0]);
    return Math.max(...xs) - Math.min(...xs);
  };
  assert.ok(spread(side3d) > spread(sideFlat) + .45, `expected wide 3D volume spread, got 3D=${spread(side3d).toFixed(3)} vs flat=${spread(sideFlat).toFixed(3)}`);
});

test('Uluu can pass behind and in front of Azeroth during a Worlds orbit', () => {
  const azeroth = [.445, .423, .24 * .84];
  const [x, y, diameter] = everdrifterPose(0, false).placement;
  const layout = {
    azeroth,
    uluu: [azeroth[0] + (x - azeroth[0]) * 1.52, azeroth[1] + (y - azeroth[1]) * 1.53, diameter],
  };
  const aspect = 1030 / 850;
  const behind = { ...home, yaw: -1.12, pitch: .26, zoom: .64 };
  const front = { ...home, yaw: 2.08, pitch: -.26, zoom: .64 };
  for (const [view, inFront] of [[behind, false], [front, true]]) {
    const chart = projectWorldLayout(layout, view, aspect);
    const [ux, uy, , depth] = chart.uluu;
    const [ax, ay, planetSize, planetDepth] = chart.azeroth;
    assert.ok(Math.hypot((ux - ax) * aspect, uy - ay) < planetSize * .4);
    assert.equal(worldDepthIndex(depth) > worldDepthIndex(planetDepth), inFront);
  }
  const initial = projectWorldLayout(layout, behind, aspect).uluu;
  const panned = projectWorldLayout(layout, { ...behind, panX: .15, panY: -.12 }, aspect).uluu;
  const zoomed = projectWorldLayout(layout, { ...behind, zoom: behind.zoom * 2 }, aspect).uluu;
  assert.deepEqual(panned, [initial[0] + .15, initial[1] - .12, initial[2], initial[3]]);
  assert.equal(zoomed[2], initial[2] * 2);
  assert.equal(zoomed[3], initial[3]);
});

test('the Void destinations retain their local formation through a full atlas orbit', () => {
  const layout = {
    azeroth: [.445, .423, .24],
    karesh: [.618, .700, .112], predacea: [.610, .862, .105], 'telogrus-rift': [.742, .794, .091],
  };
  const members = ['karesh', 'predacea', 'telogrus-rift'];
  for (const aspect of [.53, 1.48, 2.1]) {
    for (const pitch of [-.8, 0, .8]) {
      for (let step = 0; step < 16; step++) {
        const view = { ...home, yaw: step * Math.PI / 8, pitch, zoom: .93 };
        const projected = projectWorldLayout(layout, view, aspect);
        const scale = projected.karesh[2] / layout.karesh[2];
        for (const id of members) {
          assert.equal(projected[id][3], projected.karesh[3]);
          for (const axis of [0, 1]) {
            const delta = projected[id][axis] - projected.karesh[axis];
            assert.ok(Math.abs(delta - (layout[id][axis] - layout.karesh[axis]) * scale) < 1e-12);
          }
        }
      }
    }
  }
});

const retailState = era => ({ edition: 'retail', catalog: editions.retail, expansion: expansionById.get(era) });
const entrance = (state, area) => portalLinksFor(state, area).map(link => portalDestination(state, link)).filter(Boolean);

test('the Dark Portal reaches the timeline-specific destination from both map routes', () => {
  for (const area of ['blasted-lands', 'eastern-kingdoms']) {
    assert.equal(entrance(retailState('burning-crusade'), area)[0].id, 'outland');
    assert.equal(entrance(retailState('warlords'), area)[0].id, 'draenor');
  }
});

test('Dornogal links to the canonical outdoor Tazavesh chart from The War Within onward', () => {
  assert.deepEqual(entrance(retailState('dragonflight'), 'dornogal'), []);
  const [market] = entrance(retailState('the-war-within'), 'dornogal');
  assert.deepEqual([market.kind, market.region, market.id], ['zone', 'karesh', 'tazavesh-the-veiled-market']);
  assert.equal(entrance(retailState('midnight'), market.id)[0].id, 'dornogal');
});

test('Legion and Midnight retain separate Val and Naigtal charts', () => {
  for (const destination of ['val', 'naigtal']) {
    assert.deepEqual(entrance(retailState('legion'), `invasion-${destination}`), []);
    assert.equal(entrance(retailState('midnight'), `invasion-${destination}`)[0].id, destination);
    assert.equal(entrance(retailState('midnight'), destination)[0].id, `invasion-${destination}`);
  }
});


test('the four elemental entries unlock together and link to canonical charts', () => {
  const planes = ['deepholm', 'firelands', 'skywall', 'throne-of-the-tides'];
  const { retail } = editions;
  const older = worldsForExpansion(retail, expansionById.get('wrath'));
  const cataclysm = worldsForExpansion(retail, expansionById.get('cataclysm'));
  for (const id of planes) {
    assert.ok(!older.includes(id));
    assert.ok(cataclysm.includes(id));
  }
  const state = retailState('cataclysm');
  assert.equal(retail.regionById.get('vashjir').world, 'azeroth');
  assert.equal(entrance(state, 'vashjir')[0].id, 'throne-of-the-tides');
  assert.equal(entrance(state, 'abyssal-depths')[0].id, 'throne-of-the-tides');
  assert.equal(entrance(state, 'throne-of-the-tides').at(-1).id, 'abyssal-depths');
});

test('the Legion charts belong to their destination worlds', () => {
  const { retail } = editions;
  for (const id of ['aurinor', 'bonich', 'cengar', 'naigtal', 'sangua', 'val']) {
    const region = retail.regionById.get(`invasion-${id}`);
    assert.equal(region.world, region.id);
    assert.equal(region.mapParent, undefined);
    assert.ok(worldsForExpansion(retail, expansionById.get('legion')).includes(region.id));
  }
});


test('Retail shows 11 plotted expedition islands and one unplaced tutorial from Battle for Azeroth onward', () => {
  const { retail } = editions;
  const all = retail.regions.filter(region => region.expedition);
  assert.equal(all.filter(region => region.anchor).length, 11);
  assert.deepEqual(all.filter(region => !region.anchor).map(region => region.id), ['uncharted-island']);
  for (const region of all) {
    assert.equal(region.world, 'azeroth');
    assert.ok(region.image.endsWith('.webp'));
    assert.ok(region.shore || region.coast || region.tutorial);
    assert.ok(!availableAtExpansion(expansionById.get('legion'), region.id));
    assert.ok(availableAtExpansion(expansionById.get('battle-for-azeroth'), region.id));
  }
});

test('Faire portals share the estimated Darkmoon Island and both return routes', () => {
  const darkmoon = editions.retail.regionById.get('darkmoon-island');
  assert.ok(darkmoon.approximate);
  const cata = retailState('cataclysm');
  for (const town of ['elwynn-forest', 'mulgore']) {
    assert.equal(entrance(cata, town)[0].id, darkmoon.id);
  }
  assert.deepEqual(entrance(cata, darkmoon.id).map(place => place.id), ['elwynn-forest', 'mulgore']);
  assert.deepEqual(entrance(retailState('wrath'), 'mulgore'), []);
});


test('the Caverns of Time opens from Tanaris with timeways appropriate to the selected expansion', () => {
  const burningCrusade = retailState('burning-crusade');
  const [hub] = entrance(burningCrusade, 'tanaris');
  assert.equal(hub.id, 'caverns-of-time');
  const ids = state => entrance(state, hub.id).map(chart => chart.id);
  assert.deepEqual(ids(burningCrusade), ['black-morass', 'old-hillsbrad-foothills', 'battle-for-mount-hyjal', 'tanaris']);
  assert.ok(ids(retailState('wrath')).includes('culling-of-stratholme'));
  assert.ok(!ids(retailState('wrath')).includes('end-time'));
  const cataclysm = retailState('cataclysm');
  assert.equal(ids(cataclysm).length, 9);
  assert.equal(entrance(cataclysm, 'end-time')[0].id, hub.id);
  assert.equal(cataclysm.catalog.regionById.get('end-time').encounterEra, 'Possible future');
});

test('Dragonblight alternate timelines unlock by expansion and chain-link cleanly with Caverns of Time and Thaldraszus', () => {
  const ids = (era, area) => entrance(retailState(era), area).map(place => place.id);
  const allAlternates = ['hour-of-twilight', 'dragon-soul', 'end-time', 'deaths-of-chromie', 'azmourne', 'azmerloth'];

  // Era gating in the Caverns of Time hub
  assert.ok(!ids('cataclysm', 'caverns-of-time').includes('deaths-of-chromie'));
  assert.ok(!ids('cataclysm', 'caverns-of-time').includes('azmourne'));
  assert.ok(!ids('cataclysm', 'caverns-of-time').includes('azmerloth'));
  assert.ok(ids('legion', 'caverns-of-time').includes('deaths-of-chromie'));
  assert.ok(!ids('legion', 'caverns-of-time').includes('azmourne'));
  assert.ok(!ids('legion', 'caverns-of-time').includes('azmerloth'));
  for (const era of ['dragonflight', 'midnight']) {
    const hubIds = ids(era, 'caverns-of-time');
    for (const id of ['deaths-of-chromie', 'azmourne', 'azmerloth']) {
      assert.ok(hubIds.includes(id), `${era} Caverns of Time includes ${id}`);
    }
  }

  // Dragonblight prime timeline chain links expand across eras (excluding dungeon/raid instance portals)
  const timelineIds = (era, area) => portalLinksFor(retailState(era), area)
    .filter(link => !link.instanceKind && !link.instanceHub)
    .map(link => portalDestination(retailState(era), link)?.id).filter(Boolean);
  assert.deepEqual(timelineIds('wrath', 'dragonblight'), []);
  assert.deepEqual(timelineIds('cataclysm', 'dragonblight'), ['hour-of-twilight', 'dragon-soul', 'end-time']);
  assert.deepEqual(timelineIds('legion', 'dragonblight'), ['hour-of-twilight', 'dragon-soul', 'end-time', 'deaths-of-chromie']);
  assert.deepEqual(timelineIds('dragonflight', 'dragonblight'), allAlternates);
  assert.deepEqual(timelineIds('midnight', 'dragonblight'), allAlternates);

  // Every alternate Dragonblight timeline returns to Caverns of Time first and links across the timeline chain
  for (const branchId of allAlternates) {
    const branchIds = ids('dragonflight', branchId);
    assert.equal(branchIds[0], 'caverns-of-time', `${branchId} keeps Caverns of Time first`);
    assert.ok(branchIds.includes('dragonblight'), `${branchId} links back to prime Dragonblight`);
    assert.ok(!branchIds.includes(branchId), `${branchId} does not self-link`);
    for (const other of allAlternates.filter(id => id !== branchId)) {
      assert.ok(branchIds.includes(other), `${branchId} links to ${other}`);
    }
    const rawLinks = portalLinksFor(retailState('dragonflight'), branchId);
    assert.ok(rawLinks.every(link => !link.anchor), `${branchId} chain links render in title bar`);
  }

  // Dragonflight Conflux branches link bidirectionally with Thaldraszus
  for (const branchId of ['azmerloth', 'azmourne']) {
    assert.ok(ids('dragonflight', branchId).includes('thaldraszus'), `${branchId} links to Thaldraszus`);
  }
  for (const era of ['dragonflight', 'midnight']) {
    assert.deepEqual(timelineIds(era, 'thaldraszus'), ['azmerloth', 'azmourne', 'caverns-of-time']);
  }

  // New charts ship with native 1002x668 WebP artwork and wiki sources
  for (const [id, eraLabel] of [
    ['deaths-of-chromie', 'Legion · Wyrmrest time loop'],
    ['azmourne', 'Dragonflight · Scourge timeline'],
    ['azmerloth', 'Dragonflight · Mrrglblight'],
  ]) {
    const region = editions.retail.regionById.get(id);
    assert.equal(region.encounterEra, eraLabel);
    assert.deepEqual(region.chartSize, [1002, 668]);
    assert.ok(region.image.endsWith(`timeway-${id}.webp`));
    assert.match(region.source, /^https:\/\/warcraft\.wiki\.gg\/wiki\//);
  }
});

test('Exploded 3D Cosmos keeps planetary systems coherently grouped, frees Void worlds into 3D, and avoids behind-camera clipping', () => {
  // Outland moons stay near Outland instead of flying in front of Azeroth
  const outlandZ = worldDepthFor('outland', 1);
  for (const moonId of ['outland-body-0', 'outland-body-1', 'outland-body-2']) {
    assert.ok(Math.abs(worldDepthFor(moonId, 1) - outlandZ) <= .12, `${moonId} stays near Outland`);
    assert.ok(worldDepthFor(moonId, 1) < 0, `${moonId} stays behind Azeroth at home`);
  }

  // Argus's sun and Draenor's moons/sun stay with their host worlds
  assert.ok(Math.abs(worldDepthFor('argus-sun', 1) - worldDepthFor('argus', 1)) <= .10);
  for (const id of ['pale-lady', 'draenor-small-moon', 'draenor-sun', 'draenor-comet', 'shadowmoon-omens']) {
    assert.ok(Math.abs(worldDepthFor(id, 1) - worldDepthFor('draenor', 1)) <= .16, `${id} stays near Draenor`);
  }

  // Shared-terrain worlds stay beside their invasion points
  assert.ok(Math.abs(worldDepthFor('shattered-grove', 1) - worldDepthFor('invasion-aurinor', 1)) <= .08);
  assert.ok(Math.abs(worldDepthFor('chills-reach', 1) - worldDepthFor('invasion-val', 1)) <= .08);

  // Void worlds occupy distinct true 3D coordinates when exploded (instead of a flat billboard plane)
  const voidLayout = {
    azeroth: [.445, .423, .24],
    karesh: [.618, .700, .112],
    predacea: [.610, .862, .105],
    'telogrus-rift': [.742, .794, .091],
  };
  const turned3d = projectWorldLayout(voidLayout, { ...home, yaw: Math.PI / 2, explode: 1 }, 1.6);
  const voidDepths = new Set(['karesh', 'predacea', 'telogrus-rift'].map(id => turned3d[id][3].toFixed(3)));
  assert.equal(voidDepths.size, 3, 'Void worlds separate cleanly in true 3D depth');

  // Camera stays safely outside the 3D galaxy shell across full 360° orbits on widescreen
  const sampleLayout = {
    azeroth: [.445, .423, .24],
    argus: [.891, .110, .128],
    draenor: [.167, .172, .105],
    outland: [.793, .356, .102],
    ...Object.fromEntries(distantWorldPlacements.map(p => [p.id, p.desktop])),
  };
  const [cx, cy] = sampleLayout.azeroth;
  for (const [id, [x, y, s]] of Object.entries(sampleLayout)) {
    sampleLayout[id] = [cx + (x - cx) * 1.52, cy + (y - cy) * 1.53, s];
  }
  const cameraDist = worldCameraDistance(1);
  for (let step = 0; step < 16; step++) {
    const proj = projectWorldLayout(sampleLayout, { ...home, yaw: step * Math.PI / 8, pitch: .6, zoom: .64, explode: 1 }, 1.8);
    for (const [id, [, , , depth]] of Object.entries(proj)) {
      assert.ok(cameraDist - depth > .35, `${id} keeps positive camera clearance (${(cameraDist - depth).toFixed(3)})`);
    }
  }
});

test('Great Dark Beyond unifies 3D z-index layering, live-rotates spherical planets, and never swallows Worlds UI clicks', () => {
  const sceneJs = readFileSync(new URL('../src/worlds-scene.js', import.meta.url), 'utf8');
  const sceneCss = readFileSync(new URL('../src/worlds-scene.css', import.meta.url), 'utf8');
  const stellarJs = readFileSync(new URL('../src/worlds-stellar-layout.js', import.meta.url), 'utf8');
  const invasionsJs = readFileSync(new URL('../src/legion-invasions.js', import.meta.url), 'utf8');

  // Twisting Nether cloud & label live inside worldObjects so they layer in 3D instead of floating above every planet
  assert.match(sceneJs, /worldObjects\.append\(\s*nether\s*,\s*netherName/);
  assert.doesNotMatch(sceneCss.match(/\.worlds-nether-label\s*\{[^}]*\}/)?.[0] ?? '', /\bz-index\s*:\s*26\b/);
  assert.match(sceneCss, /\.worlds-objects\s*>\s*\.nether-body-layer\s*\{[^}]*overflow\s*:\s*visible/);

  // Spherical distant worlds and invasion worlds rotate live with drawMoon
  assert.match(stellarJs, /loadDistantWorldPreviewSurface/);
  assert.match(stellarJs, /positionStellarLayout\.paint\s*=/);
  assert.match(invasionsJs, /drawMoon\(/);

  // Pointer drag/pinch cleanup never traps suppressClick against .worlds-tools (Reset view / 3D Cosmos / Labels)
  assert.match(sceneJs, /uiControlsSelector\s*=.*\.worlds-tools/);
  assert.match(sceneJs, /event\.target\.closest\(uiControlsSelector\)/);
  assert.match(sceneJs, /clearSuppressTimer\s*=\s*setTimeout/);
});
