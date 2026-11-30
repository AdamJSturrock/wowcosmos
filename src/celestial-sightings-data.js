const art = file => new URL(file, import.meta.url).href;

export const sightings = [
  {
    id: 'exiles-hope', name: 'The Exile’s Hope', category: 'Hearthstone · Draenei starship',
    art: art('./sighting-exiles-hope.webp'), accent: '#b9a0ff',
    description: 'When the Burning Legion threatened Argus, the Draenei fled into the stars. The Exile’s Hope is the starship any Hearthstone class can build on that voyage.',
  },
  {
    id: 'astral-compass', name: 'The Astral Compass', category: 'Hearthstone · Hunter starship',
    art: art('./sighting-astral-compass.webp'), accent: '#8de2bc',
    description: 'A green sphere sits at the heart of the Hunter’s ship, framed in gold. Starship Pieces add their power to the vessel before launch.',
  },
  {
    id: 'celestial-archive', name: 'The Celestial Archive', category: 'Hearthstone · Druid starship',
    art: art('./sighting-celestial-archive.webp'), accent: '#d6e98a',
    description: 'Gold scroll-like fins frame a magenta crystal on the Druid’s starship. It is one of six class ships introduced in The Great Dark Beyond.',
  },
  {
    id: 'legions-bane', name: 'The Legion’s Bane', category: 'Hearthstone · Demon Hunter starship',
    art: art('./sighting-legions-bane.webp'), accent: '#adf78c',
    description: 'Fel-green sails curl around the Demon Hunter’s hull. The ship carries the fight against the Burning Legion into the Great Dark Beyond.',
  },
  {
    id: 'nethers-eye', name: 'The Nether’s Eye', category: 'Hearthstone · Warlock starship',
    art: art('./sighting-nethers-eye.webp'), accent: '#caa8ff',
    description: 'A dark circular opening peers out from the Warlock ship’s serrated green hull. Warlocks can build the vessel from their own Starship Pieces.',
  },
  {
    id: 'scavengers-will', name: 'The Scavenger’s Will', category: 'Hearthstone · Rogue starship',
    art: art('./sighting-scavengers-will.webp'), accent: '#f7b380',
    description: 'Pale-blue fins sweep back from a gold prow. The Rogue’s starship makes use of what others leave behind, coming together as its pieces fall in battle.',
  },
  {
    id: 'spirits-passage', name: 'The Spirits’ Passage', category: 'Hearthstone · Death Knight starship',
    art: art('./sighting-spirits-passage.webp'), accent: '#a7d9fa',
    description: 'A skull-shaped prow and an ice-blue crystal mark the Death Knight’s starship. It takes the class’s familiar imagery into the Great Dark Beyond.',
  },
  {
    id: 'battlecruiser', name: 'Battlecruiser', category: 'Hearthstone · Heroes of StarCraft',
    art: art('./sighting-battlecruiser.webp'), accent: '#f5d39a',
    description: 'Hearthstone’s Heroes of StarCraft crossover brings the Terran Battlecruiser into the fleet. Paladins, Shamans, and Warriors launch it as their Terran starship.',
  },
  {
    id: 'uluu', name: 'Uluu, the Everdrifter', category: 'Hearthstone · Roaming sighting',
    art: art('./uluu-cutout.webp'), accent: '#9ee4d7', anchor: 'uluu',
    description: 'A gentle giant drifts among the stars with a living landscape on his back. Watch the sky for his slow passage through the Great Dark Beyond.',
  },
  {
    id: 'vindicaar', name: 'The Vindicaar', category: 'Warcraft · Lightforged vessel',
    art: art('./sighting-vindicaar.webp'), accent: '#ffdc96', anchor: 'argus',
    description: 'The Vindicaar ferried the champions of Azeroth to Argus and served as their command ship during the Legion campaign. Look for her above Argus.',
  },
];

// These are visible anchors on the current Retail chart. The three main
// worlds keep their own silhouettes and the Vindicaar stays above Argus.
export const sightingAnchors = [
  'outland', 'emerald-dream', 'shadowlands', 'firelands',
  'throne-of-the-tides', 'deepholm', 'karesh', 'predacea',
  'helheim', 'mardum', 'skyhold', 'caverns-of-time',
];
