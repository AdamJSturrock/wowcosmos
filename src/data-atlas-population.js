const residentialScenarios = {
  dense: { label: 'Dense urban', low: 3000, high: 8000 },
  mixed: { label: 'Mixed urban', low: 1200, high: 4000 },
  town: { label: 'Town', low: 450, high: 1800 },
  village: { label: 'Village', low: 150, high: 650 },
};

const settlements = [
  {
    city: 'Stormwind City', region: 'Eastern Kingdoms', era: 'Classic', scenario: 'dense', quarters: [8, 14],
    basis: 'Royal seat with several urban districts, civic institutions, and a substantial commercial core.',
    href: '/classic/eastern-kingdoms/elwynn-forest/stormwind-city/',
  },
  {
    city: 'Boralus', region: 'Kul Tiras', era: 'Battle for Azeroth', scenario: 'dense', quarters: [7, 12],
    basis: 'Maritime capital with a major port, markets, canals, and nearby residential streets within the city.',
    href: '/battle-for-azeroth/kul-tiras/tiragarde-sound/boralus/',
  },
  {
    city: 'Dazar’alor', region: 'Zandalar', era: 'Battle for Azeroth, before the siege', scenario: 'dense', quarters: [7, 12],
    basis: 'Old imperial capital with palace terraces and a large port. Includes city port neighborhoods and excludes rural Zuldazar.',
    href: '/battle-for-azeroth/zandalar/zuldazar/dazaralor/',
  },
  {
    city: 'Suramar City', region: 'Broken Isles', era: 'Legion', scenario: 'dense', quarters: [6, 12],
    basis: 'Walled Nightborne metropolis with deep urban districts around its palace. Excludes settlements outside the city.',
    href: '/legion/broken-isles/suramar/',
  },
  {
    city: 'Silvermoon City', region: 'Eastern Kingdoms', era: 'Midnight', scenario: 'dense', quarters: [6, 11],
    basis: 'Rebuilt blood elf capital with a bazaar and distinct civic districts. Excludes outlying Quel’Thalas and the Sunwell.',
    href: '/midnight/quelthalas/eversong-woods/silvermoon-city/',
  },
  {
    city: 'Undermine', region: 'Khaz Algar', era: 'The War Within', scenario: 'dense', quarters: [5, 9],
    basis: 'Goblin trade capital with multiple cartel districts. Scenario allows for considerable industrial space.',
    href: '/the-war-within/khaz-algar/undermine/',
  },
  {
    city: 'Orgrimmar', region: 'Kalimdor', era: 'Classic', scenario: 'mixed', quarters: [6, 12],
    basis: 'Horde capital spread through a chain of fortified valleys. The Classic scenario predates the Cataclysm rebuild.',
    href: '/classic/kalimdor/durotar/orgrimmar/',
  },
  {
    city: 'Ironforge', region: 'Eastern Kingdoms', era: 'Classic', scenario: 'mixed', quarters: [5, 10],
    basis: 'Mountain capital with inhabited halls and separate craft districts. Excludes the rest of Dun Morogh.',
    href: '/classic/eastern-kingdoms/dun-morogh/ironforge/',
  },
  {
    city: 'Valdrakken', region: 'Dragon Isles', era: 'Dragonflight', scenario: 'mixed', quarters: [5, 9],
    basis: 'Dragonflight capital combining commerce and civic seats with large ceremonial spaces. Allows for households of several peoples.',
    href: '/dragonflight/dragon-isles/thaldraszus/valdrakken/',
  },
  {
    city: 'Dornogal', region: 'Khaz Algar', era: 'The War Within', scenario: 'mixed', quarters: [4, 9],
    basis: 'Earthen capital with distinct market, manufacturing, civic, and residential functions. Excludes the other Isle of Dorn settlements.',
    href: '/the-war-within/khaz-algar/isle-of-dorn/dornogal/',
  },
  {
    city: 'Undercity', region: 'Eastern Kingdoms', era: 'Classic', scenario: 'mixed', quarters: [4, 8],
    basis: 'Forsaken capital centered on subterranean quarters. Covers permanent residents of the underground city before the siege.',
    href: '/classic/eastern-kingdoms/tirisfal-glades/undercity/',
  },
  {
    city: 'Darnassus', region: 'Kalimdor', era: 'Classic', scenario: 'mixed', quarters: [4, 8],
    basis: 'Night elf capital with temple and trade districts. Covers the city before the burning and excludes nearby Teldrassil settlements.',
    href: '/classic/kalimdor/teldrassil/darnassus/',
  },
  {
    city: 'Shattrath City', region: 'Outland', era: 'The Burning Crusade', scenario: 'mixed', quarters: [4, 7],
    basis: 'Sanctuary with the Lower City and the two faction terraces. Includes settled refugees within the city.',
    href: '/burning-crusade/outland/terokkar-forest/shattrath-city/',
  },
  {
    city: 'Dalaran', region: 'Northrend', era: 'Wrath of the Lich King', scenario: 'mixed', quarters: [3, 6],
    basis: 'Compact airborne city with mage enclaves, civic services, and underground space. Excludes visiting campaign forces.',
    href: '/wrath-of-the-lich-king/northrend/crystalsong-forest/dalaran-northrend/',
  },
  {
    city: 'Thunder Bluff', region: 'Kalimdor', era: 'Classic', scenario: 'mixed', quarters: [3, 5],
    basis: 'Tauren capital on linked mesas with multiple civic rises. Excludes villages and traveling groups elsewhere in Mulgore.',
    href: '/classic/kalimdor/mulgore/thunder-bluff/',
  },
  {
    city: 'The Exodar', region: 'Kalimdor', era: 'The Burning Crusade', scenario: 'mixed', quarters: [2, 5],
    basis: 'Draenei capital inside a grounded ship. Counts residents of the ship itself, with room for large spaces dedicated to other uses.',
    href: '/burning-crusade/kalimdor/azuremyst-isle/the-exodar/',
  },
  {
    city: 'Mereldar', region: 'Khaz Algar', era: 'The War Within', scenario: 'town', quarters: [3, 6],
    basis: 'Fortified Arathi capital in Hallowfall. A smaller urban scenario reflects the expedition settlement rather than the whole Arathi realm.',
    href: '/the-war-within/khaz-algar/hallowfall/',
  },
  {
    city: 'Booty Bay', region: 'Eastern Kingdoms', era: 'Classic', scenario: 'town', quarters: [2, 4],
    basis: 'Merchant port concentrated along the harbor and surrounding slopes. Includes residents working the docks.',
    href: '/classic/eastern-kingdoms/stranglethorn-vale/',
  },
  {
    city: 'Gadgetzan', region: 'Kalimdor', era: 'Classic', scenario: 'town', quarters: [1, 3],
    basis: 'Walled desert trade town with a compact footprint and a steady flow of travelers.',
    href: '/classic/kalimdor/tanaris/',
  },
  {
    city: 'Ratchet', region: 'Kalimdor', era: 'Classic', scenario: 'town', quarters: [1, 3],
    basis: 'Small port at the eastern edge of the Barrens. Includes local households and excludes the crews of visiting ships.',
    href: '/classic/kalimdor/the-barrens/',
  },
  {
    city: 'Bel’ameth', region: 'Dragon Isles', era: 'Dragonflight, Seeds of Renewal', scenario: 'village', quarters: [2, 5],
    basis: 'Early night elf settlement below Amirdrassil, with distinct sanctuaries and arrivals still finding homes.',
    href: '/dragonflight/dragon-isles/amirdrassil/',
  },
  {
    city: 'Goldshire', region: 'Eastern Kingdoms', era: 'Classic', scenario: 'village', quarters: [1, 2],
    basis: 'Village around a roadside inn and workshops. Includes the settled core and excludes the rest of Elwynn Forest.',
    href: '/classic/eastern-kingdoms/elwynn-forest/',
  },
];

function roundingStep(residents) {
  if (residents < 1000) return 100;
  if (residents < 10000) return 1000;
  if (residents < 50000) return 5000;
  return 10000;
}

function estimateSettlement({ city, region, era, scenario, quarters, basis, href }) {
  const density = residentialScenarios[scenario];
  const [fewQuarters, manyQuarters] = quarters;
  const lowerScenario = fewQuarters * density.low;
  const upperScenario = manyQuarters * density.high;
  const lowerStep = roundingStep(lowerScenario);
  const upperStep = roundingStep(upperScenario);
  const low = Math.floor(lowerScenario / lowerStep) * lowerStep;
  const high = Math.ceil(upperScenario / upperStep) * upperStep;

  return {
    city, region, era, low, high, midpoint: (low + high) / 2, basis, href,
    inputs: `${density.label} · ${fewQuarters}–${manyQuarters} residential quarters`,
  };
}

const scenarioBands = Object.values(residentialScenarios).map(({ label, low, high }) =>
  `${label.toLowerCase()} ${low.toLocaleString('en-GB')}–${high.toLocaleString('en-GB')}`,
).join(', ');

export const populationReports = [
  {
    id: 'city-populations',
    title: 'The Population Atlas',
    group: 'population',
    description: 'Explore fan estimates of permanent residents, from Stormwind to Ratchet. The ranges reflect different assumptions about neighborhood size and density.',
    method: `Each range multiplies a low and high residential-quarter scenario by a density band, then rounds outward. The assumed residents per quarter are ${scenarioBands}. A quarter is a modeled neighborhood. The ranges reflect each city’s role and layout, with broad allowances for homes beyond the playable streets. The model excludes visitors, temporary forces, and the surrounding region. Both inputs are assumptions. The bounds express scenario uncertainty.`,
    columns: [
      { key: 'city', label: 'Settlement' },
      { key: 'region', label: 'Region' },
      { key: 'era', label: 'Era' },
      { key: 'low', label: 'Low estimate', numeric: true },
      { key: 'high', label: 'High estimate', numeric: true },
      { key: 'inputs', label: 'Model assumptions' },
      { key: 'basis', label: 'Lore and layout' },
    ],
    rows: settlements.map(estimateSettlement).sort((a, b) => a.city.localeCompare(b.city, 'en-GB')),
    chart: { labelKey: 'city', valueKey: 'midpoint', lowKey: 'low', highKey: 'high', contextKey: 'era', title: 'Modeled ranges for permanent residents', fixedScale: true },
    filter: { key: 'region', label: 'Region' },
    related: { title: 'City histories', links: [{ label: 'Cities in Upheaval', href: '/data/#cities-in-upheaval' }] },
  },
  {
    id: 'cities-in-upheaval',
    title: 'Cities in Upheaval',
    group: 'population',
    description: 'Follow ruined capitals, new homes, and reclaims across the story of Azeroth.',
    method: 'Each row describes a particular story event. The atlas links open the city’s home geography or, for Dalaran, a surviving historical map. The number of people displaced is unknown for these events.',
    columns: [
      { key: 'city', label: 'Settlement' },
      { key: 'era', label: 'Era' },
      { key: 'event', label: 'Event' },
      { key: 'change', label: 'What happened' },
    ],
    rows: [
      { city: 'Darnassus', era: 'Battle for Azeroth opening', event: 'Fall of Teldrassil', change: 'The burning of the World Tree destroyed the night elf capital and drove survivors into exile.', href: '/classic/kalimdor/teldrassil/darnassus/' },
      { city: 'Undercity', era: 'Battle for Azeroth opening', event: 'Siege of Lordaeron', change: 'The Forsaken lost their capital after the city was flooded with blight.', href: '/classic/eastern-kingdoms/tirisfal-glades/undercity/' },
      { city: 'Bel’ameth', era: 'Dragonflight, Seeds of Renewal', event: 'A new home', change: 'Night elves established a new settlement beneath Amirdrassil.', href: '/dragonflight/dragon-isles/amirdrassil/' },
      { city: 'Gilneas City', era: 'Dragonflight, Seeds of Renewal', event: 'Gilneas reclaimed', change: 'The Gilneans, aided by the Forsaken, reclaimed their homeland after years of displacement.', href: '/midnight/eastern-kingdoms/ruins-of-gilneas/gilneas-city/' },
      { city: 'Dalaran', era: 'The War Within opening', event: 'Fall of Dalaran', change: 'A nerubian assault and Xal’atath’s attack destroyed the flying city. Survivors regrouped on the Isle of Dorn.', href: '/wrath-of-the-lich-king/northrend/crystalsong-forest/dalaran-northrend/' },
    ],
    filter: { key: 'era', label: 'Era' },
  },
];
