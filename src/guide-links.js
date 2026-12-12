import { guidesPath } from './library-paths.js';

export function guidePath(edition, slug) {
  return slug ? `${guidesPath}${edition}/${slug}/` : `${guidesPath}${edition}/`;
}

const linksByAtlasPath = new Map([
  ['/midnight/', ['retail', 'midnight', 'Midnight overview']],
  ['/midnight/quelthalas/', ['retail', 'leveling', 'Midnight leveling guide']],
  ['/midnight/quelthalas/eversong-woods/', ['retail', 'leveling', 'Midnight leveling guide']],
  ['/midnight/quelthalas/eversong-woods/silvermoon-city/', ['retail', 'midnight', 'Getting started in Midnight']],
  ['/midnight/quelthalas/harandar/', ['retail', 'leveling', 'Midnight leveling guide']],
  ['/atlas/retail/the-venomous-abyss/', ['retail', 'raids', 'Midnight Season 2 raid guide']],
  ['/atlas/retail/the-unbinding-of-kithix/', ['retail', 'raids', 'Midnight Season 2 raid guide']],
  ['/atlas/retail/the-voidspire/', ['retail', 'raids', 'Midnight raid guide']],
  ['/atlas/retail/the-dreamrift/', ['retail', 'raids', 'Midnight raid guide']],
  ['/atlas/retail/march-on-queldanas/', ['retail', 'raids', 'Midnight raid guide']],
  ['/midnight/eastern-kingdoms/founders-point/', ['retail', 'housing', 'Midnight player housing guide']],
  ['/midnight/quelthalas/the-coiled-isle/', ['retail', 'prey', 'Midnight Prey guide']],
  ['/atlas/retail/karazhan/', ['tbc-classic', 'karazhan', 'Burning Crusade Classic Karazhan guide']],
  ['/atlas/retail/zulaman-tbc/', ['tbc-classic', 'zulaman', 'Burning Crusade Classic Zul’Aman guide']],
  ['/mists-of-pandaria/pandaria/timeless-isle/', ['mop-classic', 'timeless-isle', 'Timeless Isle guide']],
  ['/forever/', ['forever', 'overview', 'Getting started in WoW Forever']],
  ['/forever/zephras-isle/', ['forever', 'skyborne', 'Skyborne race guide']],
  ['/forever/eastern-kingdoms/', ['forever', 'world-map', 'Forever world map guide']],
  ['/forever/kalimdor/', ['forever', 'world-map', 'Forever world map guide']],
  ['/forever/kalimdor/mount-hyjal/', ['forever', 'raids', 'Forever raid guide']],
  ['/forever/kalimdor/dustwallow-marsh/', ['forever', 'raids', 'Forever raid guide']],
  ['/forever/eastern-kingdoms/burning-steppes/', ['forever', 'raids', 'Forever raid guide']],
  ['/burning-crusade/', ['tbc-classic', null, 'Burning Crusade Classic guides']],
  ['/burning-crusade/outland/', ['tbc-classic', 'leveling', 'Outland leveling guide']],
  ['/burning-crusade/outland/hellfire-peninsula/', ['tbc-classic', 'dungeons', 'Burning Crusade Classic dungeon guide']],
  ['/burning-crusade/outland/terokkar-forest/shattrath-city/', ['tbc-classic', 'reputation', 'Burning Crusade Classic reputation guide']],
  ['/burning-crusade/outland/shadowmoon-valley/', ['tbc-classic', 'raids', 'Burning Crusade Classic raid guide']],
  ['/mists-of-pandaria/', ['mop-classic', null, 'Mists of Pandaria Classic guides']],
  ['/mists-of-pandaria/pandaria/', ['mop-classic', 'quests', 'Pandaria questing guide']],
  ['/mists-of-pandaria/pandaria/the-jade-forest/', ['mop-classic', 'quests', 'Pandaria questing guide']],
  ['/mists-of-pandaria/pandaria/valley-of-the-four-winds/', ['mop-classic', 'professions', 'Pandaria professions guide']],
  ['/mists-of-pandaria/pandaria/isle-of-thunder/', ['mop-classic', 'raids', 'Mists of Pandaria Classic raid guide']],
]);

export function guideLinkForAtlas(path) {
  const link = linksByAtlasPath.get(path);
  if (link) {
    const [edition, slug, label] = link;
    return { href: guidePath(edition, slug), label };
  }
}
