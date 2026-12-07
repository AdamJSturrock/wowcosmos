/**
 * Named content-patch events that sit between expansion launches on the timeline.
 * Each is a compact two-phase replay whose camera lands on the zone where the
 * patch's headline content was added. Expansion launch events (x.0) live in
 * `launch-events-data.js`.
 */

const KIND_COLOR = '#f0c869';

function patchEvent(id, patch, expansionId, year, title, subtitle, accent, phases) {
  const zones = [];
  const zoneByKey = new Map();
  const built = phases.map(([phaseTitle, caption, focus, label], i) => {
    const tStart = i === 0 ? 0 : 0.5;
    const tEnd = i === 0 ? 0.5 : 1;
    if (focus.zone) {
      const zoneKey = `${focus.region || ''}:${focus.zone}`;
      const existing = zoneByKey.get(zoneKey);
      if (existing) {
        // Same zone across both phases: keep a single non-overlapping hotspot labeled with the headline target.
        existing.label = `${label} · Patch ${patch}`;
        existing.tEnd = 1;
      } else {
        const entry = {
          id: `${id}-${i}`,
          label: `${label} · Patch ${patch}`,
          region: focus.region,
          zone: focus.zone,
          kind: 'rally',
          tStart,
          tEnd: 1,
          color: accent || KIND_COLOR,
          primary: true,
        };
        zoneByKey.set(zoneKey, entry);
        zones.push(entry);
      }
    }
    return {
      id: `${id}-phase-${i + 1}`,
      title: phaseTitle,
      tStart,
      tEnd,
      caption,
      tint: accent,
      tintOpacity: 0.1,
      cameraFocus: { ...focus },
      jumpTarget: { region: focus.region, zone: focus.zone, label },
    };
  });
  return {
    id,
    patch,
    expansionId,
    fromExpansionId: null,
    year,
    title,
    subtitle,
    tier: 'focused',
    accent,
    durationSec: 20,
    phases: built,
    zones,
    routes: [],
    movingMonuments: [],
    isPatch: true,
  };
}

export const PATCH_EVENTS = [
  patchEvent('patch-1-6', '1.6', 'classic', 2005, 'Assault on Blackwing Lair', 'Nefarian’s Throne Opens', '#e0653a', [
    ['The Dragonmaw Gate Falls', 'Blackwing Lair opens atop Blackrock Mountain as Nefarian’s drakonid forces are exposed for the first time.', { region: 'eastern-kingdoms', zone: 'burning-steppes', scale: 2.0 }, 'Burning Steppes'],
    ['Raiders Storm the Spire', 'Forty-player raids break into Blackrock Spire’s upper reaches to challenge the black dragonflight’s heir.', { region: 'eastern-kingdoms', zone: 'burning-steppes', scale: 2.4 }, 'Blackrock Mountain'],
  ]),
  patchEvent('patch-1-7', '1.7', 'classic', 2005, 'Rise of the Blood God', 'Zul’Gurub Awakens', '#b8302a', [
    ['Hakkar Stirs', 'The Gurubashi trolls’ ancient blood ritual reaches its peak as Hakkar the Soulflayer rises in Zul’Gurub.', { region: 'eastern-kingdoms', scale: 1.5 }, 'Stranglethorn Vale'],
    ['The Jungle Raid', 'Twenty-player raiders enter the jungle ruins to end the Blood God’s hold on the Gurubashi.', { region: 'eastern-kingdoms', scale: 1.8 }, 'Zul’Gurub'],
  ]),
  patchEvent('patch-2-1', '2.1', 'burning-crusade', 2007, 'The Black Temple', 'Illidan’s Fortress Revealed', '#69d27a', [
    ['Shadowmoon Valley Darkens', 'Illidan Stormrage’s Black Temple opens above Shadowmoon Valley, guarded by his Illidari and the Naga.', { region: 'outland', zone: 'shadowmoon-valley', scale: 1.9 }, 'Shadowmoon Valley'],
    ['The Betrayer’s Throne', 'Raiders battle through the temple’s halls to confront Illidan, the Betrayer, himself.', { region: 'outland', zone: 'shadowmoon-valley', scale: 2.3 }, 'Black Temple'],
  ]),
  patchEvent('patch-2-4', '2.4', 'burning-crusade', 2008, 'Fury of the Sunwell', 'Isle of Quel’Danas', '#f2c75a', [
    ['The Shattered Sun Offensive', 'Alliance and Horde strike the Isle of Quel’Danas, off the northern shore of Eversong Woods.', { region: 'quelthalas', zone: 'isle-of-queldanas', scale: 2.0 }, 'Isle of Quel’Danas'],
    ['The Sunwell Plateau', 'The Sunwell’s plateau opens for the final battle against Kil’jaeden’s forces.', { region: 'quelthalas', zone: 'isle-of-queldanas', scale: 2.5 }, 'Sunwell Plateau'],
  ]),
  patchEvent('patch-3-1', '3.1', 'wrath', 2009, 'Secrets of Ulduar', 'The Titan City Opens', '#6ab8ff', [
    ['The Storm Peaks Rumble', 'The Storm Peaks cracks open as the Titan city of Ulduar reveals its halls to the world.', { region: 'northrend', zone: 'the-storm-peaks', scale: 1.8 }, 'The Storm Peaks'],
    ['Yogg-Saron’s Prison', 'Raiders descend into the city to confront Yogg-Saron, the Old God sealed below.', { region: 'northrend', zone: 'the-storm-peaks', scale: 2.3 }, 'Ulduar'],
  ]),
  patchEvent('patch-3-2', '3.2', 'wrath', 2009, 'Call of the Crusade', 'The Argent Tournament', '#f0d98a', [
    ['The Argent Tournament Grounds', 'Banners rise in Icecrown as champions from every race arrive for the Argent Tournament.', { region: 'northrend', zone: 'icecrown', scale: 1.8 }, 'Icecrown'],
    ['The Crusaders’ Coliseum', 'The Crusaders’ Coliseum hosts the Trial of the Crusader and the Trial of the Champion.', { region: 'northrend', zone: 'icecrown', scale: 2.2 }, 'Crusaders’ Coliseum'],
  ]),
  patchEvent('patch-3-3', '3.3', 'wrath', 2009, 'Fall of the Lich King', 'Icecrown Citadel', '#8fd8ff', [
    ['The Frozen Throne Awaits', 'Icecrown Citadel opens, the seat of the Lich King, towering above Northrend.', { region: 'northrend', zone: 'icecrown', scale: 2.2 }, 'Icecrown Citadel'],
    ['The Fall of Arthas', 'The final push on Arthas Menethil atop the Frozen Throne, and the Halls of Reflection.', { region: 'northrend', zone: 'icecrown', scale: 2.6 }, 'The Frozen Throne'],
  ]),
  patchEvent('patch-4-2', '4.2', 'cataclysm', 2011, 'Rage of the Firelands', 'Ragnaros Returns', '#ff7a30', [
    ['Mount Hyjal Burns', 'Ragnaros’s elementals invade Mount Hyjal, setting the ancient grove ablaze.', { region: 'kalimdor', zone: 'mount-hyjal', scale: 1.9 }, 'Mount Hyjal'],
    ['Into the Firelands', 'Druids of the Flame and raiders push into the Firelands to end Ragnaros’s reign.', { region: 'kalimdor', zone: 'mount-hyjal', scale: 2.4 }, 'The Firelands'],
  ]),
  patchEvent('patch-4-3', '4.3', 'cataclysm', 2011, 'Hour of Twilight', 'Dragon Soul', '#c08aff', [
    ['The Caverns of Time', 'Time-travel through the Caverns of Time in Tanaris reveals the fate of Deathwing.', { region: 'kalimdor', zone: 'tanaris', scale: 1.9 }, 'Caverns of Time'],
    ['The Dragon Soul', 'Raiders assault Wyrmrest Temple to claim the Dragon Soul and end Deathwing.', { region: 'kalimdor', zone: 'tanaris', scale: 2.4 }, 'Dragon Soul'],
  ]),
  patchEvent('patch-5-1', '5.1', 'mists', 2012, 'Landfall', 'Alliance and Horde Land', '#ff7a5a', [
    ['Fleets Reach Krasarang', 'Alliance and Horde war fleets land on Krasarang Wilds’ shores to claim the continent.', { region: 'pandaria', zone: 'krasarang-wilds', scale: 1.8 }, 'Krasarang Wilds'],
    ['Domination Point and Lion’s Landing', 'Competing faction bases rise as the scramble for Pandaria begins.', { region: 'pandaria', zone: 'krasarang-wilds', scale: 2.2 }, 'Faction Bases'],
  ]),
  patchEvent('patch-5-2', '5.2', 'mists', 2013, 'The Thunder King', 'Isle of Thunder', '#6ad0ff', [
    ['The Isle of Thunder', 'A storm-lashed island north of Pandaria is revealed as both factions race to claim it.', { region: 'pandaria', zone: 'isle-of-thunder', scale: 1.9 }, 'Isle of Thunder'],
    ['Throne of Thunder', 'Raiders storm Lei Shen’s throne, the Thunder King risen again.', { region: 'pandaria', zone: 'isle-of-thunder', scale: 2.3 }, 'Throne of Thunder'],
  ]),
  patchEvent('patch-5-3', '5.3', 'mists', 2013, 'Escalation', 'Arena of Annihilation', '#ff9a5a', [
    ['The Vale at War', 'War spreads through the Vale of Eternal Blossoms as both factions escalate their fight for Pandaria.', { region: 'pandaria', zone: 'vale-of-eternal-blossoms', scale: 1.8 }, 'Vale of Eternal Blossoms'],
    ['The Arena of Annihilation', 'Pandaren fighters and brawlers battle for glory as the war grinds on.', { region: 'pandaria', zone: 'vale-of-eternal-blossoms', scale: 2.2 }, 'Arena of Annihilation'],
  ]),
  patchEvent('patch-5-4', '5.4', 'mists', 2013, 'Siege of Orgrimmar', 'The Warchief’s Fall', '#d84a3a', [
    ['The Alliance and Horde Rebels March', 'Vol’jin’s Darkspear rebellion and Alliance forces assemble outside corrupted Orgrimmar.', { region: 'pandaria', zone: 'vale-of-eternal-blossoms', scale: 1.9 }, 'Vale of Eternal Blossoms'],
    ['Garrosh Hellscream', 'Raiders storm Orgrimmar’s halls to end Garrosh’s reign and the Sha-tainted war.', { region: 'pandaria', zone: 'vale-of-eternal-blossoms', scale: 2.4 }, 'Siege of Orgrimmar'],
  ]),
  patchEvent('patch-6-2', '6.2', 'warlords', 2015, 'Fury of Hellfire', 'Tanaan Jungle', '#7aff6a', [
    ['Tanaan Jungle Opens', 'The Iron Horde’s forge world, Tanaan Jungle, opens to the Alliance and Horde.', { region: 'draenor', zone: 'tanaan-jungle', scale: 1.8 }, 'Tanaan Jungle'],
    ['Hellfire Citadel', 'Raiders storm Hellfire Citadel to end Archimonde’s plan and the Legion’s return.', { region: 'draenor', zone: 'tanaan-jungle', scale: 2.3 }, 'Hellfire Citadel'],
  ]),
  patchEvent('patch-7-1', '7.1', 'legion', 2016, 'Return to Karazhan', 'Medivh’s Tower', '#b58aff', [
    ['Karazhan Reopens', 'Medivh’s tower rises in Deadwind Pass, haunted by echoes of a long-forgotten opera.', { region: 'eastern-kingdoms', zone: 'deadwind-pass', scale: 2.0 }, 'Deadwind Pass'],
    ['The Guardian’s Legacy', 'Adventurers climb the haunted halls and the tower’s secrets as the Legion stirs.', { region: 'eastern-kingdoms', zone: 'deadwind-pass', scale: 2.5 }, 'Karazhan'],
  ]),
  patchEvent('patch-7-2', '7.2', 'legion', 2017, 'The Tomb of Sargeras', 'Broken Shore Reclaimed', '#7aff80', [
    ['The Broken Shore', 'Alliance and Horde reclaim the Broken Shore and its Legion-held keeps.', { region: 'broken-isles', zone: 'broken-shore', scale: 1.9 }, 'Broken Shore'],
    ['The Tomb Opens', 'The Tomb of Sargeras opens, the final prison of the Dark Titan.', { region: 'broken-isles', zone: 'broken-shore', scale: 2.4 }, 'Tomb of Sargeras'],
  ]),
  patchEvent('patch-7-3', '7.3', 'legion', 2017, 'Shadows of Argus', 'Homeworld of the Eredar', '#a2ff6a', [
    ['Krokuun', 'The Vindicaar lands on Argus, the Legion’s broken homeworld, in the corrupted wastes of Krokuun.', { region: 'argus', zone: 'krokuun', scale: 1.8 }, 'Krokuun'],
    ['Antorus, the Burning Throne', 'Raiders storm Antorus to end Sargeras’s hold over the Legion.', { region: 'argus', zone: 'antoran-wastes', scale: 2.0 }, 'Antoran Wastes'],
  ]),
  patchEvent('patch-8-1', '8.1', 'battle-for-azeroth', 2018, 'Tides of Vengeance', 'War of the Tides', '#ff6a4a', [
    ['Battle of Dazar’alor', 'Alliance forces assault the Zandalari capital as the Horde defend Zuldazar.', { region: 'zandalar', zone: 'zuldazar', scale: 1.8 }, 'Zuldazar'],
    ['Boralus Besieged', 'The Horde brings the fight to Kul Tiras and its great harbor city.', { region: 'kul-tiras', zone: 'tiragarde-sound', scale: 1.8 }, 'Tiragarde Sound'],
  ]),
  patchEvent('patch-8-2', '8.2', 'battle-for-azeroth', 2019, 'Rise of Azshara', 'Nazjatar and Mechagon', '#4ad0ff', [
    ['Nazjatar', 'The sunken naga kingdom of Nazjatar surfaces as Queen Azshara returns.', { region: 'nazjatar', view: 'region' }, 'Nazjatar'],
    ['Mechagon', 'The gnomish island of Mechagon opens beside the rising sea.', { region: 'kul-tiras', zone: 'mechagon-island', scale: 2.0 }, 'Mechagon Island'],
  ]),
  patchEvent('patch-8-3', '8.3', 'battle-for-azeroth', 2020, 'Visions of N’Zoth', 'Corrupted Uldum', '#b06aff', [
    ['Uldum and Vale Corrupted', 'N’Zoth’s Old God corruption spreads to Uldum and the Vale of Eternal Blossoms.', { region: 'kalimdor', zone: 'uldum', scale: 1.8 }, 'Uldum'],
    ['Visions of Madness', 'Heroes face Horrific Visions in Stormwind and Orgrimmar before the Ny’alotha raid.', { region: 'pandaria', zone: 'vale-of-eternal-blossoms', scale: 1.8 }, 'Vale of Eternal Blossoms'],
  ]),
  patchEvent('patch-9-1', '9.1', 'shadowlands', 2021, 'Chains of Domination', 'Korthia and the Maw', '#6ad8ff', [
    ['The Maw', 'The Jailer’s domain, the Maw, deepens as Sanctum of Domination is revealed.', { region: 'shadowlands', zone: 'the-maw', scale: 1.8 }, 'The Maw'],
    ['Korthia', 'The new zone of Korthia reveals the Archivists’ Lost Library and its secrets.', { region: 'shadowlands', zone: 'korthia', scale: 1.9 }, 'Korthia'],
  ]),
  patchEvent('patch-9-2', '9.2', 'shadowlands', 2022, 'Eternity’s End', 'Zereth Mortis', '#ffd86a', [
    ['Zereth Mortis', 'The Shadowlands’ source, the First Ones’ homeland, opens as Zereth Mortis.', { region: 'shadowlands', zone: 'zereth-mortis', scale: 1.8 }, 'Zereth Mortis'],
    ['Sepulcher of the First Ones', 'Raiders confront the Jailer at the Sepulcher of the First Ones.', { region: 'shadowlands', zone: 'zereth-mortis', scale: 2.2 }, 'Sepulcher of the First Ones'],
  ]),
  patchEvent('patch-10-1', '10.1', 'dragonflight', 2023, 'Embers of Neltharion', 'Zaralek Cavern', '#ff7a4a', [
    ['Zaralek Cavern', 'A vast underground cavern beneath the Dragon Isles opens, home to Loamm, Obsidian Citadel and more.', { region: 'dragon-isles', zone: 'zaralek-cavern', scale: 1.9 }, 'Zaralek Cavern'],
    ['Aberrus', 'Raiders brave Aberrus, the Shadowed Crucible, the last forge of Neltharion.', { region: 'dragon-isles', zone: 'zaralek-cavern', scale: 2.3 }, 'Aberrus'],
  ]),
  patchEvent('patch-10-2', '10.2', 'dragonflight', 2023, 'Guardians of the Dream', 'Return to the Emerald Dream', '#4aff9a', [
    ['The Dream Reopens', 'The druids’ dream realm reopens under threat from Fyrakk and the Nightmare.', { region: 'dragon-isles', zone: 'amirdrassil', scale: 1.8 }, 'Amirdrassil'],
    ['Amirdrassil', 'Raiders defend the new World Tree against Fyrakk in Amirdrassil.', { region: 'dragon-isles', zone: 'amirdrassil', scale: 2.4 }, 'Amirdrassil, the Dream’s Hope'],
  ]),
  patchEvent('patch-11-1', '11.1', 'the-war-within', 2025, 'Undermined', 'Undermine', '#ffc84a', [
    ['Undermine', 'The goblin capital of Undermine, ruled by the cartels, opens to adventurers.', { region: 'khaz-algar', zone: 'undermine', scale: 1.9 }, 'Undermine'],
    ['Liberation of Undermine', 'Raiders take on the Cartels of Undermine in a high-octane raid.', { region: 'khaz-algar', zone: 'undermine', scale: 2.3 }, 'Liberation of Undermine'],
  ]),
  patchEvent('patch-11-2', '11.2', 'the-war-within', 2025, 'Ghosts of K’aresh', 'K’aresh', '#b87aff', [
    ['The Path to K’aresh', 'A portal from Dornogal leads to K’aresh, the shattered homeworld of the ethereals, as the Void’s threat grows.', { region: 'khaz-algar', zone: 'isle-of-dorn', scale: 1.8 }, 'Isle of Dorn'],
    ['Manaforge Omega', 'Raiders storm Manaforge Omega to stop the Void-corrupted forces.', { region: 'khaz-algar', zone: 'isle-of-dorn', scale: 2.3 }, 'Manaforge Omega'],
  ]),
];
