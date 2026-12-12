import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { bossModelsFor, bossPrimaryRender } from '../src/boss-renders.js';
import { locationLore, renderLocationLore } from '../src/location-lore.js';
import { socialDestination } from '../src/social-catalog.js';
import {
  activeInstanceChart,
  bossesForFloor,
  dungeonInstances,
  hubVisibleMembers,
  instanceById,
  instanceCatalog,
  instanceFloorFor,
  instanceHubs,
  raidInstances,
} from '../src/instances.js';
import { catalogForExpansion, editions } from '../src/editions.js';
import { availableAtExpansion, expansionById, foreverExpansion } from '../src/expansion-timeline.js';
import { portalDestination, portalLinksFor } from '../src/world-portals.js';
import { createFinderIndex, findAtlasEntries, finderCategories } from '../src/finder-index.js';

const retailState = eraId => {
  const expansion = expansionById.get(eraId);
  return {
    edition: 'retail',
    expansion,
    catalog: catalogForExpansion(editions.retail, expansion),
  };
};

const classicState = () => ({
  edition: 'classic',
  expansion: expansionById.get('classic'),
  catalog: editions.classic,
});

const foreverState = () => ({
  edition: 'forever',
  expansion: foreverExpansion,
  catalog: editions.forever,
});

const linkedIds = (state, area) => portalLinksFor(state, area)
  .map(link => portalDestination(state, link)?.id)
  .filter(Boolean);

test('all 213 instances resolve in the Retail catalog with zero duplicate region or zone IDs', () => {
  assert.equal(instanceCatalog.length, 213);
  assert.equal(dungeonInstances.length, 147);
  assert.equal(raidInstances.length, 66);

  const { retail } = editions;
  assert.equal(retail.regionById.size, retail.regions.length, 'duplicate region IDs detected in retail');
  assert.equal(retail.zoneById.size, retail.zones.length, 'duplicate zone IDs detected in retail');

  for (const inst of instanceCatalog) {
    const chart = retail.regionById.get(inst.id) || retail.zoneById.get(inst.id);
    assert.ok(chart, `Missing instance in retail catalog: ${inst.id}`);
    assert.equal(chart.instanceKind, inst.kind, inst.id);
    assert.ok(Array.isArray(chart.instanceFloors) && chart.instanceFloors.length >= 1, inst.id);
    assert.ok(Array.isArray(chart.instanceBosses), inst.id);
    assert.ok(chart.image, `Missing image for ${inst.id}`);
    if (!inst.isExistingAtlasChart) {
      assert.equal(chart.standaloneChart, true, inst.id);
      assert.equal(chart.projection, 'plane', inst.id);
      assert.deepEqual(chart.chartSize, [1002, 668], inst.id);
      assert.ok(chart.mapParent, `Missing mapParent for ${inst.id}`);
    }
  }

  // Enriched existing atlas charts keep their native chart definitions without duplicating IDs
  for (const existingId of [
    'firelands', 'vortex-pinnacle', 'throne-of-the-four-winds', 'throne-of-the-tides',
    'brackenhide-hollow', 'old-hillsbrad-foothills', 'black-morass', 'battle-for-mount-hyjal',
    'culling-of-stratholme', 'end-time', 'hour-of-twilight', 'well-of-eternity', 'dragon-soul',
  ]) {
    assert.equal(retail.regions.filter(r => r.id === existingId).length, 1, existingId);
    assert.ok(retail.regionById.get(existingId).instanceKind, existingId);
  }
  for (const existingZoneId of ['antorus', 'tazavesh-the-veiled-market']) {
    assert.equal(retail.regionById.has(existingZoneId), false, existingZoneId);
    assert.equal(retail.zones.filter(z => z.id === existingZoneId).length, 1, existingZoneId);
    assert.ok(retail.zoneById.get(existingZoneId).instanceKind, existingZoneId);
  }
});

test('era gating respects releaseYears and maxExpansion for legacy vs revamped raids and dungeons', () => {
  const classic = expansionById.get('classic');
  const tbc = expansionById.get('burning-crusade');
  const wrath = expansionById.get('wrath');
  const cata = expansionById.get('cataclysm');
  const midnight = expansionById.get('midnight');

  // Naxxramas Classic (Classic–TBC) vs Naxxramas (Wrath+)
  assert.equal(availableAtExpansion(classic, 'naxxramas-classic'), true);
  assert.equal(availableAtExpansion(tbc, 'naxxramas-classic'), true);
  assert.equal(availableAtExpansion(wrath, 'naxxramas-classic'), false);
  assert.equal(availableAtExpansion(midnight, 'naxxramas-classic'), false);
  assert.equal(availableAtExpansion(classic, 'naxxramas'), false);
  assert.equal(availableAtExpansion(tbc, 'naxxramas'), false);
  assert.equal(availableAtExpansion(wrath, 'naxxramas'), true);
  assert.equal(availableAtExpansion(midnight, 'naxxramas'), true);

  // Zul'Gurub Classic (Classic–Wrath) vs Cataclysm Zul'Gurub (Cataclysm+)
  assert.equal(availableAtExpansion(classic, 'zulgurub-classic'), true);
  assert.equal(availableAtExpansion(wrath, 'zulgurub-classic'), true);
  assert.equal(availableAtExpansion(cata, 'zulgurub-classic'), false);
  assert.equal(availableAtExpansion(wrath, 'zulgurub'), false);
  assert.equal(availableAtExpansion(cata, 'zulgurub'), true);

  // Zul'Aman TBC (TBC–Wrath) vs Cataclysm Zul'Aman (Cataclysm+)
  assert.equal(availableAtExpansion(classic, 'zulaman-tbc'), false);
  assert.equal(availableAtExpansion(tbc, 'zulaman-tbc'), true);
  assert.equal(availableAtExpansion(wrath, 'zulaman-tbc'), true);
  assert.equal(availableAtExpansion(cata, 'zulaman-tbc'), false);
  assert.equal(availableAtExpansion(wrath, 'zulaman-dungeon'), false);
  assert.equal(availableAtExpansion(cata, 'zulaman-dungeon'), true);

  // Onyxia's Lair Classic (Classic–TBC) vs Wrath Onyxia's Lair (Wrath+)
  assert.equal(availableAtExpansion(classic, 'onyxias-lair-classic'), true);
  assert.equal(availableAtExpansion(tbc, 'onyxias-lair-classic'), true);
  assert.equal(availableAtExpansion(wrath, 'onyxias-lair-classic'), false);
  assert.equal(availableAtExpansion(tbc, 'onyxias-lair'), false);
  assert.equal(availableAtExpansion(wrath, 'onyxias-lair'), true);
});

test('Classic, Forever, and pre-Cataclysm Retail eras use Classic dungeon artwork', () => {
  assert.equal(editions.classic.regionById.size, editions.classic.regions.length);
  assert.equal(editions.forever.regionById.size, editions.forever.regions.length);

  const revamped = [
    'deadmines', 'shadowfang-keep', 'blackfathom-deeps', 'scarlet-monastery',
    'scarlet-halls', 'scholomance', 'the-temple-of-atalhakkar', 'uldaman',
  ];
  const originalCharts = new Set(['deadmines', 'shadowfang-keep', 'scarlet-monastery', 'scarlet-halls', 'scholomance']);
  const tbcCatalog = catalogForExpansion(editions.retail, expansionById.get('burning-crusade'));
  const wrathCatalog = catalogForExpansion(editions.retail, expansionById.get('wrath'));
  const midnightCatalog = catalogForExpansion(editions.retail, expansionById.get('midnight'));

  for (const id of revamped) {
    const classicChart = editions.classic.regionById.get(id);
    const foreverChart = editions.forever.regionById.get(id);
    const tbcChart = tbcCatalog.regionById.get(id);
    const wrathChart = wrathCatalog.regionById.get(id);
    const modernChart = midnightCatalog.regionById.get(id);

    assert.ok(classicChart, `Missing ${id} in editions.classic`);
    assert.ok(foreverChart, `Missing ${id} in editions.forever`);
    assert.ok(classicChart.classicImage, `Missing classicImage for ${id}`);
    assert.equal(classicChart.image, classicChart.classicImage, id);
    assert.equal(foreverChart.image, foreverChart.classicImage, id);
    assert.equal(tbcChart.image, tbcChart.classicImage, `${id} in TBC`);
    assert.equal(wrathChart.image, wrathChart.classicImage, `${id} in Wrath`);
    if (originalCharts.has(id)) {
      assert.equal(modernChart.image, modernChart.classicImage, `${id} is the original instance page`);
      const remake = midnightCatalog.regionById.get(`${id}-dungeon`);
      assert.ok(remake, `Missing remake chart for ${id}`);
      assert.notEqual(remake.image, modernChart.image, id);
    } else {
      assert.notEqual(modernChart.image, modernChart.classicImage, `${id} in Midnight should use modern art`);
    }
  }

  // Classic & Forever portalLinksFor expose Classic dungeons/raids and hubs
  assert.ok(linkedIds(classicState(), 'westfall').includes('deadmines'));
  assert.ok(linkedIds(foreverState(), 'stormwind').includes('the-stockade'));
  assert.ok(portalLinksFor(classicState(), 'burning-steppes').some(l => l.hubId === 'hub-blackrock-mountain'));
});

test('all Elemental Planes cross-links are bidirectional and accurately anchored', () => {
  const cata = retailState('cataclysm');

  // Firelands
  const hyjalLinks = portalLinksFor(cata, 'mount-hyjal');
  const firelandsPin = hyjalLinks.find(l => l.destination === 'firelands');
  const moltenPin = hyjalLinks.find(l => l.destination === 'molten-front');
  assert.deepEqual(firelandsPin?.anchor, [0.473, 0.780]);
  assert.deepEqual(moltenPin?.anchor, [0.275, 0.560]);
  assert.ok(linkedIds(cata, 'kalimdor').includes('firelands'));
  assert.ok(linkedIds(cata, 'kalimdor').includes('molten-front'));

  assert.ok(linkedIds(cata, 'firelands').includes('mount-hyjal'));
  const insideFirelandsRaid = portalLinksFor(cata, 'firelands-raid');
  assert.deepEqual(insideFirelandsRaid.find(l => l.destination === 'anvil-of-conflagration')?.anchor, [0.276, 0.235]);
  assert.deepEqual(insideFirelandsRaid.find(l => l.destination === 'sulfuron-keep')?.anchor, [0.49, 0.14]);
  assert.ok(linkedIds(cata, 'firelands-raid').includes('molten-front'));
  assert.ok(linkedIds(cata, 'firelands-raid').includes('mount-hyjal'));
  for (const sub of ['anvil-of-conflagration', 'sulfuron-keep', 'molten-front']) {
    const dests = linkedIds(cata, sub);
    assert.ok(dests.includes('firelands-raid'), `${sub} -> firelands-raid`);
    assert.ok(dests.includes('mount-hyjal'), `${sub} -> mount-hyjal`);
  }

  // Skywall
  const uldumLinks = portalLinksFor(cata, 'uldum');
  assert.deepEqual(uldumLinks.find(l => l.destination === 'vortex-pinnacle')?.anchor, [0.767, 0.844]);
  assert.deepEqual(uldumLinks.find(l => l.destination === 'throne-of-the-four-winds')?.anchor, [0.384, 0.806]);
  assert.ok(linkedIds(cata, 'kalimdor').includes('vortex-pinnacle'));
  assert.ok(linkedIds(cata, 'kalimdor').includes('throne-of-the-four-winds'));
  assert.ok(linkedIds(cata, 'vortex-pinnacle').includes('throne-of-the-four-winds'));
  assert.ok(linkedIds(cata, 'vortex-pinnacle').includes('uldum'));
  assert.ok(linkedIds(cata, 'throne-of-the-four-winds').includes('vortex-pinnacle'));
  assert.ok(linkedIds(cata, 'throne-of-the-four-winds').includes('uldum'));

  // Abyssal Maw
  assert.ok(linkedIds(cata, 'vashjir').includes('throne-of-the-tides'));
  assert.ok(linkedIds(cata, 'abyssal-depths').includes('throne-of-the-tides'));
  assert.ok(linkedIds(cata, 'throne-of-the-tides').includes('throne-of-neptulon'));
  assert.ok(linkedIds(cata, 'throne-of-the-tides').includes('abyssal-depths'));
  assert.ok(linkedIds(cata, 'throne-of-neptulon').includes('throne-of-the-tides'));
  assert.ok(linkedIds(cata, 'throne-of-neptulon').includes('abyssal-depths'));

  // Deepholm
  const deepholmLinks = portalLinksFor(cata, 'deepholm');
  assert.deepEqual(deepholmLinks.find(l => l.destination === 'the-stonecore')?.anchor, [0.474, 0.521]);
  assert.ok(linkedIds(cata, 'the-stonecore').includes('deepholm'));
});

test('multi-instance hubs filter cleanly by expansion era and instance kind', () => {
  assert.ok(instanceHubs.length >= 17);

  const classicBrm = hubVisibleMembers(classicState(), 'hub-blackrock-mountain', 'all', availableAtExpansion);
  assert.ok(classicBrm.some(m => m.id === 'molten-core'));
  assert.ok(!classicBrm.some(m => m.id === 'blackwing-descent'));

  const cataBrmRaids = hubVisibleMembers(retailState('cataclysm'), 'hub-blackrock-mountain', 'raids', availableAtExpansion);
  assert.ok(cataBrmRaids.every(m => m.instanceKind === 'raid'));
  assert.ok(cataBrmRaids.some(m => m.id === 'blackwing-descent'));
  assert.ok(!cataBrmRaids.some(m => m.id === 'blackrock-caverns'));

  // Dire Maul hub resolves all 3 wings cleanly
  const direMaul = hubVisibleMembers(classicState(), 'hub-dire-maul', 'all', availableAtExpansion);
  assert.equal(direMaul.length, 3);
});

test('multi-floor instances resolve distinct floor artwork and per-floor boss pins', () => {
  const midnight = retailState('midnight');
  const icc = midnight.catalog.regionById.get('icecrown-citadel');
  assert.ok(icc.instanceFloors.length > 1, 'Icecrown Citadel should have multiple floors');
  assert.ok(icc.instanceBosses.length >= 10);
  const f1 = instanceFloorFor(icc, 1);
  const f2 = instanceFloorFor(icc, 2);
  assert.notEqual(f1.image, f2.image);
  assert.ok(bossesForFloor(icc, 1).length > 0);

  // Firelands local packaged webp floors resolve to absolute file/asset URLs (not bare ./ paths)
  const firelands = midnight.catalog.regionById.get('firelands');
  assert.equal(firelands.instanceFloors.length, 3);
  for (const floor of firelands.instanceFloors) {
    assert.ok(!floor.image.startsWith('./'), `Unresolved relative floor image: ${floor.image}`);
  }

  // Zone-backed multi-floor instances (Antorus, Tazavesh)
  const antorus = midnight.catalog.zoneById.get('antorus');
  assert.equal(antorus.instanceFloors.length, 12);
  assert.equal(activeInstanceChart({ ...midnight, region: 'argus', zone: 'antorus' })?.id, 'antorus');

  const tazavesh = midnight.catalog.zoneById.get('tazavesh-the-veiled-market');
  assert.equal(tazavesh.instanceFloors.length, 7);
  assert.equal(activeInstanceChart({ ...midnight, region: 'karesh', zone: 'tazavesh-the-veiled-market' })?.id, 'tazavesh-the-veiled-market');
});

test('instance map controls recognize the Firelands overview and raid floors', () => {
  const state = { ...retailState('midnight'), region: 'firelands' };
  const options = { includeOverview: true };
  assert.equal(activeInstanceChart(state), null);
  assert.equal(activeInstanceChart(state, options)?.id, 'firelands');
  assert.equal(activeInstanceChart({ ...state, zone: 'sulfuron-keep' }, options)?.instanceParentId, 'firelands');
  assert.equal(activeInstanceChart({ ...state, zone: 'molten-front' }, options), null);
  assert.equal(activeInstanceChart({ ...state, region: 'icecrown-citadel' }, options)?.id, 'icecrown-citadel');
});

test('Finder indexes Dungeons & Raids category, hubs, and boss names accurately', () => {
  assert.ok(finderCategories.some(([id, name]) => id === 'instances' && name === 'Dungeons & Raids'));
  const index = createFinderIndex();

  const findInst = (query, era = 'midnight') => findAtlasEntries(index, query, 'instances', era);

  assert.equal(findInst('Lich King')[0]?.name, 'Icecrown Citadel');
  assert.ok(findInst('Ragnaros').slice(0, 2).some(e => e.path.endsWith('/molten-core')));
  assert.ok(findInst('Ragnaros').slice(0, 2).some(e => e.path.endsWith('/firelands')));
  assert.equal(findInst('Illidan')[0]?.name, 'Black Temple');
  assert.equal(findInst('Karazhan')[0]?.name, 'Karazhan');
  assert.equal(findInst('Deadmines')[0]?.name, 'Deadmines');
  assert.equal(findInst('Argus the Unmaker')[0]?.name, 'Antorus, the Burning Throne');
  assert.ok(findInst('Blackrock Mountain').some(e => e.action === 'instance-hub' && e.id === 'hub-blackrock-mountain'));
});

test('index.html and instances.css wire up the filter, floor switcher, and hub popover UI', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/instances.css', import.meta.url), 'utf8');
  assert.match(html, /href="\/src\/instances\.css"/);
  assert.match(html, /id="instances-filter"/);
  assert.match(html, /id="instance-floor-bar"/);
  assert.match(html, /id="instance-hub-popover"/);
  assert.match(css, /\.instance-pin--dungeon/);
  assert.match(css, /\.instance-pin--raid/);
  assert.match(css, /\.instance-pin--hub/);
  assert.match(css, /\.boss-pin/);
});

test("all Raid Lore Audio Tour interior chapters map to valid split raid floors, bossCues, and portraits", async () => {
  const { raidAudioTours } = await import("../src/audio-tours-raid-data.js");
  const { instanceById } = await import("../src/instances-data.js");
  const { raidBossArtByTour } = await import("../src/audio-tours-boss-cues.js");
  const { captionSegments } = await import("../src/audio-tours.js");
  const norm = s => (s || "").toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  let interiorStops = 0;
  let totalBossCues = 0;
  for (const tour of raidAudioTours) {
    const inst = instanceById.get(tour.raidId);
    assert.ok(inst, `Missing raid instance ${tour.raidId} for ${tour.id}`);
    const artEntries = raidBossArtByTour[tour.id] || [];
    for (const stop of tour.stops) {
      if (!stop.floor) continue;
      interiorStops++;
      assert.ok(stop.floor >= 1 && stop.floor <= inst.floors.length,
        `Floor ${stop.floor} out of range (1..${inst.floors.length}) for ${tour.id}/${stop.id}`);
      assert.ok(Array.isArray(stop.bossCues) && stop.bossCues.length > 0,
        `Missing sentence-synced bossCues for ${tour.id}/${stop.id}`);
      const segs = captionSegments(stop.narration, `${tour.id}/${stop.id}`);
      for (const cue of stop.bossCues) {
        totalBossCues++;
        assert.ok(Number.isInteger(cue.sentence) && cue.sentence >= 0 && cue.sentence < segs.length,
          `Invalid bossCue sentence ${cue.sentence} in ${tour.id}/${stop.id}`);
        if (cue.match) {
          assert.ok(segs[cue.sentence].text.toLowerCase().includes(cue.match.toLowerCase()),
            `bossCue match "${cue.match}" missing in sentence ${cue.sentence} of ${tour.id}/${stop.id}`);
        }
        assert.ok(Number.isInteger(cue.floor) && cue.floor >= 1 && cue.floor <= inst.floors.length,
          `Invalid bossCue floor ${cue.floor} in ${tour.id}/${stop.id}`);
        if (cue.boss) {
          const matchedBoss = inst.bosses.find(b => norm(b.name) === norm(cue.boss));
          assert.ok(matchedBoss, `Boss "${cue.boss}" missing in instances-data.js for ${tour.id}/${stop.id}`);
          const expectedFloor = tour.id === "raid-firelands" ? 1 : matchedBoss.floor;
          assert.equal(cue.floor, expectedFloor,
            `Boss "${cue.boss}" floor mismatch in ${tour.id}/${stop.id}: got ${cue.floor}, expected ${expectedFloor}`);
          assert.ok(artEntries.some(a => norm(a.name) === norm(cue.boss)),
            `Boss portrait missing in raidBossArtByTour for ${tour.id} / ${cue.boss}`);
        }
      }
      assert.equal(stop.floor, stop.bossCues[0].floor,
        `Initial stop.floor must match first bossCue floor for ${tour.id}/${stop.id}`);
    }
  }
  assert.equal(interiorStops, 278);
  assert.ok(totalBossCues >= 500, `Expected >=500 verified bossCues, got ${totalBossCues}`);
});

test('raid and dungeon journal encounters retain their verified 2D boss renders', () => {
  let verifiedPortraits = 0;
  let multiCreatureCount = 0;

  for (const inst of instanceCatalog) {
    for (const boss of inst.bosses || []) {
      const models = bossModelsFor(boss);
      if (!models.length) {
        assert.match(String(boss.id), /^classic-/, `Missing boss render for ${inst.id} / ${boss.id} (${boss.name})`);
        continue;
      }
      verifiedPortraits++;
      if (models.length > 1) multiCreatureCount++;
      const primary = bossPrimaryRender(boss);
      assert.ok(primary && primary.url, `Missing primary render URL for ${inst.id} / ${boss.name}`);
      for (const m of models) {
        if (m.isLocal) {
          assert.ok(m.url.startsWith('/src/'), `Unexpected local art path: ${m.url}`);
          const onDisk = new URL(`..${m.url}`, import.meta.url);
          assert.ok(existsSync(onDisk), `Missing local boss portrait on disk: ${m.url}`);
        } else {
          assert.match(m.url, /^https:\/\/render\.worldofwarcraft\.com\/us\/npcs\/zoom\/creature-display-\d+\.jpg$/);
          assert.ok(Number.isInteger(m.displayId) && m.displayId > 0);
        }
      }
    }
  }

  assert.ok(verifiedPortraits >= 1100, `Only ${verifiedPortraits} verified portraits remain`);
  assert.ok(multiCreatureCount >= 300, `Expected >=300 multi-creature encounters, got ${multiCreatureCount}`);
});

test('raid and dungeon lore modal renders AAA Boss Encounter Spotlight, floor filters, renders, and lightbox wiring', () => {
  const iccLore = locationLore(socialDestination('#retail/icecrown-citadel'), 'en');
  assert.equal(iccLore.instanceMeta?.kind, 'raid');
  assert.ok(iccLore.instanceMeta?.floorsWithBosses?.length >= 4);
  assert.ok(iccLore.bosses.length >= 12);
  assert.ok(iccLore.bosses.every(b => b.models?.length >= 1 && b.wowheadUrl));

  const html = renderLocationLore(iccLore, 'en');
  assert.match(html, /class="instance-meta-strip"/);
  assert.match(html, /class="lore-boss-floor-filters"/);
  assert.match(html, /class="lore-boss-spotlight"/);
  assert.match(html, /class="boss-stage-image"/);
  assert.match(html, /https:\/\/render\.worldofwarcraft\.com\/us\/npcs\/zoom\/creature-display-\d+\.jpg/);
  assert.match(html, /data-boss-action="locate"/);
  assert.doesNotMatch(html, /class="boss-stage-wowhead"/);
  assert.match(html, /class="lore-boss-card-btn"/);

  // French locale translates boss encounter UI chrome
  const frHtml = renderLocationLore(locationLore(socialDestination('#retail/blackrock-depths'), 'fr'), 'fr');
  assert.match(frHtml, /Focus sur le boss/);
  assert.match(frHtml, /Voir sur la carte/);
  assert.match(frHtml, /Tous les étages/);

  // index.html wires native light-dismiss dialog & boss render lightbox
  const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /id="location-lore" class="location-lore-dialog" closedby="any"/);
  assert.match(indexHtml, /id="boss-render-lightbox" class="boss-render-lightbox" closedby="any"/);
});

test('split and companion instance charts resolve full lore boss rosters, 3D models, floor spotlight, and map pins', async () => {
  const { boss3DManifest } = await import('../src/boss-3d-manifest.js');
  const { videosForPlace } = await import('../src/lore-videos.js');
  const { deepLoreById } = await import('../src/lore/index.js');
  const { socialEntries } = await import('../src/social-catalog.js');

  const cases = [
    { route: '#retail/era/cataclysm/firelands/firelands-raid', expectedKind: 'raid', loreBosses: 7, mapBosses: 5, initialBossId: 192, expectVideos: true },
    { route: '#retail/era/cataclysm/firelands/anvil-of-conflagration', expectedKind: 'raid', loreBosses: 7, mapBosses: 0, initialBossId: 192, expectVideos: true },
    { route: '#retail/era/cataclysm/firelands/sulfuron-keep', expectedKind: 'raid', loreBosses: 7, mapBosses: 2, initialBossId: 197, expectVideos: true },
    { route: '#retail/era/cataclysm/throne-of-neptulon', expectedKind: 'dungeon', loreBosses: 4, mapBosses: 2, initialBossId: 101, expectVideos: true },
    { route: '#retail/era/legion/elunaria', expectedKind: 'raid', loreBosses: 11, mapBosses: 0, initialBossId: 2025, expectVideos: false },
    { route: '#retail/era/legion/elarian-sanctuary', expectedKind: 'raid', loreBosses: 11, mapBosses: 1, initialBossId: 2025, expectVideos: false },
    { route: '#retail/era/legion/seat-of-the-pantheon', expectedKind: 'raid', loreBosses: 11, mapBosses: 1, initialBossId: 2031, expectVideos: true },
    { route: '#retail/era/battle-for-azeroth/the-maelstrom/the-motherlode', expectedKind: 'dungeon', loreBosses: 4, mapBosses: 4, initialBossId: 2109, expectVideos: false },
  ];

  for (const item of cases) {
    const dest = socialDestination(item.route);
    const lore = locationLore(dest, 'en');
    assert.equal(lore.instanceMeta?.kind, item.expectedKind, item.route);
    assert.equal(lore.bosses.length, item.loreBosses, item.route);
    assert.equal(lore.instanceMeta?.initialBossId, item.initialBossId, item.route);
    assert.ok(lore.bosses.every(b => b.models?.length >= 1 && boss3DManifest[String(b.id)]), `3D/2D model gap in ${item.route}`);

    const html = renderLocationLore(lore, 'en');
    assert.match(html, /class="instance-meta-strip"/, item.route);
    assert.match(html, /class="lore-boss-roster"/, item.route);
    assert.match(html, new RegExp(`data-spotlight-boss-id="${item.initialBossId}"`), item.route);

    const place = dest.placeKind === 'region'
      ? editions.retail.regionById.get(dest.placeId)
      : editions.retail.zoneById.get(dest.placeId);
    assert.equal(place?.instanceBosses?.length ?? 0, item.mapBosses, `map pins mismatch for ${item.route}`);
    assert.equal(place?.instanceBossKind, item.expectedKind, `map pin kind mismatch for ${item.route}`);

    if (item.expectVideos) {
      assert.ok(videosForPlace(dest.placeId, 3, { edition: dest.edition, expansion: dest.expansion }).length > 0, `Missing videos for ${item.route}`);
    }
  }

  // Zero bosses across all 213 instances fall back to generic placeholder encounter text
  for (const inst of instanceCatalog) {
    const dest = socialDestination(`#retail/${inst.id}`);
    const lore = locationLore(dest, 'en');
    for (const boss of lore.bosses) {
      assert.ok(!boss.summary.includes('confronts challengers within'), `Generic boss summary fallback for ${inst.id}/${boss.id} (${boss.name})`);
    }
  }

  // Every unique placeId in socialEntries has a deep lore dossier
  const uniqueIds = new Set(socialEntries().map(e => e.placeId).filter(Boolean));
  for (const id of uniqueIds) {
    assert.ok(deepLoreById[id]?.sections?.length > 0, `Missing deepLoreById entry for ${id}`);
  }
});

test('all 66 raids place every boss icon on its verified map floor with accurate Classic/TBC coordinates', () => {
  const midnight = retailState('midnight');
  const classic = classicState();

  for (const raid of raidInstances) {
    const floorNums = new Set(raid.floors.map(f => f.floor));
    assert.equal(floorNums.size, raid.floors.length, `Duplicate floor numbers in ${raid.id}`);
    const imageUrls = new Set(raid.floors.map(f => f.image));
    assert.equal(imageUrls.size, raid.floors.length, `Duplicate floor images in ${raid.id}`);

    for (const boss of raid.bosses) {
      assert.ok(floorNums.has(boss.floor), `Invalid floor ${boss.floor} for ${raid.id}/${boss.name}`);
      assert.ok(Array.isArray(boss.pos) && boss.pos.length === 2, `Missing pos for ${raid.id}/${boss.name}`);
      assert.ok(boss.pos[0] >= 0.05 && boss.pos[0] <= 0.95, `X out of bounds for ${raid.id}/${boss.name}: ${boss.pos[0]}`);
      assert.ok(boss.pos[1] >= 0.05 && boss.pos[1] <= 0.95, `Y out of bounds for ${raid.id}/${boss.name}: ${boss.pos[1]}`);
    }
  }

  // Zero-indexed multi-floor raids map floor 1 -> -0.jpg (except Black Temple where 3959-1 is Karabor Sewers & 3959-0 is Courtyard)
  const bt = instanceById.get('black-temple');
  assert.equal(bt.floors.length, 8);
  assert.match(bt.floors[0].image, /\/3959-1\.jpg$/);
  assert.match(bt.floors[1].image, /\/3959-0\.jpg$/);
  assert.match(bt.floors[7].image, /\/3959-7\.jpg$/);
  assert.equal(bt.bosses.find(b => b.id === 1590)?.floor, 8, 'Illidan belongs on Temple Summit (floor 8)');

  const expectedFinalBossFloors = [
    ['blackrock-depths-raid', 2, 2670, 2, '15913-1.jpg'],
    ['sunwell-plateau', 2, 1596, 2, '4075-1.jpg'],
    ['dragon-soul', 7, 333, 7, '5892-6.jpg'],
    ['highmaul', 6, 1197, 6, '6996-5.jpg'],
    ['hellfire-citadel', 10, 1438, 10, '7545-9.jpg'],
    ['trial-of-valor', 3, 1829, 3, '8440-2.jpg'],
    ['uldir', 8, 2147, 8, '9389-7.jpg'],
    ['crucible-of-storms', 2, 2332, 2, '10057-1.jpg'],
    ['the-eternal-palace', 8, 2361, 8, '10425-7.jpg'],
    ['nyalotha-the-waking-city', 11, 2375, 11, '10522-10.jpg'],
    ['sepulcher-of-the-first-ones', 7, 2464, 7, '13742-6.jpg'],
    ['vault-of-the-incarnates', 8, 2499, 8, '14030-7.jpg'],
    ['aberrus-the-shadowed-crucible', 5, 2520, 5, '14663-4.jpg'],
    ['amirdrassil-the-dreams-hope', 9, 2519, 9, '14643-8.jpg'],
    ['liberation-of-undermine', 6, 2646, 6, '15522-5.jpg'],
    ['the-dreamrift', 2, 2795, 2, '16531-1.jpg'],
    ['the-voidspire', 2, 2738, 2, '16340-1.jpg'],
    ['march-on-queldanas', 2, 2740, 2, '16342-1.jpg'],
    ['the-venomous-abyss', 5, 2895, 5, '16915-4.jpg'],
    ['the-unbinding-of-kithix', 2, 2896, 2, '17059-1.jpg'],
  ];
  for (const [raidId, floorCount, bossId, bossFloor, fileSuffix] of expectedFinalBossFloors) {
    const raid = instanceById.get(raidId);
    assert.equal(raid.floors.length, floorCount, `${raidId} floor count`);
    assert.equal(raid.bosses.find(b => b.id === bossId)?.floor, bossFloor, `${raidId} boss ${bossId} floor`);
    assert.ok(raid.floors[bossFloor - 1].image.endsWith(`/${fileSuffix}`), `${raidId} floor ${bossFloor} image`);
  }

  // Naxxramas Classic preserves overview on floor 1 and aligns all 15 bosses onto their exact quarter maps (floors 2..7)
  const naxxClassic = instanceById.get('naxxramas-classic');
  assert.equal(naxxClassic.floors.length, 7);
  assert.equal(bossesForFloor(editions.classic.regionById.get('naxxramas-classic'), 1).length, 0);
  assert.equal(naxxClassic.bosses.find(b => b.id === 1610)?.floor, 2, 'Patchwerk -> Construct Quarter (floor 2)');
  assert.equal(naxxClassic.bosses.find(b => b.id === 1601)?.floor, 3, "Anub'Rekhan -> Arachnid Quarter (floor 3)");
  assert.equal(naxxClassic.bosses.find(b => b.id === 1607)?.floor, 4, 'Razuvious -> Military Quarter (floor 4)');
  assert.equal(naxxClassic.bosses.find(b => b.id === 1604)?.floor, 5, 'Noth -> Plague Quarter (floor 5)');
  assert.equal(naxxClassic.bosses.find(b => b.id === 1615)?.floor, 7, "Kel'Thuzad -> Upper Necropolis (floor 7)");

  // Zul'Gurub Classic & Zul'Aman TBC bosses stay within their pillarboxed playable minimap regions
  for (const b of instanceById.get('zulgurub-classic').bosses) {
    assert.ok(b.pos[0] >= 0.30 && b.pos[0] <= 0.70, `zulgurub-classic ${b.name} X=${b.pos[0]}`);
  }
  for (const b of instanceById.get('zulaman-tbc').bosses) {
    assert.ok(b.pos[0] >= 0.35 && b.pos[0] <= 0.65 && b.pos[1] >= 0.25 && b.pos[1] <= 0.60, `zulaman-tbc ${b.name}`);
  }

  // Classic/Forever/pre-Cataclysm eras resolve classicPos when displaying classicImage on floor 1
  const mcClassic = classic.catalog.regionById.get('molten-core');
  const mcRetail = midnight.catalog.regionById.get('molten-core');
  const ragClassic = bossesForFloor(mcClassic, 1).find(b => b.id === 1528);
  const ragRetail = bossesForFloor(mcRetail, 1).find(b => b.id === 1528);
  assert.deepEqual(ragClassic.pos, [0.538, 0.525]);
  assert.deepEqual(ragRetail.pos, [0.5623, 0.534]);
});
