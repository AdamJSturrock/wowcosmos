const spireTactics = {
  388: {
    steps: [
      ['Before the pull', 'Assign crowd control or a kill target for each ogre guard.'],
      ['Tank', 'Give the party his back and keep a wall behind yourself to stop the knockback.'],
    ],
    abilities: [
      ['Knock Away', 'Throws the tank back and can send them into another pack.'],
      ['Enrage', 'Save a defensive cooldown for the harder hits near the end.'],
    ],
  },
  389: {
    steps: [
      ['Before the pull', 'Control or defeat the two nearby trolls so they cannot heal Vosh’gajin.'],
      ['Damage', 'Leave room between players to limit how many allies Hex catches.'],
    ],
    abilities: [
      ['Hex', 'Disables nearby party members caught in the effect.'],
      ['Curse of Blood', 'Have someone ready to remove the curse.'],
    ],
  },
  390: {
    steps: [
      ['Tank', 'Face Voone away from the party and establish threat before the group opens up.'],
      ['Healer', 'Expect bursts of melee damage on the tank.'],
    ],
    abilities: [
      ['Cleave', 'Melee should attack from behind Voone.'],
    ],
  },
  391: {
    steps: [
      ['Tank', 'Turn her away from the group so the frontal stun catches only you.'],
      ['Healer', 'Cleanse the poison when possible. Check whether anyone needs it for the Mother’s Milk quest first.'],
    ],
    abilities: [
      ['Crystallize', 'Stuns targets in front of Mother Smolderweb.'],
      ['Mother’s Milk', 'A poison that can periodically incapacitate its target.'],
    ],
  },
  392: {
    steps: [
      ['Before the pull', 'Bring the Roughshod Pike and Omokk’s Head to Urok’s Tribute Pile to start this optional fight.'],
      ['Healer', 'Conserve mana through the ogre waves so you have reserves when Urok appears.'],
    ],
    abilities: [
      ['Fear', 'Ranged players can stay back while the tank holds Urok away from the group.'],
    ],
  },
  393: {
    steps: [
      ['Before the pull', 'Clear the packs along his patrol before engaging the quartermaster.'],
    ],
    abilities: [
      ['Hooked Net', 'Roots players in place.'],
      ['Stun Bomb', 'Briefly stuns its targets.'],
    ],
  },
  394: {
    steps: [
      ['Before the pull', 'Plan for Gizrul to arrive as soon as Halycon falls. Start with enough health and mana for both fights.'],
      ['Damage', 'Clear the Worg Pups early. Leave a pup alive if someone is capturing one for Kibler.'],
    ],
    abilities: [
      ['Worg Pups', 'The small worgs join Halycon when you engage her.'],
    ],
  },
  395: {
    steps: [
      ['Tank', 'Hold near the entrance to the lair after Halycon dies so you can intercept Gizrul.'],
      ['Healer', 'Remove Infected Bite with a disease cleanse and keep a defensive cooldown ready for the enrage.'],
    ],
    abilities: [
      ['Infected Bite', 'Applies a disease that makes the tank more vulnerable to physical attacks.'],
      ['Fatal Bite', 'Drains health from its target and restores Gizrul’s health.'],
    ],
  },
  396: {
    steps: [
      ['Tank', 'Keep a wall behind you and Wyrmthalak facing away from the party.'],
      ['Damage', 'Save crowd control for the reinforcements that enter through the doorway.'],
    ],
    abilities: [
      ['Sweeping Slam', 'Knocks players back. Fight away from the edge and nearby packs.'],
      ['Cleave', 'Punishes players standing in front of Wyrmthalak.'],
    ],
  },
};

const depthsForeverTactics = {
  369: {
    steps: [
      ['Before the pull', 'Clear space around Gerstahn so feared players have somewhere safe to run.'],
      ['Damage', 'Prioritize interrupting Mana Burn when it targets the healer.'],
    ],
    abilities: [
      ['Psychic Scream', 'Fears players close to Gerstahn.'],
      ['Shadow Word: Pain', 'Dispel the magic damage-over-time effect when possible.'],
    ],
  },
  378: {
    steps: [
      ['Before the pull', 'Deal with Angerforge’s accompanying dwarves early in the fight.'],
      ['Tank', 'Watch the approach behind your party and pick up the reinforcements as they arrive.'],
    ],
    abilities: [
      ['Reinforcements', 'More dwarves rush in from the stairs when he is low on health.'],
    ],
  },
  387: {
    steps: [
      ['Before the pull', 'Clear the chamber and agree whether the party needs Princess Moira alive for the rescue quest.'],
      ['Tank', 'If saving Moira, keep her away from the Emperor so incidental damage does not kill her.'],
    ],
    abilities: [
      ['Hand of Thaurissan', 'Stuns the tank and adds pressure alongside his extra attacks.'],
      ['Avatar of Flame', 'Create distance while he is immune and his attacks deal more fire damage.'],
    ],
  },
};

const spireBriefing = [
  ['Outside the dungeon', 'Enter Blackrock Mountain from Searing Gorge or Burning Steppes and take the upper chain toward the Spire portal.'],
  ['Before the pull', 'Bring interrupts for the caster packs. Pick up the Roughshod Pike near the entrance if you plan to summon Urok.'],
  ['Route notes', 'Urok and Quartermaster Zigris are optional detours. Keep enough resources for both worg fights before finishing Halycon.'],
];

const spireRetailBriefing = [
  ['Outside the dungeon', 'The Blackrock Spire portal is in Blackrock Mountain, between Searing Gorge and Burning Steppes.'],
];

const depthsBriefing = [
  ['Before the pull', 'Pick a goal before heading below the mountain. The Ring of Law, relic coffers, and the Emperor are separate objectives.'],
  ['Route notes', 'The arena encounter can roll different opponents. The bar and relic vault also have encounters that require a separate trigger.'],
];

const classicSpireGuide = { briefing: spireBriefing, tactics: spireTactics };
const guides = {
  'lower-blackrock-spire': {
    classic: classicSpireGuide,
    forever: classicSpireGuide,
    retail: { briefing: spireRetailBriefing },
  },
  'blackrock-depths': { forever: { briefing: depthsBriefing, tactics: depthsForeverTactics } },
};

export function getInstanceFloorGuide({ instanceId, edition, expansionId, boss } = {}) {
  const version = edition === 'retail' && expansionId === 'classic' ? 'classic' : edition;
  const versions = Object.hasOwn(guides, instanceId) ? guides[instanceId] : null;
  const guide = versions && Object.hasOwn(versions, version) ? versions[version] : null;
  if (!guide) return null;

  const encounter = boss && guide.tactics && Object.hasOwn(guide.tactics, boss.id) ? guide.tactics[boss.id] : null;
  const steps = boss ? encounter?.steps : guide.briefing;
  if (!steps?.length) return null;

  return {
    title: encounter ? 'Encounter tactics' : 'Dungeon guide',
    edition: version === 'classic' ? 'Classic' : version === 'forever' ? 'WoW Forever' : null,
    steps,
    abilities: encounter?.abilities || [],
  };
}

function node(container, tag, text) {
  const element = container.ownerDocument.createElement(tag);
  if (text) element.textContent = text;
  return element;
}

function guideList(container, entries, label) {
  const list = node(container, 'dl');
  list.className = 'floor-atlas-guide-list';
  for (const [title, description] of entries) {
    list.append(node(container, 'dt', label(title)), node(container, 'dd', label(description)));
  }
  return list;
}

export function renderInstanceFloorGuide(container, options = {}) {
  if (!container) return false;
  const { boss, disclosure = true, label = text => text } = options;
  const guide = getInstanceFloorGuide(options);
  container.replaceChildren();
  container.hidden = !guide;
  if (!guide) return false;

  const panel = node(container, disclosure ? 'details' : 'div');
  panel.className = 'floor-atlas-guide-panel';
  if (disclosure) {
    panel.open = Boolean(boss);
    panel.append(node(container, 'summary', label(guide.title)));
  }
  if (guide.edition) {
    const version = node(container, 'p', label(guide.edition));
    version.className = 'floor-atlas-guide-version';
    panel.append(version);
  }
  if (guide.steps.length) panel.append(guideList(container, guide.steps, label));
  if (guide.abilities.length) {
    const heading = node(container, 'strong', label('Key abilities'));
    heading.className = 'floor-atlas-guide-section-title';
    panel.append(heading, guideList(container, guide.abilities, label));
  }
  container.append(panel);
  return true;
}
