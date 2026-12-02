import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogForExpansion, editions } from '../src/editions.js';
import { expansionById } from '../src/expansion-timeline.js';
import { retailPlacementDefaults, withRetailPlacement } from '../src/retail-layout-editor.js';
import { socialDestination, socialPath } from '../src/social-catalog.js';
import {
  preMidnightEasternKingdomsImage,
  tbcEasternKingdomsImage,
  tbcKalimdorImage,
} from '../src/era-maps.js';
import { retailEasternKingdomsImage } from '../src/midnight-surface.js';
import { continentTitleRepair } from '../src/map-lettering.js';

const era = id => expansionById.get(id);
const catalog = id => catalogForExpansion(editions.retail, era(id));

test('TBC and Wrath use pre-Cataclysm Kalimdor & Eastern Kingdoms with TBC Quel’Thalas and Draenei zones', () => {
  for (const id of ['burning-crusade', 'wrath']) {
    const cat = catalog(id);
    const kalimdor = cat.regionById.get('kalimdor');
    const ek = cat.regionById.get('eastern-kingdoms');
    assert.equal(kalimdor.image, tbcKalimdorImage, id);
    assert.equal(ek.image, tbcEasternKingdomsImage, id);
    assert.equal(kalimdor.maskProfile, 'tbc', id);
    assert.equal(ek.maskProfile, 'tbc', id);
    assert.equal(ek.midnightNorth, false, id);
    assert.ok(continentTitleRepair('retail', 'kalimdor', kalimdor.titleRepairProfile).includes('tbc-kalimdor-title-repair'));
    assert.ok(continentTitleRepair('retail', 'eastern-kingdoms', ek.titleRepairProfile).includes('tbc-kingdoms-title-repair'));

    // Pre-Cataclysm zones present
    for (const zoneId of ['the-barrens', 'alterac-mountains', 'stranglethorn-vale', 'azuremyst-isle', 'bloodmyst-isle', 'the-exodar']) {
      assert.ok(cat.zoneById.has(zoneId), `${id} should include ${zoneId}`);
    }
    // TBC Quel'Thalas zones present on Eastern Kingdoms with TBC artwork
    for (const zoneId of ['eversong-woods', 'ghostlands', 'silvermoon-city', 'isle-of-queldanas']) {
      const zone = cat.zoneById.get(zoneId);
      assert.ok(zone, `${id} should include ${zoneId}`);
      assert.equal(zone.region, 'eastern-kingdoms', `${id} ${zoneId} belongs on EK`);
      assert.match(zone.image, /\/wow\/tbc\/maps\//, `${id} ${zoneId} uses TBC art`);
    }
    // Post-Cataclysm & Midnight zones absent
    for (const forbidden of [
      'northern-barrens', 'southern-barrens', 'mount-hyjal', 'uldum', 'ahnqiraj-the-fallen-kingdom',
      'twilight-highlands', 'ruins-of-gilneas', 'gilneas-city', 'tol-barad', 'tol-barad-peninsula',
      'northern-stranglethorn', 'the-cape-of-stranglethorn', 'founders-point', 'zulaman', 'the-coiled-isle',
      'silithus-before-the-wound',
    ]) {
      assert.equal(cat.zoneById.has(forbidden), false, `${id} must not include ${forbidden}`);
    }
    // Every zone image is valid and non-Wound for Silithus
    assert.match(cat.zoneById.get('silithus').image, /\/wow\/tbc\/maps\/.*\/1377\.jpg$/);
  }

  // Wrath-specific landmark updates: Stormwind Harbor & Acherus in Eastern Plaguelands
  assert.match(catalog('burning-crusade').zoneById.get('stormwind-city').image, /\/wow\/tbc\/maps\/.*\/1519\.jpg$/);
  assert.match(catalog('wrath').zoneById.get('stormwind-city').image, /\/wow\/wrath\/maps\/.*\/1519\.jpg$/);
  assert.match(catalog('burning-crusade').zoneById.get('eastern-plaguelands').image, /\/wow\/tbc\/maps\/.*\/139\.jpg$/);
  assert.match(catalog('wrath').zoneById.get('eastern-plaguelands').image, /\/wow\/wrath\/maps\/.*\/139\.jpg$/);
});

test('Cataclysm through The War Within use pre-Midnight Eastern Kingdoms with TBC Quel’Thalas and exclude Midnight additions', () => {
  const preMidnightEras = [
    'cataclysm', 'mists', 'warlords', 'legion', 'battle-for-azeroth',
    'shadowlands', 'dragonflight', 'the-war-within',
  ];
  for (const id of preMidnightEras) {
    const cat = catalog(id);
    const ek = cat.regionById.get('eastern-kingdoms');
    assert.equal(ek.image, preMidnightEasternKingdomsImage, id);
    assert.equal(ek.midnightNorth, false, id);
    assert.equal(cat.zoneById.has('founders-point'), false, `${id} must not include Founder's Point`);
    assert.equal(cat.zoneById.has('zulaman'), false, `${id} must not include Midnight Zul'Aman`);
    assert.equal(cat.zoneById.has('the-coiled-isle'), false, `${id} must not include The Coiled Isle`);
    for (const zoneId of ['eversong-woods', 'ghostlands', 'silvermoon-city', 'isle-of-queldanas']) {
      const zone = cat.zoneById.get(zoneId);
      assert.ok(zone, `${id} should include TBC ${zoneId}`);
      assert.equal(zone.region, 'eastern-kingdoms');
      assert.match(zone.image, /\/wow\/tbc\/maps\//);
    }
  }

  // Midnight switches Eastern Kingdoms to the Midnight plate, adds Founder's Point, and moves Quel'Thalas to its revamped region
  const midnight = catalog('midnight');
  assert.equal(midnight.regionById.get('eastern-kingdoms').image, retailEasternKingdomsImage);
  assert.equal(midnight.regionById.get('eastern-kingdoms').midnightNorth, true);
  assert.ok(midnight.zoneById.has('founders-point'));
  assert.equal(midnight.zoneById.has('ghostlands'), false);
  for (const zoneId of ['eversong-woods', 'silvermoon-city', 'isle-of-queldanas', 'zulaman', 'the-coiled-isle']) {
    const zone = midnight.zoneById.get(zoneId);
    assert.equal(zone.region, 'quelthalas', `Midnight ${zoneId} belongs on quelthalas`);
    assert.doesNotMatch(zone.image, /\/wow\/tbc\/maps\//);
  }
});

test('Post-Cataclysm phased zones match their exact expansion timeline', () => {
  // Silithus: pre-Wound in Cata-WoD, The Wound from Legion onward
  for (const id of ['cataclysm', 'mists', 'warlords']) {
    assert.match(catalog(id).zoneById.get('silithus').image, /\/1377\.jpg$/);
    assert.equal(catalog(id).zoneById.has('silithus-before-the-wound'), false);
  }
  for (const id of ['legion', 'battle-for-azeroth', 'midnight']) {
    assert.match(catalog(id).zoneById.get('silithus').image, /retail-silithus-wound\.webp$/);
    assert.ok(catalog(id).zoneById.has('silithus-before-the-wound'));
  }

  // Stormwind City: Cata crater -> Legion Lion's Rest -> BfA+ Embassy
  assert.match(catalog('cataclysm').zoneById.get('stormwind-city').image, /\/wow\/cata\/maps\/.*\/1519\.jpg$/);
  assert.match(catalog('warlords').zoneById.get('stormwind-city').image, /\/wow\/cata\/maps\/.*\/1519\.jpg$/);
  assert.match(catalog('legion').zoneById.get('stormwind-city').image, /stormwind-legion\.webp$/);
  assert.match(catalog('battle-for-azeroth').zoneById.get('stormwind-city').image, /\/wow\/maps\/.*\/1519\.jpg$/);

  // Orgrimmar: Cata-Legion pre-Embassy -> BfA+ Embassy
  assert.match(catalog('cataclysm').zoneById.get('orgrimmar').image, /\/wow\/cata\/maps\/.*\/1637\.jpg$/);
  assert.match(catalog('legion').zoneById.get('orgrimmar').image, /\/wow\/cata\/maps\/.*\/1637\.jpg$/);
  assert.match(catalog('battle-for-azeroth').zoneById.get('orgrimmar').image, /\/wow\/maps\/.*\/1637\.jpg$/);

  // Dustwallow Marsh: Cataclysm intact Theramore -> Mists+ crater
  assert.match(catalog('cataclysm').zoneById.get('dustwallow-marsh').image, /\/15\.jpg$/);
  assert.match(catalog('mists').zoneById.get('dustwallow-marsh').image, /dustwallow-theramore-crater\.webp$/);
  assert.match(catalog('midnight').zoneById.get('dustwallow-marsh').image, /dustwallow-theramore-crater\.webp$/);

  // Vale of Eternal Blossoms: Mists pristine -> WoD/Legion Sha-scarred -> BfA+ restored
  assert.match(catalog('mists').zoneById.get('vale-of-eternal-blossoms').image, /vale-pristine\.webp$/);
  assert.match(catalog('warlords').zoneById.get('vale-of-eternal-blossoms').image, /\/5840\.jpg$/);
  assert.match(catalog('legion').zoneById.get('vale-of-eternal-blossoms').image, /\/5840\.jpg$/);
  assert.match(catalog('battle-for-azeroth').zoneById.get('vale-of-eternal-blossoms').image, /vale-restored\.webp$/);
  assert.match(catalog('midnight').zoneById.get('vale-of-eternal-blossoms').image, /vale-restored\.webp$/);

  // Blasted Lands: Cata/Mists -> WoD+ Iron Horde
  assert.match(catalog('cataclysm').zoneById.get('blasted-lands').image, /\/4\.jpg$/);
  assert.match(catalog('mists').zoneById.get('blasted-lands').image, /\/4\.jpg$/);
  assert.match(catalog('warlords').zoneById.get('blasted-lands').image, /blasted-lands-iron-horde\.webp$/);

  // BfA Warfront / Blighted zones: Arathi Highlands, Darkshore, Tirisfal Glades
  for (const [id, cataNum, bfaFile] of [
    ['arathi-highlands', '45', 'arathi-warfront.webp'],
    ['darkshore', '148', 'darkshore-warfront.webp'],
    ['tirisfal-glades', '85', 'tirisfal-blighted.webp'],
  ]) {
    assert.match(catalog('legion').zoneById.get(id).image, new RegExp(`/${cataNum}\\.jpg$`));
    assert.ok(catalog('battle-for-azeroth').zoneById.get(id).image.endsWith(bfaFile), id);
    assert.ok(catalog('midnight').zoneById.get(id).image.endsWith(bfaFile), id);
  }
});

test('Placed Retail layouts preserve era-specific continent art without falling back to Midnight originalRegion', () => {
  const lore = withRetailPlacement(editions.retail, retailPlacementDefaults('lore'), 'lore');
  const tbc = catalogForExpansion(lore, era('burning-crusade'));
  const cata = catalogForExpansion(lore, era('cataclysm'));
  assert.equal(tbc.regionById.get('kalimdor').originalRegion, undefined);
  assert.equal(tbc.regionById.get('eastern-kingdoms').originalRegion, undefined);
  assert.equal(tbc.regionById.get('eastern-kingdoms').image, tbcEasternKingdomsImage);
  assert.equal(cata.regionById.get('eastern-kingdoms').originalRegion, undefined);
  assert.equal(cata.regionById.get('eastern-kingdoms').image, preMidnightEasternKingdomsImage);
});

test('Social catalog gives distinct canonical routes to TBC vs Midnight Quel’Thalas and preserves TBC Ghostlands', () => {
  const tbcEversong = socialDestination('#retail/era/burning-crusade/eastern-kingdoms/eversong-woods');
  const twwEversong = socialDestination('#retail/era/the-war-within/eastern-kingdoms/eversong-woods');
  const midnightEversong = socialDestination('#retail/quelthalas/eversong-woods');
  assert.equal(socialPath(tbcEversong), '/burning-crusade/eastern-kingdoms/eversong-woods/');
  assert.equal(socialPath(twwEversong), '/burning-crusade/eastern-kingdoms/eversong-woods/');
  assert.equal(socialPath(midnightEversong), '/midnight/quelthalas/eversong-woods/');
  assert.notEqual(tbcEversong.cardKey, midnightEversong.cardKey);

  const ghostlands = socialDestination('#retail/era/burning-crusade/eastern-kingdoms/ghostlands');
  assert.equal(socialPath(ghostlands), '/burning-crusade/eastern-kingdoms/ghostlands/');
  assert.equal(ghostlands.expansionLogo, 'src/era-logo-burning-crusade.webp');
});

test('AdventureMap continent plates cover all 10 continents while leaving pre-Cataclysm maps untouched', () => {
  const expected = {
    kalimdor: 'adventure-kalimdor.webp',
    'eastern-kingdoms': 'adventure-eastern-kingdoms-midnight.webp',
    northrend: 'adventure-northrend.webp',
    pandaria: 'adventure-pandaria.webp',
    'broken-isles': 'adventure-broken-isles.webp',
    'kul-tiras': 'adventure-kul-tiras.webp',
    zandalar: 'adventure-zandalar.webp',
    outland: 'adventure-outland.webp',
    draenor: 'adventure-draenor.webp',
    argus: 'adventure-argus.webp',
  };
  const midnight = catalog('midnight');
  for (const [id, file] of Object.entries(expected)) {
    const region = midnight.regionById.get(id);
    assert.ok(region.image.endsWith(file), `${id} should use ${file}`);
    assert.match(region.art, /^https:\/\//, `${id} keeps published art URL`);
  }
  assert.equal(continentTitleRepair('retail', 'kalimdor'), undefined);
  assert.equal(continentTitleRepair('retail', 'eastern-kingdoms'), undefined);
  assert.ok(catalog('cataclysm').regionById.get('eastern-kingdoms').image.endsWith('adventure-eastern-kingdoms.webp'));
  assert.ok(catalog('the-war-within').regionById.get('eastern-kingdoms').image.endsWith('adventure-eastern-kingdoms.webp'));
});

test('Nazjatar unlocks in Battle for Azeroth and sits east of the Maelstrom and west of Kul Tiras and the Broken Isles', () => {
  assert.equal(era('legion').regions.includes('nazjatar'), false);
  assert.ok(era('battle-for-azeroth').regions.includes('nazjatar'));
  const nazjatar = editions.retail.regionById.get('nazjatar');
  assert.ok(nazjatar, 'nazjatar should be registered on retail');
  assert.ok(nazjatar.image.endsWith('adventure-nazjatar.webp'));
  assert.equal(nazjatar.art, 'https://www.wowhead.com/zone=10052/nazjatar');
  assert.ok(nazjatar.shore.length > 50);

  for (const layout of ['lore', 'cartographic']) {
    const placed = withRetailPlacement(editions.retail, retailPlacementDefaults(layout), layout);
    const region = placed.regionById.get('nazjatar');
    const anchor = layout === 'cartographic' ? region.cartographicAnchor : region.anchor;
    const maelstrom = placed.regionById.get('the-maelstrom').anchor;
    const brokenIsles = placed.regionById.get('broken-isles').anchor;
    const kulTiras = placed.regionById.get('kul-tiras').anchor;
    assert.ok(anchor[0] > maelstrom[0], `${layout}: Nazjatar east of Maelstrom`);
    assert.ok(anchor[0] < brokenIsles[0], `${layout}: Nazjatar west of Broken Isles`);
    assert.ok(anchor[0] < kulTiras[0], `${layout}: Nazjatar west of Kul Tiras`);
  }
});
