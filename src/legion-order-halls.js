import { maelstromHallAnchor } from './retail-maelstrom.js';

const classHallSource = 'https://news.blizzard.com/en-us/article/20243887/legion-preview-class-halls';
const stormheimSource = 'https://news.blizzard.com/en-us/article/20328828/raid-preview-taking-on-the-trial-of-valor';
const dalaran = 'dalaran-broken-isles';

const hallRecords = [
  {
    id: 'acherus', name: 'Acherus: The Ebon Hold', orderHallClass: 'Death Knight',
    location: 'Above the Broken Shore', parent: 'broken-shore', mapParent: 'broken-isles',
    artFile: 'WorldMap-Acherus.jpg',
    description: 'The Knights of the Ebon Blade made this flying necropolis their Legion headquarters above the Broken Shore. Death Knights reach it through Death Gate.',
  },
  {
    id: 'the-fel-hammer', name: 'The Fel Hammer', orderHallClass: 'Demon Hunter',
    location: 'Mardum', parent: 'mardum', fromDalaran: true, artFile: 'WorldMap-DemonHunterOrderHallTerrain.jpg',
    description: 'The Illidari commandeered this Legion ship on Mardum. During Legion, a gateway on the floating island by Krasus’ Landing led here.',
  },
  {
    id: 'the-dreamgrove', name: 'The Dreamgrove', orderHallClass: 'Druid',
    location: 'Val’sharah', parent: 'valsharah', mapParent: 'broken-isles', artFile: 'WorldMap-TheDreamgrove.jpg',
    description: 'An enclave of the Cenarion Circle across from Black Rook Hold. The Emerald Dreamway links it to other druid sanctuaries.',
    nearby: ['emerald-dream'],
  },
  {
    id: 'trueshot-lodge', name: 'Trueshot Lodge', orderHallClass: 'Hunter',
    location: 'Highmountain', parent: 'highmountain', mapParent: 'broken-isles', fromDalaran: true,
    artFile: 'WorldMap-TrueshotLodge.jpg',
    description: 'The Unseen Path gathers in this mountain refuge. Hunters could ride an eagle here from Krasus’ Landing in Legion.',
  },
  {
    id: 'hall-of-the-guardian', name: 'Hall of the Guardian', orderHallClass: 'Mage',
    location: 'Legion-era Dalaran', parent: dalaran, mapParent: 'broken-isles', fromDalaran: true,
    artFile: 'WorldMap-MageClassShrine.jpg',
    description: 'The reformed Tirisgarde used this tower in the Violet Citadel as its base during Legion.',
  },
  {
    id: 'temple-of-five-dawns', name: 'Temple of Five Dawns', orderHallClass: 'Monk',
    location: 'The Wandering Isle', parent: 'the-wandering-isle', artFile: 'WorldMap-MonkOrderHallTheWanderingIsle.jpg',
    description: 'The monks of the Broken Temple gathered here on Shen-zin Su. Zen Pilgrimage brings monks back to the island.',
  },
  {
    id: 'sanctum-of-light', name: 'Sanctum of Light', orderHallClass: 'Paladin',
    location: 'Beneath Light’s Hope Chapel', parent: 'eastern-plaguelands', mapParent: 'eastern-kingdoms', fromDalaran: true,
    artFile: 'WorldMap-MicroDungeon-EasternPlaguelands-PaladinClassShrine.jpg',
    description: 'The Silver Hand reunited in a sanctum below Light’s Hope Chapel in the Eastern Plaguelands.',
  },
  {
    id: 'netherlight-temple', name: 'Portal to Netherlight Temple', fromDalaran: true, showAtDalaran: true,
  },
  {
    id: 'hall-of-shadows', name: 'The Hall of Shadows', orderHallClass: 'Rogue',
    location: 'Legion-era Dalaran', parent: dalaran, mapParent: 'broken-isles', fromDalaran: true,
    artFile: 'WorldMap-Dalaran73.jpg',
    description: 'The Uncrowned met below Legion-era Dalaran. Rogues used secret passages from several shops to reach the hall.',
  },
  {
    id: 'heart-of-azeroth', name: 'Heart of Azeroth', orderHallClass: 'Shaman',
    location: 'The Maelstrom', parent: 'the-maelstrom', fromDalaran: true,
    artFile: 'WorldMap-MaelstromShaman.jpg', chartSize: [1000, 667], chartFocus: [.26, .525],
    description: 'The Earthen Ring’s refuge sits on the cliffs overlooking the Maelstrom. During Legion a portal near Dalaran’s flight master led here.',
    landmarks: [{ name: 'Storm’s Eye Overlook' }],
  },
  {
    id: 'dreadscar-rift', name: 'Underbelly portal to Dreadscar Rift', fromDalaran: true, showAtDalaran: true,
  },
  {
    id: 'skyhold', name: 'Skyhold', orderHallClass: 'Warrior',
    location: 'Above Stormheim', parent: 'stormheim', mapParent: 'broken-isles', fromDalaran: true,
    artFile: 'WorldMap-ValhallasWarriorOrderHome.jpg', chartSize: [1000, 667], realmSky: 'skyhold',
    description: 'Odyn’s Valarjar gather in the Halls of Valor, a pocket realm raised from Ulduar above Stormheim. Skyhold lies high above Helya’s Helheim.',
    nearby: ['helheim', 'the-storm-peaks'],
    landmarks: ['Eye of Odyn', 'Forge of Odyn', 'Arena of Glory', 'The Great Mead Hall'].map(name => ({ name })),
  },
];

function standaloneChart(id, artFile, fields) {
  return {
    id, world: 'azeroth', projection: 'plane', standaloneChart: true, chartSize: [1002, 668],
    image: new URL(`./order-hall-${id}.webp`, import.meta.url).href,
    art: `https://warcraft.wiki.gg/wiki/File:${artFile}`,
    ...fields,
  };
}

export const orderHallCharts = hallRecords.filter(hall => hall.artFile).map(
  ({ id, artFile, parent, location, fromDalaran, mapParent, ...hall }) => standaloneChart(id, artFile, {
    ...hall, mapParent: mapParent || parent, mapParentZone: mapParent ? parent : undefined,
    subtitle: `${hall.orderHallClass} Order Hall · ${location}`, source: classHallSource,
  }));

export const helheim = standaloneChart('helheim', 'WorldMap-Helheim.jpg', {
  name: 'Helheim', subtitle: 'Helya’s realm · Below the Halls of Valor',
  mapParent: 'broken-isles', mapParentZone: 'stormheim', chartSize: [1000, 667], realmSky: 'helheim',
  description: 'Helya’s pocket realm lies below the Halls of Valor. At the gates, Guarm guards the way to her throne.',
  nearby: ['skyhold', 'shadowlands'],
  landmarks: [{ name: 'Helya’s Throne' }, { name: 'The Eternal Battlefield' }],
  source: stormheimSource,
});

export const legionHallCharts = [...orderHallCharts, helheim];
export const stormheimRealms = ['skyhold', helheim.id];

const anchoredMaelstromHall = { name: 'Heart of Azeroth · Shaman Order Hall', destination: 'heart-of-azeroth',
  anchor: maelstromHallAnchor, showInTitle: true };

const destination = ({ id, name }) => ({ name, destination: id });
const returnNames = {
  [dalaran]: 'Dalaran',
  'eastern-plaguelands': 'the Eastern Plaguelands',
  'the-wandering-isle': 'the Wandering Isle',
  'the-maelstrom': 'the Maelstrom',
};

export const orderHallPortalLinks = {
  ...Object.fromEntries(hallRecords.filter(hall => hall.parent).map(hall => [hall.id, [{
    name: `Return to ${returnNames[hall.parent] || hall.location.replace(/^Above /, '')}`,
    destination: hall.parent,
  }]])),
  [dalaran]: hallRecords.filter(hall => hall.fromDalaran).map(hall => ({
    ...destination(hall), directoryOnly: !hall.showAtDalaran,
  })),
  'broken-shore': [{ name: 'Acherus: The Ebon Hold', destination: 'acherus' }],
  mardum: [{ name: 'The Fel Hammer', destination: 'the-fel-hammer' }],
  valsharah: [{ name: 'The Dreamgrove', destination: 'the-dreamgrove' }],
  highmountain: [{ name: 'Trueshot Lodge', destination: 'trueshot-lodge' }],
  'the-wandering-isle': [{ name: 'Temple of Five Dawns', destination: 'temple-of-five-dawns' }],
  'eastern-plaguelands': [{ name: 'Sanctum of Light', destination: 'sanctum-of-light' }],
  'the-maelstrom': [anchoredMaelstromHall],
  'the-maelstrom-rift': [anchoredMaelstromHall],
  stormheim: [{ name: 'Skyhold · Halls of Valor', destination: 'skyhold' }, destination(helheim)],
  skyhold: [{ name: 'Stormheim', destination: 'stormheim' }, destination(helheim)],
  helheim: [{ name: 'Stormheim', destination: 'stormheim' }, { name: 'Skyhold · Halls of Valor', destination: 'skyhold' }],
  'netherlight-temple': [{ name: 'Return to Dalaran', destination: dalaran }],
  'dreadscar-rift': [{ name: 'Return to Dalaran', destination: dalaran }],
};
