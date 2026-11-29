export const expansions = [
  { id: 'classic', name: 'Classic', year: 2004, edition: 'classic', sigil: '✦' },
  { id: 'burning-crusade', name: 'The Burning Crusade', year: 2007, regions: ['outland'], sigil: '◬' },
  { id: 'wrath', name: 'Wrath of the Lich King', year: 2008, regions: ['northrend'], sigil: '❄' },
  { id: 'cataclysm', name: 'Cataclysm', year: 2010, regions: ['the-maelstrom', 'vashjir'], sigil: 'ϟ' },
  { id: 'mists', name: 'Mists of Pandaria', year: 2012, regions: ['pandaria'], sigil: '◎' },
  { id: 'warlords', name: 'Warlords of Draenor', year: 2014, regions: ['draenor'], sigil: '⬟' },
  { id: 'legion', name: 'Legion', year: 2016, regions: ['broken-isles', 'argus', 'mardum'], sigil: '♢' },
  { id: 'battle-for-azeroth', name: 'Battle for Azeroth', year: 2018, regions: ['zandalar', 'kul-tiras'], sigil: '⚓' },
  { id: 'shadowlands', name: 'Shadowlands', year: 2020, regions: ['shadowlands'], sigil: '◈' },
  { id: 'dragonflight', name: 'Dragonflight', year: 2022, regions: ['dragon-isles', 'emerald-dream'], sigil: '✧' },
  { id: 'the-war-within', name: 'The War Within', year: 2024, regions: ['khaz-algar'], sigil: '⬢' },
  { id: 'midnight', name: 'Midnight', year: 2026, edition: 'retail', sigil: '☾' },
];

export const foreverExpansion = {
  id: 'forever', name: 'Forever', year: 2026, edition: 'forever', sigil: '∞',
};

export const expansionById = new Map(
  [...expansions, foreverExpansion].map(expansion => [expansion.id, expansion]),
);

export function expansionAt(edition, id) {
  const expansion = expansionById.get(id);
  if (edition === 'retail' && expansion?.regions) return expansion;
  return expansionById.get(edition === 'retail' ? 'midnight' : edition);
}

export function worldsForExpansion(catalog, expansion) {
  if (expansion === foreverExpansion) return [...catalog.worlds, 'skywall'];
  if (!expansion.regions) return catalog.worlds;
  const released = new Set(expansions.filter(era => era.year <= expansion.year).flatMap(era => era.regions || []));
  return catalog.worlds.filter(id => id === 'azeroth' || released.has(id));
}
