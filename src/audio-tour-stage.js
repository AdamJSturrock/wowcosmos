// Talk-track-synchronized concept art & character portrait stage for Audio Tours.
// Renders in front of the map canvas and strictly behind all atlas UI controls.
import { getLocale, localizePath, tr } from './i18n.js';
import { bookPath } from './library-paths.js';

export function bookLibraryUrlForArt(src, locale = getLocale()) {
  if (typeof src !== 'string') return null;
  const match = src.match(/\/covers\/([a-z0-9-]+)-\d+\.webp(?:\?.*)?$/i);
  if (!match) return null;
  return localizePath(bookPath(match[1]), locale);
}

export const tourFallbackArt = {
  'arthas-menethil': { src: '/src/home-tour-arthas.webp', title: 'Arthas Menethil', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'bronzebeard-legacy': { src: '/src/audio-tours/art/ironforge.webp', title: 'Khaz Modan & the Bronzebeards', credit: 'Blizzard Entertainment', kind: 'concept' },
  'sylvanas-windrunner': { src: '/src/home-tour-sylvanas.webp', title: 'Sylvanas Windrunner', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'thrall-son-of-frostwolf': { src: '/src/audio-tours/titles/expansion-warlords.webp', title: 'Thrall, Son of Frostwolf', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'anduin-wrynn': { src: '/src/audio-tours/art/stormwind-city.webp', title: 'Anduin Wrynn', credit: 'Blizzard Entertainment', kind: 'concept' },
  'illidan-stormrage': { src: '/src/home-tour-illidan.webp', title: 'Illidan Stormrage', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'fall-of-lordaeron': { src: '/src/lore-eastern-plaguelands.webp', title: 'The Fall of Lordaeron', credit: 'Warcraft Concept Art', kind: 'concept' },
  'ancient-kalimdor': { src: '/src/audio-tours/art/well-of-eternity.webp', title: 'Ancient Kalimdor', credit: 'Blizzard Entertainment', kind: 'concept' },
  'stormwind-first-war': { src: '/src/audio-tours/titles/expansion-classic.webp', title: 'Stormwind & the First War', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'shattered-outland': { src: '/src/audio-tours/titles/expansion-burning-crusade.webp', title: 'Shattered Outland', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'northrend-frozen-roof': { src: '/src/audio-tours/titles/expansion-wrath.webp', title: 'Northrend', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'pandaria-mists': { src: '/src/audio-tours/titles/expansion-mists.webp', title: 'Mists of Pandaria', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'broken-isles-legion': { src: '/src/audio-tours/titles/expansion-legion.webp', title: 'The Broken Isles', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'great-sea-empires': { src: '/src/audio-tours/titles/expansion-battle-for-azeroth.webp', title: 'Empires of the Great Sea', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'dragon-isles-awakening': { src: '/src/audio-tours/titles/expansion-dragonflight.webp', title: 'The Dragon Isles', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'khaz-algar-worldsoul': { src: '/src/audio-tours/titles/expansion-the-war-within.webp', title: 'Khaz Algar & the Worldsoul', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'realms-of-death-and-elements': { src: '/src/audio-tours/titles/expansion-shadowlands.webp', title: 'Shadowlands & the Planes', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'great-dark-beyond': { src: '/src/home-hero-cosmos.webp', title: 'The Great Dark Beyond', credit: 'WoWCosmos Atlas', kind: 'concept' },
  'expansion-classic': { src: '/src/audio-tours/titles/expansion-classic.webp', title: 'World of Warcraft: Classic', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-burning-crusade': { src: '/src/audio-tours/titles/expansion-burning-crusade.webp', title: 'The Burning Crusade', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-wrath': { src: '/src/audio-tours/titles/expansion-wrath.webp', title: 'Wrath of the Lich King', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-cataclysm': { src: '/src/audio-tours/titles/expansion-cataclysm.webp', title: 'Cataclysm', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-mists': { src: '/src/audio-tours/titles/expansion-mists.webp', title: 'Mists of Pandaria', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-warlords': { src: '/src/audio-tours/titles/expansion-warlords.webp', title: 'Warlords of Draenor', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-legion': { src: '/src/audio-tours/titles/expansion-legion.webp', title: 'Legion', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-battle-for-azeroth': { src: '/src/audio-tours/titles/expansion-battle-for-azeroth.webp', title: 'Battle for Azeroth', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-shadowlands': { src: '/src/audio-tours/titles/expansion-shadowlands.webp', title: 'Shadowlands', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-dragonflight': { src: '/src/audio-tours/titles/expansion-dragonflight.webp', title: 'Dragonflight', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-the-war-within': { src: '/src/audio-tours/titles/expansion-the-war-within.webp', title: 'The War Within', credit: 'WoWCosmos Original Art', kind: 'concept' },
  'expansion-midnight': { src: '/src/audio-tours/titles/expansion-midnight.webp', title: 'Midnight · Quel’Thalas', credit: 'WoWCosmos Original Art', kind: 'concept' },
};

const ARTHAS_PRE_FALL_STOPS = new Set([
  'tirisfal-golden-heir',
  'andorhal-cursed-grain',
  'stratholme-culling',
  'howling-fjord-landfall',
  'dragonblight-frostmourne',
  'tirisfal-crownlands',
  'andorhal-plague',
  'stratholme-marches',
]);

function isPreFallArthas({ tour, stop, stopIndex }) {
  if (stop?.id && ARTHAS_PRE_FALL_STOPS.has(stop.id)) return true;
  if (tour?.id === 'arthas-menethil' && Number.isInteger(stopIndex)) return stopIndex <= 4;
  if (tour?.id === 'fall-of-lordaeron' && Number.isInteger(stopIndex)) return stopIndex <= 2;
  return false;
}

const ILLIDAN_PRE_OUTLAND_STOPS = new Set([
  'maelstrom-amber-eyes',
  'hyjal-second-well',
  'felwood-skull-of-guldan',
]);

const ANDUIN_YOUTH_STOPS = new Set(['stormwind-boy-king', 'pandaria-divine-bell']);
const THRALL_EARLY_STOPS = new Set(['frostfire-frostwolf-blood', 'hillsbrad-durnholde']);
const PRE_SHADOWLANDS_BFA_STOPS = new Set(['teldrassil-burning', 'teldrassil-and-lordaeron']);

const topicArtworkCues = [
  // ── Tier 1: Specific Raid Bosses, Villains, Artifacts & Iconic Moments ─
  { pattern: /\b(Edwin VanCleef|VanCleef|Defias)\b/i, src: '/src/audio-tours/art/edwin-vancleef.webp', title: 'Edwin VanCleef', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Onyxia|Katrana Prestor)\b/i, src: '/src/audio-tours/art/onyxia.webp', title: 'Onyxia the Broodmother', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ragnaros|Firelord|Molten Core)\b/i, src: '/src/audio-tours/art/ragnaros.webp', title: 'Ragnaros the Firelord', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nefarian|Blackwing Lair)\b/i, src: '/src/audio-tours/art/nefarian.webp', title: 'Nefarian', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Hakkar|Soulflayer|Zul’Gurub|Zul'Gurub)\b/i, src: '/src/audio-tours/art/hakkar.webp', title: 'Hakkar the Soulflayer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(C’Thun|C'Thun|Qiraji)\b/i, src: '/src/audio-tours/art/cthun.webp', title: 'C’Thun, Old God of Madness', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Scarab Gong|Gates of Ahn’Qiraj|Gates of Ahn'Qiraj|War Effort)\b/i, src: '/src/audio-tours/art/gates-of-ahnqiraj.webp', title: 'The Gates of Ahn’Qiraj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ahn’Qiraj|Ahn'Qiraj|Scarab Wall)\b/i, src: '/src/audio-tours/art/ahnqiraj.webp', title: 'Ahn’Qiraj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lord Kazzak|Kazzak)\b/i, src: '/src/audio-tours/art/lord-kazzak.webp', title: 'Doom Lord Kazzak', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Stair of Destiny)\b/i, src: '/src/audio-tours/art/stair-of-destiny.webp', title: 'The Stair of Destiny', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Prince Malchezaar|Malchezaar)\b/i, src: '/src/audio-tours/art/prince-malchezaar.webp', title: 'Prince Malchezaar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kargath Bladefist|Kargath)\b/i, src: '/src/audio-tours/art/kargath-bladefist.webp', title: 'Kargath Bladefist', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Four Horsemen)\b/i, src: '/src/audio-tours/art/four-horsemen.webp', title: 'The Four Horsemen', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Light’s Hope Chapel|Light's Hope Chapel|Light’s Hope)\b/i, src: '/src/audio-tours/art/lights-hope-chapel.webp', title: 'Light’s Hope Chapel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kel’Thuzad|Kel'Thuzad)\b/i, src: '/src/audio-tours/art/kelthuzad.webp', title: 'Kel’Thuzad', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Naxxramas)\b/i, src: '/src/audio-tours/art/naxxramas.webp', title: 'Naxxramas, the Dread Citadel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Putress|Apothecary)\b/i, src: '/src/audio-tours/art/putress.webp', title: 'Grand Apothecary Putress', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Wrathgate|Angrathar)\b/i, src: '/src/audio-tours/art/wrathgate.webp', title: 'Angrathar the Wrathgate', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Anub’arak|Anub'arak)\b/i, src: '/src/audio-tours/art/anubarak.webp', title: 'Anub’arak', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Trial of the Crusader|Argent Tournament)\b/i, src: '/src/audio-tours/art/trial-of-the-crusader.webp', title: 'Trial of the Crusader', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sindragosa)\b/i, src: '/src/audio-tours/art/sindragosa.webp', title: 'Sindragosa', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Bolvar|Fordragon)\b/i, src: '/src/audio-tours/art/bolvar-fordragon.webp', title: 'Bolvar Fordragon', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Tirion|Fordring|Ashbringer)\b/i, src: '/src/audio-tours/art/tirion-fordring.webp', title: 'Highlord Tirion Fordring', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Yogg-Saron|Fiend of a Thousand Faces)\b/i, src: '/src/audio-tours/art/yogg-saron.webp', title: 'Yogg-Saron', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Algalon)\b/i, src: '/src/audio-tours/art/algalon.webp', title: 'Algalon the Observer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ulduar)\b/i, src: '/src/audio-tours/art/ulduar.webp', title: 'Ulduar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dragon Soul)\b/i, src: '/src/audio-tours/art/dragon-soul.webp', title: 'The Dragon Soul', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ultraxion)\b/i, src: '/src/audio-tours/art/ultraxion.webp', title: 'Ultraxion', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Neptulon)\b/i, src: '/src/audio-tours/art/neptulon.webp', title: 'Neptulon the Tidehunter', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Deathwing|Neltharion|Destroyer)\b/i, src: '/src/audio-tours/art/deathwing.webp', title: 'Deathwing the Destroyer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lei Shen|Thunder King)\b/i, src: '/src/audio-tours/art/lei-shen.webp', title: 'Lei Shen, the Thunder King', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Y’Shaarj|Y'Shaarj)\b/i, src: '/src/audio-tours/art/yshaarj.webp', title: 'Y’Shaarj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sha of Doubt|Sha of Fear|awakening Sha)\b/i, src: '/src/audio-tours/art/sha-of-doubt.webp', title: 'The Sha of Pandaria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kilrogg|Deadeye)\b/i, src: '/src/audio-tours/art/kilrogg-deadeye.webp', title: 'Kilrogg Deadeye', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Mannoroth)\b/i, src: '/src/audio-tours/art/mannoroth.webp', title: 'Mannoroth the Destructor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Magtheridon)\b/i, src: '/src/audio-tours/art/magtheridon.webp', title: 'Magtheridon', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lady Vashj|Vashj(?![’']ir\b)|Coilfang)\b/i, src: '/src/audio-tours/art/lady-vashj.webp', title: 'Lady Vashj', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kael’thas|Kael'thas|Tempest Keep)\b/i, src: '/src/audio-tours/art/kaelthas.webp', title: 'Prince Kael’thas Sunstrider', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tomb of Sargeras|Broken Shore)\b/i, src: '/src/audio-tours/art/tomb-of-sargeras.webp', title: 'Tomb of Sargeras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gul’dan|Gul'dan)\b/i, src: '/src/audio-tours/art/guldan.webp', title: 'Gul’dan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kil’jaeden|Kil'jaeden|Deceiver)\b/i, src: '/src/audio-tours/art/kiljaeden.webp', title: 'Kil’jaeden the Deceiver', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Archimonde|Defiler)\b/i, src: '/src/audio-tours/art/archimonde.webp', title: 'Archimonde the Defiler', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tichondrius)\b/i, src: '/src/audio-tours/art/tichondrius.webp', title: 'Tichondrius the Darkener', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Xe’ra|Xe'ra)\b/i, src: '/src/audio-tours/art/xera.webp', title: 'Xe’ra, Prime Naaru', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sword of Sargeras|Gorribal|Azerite)\b/i, src: '/src/audio-tours/art/sword-of-sargeras.webp', title: 'The Sword of Sargeras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sargeras|Dark Titan)\b/i, src: '/src/audio-tours/art/sargeras.webp', title: 'Sargeras, the Dark Titan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Argus the Unmaker)\b/i, src: '/src/audio-tours/art/argus-the-unmaker.webp', title: 'Argus the Unmaker', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Xavius|Emerald Nightmare)\b/i, src: '/src/audio-tours/art/xavius.webp', title: 'Xavius, Nightmare Lord', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elisande)\b/i, src: '/src/audio-tours/art/elisande.webp', title: 'Grand Magistrix Elisande', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Odyn)\b/i, src: '/src/audio-tours/art/odyn.webp', title: 'Odyn, Prime Designate', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Helya|Helheim)\b/i, src: '/src/audio-tours/art/helya.webp', title: 'Helya', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(G’huun|G'huun|Uldir)\b/i, src: '/src/audio-tours/art/ghuun.webp', title: 'G’huun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Battle of Dazar’alor|Battle of Dazar'alor)\b/i, src: '/src/audio-tours/art/battle-of-dazaralor.webp', title: 'Battle of Dazar’alor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Battle for Lordaeron)\b/i, src: '/src/audio-tours/art/battle-for-lordaeron.webp', title: 'Battle for Lordaeron', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Queen Azshara|Azshara|Eternal Palace)\b/i, src: '/src/audio-tours/art/queen-azshara.webp', title: 'Queen Azshara', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(N’Zoth|N'Zoth|Black Empire)\b/i, src: '/src/audio-tours/art/nzoth.webp', title: 'N’Zoth the Corruptor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Denathrius|Remornia)\b/i, src: '/src/audio-tours/art/sire-denathrius.webp', title: 'Sire Denathrius', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Castle Nathria)\b/i, src: '/src/audio-tours/art/castle-nathria.webp', title: 'Castle Nathria', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Pelagos)\b/i, src: '/src/audio-tours/art/pelagos.webp', title: 'Pelagos, the New Arbiter', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(The Primus|Primus)\b/i, src: '/src/audio-tours/art/the-primus.webp', title: 'The Primus', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Zovaal|Banished Jailer|(?<!eternal )Jailer(?! of the Damned)|Sanctum of Domination|Sepulcher)\b/, src: '/src/audio-tours/art/zovaal.webp', title: 'Zovaal, the Jailer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Raszageth|Storm-Eater)\b/i, src: '/src/audio-tours/art/raszageth.webp', title: 'Raszageth the Storm-Eater', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vault of the Incarnates)\b/i, src: '/src/audio-tours/art/vault-of-the-incarnates.webp', title: 'Vault of the Incarnates', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sarkareth|Aberrus)\b/i, src: '/src/audio-tours/art/sarkareth.webp', title: 'Scalecommander Sarkareth', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Merithra)\b/i, src: '/src/audio-tours/art/merithra.webp', title: 'Merithra of the Dream', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\bFyrakk\b/i, src: '/src/audio-tours/art/fyrakk.webp', title: 'Fyrakk the Blazing', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Iridikron)\b/i, src: '/src/audio-tours/art/iridikron.webp', title: 'Iridikron the Stonescaled', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vyranoth)\b/i, src: '/src/audio-tours/art/vyranoth.webp', title: 'Vyranoth the Frozenheart', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Primal Incarnates|Incarnates)\b/i, src: '/src/audio-tours/art/primal-incarnates.webp', title: 'The Primal Incarnates', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gallywix|Gallagio)\b/i, src: '/src/audio-tours/art/gallywix.webp', title: 'Chrome King Gallywix', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gazlowe)\b/i, src: '/src/audio-tours/art/gazlowe.webp', title: 'Monte Gazlowe', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Undermine)\b/i, src: '/src/audio-tours/art/undermine.webp', title: 'Undermine', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ansurek|Nerub-ar)\b/i, src: '/src/audio-tours/art/queen-ansurek.webp', title: 'Queen Ansurek', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dimensius|All-Devouring)\b/i, src: '/src/audio-tours/art/dimensius.webp', title: 'Dimensius the All-Devouring', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Xal’atath|Xal'atath|Harbinger|Dark Heart)\b/i, src: '/src/audio-tours/art/xalatath.webp', title: 'Xal’atath, Harbinger of the Void', credit: 'Blizzard Entertainment', kind: 'concept' },

  // ── Tier 2: Core Iconic Heroes, Monarchs, Aspects & Character Sagas ──
  { pattern: /\b(Saurfang)\b/i, src: '/src/audio-tours/art/varok-saurfang.webp', title: 'Varok Saurfang', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Sylvanas|Ranger-General|Banshee|Dark Lady)\b/i, src: '/src/home-tour-sylvanas.webp', title: 'Sylvanas Windrunner', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Lich King|Frozen Throne|Helm of Domination)\b/i, src: '/src/home-tour-arthas.webp', title: 'The Frozen Throne', credit: 'Icecrown Citadel', kind: 'concept', allow: ctx => ctx.stop?.id !== 'tirisfal-golden-heir' && ctx.stop?.id !== 'andorhal-cursed-grain' && ctx.stop?.id !== 'stratholme-culling' && ctx.stop?.id !== 'howling-fjord-landfall' },
  { pattern: /\b(Frostmourne)\b/i, src: '/src/audio-tours/art/frostmourne.webp', title: 'Frostmourne', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Invincible)\b/i, src: '/src/audio-tours/art/invincible.webp', title: 'Invincible', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Anasterian)\b/i, src: '/src/audio-tours/art/anasterian-sunstrider.webp', title: 'King Anasterian Sunstrider', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Antonidas)\b/i, src: '/src/audio-tours/art/antonidas.webp', title: 'Archmage Antonidas', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Uther|Lightbringer)\b/i, src: '/src/audio-tours/art/uther.webp', title: 'Uther the Lightbringer', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Terenas)\b/i, src: '/src/audio-tours/art/terenas.webp', title: 'King Terenas Menethil II', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Mal’Ganis|Mal'Ganis)\b/i, src: '/src/audio-tours/art/malganis.webp', title: 'Mal’Ganis the Dreadlord', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Jaina|Proudmoore|Theramore)\b/i, src: '/src/audio-tours/art/jaina-proudmoore.webp', title: 'Jaina Proudmoore', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Stratholme)\b/i, src: '/src/audio-tours/art/stratholme.webp', title: 'Stratholme', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Arthas|Menethil)\b/i, src: '/src/audio-tours/art/arthas-prince.webp', title: 'Prince Arthas Menethil', credit: 'WoWCosmos Original Art', kind: 'character', allow: ctx => isPreFallArthas(ctx) },
  { pattern: /\b(Arthas|Menethil)\b/i, src: '/src/audio-tours/art/arthas-lich-king.webp', title: 'Arthas, the Lich King', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !isPreFallArthas(ctx) },
  { pattern: /\b(Maiev|Shadowsong)\b/i, src: '/src/audio-tours/art/maiev.webp', title: 'Maiev Shadowsong', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Illidan|Betrayer|Demon Hunters?|Illidari)\b/i, src: '/src/home-tour-illidan.webp', title: 'Illidan & the Black Temple', credit: 'WoWCosmos Original Art', kind: 'concept', allow: ctx => !ILLIDAN_PRE_OUTLAND_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Faerin(?:\s+Lothar)?|Arathi Expedition)\b/i, src: '/src/audio-tours/art/faerin-lothar.webp', title: 'Faerin Lothar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Anduin Lothar|(?<!Faerin\s)Lothar)\b/i, src: '/src/audio-tours/art/anduin-lothar.webp', title: 'Anduin Lothar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(King Llane|Llane Wrynn|Llane)\b/i, src: '/src/audio-tours/art/llane-wrynn.webp', title: 'King Llane Wrynn', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Varian Wrynn|King Varian)\b/i, src: '/src/audio-tours/art/varian-wrynn.webp', title: 'King Varian Wrynn', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Prophet Velen|Velen)\b/i, src: '/src/audio-tours/art/velen.webp', title: 'Prophet Velen', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Anduin|Shalamayne)\b/i, src: '/src/audio-tours/art/anduin-wrynn.webp', title: 'Anduin Wrynn', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !ANDUIN_YOUTH_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Liam Greymane|Liam)\b/i, src: '/src/audio-tours/art/liam-greymane.webp', title: 'Prince Liam Greymane', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Greymane)\b/i, src: '/src/audio-tours/art/genn-greymane.webp', title: 'King Genn Greymane', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Val’kyr|Val'kyr)\b/i, src: '/src/audio-tours/art/valkyr.webp', title: 'The Val’kyr', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sorcerer-Thane Thaurissan|Sorcerer-Thane)\b/i, src: '/src/audio-tours/art/sorcerer-thane-thaurissan.webp', title: 'Sorcerer-Thane Thaurissan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Modimus Anvilmar|Anvilmar)\b/i, src: '/src/audio-tours/art/modimus-anvilmar.webp', title: 'High King Modimus Anvilmar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Dagran)\b/i, src: '/src/audio-tours/art/dagran-thaurissan-ii.webp', title: 'Dagran Thaurissan II', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\bMoira(?:\s+Thaurissan)?\b/i, src: '/src/audio-tours/art/moira-thaurissan.webp', title: 'Moira Thaurissan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Magni|Diamond King)\b/i, src: '/src/audio-tours/art/magni-bronzebeard.webp', title: 'Magni Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Brann)\b/i, src: '/src/audio-tours/art/brann-bronzebeard.webp', title: 'Brann Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Muradin)\b/i, src: '/src/audio-tours/art/muradin-bronzebeard.webp', title: 'Muradin Bronzebeard', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Draka)\b/i, src: '/src/audio-tours/art/draka.webp', title: 'Draka of the Frostwolves', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Durotan)\b/i, src: '/src/audio-tours/art/durotan.webp', title: 'Durotan of the Frostwolves', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Blackmoore)\b/i, src: '/src/audio-tours/art/aedelas-blackmoore.webp', title: 'Aedelas Blackmoore', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Taretha)\b/i, src: '/src/audio-tours/art/taretha-foxton.webp', title: 'Taretha Foxton', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Durnholde)\b/i, src: '/src/audio-tours/art/durnholde-keep.webp', title: 'Durnholde Keep', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Cairne)\b/i, src: '/src/audio-tours/art/cairne-bloodhoof.webp', title: 'Cairne Bloodhoof', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\bBaine(?:\s+Bloodhoof)?\b/i, src: '/src/audio-tours/art/baine-bloodhoof.webp', title: 'Baine Bloodhoof', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Aggra)\b/i, src: '/src/audio-tours/art/aggra.webp', title: 'Aggra', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Orgrim)\b/i, src: '/src/audio-tours/art/orgrim-doomhammer.webp', title: 'Orgrim Doomhammer', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Blackhand)\b/i, src: '/src/audio-tours/art/blackhand.webp', title: 'Warlord Blackhand', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Garrosh|Hellscream)\b/i, src: '/src/audio-tours/art/garrosh-hellscream.webp', title: 'Garrosh Hellscream', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Grommash)\b/i, src: '/src/audio-tours/art/grommash-hellscream.webp', title: 'Grommash Hellscream', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vol’jin|Vol'jin|Darkspear)\b/i, src: '/src/audio-tours/art/voljin.webp', title: 'Vol’jin', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Wyrmrest Temple|Wyrmrest)\b/i, src: '/src/audio-tours/art/wyrmrest-temple.webp', title: 'Wyrmrest Temple', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Alexstrasza|Life-Binder)\b/i, src: '/src/audio-tours/art/alexstrasza.webp', title: 'Alexstrasza the Life-Binder', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Thrall|Frostwolf|World-Shaman|Doomhammer)\b/i, src: '/src/audio-tours/art/thrall.webp', title: 'Thrall, Son of Frostwolf', credit: 'Blizzard Entertainment', kind: 'character', allow: ctx => !THRALL_EARLY_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Khadgar)\b/i, src: '/src/audio-tours/art/khadgar.webp', title: 'Archmage Khadgar', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Alleria)\b/i, src: '/src/audio-tours/art/alleria-windrunner.webp', title: 'Alleria Windrunner', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Turalyon)\b/i, src: '/src/audio-tours/art/turalyon.webp', title: 'High Exarch Turalyon', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Malfurion)\b/i, src: '/src/audio-tours/art/malfurion-stormrage.webp', title: 'Malfurion Stormrage', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Tyrande|Whisperwind)\b/i, src: '/src/audio-tours/art/tyrande-whisperwind.webp', title: 'Tyrande Whisperwind', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Cenarius)\b/i, src: '/src/audio-tours/art/cenarius.webp', title: 'Cenarius, Lord of the Forest', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Malygos|Nexus)\b/i, src: '/src/audio-tours/art/malygos.webp', title: 'Malygos the Spell-Weaver', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ysera)\b/i, src: '/src/audio-tours/art/ysera.webp', title: 'Ysera the Dreamer', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nozdormu)\b/i, src: '/src/audio-tours/art/nozdormu.webp', title: 'Nozdormu the Timeless One', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Kalecgos)\b/i, src: '/src/audio-tours/art/kalecgos.webp', title: 'Kalecgos', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Wrathion)\b/i, src: '/src/audio-tours/art/wrathion.webp', title: 'Wrathion, the Black Prince', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Lor’themar|Lor'themar)\b/i, src: '/src/audio-tours/art/lorthemar-theron.webp', title: 'Lor’themar Theron', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Liadrin)\b/i, src: '/src/audio-tours/art/lady-liadrin.webp', title: 'Lady Liadrin', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Yrel)\b/i, src: '/src/audio-tours/art/yrel.webp', title: 'Exarch Yrel', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Thalyssra|Nightfallen|Nighthold)\b/i, src: '/src/audio-tours/art/thalyssra.webp', title: 'First Arcanist Thalyssra', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Bwonsamdi)\b/i, src: '/src/audio-tours/art/bwonsamdi.webp', title: 'Bwonsamdi, Loa of Death', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Rastakhan)\b/i, src: '/src/audio-tours/art/rastakhan.webp', title: 'King Rastakhan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Talanji)\b/i, src: '/src/audio-tours/art/talanji.webp', title: 'Queen Talanji', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Therazane|Stonemother)\b/i, src: '/src/audio-tours/art/therazane.webp', title: 'Therazane the Stonemother', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Taran Zhu|Shado-Pan)\b/i, src: '/src/audio-tours/art/taran-zhu.webp', title: 'Taran Zhu of the Shado-Pan', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(Shaohao)\b/i, src: '/src/audio-tours/art/emperor-shaohao.webp', title: 'Emperor Shaohao', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Locus-Walker)\b/i, src: '/src/audio-tours/art/locus-walker.webp', title: 'Locus-Walker', credit: 'Blizzard Entertainment', kind: 'character' },
  { pattern: /\b(A’dal|A'dal|Sha’tar|Sha'tar)\b/i, src: '/src/audio-tours/art/adal.webp', title: 'A’dal of the Sha’tar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ohn’ahra|Ohn'ahra)\b/i, src: '/src/audio-tours/art/ohnahra.webp', title: 'Ohn’ahra, Wind-Spirit', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Maruuk|Centaur)\b/i, src: '/src/audio-tours/art/maruuk-centaur.webp', title: 'Maruuk Centaur', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zul’jin|Zul'jin)\b/i, src: '/src/audio-tours/art/zuljin.webp', title: 'Zul’jin of the Amani', credit: 'Blizzard Entertainment', kind: 'character' },

  // ── Tier 3: Iconic Landmarks, Raids, Cities, Zones & Planes ─────────
  { pattern: /\b(Teldrassil|War of the Thorns)\b/i, src: '/src/audio-tours/art/teldrassil.webp', title: 'Teldrassil', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dark Portal)\b/i, src: '/src/audio-tours/art/dark-portal.webp', title: 'The Dark Portal', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Black Morass)\b/i, src: '/src/audio-tours/art/black-morass.webp', title: 'The Black Morass', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Well of Eternity)\b/i, src: '/src/audio-tours/art/well-of-eternity.webp', title: 'The Well of Eternity', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nordrassil|Mount Hyjal)\b/i, src: '/src/audio-tours/art/nordrassil.webp', title: 'Nordrassil & Mount Hyjal', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Amirdrassil|Bel’ameth|Bel'ameth)\b/i, src: '/src/audio-tours/art/amirdrassil.webp', title: 'Amirdrassil', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Beledar)\b/i, src: '/src/audio-tours/art/beledar.webp', title: 'Beledar, the Shifting Star', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Mereldar|Arathi)\b/i, src: '/src/audio-tours/art/mereldar.webp', title: 'Mereldar & the Arathi', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ringing Deeps|Machine Speakers)\b/i, src: '/src/audio-tours/art/ringing-deeps.webp', title: 'The Ringing Deeps', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Azj-Kahet|Nerub-ar|Ansurek)\b/i, src: '/src/audio-tours/art/azj-kahet.webp', title: 'Azj-Kahet', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dornogal|Coreway)\b/i, src: '/src/audio-tours/art/dornogal.webp', title: 'Dornogal', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tyrhold)\b/i, src: '/src/audio-tours/art/tyrhold.webp', title: 'Tyrhold', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Valdrakken)\b/i, src: '/src/audio-tours/art/valdrakken.webp', title: 'Valdrakken', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Azure Span|Blue Dragonflight|tuskarr)\b/i, src: '/src/audio-tours/art/azure-span.webp', title: 'The Azure Span', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Blackrock Mountain|Blackrock Foundry)\b/i, src: '/src/audio-tours/art/blackrock-mountain.webp', title: 'Blackrock Mountain', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Karazhan|(?<!Spellbook of )Medivh)\b/i, src: '/src/audio-tours/art/karazhan.webp', title: 'Karazhan', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Black Temple|Karabor)\b/i, src: '/src/audio-tours/art/black-temple.webp', title: 'The Black Temple', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sunwell Plateau)\b/i, src: '/src/audio-tours/art/sunwell-plateau.webp', title: 'Sunwell Plateau', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zul’Aman|Zul'Aman|Amani)\b/i, src: '/src/lore-zulaman.webp', title: 'Zul’Aman', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Sunwell|Silvermoon)\b/i, src: '/src/lore-silvermoon.webp', title: 'Silvermoon & the Sunwell', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Icecrown Citadel|Icecrown)\b/i, src: '/src/audio-tours/art/icecrown-citadel.webp', title: 'Icecrown Citadel', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Antorus|Burning Throne|Pantheon)\b/i, src: '/src/audio-tours/art/antorus.webp', title: 'Antorus, the Burning Throne', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dazar’alor|Dazar'alor|Zuldazar)\b/i, src: '/src/audio-tours/art/dazaralor.webp', title: 'Dazar’alor', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Boralus|Tiragarde|Kul Tiras)\b/i, src: '/src/audio-tours/art/boralus.webp', title: 'Boralus, Kul Tiras', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Drustvar|Heartsbane|Drust)\b/i, src: '/src/audio-tours/art/drustvar.webp', title: 'Drustvar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Stormsong|Tidesages?)\b/i, src: '/src/audio-tours/art/stormsong-valley.webp', title: 'Stormsong Valley', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nazmir)\b/i, src: '/src/audio-tours/art/nazmir.webp', title: 'Nazmir', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vol’dun|Vol'dun|Vulpera|Sethrak)\b/i, src: '/src/audio-tours/art/voldun.webp', title: 'Vol’dun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nazjatar)\b/i, src: '/src/audio-tours/art/nazjatar.webp', title: 'Nazjatar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ny’alotha|Ny'alotha|Waking City)\b/i, src: '/src/audio-tours/art/nyalotha.webp', title: 'Ny’alotha, the Waking City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dalaran)\b/i, src: '/src/audio-tours/art/dalaran.webp', title: 'Dalaran', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Suramar|Nightwell)\b/i, src: '/src/audio-tours/art/suramar.webp', title: 'Suramar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Azsuna|Farondis)\b/i, src: '/src/audio-tours/art/azsuna.webp', title: 'Azsuna', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zangarmarsh)\b/i, src: '/src/audio-tours/art/zangarmarsh.webp', title: 'Zangarmarsh', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Shattrath|Aldor|Scryers)\b/i, src: '/src/audio-tours/art/shattrath-city.webp', title: 'Shattrath City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Auchindoun|Terokkar)\b/i, src: '/src/audio-tours/art/auchindoun.webp', title: 'Auchindoun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Oshu’gun|Oshu'gun)\b/i, src: '/src/audio-tours/art/oshugun.webp', title: 'Oshu’gun', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Nagrand)\b/i, src: '/src/audio-tours/art/nagrand.webp', title: 'Nagrand', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vrykul)\b/i, src: '/src/audio-tours/art/vrykul.webp', title: 'The Vrykul', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Coldarra|Borean Tundra)\b/i, src: '/src/audio-tours/art/coldarra.webp', title: 'Coldarra & Borean Tundra', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Grizzly Hills|Vordrassil)\b/i, src: '/src/audio-tours/art/grizzly-hills.webp', title: 'Grizzly Hills', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Valley of the Four Winds|Four Winds|Stormstout)\b/i, src: '/src/audio-tours/art/valley-of-the-four-winds.webp', title: 'Valley of the Four Winds', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Townlong|Serpent’s Spine|Serpent's Spine)\b/i, src: '/src/audio-tours/art/townlong-steppes.webp', title: 'Townlong Steppes', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ashenvale|Moonwell|Sentinels)\b/i, src: '/src/audio-tours/art/ashenvale.webp', title: 'Ashenvale', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elwynn|Northshire|Goldshire)\b/i, src: '/src/audio-tours/art/elwynn-forest.webp', title: 'Elwynn Forest', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tirisfal)\b/i, src: '/src/audio-tours/art/tirisfal-glades.webp', title: 'Tirisfal Glades', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Eredath|Mac’Aree|Mac'Aree)\b/i, src: '/src/audio-tours/art/eredath.webp', title: 'Eredath, Argus', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Telogrus)\b/i, src: '/src/audio-tours/art/telogrus-rift.webp', title: 'Telogrus Rift', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Firelands|Sulfuron Keep)\b/i, src: '/src/elemental-firelands.webp', title: 'The Firelands', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vashj’ir|Vashj'ir|Throne of the Tides)\b/i, src: '/src/elemental-throne-of-the-tides.webp', title: 'Throne of the Tides', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Skywall|Al’Akir|Al'Akir|Vortex Pinnacle)\b/i, src: '/src/elemental-throne-of-the-four-winds.webp', title: 'Skywall & Throne of the Four Winds', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Deepholm|World Pillar)\b/i, src: '/src/deepholm-chart.webp', title: 'Deepholm', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Elemental Planes?)\b/i, src: '/src/audio-tours/art/elemental-plane.webp', title: 'The Elemental Planes', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Oribos|Arbiter)\b/i, src: '/src/shadowlands-oribos.webp', title: 'Oribos, the Eternal City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Bastion|Kyrian)\b/i, src: '/src/shadowlands-bastion.webp', title: 'Bastion', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Maldraxxus|Necrolords?)\b/i, src: '/src/shadowlands-maldraxxus.webp', title: 'Maldraxxus', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ardenweald|Winter Queen)\b/i, src: '/src/shadowlands-ardenweald.webp', title: 'Ardenweald', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Revendreth|Renathal)\b/i, src: '/src/shadowlands-revendreth.webp', title: 'Revendreth', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Zereth Mortis|First Ones)\b/i, src: '/src/shadowlands-zereth.webp', title: 'Zereth Mortis', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Korthia)\b/i, src: '/src/shadowlands-korthia.webp', title: 'Korthia, City of Secrets', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(The Maw|Torghast|Mawsworn)\b/i, src: '/src/shadowlands-maw.webp', title: 'The Maw & Torghast', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Vindicaar|starship|Exodar|Army of the Light)\b/i, src: '/src/home-feature-starships.webp', title: 'Dimensional Starships of the Light', credit: 'WoWCosmos Atlas', kind: 'concept' },
  { pattern: /\b(Voidstorm|Predacea)\b/i, src: '/src/lore-voidstorm.webp', title: 'The Voidstorm', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Gilneas|Worgen)\b/i, src: '/src/audio-tours/art/gilneas.webp', title: 'Gilneas', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Quel’Thalas|Quel'Thalas|Eversong|Dead Scar)\b/i, src: '/src/lore-eversong.webp', title: 'Eversong Woods', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Ironforge|Dun Morogh|Khaz Modan)\b/i, src: '/src/audio-tours/art/ironforge.webp', title: 'Ironforge, Mountain Fortress', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Wildhammer|Hinterlands|Aerie Peak|gryphons?)\b/i, src: '/src/lore-hinterlands.webp', title: 'The Hinterlands', credit: 'Warcraft Concept Art', kind: 'concept' },
  { pattern: /\b(Harandar|Haranir)\b/i, src: '/src/lore-harandar.webp', title: 'Harandar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(K’aresh|K'aresh|Ethereal)\b/i, src: '/src/lore-karesh.webp', title: 'K’aresh', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tazavesh)\b/i, src: '/src/lore-tazavesh.webp', title: 'Tazavesh', credit: 'Blizzard Entertainment', kind: 'concept' },

  // ── Tier 4: Major Capitals & Continent / Expansion Fallbacks ────────
  { pattern: /\b(Stormwind)\b/i, src: '/src/audio-tours/art/stormwind-city.webp', title: 'Stormwind City', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Orgrimmar)\b/i, src: '/src/audio-tours/art/orgrimmar.webp', title: 'Orgrimmar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Undercity|Forsaken(?!\s+blight\b))\b/i, src: '/src/audio-tours/art/undercity.webp', title: 'The Undercity', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Plaguelands|Andorhal)\b/i, src: '/src/lore-eastern-plaguelands.webp', title: 'Plaguelands of Lordaeron', credit: 'Warcraft Concept Art', kind: 'concept' },
  { pattern: /\b(Dragon Isles|Aspects)\b/i, src: '/src/audio-tours/titles/expansion-dragonflight.webp', title: 'The Dragon Isles', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Outland|Draenor|Hellfire)\b/i, src: '/src/audio-tours/titles/expansion-burning-crusade.webp', title: 'Beyond the Dark Portal', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Sundering|Maelstrom)\b/i, src: '/src/audio-tours/titles/expansion-cataclysm.webp', title: 'The Maelstrom', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Shadowlands)\b/i, src: '/src/audio-tours/titles/expansion-shadowlands.webp', title: 'The Shadowlands', credit: 'WoWCosmos Original Art', kind: 'concept', allow: ctx => !PRE_SHADOWLANDS_BFA_STOPS.has(ctx.stop?.id) },
  { pattern: /\b(Pandaria|Vale of Eternal Blossoms|Jade Forest)\b/i, src: '/src/audio-tours/titles/expansion-mists.webp', title: 'Pandaria', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Khaz Algar|Hallowfall|Radiant Song|Earthen(?!\s+Ring\b))\b/i, src: '/src/audio-tours/titles/expansion-the-war-within.webp', title: 'Khaz Algar', credit: 'WoWCosmos Original Art', kind: 'concept' },
  { pattern: /\b(Northrend|Storm Peaks|Dragonblight|Howling Fjord)\b/i, src: '/src/audio-tours/titles/expansion-wrath.webp', title: 'Northrend', credit: 'WoWCosmos Original Art', kind: 'concept' },
];

// Curated companion Warcraft books for every audio tour (shown in bottom-right 3D Companion Book & End-of-Tour recommendations).
export const tourRecommendedBooks = {
  'arthas-menethil': [
    { id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' },
    { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' },
  ],
  'bronzebeard-legacy': [
    { id: 'exploring-azeroth-northrend', title: 'Exploring Azeroth: Northrend' },
    { id: 'the-shattering', title: 'The Shattering: Prelude to Cataclysm' },
  ],
  'sylvanas-windrunner': [
    { id: 'sylvanas', title: 'Sylvanas' },
    { id: 'before-the-storm', title: 'Before the Storm' },
  ],
  'thrall-son-of-frostwolf': [
    { id: 'lord-of-the-clans', title: 'Lord of the Clans' },
    { id: 'thrall-twilight-of-the-aspects', title: 'Thrall: Twilight of the Aspects' },
  ],
  'anduin-wrynn': [
    { id: 'before-the-storm', title: 'Before the Storm' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
  'illidan-stormrage': [
    { id: 'illidan', title: 'Illidan' },
    { id: 'the-well-of-eternity', title: 'The Well of Eternity' },
  ],
  'fall-of-lordaeron': [
    { id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' },
    { id: 'ashbringer', title: 'Ashbringer' },
  ],
  'ancient-kalimdor': [
    { id: 'the-well-of-eternity', title: 'The Well of Eternity' },
    { id: 'the-sundering', title: 'The Sundering' },
  ],
  'stormwind-first-war': [
    { id: 'the-last-guardian', title: 'The Last Guardian' },
    { id: 'chronicle-volume-2', title: 'World of Warcraft: Chronicle Volume 2' },
  ],
  'shattered-outland': [
    { id: 'beyond-the-dark-portal', title: 'Beyond the Dark Portal' },
    { id: 'rise-of-the-horde', title: 'Rise of the Horde' },
  ],
  'northrend-frozen-roof': [
    { id: 'exploring-azeroth-northrend', title: 'Exploring Azeroth: Northrend' },
    { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' },
  ],
  'pandaria-mists': [
    { id: 'exploring-azeroth-pandaria', title: 'Exploring Azeroth: Pandaria' },
    { id: 'war-crimes', title: 'War Crimes' },
  ],
  'broken-isles-legion': [
    { id: 'exploring-azeroth-islands-and-isles', title: 'Exploring Azeroth: Islands and Isles' },
    { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' },
  ],
  'great-sea-empires': [
    { id: 'exploring-azeroth-islands-and-isles', title: 'Exploring Azeroth: Islands and Isles' },
    { id: 'shadows-rising', title: 'Shadows Rising' },
  ],
  'dragon-isles-awakening': [
    { id: 'the-dragonflight-codex', title: 'The Dragonflight Codex' },
    { id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' },
  ],
  'khaz-algar-worldsoul': [
    { id: 'crossroads-the-war-within-anthology', title: 'Crossroads: The War Within' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
  'realms-of-death-and-elements': [
    { id: 'grimoire-of-the-shadowlands-and-beyond', title: 'Grimoire of the Shadowlands' },
    { id: 'sylvanas', title: 'Sylvanas' },
  ],
  'great-dark-beyond': [
    { id: 'chronicle-volume-1', title: 'World of Warcraft: Chronicle Volume 1' },
    { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' },
  ],
  'expansion-classic': [
    { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' },
    { id: 'cycle-of-hatred', title: 'Cycle of Hatred' },
  ],
  'expansion-burning-crusade': [
    { id: 'beyond-the-dark-portal', title: 'Beyond the Dark Portal' },
    { id: 'illidan', title: 'Illidan' },
  ],
  'expansion-wrath': [
    { id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' },
    { id: 'exploring-azeroth-northrend', title: 'Exploring Azeroth: Northrend' },
  ],
  'expansion-cataclysm': [
    { id: 'the-shattering', title: 'The Shattering: Prelude to Cataclysm' },
    { id: 'thrall-twilight-of-the-aspects', title: 'Thrall: Twilight of the Aspects' },
  ],
  'expansion-mists': [
    { id: 'jaina-proudmoore-tides-of-war', title: 'Jaina Proudmoore: Tides of War' },
    { id: 'war-crimes', title: 'War Crimes' },
  ],
  'expansion-warlords': [
    { id: 'rise-of-the-horde', title: 'Rise of the Horde' },
    { id: 'chronicle-volume-2', title: 'World of Warcraft: Chronicle Volume 2' },
  ],
  'expansion-legion': [
    { id: 'illidan', title: 'Illidan' },
    { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' },
  ],
  'expansion-battle-for-azeroth': [
    { id: 'before-the-storm', title: 'Before the Storm' },
    { id: 'exploring-azeroth-islands-and-isles', title: 'Exploring Azeroth: Islands and Isles' },
  ],
  'expansion-shadowlands': [
    { id: 'shadows-rising', title: 'Shadows Rising' },
    { id: 'grimoire-of-the-shadowlands-and-beyond', title: 'Grimoire of the Shadowlands' },
  ],
  'expansion-dragonflight': [
    { id: 'the-dragonflight-codex', title: 'The Dragonflight Codex' },
    { id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' },
  ],
  'expansion-the-war-within': [
    { id: 'crossroads-the-war-within-anthology', title: 'Crossroads: The War Within' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
  'expansion-midnight': [
    { id: 'blood-ties', title: 'Blood Ties' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
};

export function recommendedBooksForTour(tourId, locale = getLocale()) {
  const list = tourRecommendedBooks[tourId] || [];
  return list.map(book => ({
    ...book,
    cover: `/covers/${book.id}-256.webp`,
    coverLarge: `/covers/${book.id}-512.webp`,
    href: localizePath(bookPath(book.id), locale),
  }));
}

function withBookLink(cue) {
  if (!cue) return null;
  const href = bookLibraryUrlForArt(cue.src);
  return href ? { ...cue, href } : cue;
}

export function resolveStageCue({ tour, stop, stopIndex = undefined, sentence = '', ratio = 0, placeMediaFrame = null }) {
  if (!tour || !stop) return null;
  const resolvedStopIndex = Number.isInteger(stopIndex)
    ? stopIndex
    : (tour.stops ? tour.stops.findIndex(item => item === stop || item.id === stop.id) : -1);
  const ctx = { tour, stop, stopIndex: resolvedStopIndex };
  const zoneCue = placeMediaFrame?.image
    ? {
      src: placeMediaFrame.image,
      title: placeMediaFrame.name || stop.placeName,
      credit: placeMediaFrame.credit || '',
      kind: 'concept',
    }
    : null;

  const fallback = tourFallbackArt[tour.id] || {
    src: '/src/home-hero-cosmos.webp',
    title: tour.title,
    credit: 'WoWCosmos Atlas',
    kind: 'concept',
  };

  // Beat 1 (0%–22%): Establish the location with zone concept art when available.
  if (ratio < 0.22 && zoneCue) return withBookLink(zoneCue);

  // Match the currently spoken sentence to an era-appropriate character portrait, boss, god, or landmark cue.
  const matched = sentence
    ? topicArtworkCues.find(cue => cue.pattern.test(sentence) && (!cue.allow || cue.allow(ctx)))
    : null;

  if (matched) {
    return withBookLink({ src: matched.src, title: matched.title, credit: matched.credit, kind: matched.kind });
  }

  // Prefer the current chapter's actual zone concept art over generic tour hero art to avoid out-of-era spoilers.
  if (zoneCue) return withBookLink(zoneCue);
  return withBookLink(fallback);
}

export function resolveCompanionBook({ tour, stopIndex = 0, sentence = '', locale = getLocale() } = {}) {
  if (!tour) return null;
  const books = recommendedBooksForTour(tour.id, locale);
  if (!books.length) return null;
  if (sentence && books.length > 1) {
    const lower = sentence.toLowerCase();
    const matchedBook = books.find(book =>
      book.title.toLowerCase().split(/[:\s—–-]+/).some(word => word.length > 4 && lower.includes(word)),
    );
    if (matchedBook) return matchedBook;
  }
  if (books.length > 1 && tour.stops?.length) {
    const midpoint = Math.ceil(tour.stops.length / 2);
    return stopIndex >= midpoint ? books[1] : books[0];
  }
  return books[0];
}

export function createAudioTourStage(container) {
  if (!container) {
    return { show() {}, hide() {}, clear() {}, setPaused() {}, setBook() {}, showTitleCard() {}, hideTitleCard() {} };
  }

  const slotA = container.querySelector('[data-stage-slot="a"]');
  const slotB = container.querySelector('[data-stage-slot="b"]');
  const captionTitle = container.querySelector('.audio-stage-title');
  const captionCredit = container.querySelector('.audio-stage-credit');
  const captionCta = container.querySelector('.audio-stage-cta');
  const linkEl = container.querySelector('.audio-stage-link');
  const bookDock = container.querySelector('#audio-tour-book');
  const bookImg = bookDock?.querySelector('.audio-book-cover-img');
  const bookTitle = bookDock?.querySelector('.audio-book-title');
  const bookCta = bookDock?.querySelector('.audio-book-cta');
  const titleCard = container.querySelector('#audio-tour-title-card');
  const titleCardImg = titleCard?.querySelector('.audio-title-card-img');
  const titleCardKicker = titleCard?.querySelector('.audio-title-card-kicker');
  const titleCardHeading = titleCard?.querySelector('.audio-title-card-heading');
  const titleCardMeta = titleCard?.querySelector('.audio-title-card-meta');

  let activeSlot = 0; // 0 = A, 1 = B
  let currentSrc = '';
  let currentKind = '';
  let currentOrientation = '';
  let currentBookId = '';
  let lastSwitchAt = 0;
  let pendingToken = 0;
  let queuedCue = null;
  let queueTimer = 0;
  let swapTimer = 0;
  let bookSwapTimer = 0;
  let bookToken = 0;
  let titleCardHideTimer = 0;

  function clearQueue() {
    queuedCue = null;
    if (queueTimer) {
      clearTimeout(queueTimer);
      queueTimer = 0;
    }
    if (swapTimer) {
      clearTimeout(swapTimer);
      swapTimer = 0;
    }
  }

  function commitCue(cue, orientation, hardSwap = false) {
    const nextSlot = activeSlot === 0 ? slotB : slotA;
    const prevSlot = activeSlot === 0 ? slotA : slotB;
    if (!nextSlot || !prevSlot) return;

    const nextKind = cue.kind || 'concept';
    const nextOrientation = orientation || (nextKind === 'character' ? 'portrait' : 'landscape');
    if (hardSwap) {
      prevSlot.classList.remove('is-visible');
      prevSlot.removeAttribute('src');
    }
    nextSlot.src = cue.src;
    nextSlot.alt = cue.title || '';
    nextSlot.dataset.kind = nextKind;
    container.dataset.kind = nextKind;
    container.dataset.orientation = nextOrientation;
    // Restart smooth Ken Burns drift on the incoming slot cleanly.
    nextSlot.classList.remove('is-visible');
    void nextSlot.offsetWidth;
    nextSlot.classList.add('is-visible');
    if (!hardSwap) prevSlot.classList.remove('is-visible');
    activeSlot = activeSlot === 0 ? 1 : 0;
    currentSrc = cue.src;
    currentKind = nextKind;
    currentOrientation = nextOrientation;
    lastSwitchAt = performance.now();

    if (captionTitle) captionTitle.textContent = cue.title || '';
    if (captionCredit) captionCredit.textContent = cue.credit || '';
    const hasLink = Boolean(cue.href);
    if (hasLink) {
      container.dataset.clickable = 'true';
      if (linkEl) {
        linkEl.href = cue.href;
        linkEl.setAttribute('aria-label', `${cue.title || 'Book'}: ${tr('View in Library', getLocale())}`);
        linkEl.hidden = false;
      }
      if (captionCta) {
        captionCta.textContent = `${tr('View in Library', getLocale())} ↗`;
        captionCta.hidden = false;
      }
    } else {
      delete container.dataset.clickable;
      if (linkEl) {
        linkEl.removeAttribute('href');
        linkEl.hidden = true;
      }
      if (captionCta) captionCta.hidden = true;
    }
    container.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => container.classList.add('is-active')));
  }

  function applyCue(cue, orientation) {
    const nextKind = cue.kind || 'concept';
    const nextOrientation = orientation || (nextKind === 'character' ? 'portrait' : 'landscape');
    const isVisible = !container.hidden && container.classList.contains('is-active');
    const shapeChanged = Boolean(currentSrc && isVisible && currentOrientation && currentOrientation !== nextOrientation);
    if (shapeChanged) {
      // Fade the whole frame completely out first, swap aspect ratio + image + caption while invisible, then fade cleanly back in.
      container.classList.remove('is-active');
      if (swapTimer) clearTimeout(swapTimer);
      swapTimer = setTimeout(() => {
        swapTimer = 0;
        commitCue(cue, nextOrientation, true);
      }, 560);
      return;
    }
    commitCue(cue, nextOrientation, false);
  }

  function preloadAndApply(cue) {
    const token = ++pendingToken;
    const preloader = new Image();
    preloader.decoding = 'async';
    preloader.onload = () => {
      if (token !== pendingToken) return;
      const w = preloader.naturalWidth || 0;
      const h = preloader.naturalHeight || 0;
      const orientation = w && h
        ? (w / h < 0.92 ? 'portrait' : 'landscape')
        : (cue.kind === 'character' ? 'portrait' : 'landscape');
      applyCue(cue, orientation);
    };
    preloader.onerror = () => {
      /* Keep previous artwork if an image fails to load. */
    };
    preloader.src = cue.src;
  }

  function show(cue, { force = false } = {}) {
    if (!cue?.src) {
      hide();
      return;
    }
    if (cue.src === currentSrc && !container.hidden && container.classList.contains('is-active')) {
      clearQueue();
      return;
    }
    const elapsed = performance.now() - lastSwitchAt;
    const minHoldMs = 2800;
    if (!force && currentSrc && elapsed < minHoldMs) {
      // Queue the latest cue instead of dropping it so fast dramatic beats still land cleanly.
      queuedCue = cue;
      if (!queueTimer) {
        queueTimer = setTimeout(() => {
          queueTimer = 0;
          const next = queuedCue;
          queuedCue = null;
          if (next && next.src !== currentSrc) preloadAndApply(next);
        }, Math.max(80, minHoldMs - elapsed));
      }
      return;
    }
    clearQueue();
    preloadAndApply(cue);
  }

  function setPaused(paused) {
    if (paused) container.dataset.paused = 'true';
    else delete container.dataset.paused;
  }

  function commitBook(book) {
    currentBookId = book.id;
    bookDock.href = book.href;
    bookDock.setAttribute('aria-label', `${book.title} — ${tr('Read in Library', getLocale())}`);
    if (bookImg) {
      bookImg.src = book.cover;
      bookImg.alt = book.title;
    }
    if (bookTitle) bookTitle.textContent = book.title;
    if (bookCta) bookCta.textContent = `${tr('Read in Library', getLocale())} ↗`;
    container.hidden = false;
    bookDock.hidden = false;
    requestAnimationFrame(() => bookDock.classList.add('is-visible'));
  }

  function setBook(book) {
    if (!bookDock) return;
    if (bookSwapTimer) {
      clearTimeout(bookSwapTimer);
      bookSwapTimer = 0;
    }
    if (!book?.href || !book?.cover) {
      bookToken++;
      currentBookId = '';
      bookDock.classList.remove('is-visible');
      bookSwapTimer = setTimeout(() => {
        bookSwapTimer = 0;
        if (!currentBookId) bookDock.hidden = true;
      }, 450);
      return;
    }
    if (book.id === currentBookId && !bookDock.hidden) {
      bookDock.classList.add('is-visible');
      return;
    }
    const token = ++bookToken;
    const wasVisible = Boolean(currentBookId && !bookDock.hidden && bookDock.classList.contains('is-visible'));
    const preloader = new Image();
    preloader.decoding = 'async';
    const revealNext = () => {
      if (token !== bookToken) return;
      if (wasVisible) {
        bookDock.classList.remove('is-visible');
        bookSwapTimer = setTimeout(() => {
          bookSwapTimer = 0;
          if (token !== bookToken) return;
          commitBook(book);
        }, 420);
      } else {
        commitBook(book);
      }
    };
    preloader.onload = revealNext;
    preloader.onerror = revealNext;
    preloader.src = book.cover;
  }

  function showTitleCard(tour, voice) {
    if (!titleCard || !tour) return;
    if (titleCardHideTimer) {
      clearTimeout(titleCardHideTimer);
      titleCardHideTimer = 0;
    }
    const locale = getLocale();
    const fallback = tourFallbackArt[tour.id] || { src: '/src/home-hero-cosmos.webp' };
    const categoryText = tour.category === 'expansion-story'
      ? tr('Expansion Story', locale)
      : tour.category === 'character-saga'
        ? tr('Character Saga', locale)
        : tr('World Chronicle', locale);
    if (titleCardImg) {
      titleCardImg.src = fallback.src;
      titleCardImg.alt = tr(tour.title, locale);
    }
    if (titleCardKicker) titleCardKicker.textContent = `WoWCosmos · ${categoryText}`;
    if (titleCardHeading) titleCardHeading.textContent = tr(tour.title, locale);
    if (titleCardMeta) {
      const parts = [voice?.shortName ? `Narrated by ${voice.shortName}` : '', tour.regionLabel || ''].filter(Boolean);
      titleCardMeta.textContent = parts.join(' · ');
    }
    container.hidden = false;
    titleCard.hidden = false;
    titleCard.classList.remove('is-visible');
    void titleCard.offsetWidth;
    requestAnimationFrame(() => titleCard.classList.add('is-visible'));
  }

  function hideTitleCard() {
    if (!titleCard || titleCard.hidden) return;
    titleCard.classList.remove('is-visible');
    if (titleCardHideTimer) clearTimeout(titleCardHideTimer);
    titleCardHideTimer = setTimeout(() => {
      titleCardHideTimer = 0;
      if (!titleCard.classList.contains('is-visible')) titleCard.hidden = true;
    }, 1150);
  }

  function hide() {
    clearQueue();
    pendingToken++;
    container.classList.remove('is-active');
  }

  function clear() {
    clearQueue();
    if (titleCardHideTimer) {
      clearTimeout(titleCardHideTimer);
      titleCardHideTimer = 0;
    }
    if (bookSwapTimer) {
      clearTimeout(bookSwapTimer);
      bookSwapTimer = 0;
    }
    pendingToken++;
    bookToken += 1;
    currentSrc = '';
    currentKind = '';
    currentOrientation = '';
    currentBookId = '';
    delete container.dataset.orientation;
    delete container.dataset.paused;
    container.classList.remove('is-active');
    slotA?.classList.remove('is-visible');
    slotB?.classList.remove('is-visible');
    if (titleCard) {
      titleCard.classList.remove('is-visible');
      titleCard.hidden = true;
    }
    if (bookDock) {
      bookDock.classList.remove('is-visible');
      bookDock.hidden = true;
    }
    container.hidden = true;
  }

  return { show, hide, clear, setPaused, setBook, showTitleCard, hideTitleCard };
}
