import { audioTourById } from './audio-tours-data.js';
import { localizePath, tr } from './i18n.js';
import { instanceById } from './instances-data.js';
import { modelsPath, tourPath } from './library-paths.js';
import { socialDestination, socialPath } from './social-catalog.js';

// Keep these selected routes small so the Atlas can link to them without loading the model catalog.
const modelRoutesByRaid = new Map([
  ['icecrown-citadel', new Map([
    [1624, ['lord-marrowgar']],
    [1625, ['lady-deathwhisper']],
    [1626, ['icecrown-gunship-battle-icecrown-citadel', 'Saurfang']],
    [1627, ['icecrown-gunship-battle-icecrown-citadel-1627', 'Muradin']],
    [1628, ['deathbringer-saurfang']],
    [1629, ['festergut']],
    [1630, ['rotface']],
    [1631, ['professor-putricide']],
    [1632, ['blood-prince-council']],
    [1633, ['blood-queen-lanathel']],
    [1634, ['valithria-dreamwalker']],
    [1635, ['sindragosa']],
    [1636, ['the-lich-king']],
  ])],
  ['the-voidspire', new Map([
    [2733, ['imperator-averzian']],
    [2734, ['vorasius']],
    [2735, ['vaelgor-ezzorak']],
    [2736, ['fallen-king-salhadaar']],
    [2737, ['lightblinded-vanguard']],
    [2738, ['crown-of-the-cosmos']],
  ])],
]);

export function raidResourceLinks(raidId, locale) {
  const routes = modelRoutesByRaid.get(raidId);
  if (!routes) return null;
  const raid = instanceById.get(raidId);
  const tour = audioTourById.get(`raid-${raidId}`);
  const destination = socialDestination(`#retail/${raidId}`);
  if (!raid || tour?.raidId !== raidId || destination.instanceId !== raidId) return null;

  const models = raid.bosses.flatMap(boss => {
    const route = routes.get(boss.id);
    if (!route) return [];
    const [slug, variant] = route;
    const name = boss.names?.[locale] || tr(boss.name, locale);
    return [{
      href: localizePath(`${modelsPath}${slug}/`, locale),
      label: variant ? `${name} (${tr(variant, locale)})` : name,
    }];
  });

  return {
    atlasHref: localizePath(socialPath(destination), locale),
    tourHref: tourPath(tour.id, locale),
    models,
  };
}
