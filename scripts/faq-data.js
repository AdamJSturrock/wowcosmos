import { atlasTravelAnswers } from '../src/atlas-travel-answers.js';
import { itemPath, items } from '../src/items-data.js';
import { bookPath, defiasChainPath, storePath } from '../src/library-paths.js';
import { worldSizeAnswer, worldSizeDetails } from './faq-world-size.js';
import { questCopy, questGuides } from './quest-help-content.js';

export const faqCategories = [
  { id: 'getting-started', name: 'Start playing & subscriptions' },
  { id: 'maps-and-coordinates', name: 'Maps & coordinates' },
  { id: 'quests-and-leveling', name: 'Quests & leveling' },
  { id: 'characters-and-npcs', name: 'Characters & NPCs' },
  { id: 'travel-and-raids', name: 'Travel & raid entrances' },
  { id: 'loot-and-mounts', name: 'Loot & mounts' },
  { id: 'lore-and-world-size', name: 'Lore & world size' },
];

const travelFaqs = [...atlasTravelAnswers].flatMap(([path, record]) => {
  const map = path.split('/').at(-2);
  return record.answers
    .filter(({ question }) => question !== 'How do you attune to Onyxia’s Lair in WoW: Forever?')
    .map(({ question, answer, waypoint }) => ({
      id: `${map}-${question.toLowerCase().replaceAll(/[’']/g, '').replaceAll(/[^a-z0-9]+/g, '-').replace(/-$/, '')}`,
      category: 'travel-and-raids',
      question,
      answer,
      terms: `${map} ${waypoint || ''}`,
      explore: [['Open map and travel details', path]],
    }));
});

const itemFaqs = items.map(item => ({
  id: `get-${item.slug}`,
  category: 'loot-and-mounts',
  question: `How do you get ${item.name}?`,
  answer: item.summary,
  terms: `${item.id} ${item.kind} ${item.editionLabel} ${item.location}`,
  explore: [['Open item guide', itemPath(item)]],
}));

const lostInBattle = questGuides.find(guide => guide.id === 4921);

export const faqAnswers = [
  {
    id: 'where-is-mankriks-wife',
    category: 'quests-and-leveling',
    question: questCopy.en.lostTitle,
    answer: 'In Classic Era and WoW Forever, look beside the huts just west of the Gold Road at 49.3, 50.3 in the Barrens. Inspect the Beaten Corpse for Lost in Battle.',
    terms: lostInBattle.terms,
    explore: [['Lost in Battle quest help', lostInBattle.path]],
  },
  {
    id: 'can-you-play-wow-for-free',
    category: 'getting-started',
    question: 'Can you play World of Warcraft for free?',
    answer: 'You can play Retail WoW for free through level 20. To level further or play WoW Classic or WoW: Forever, you need an active WoW subscription or game time.',
    terms: 'starter edition cost subscription f2p trial new players level cap free classic forever',
    explore: [['Do you have to pay for WoW: Forever?', '/faq/#wow-forever-subscription'], ['How to play WoW Classic', '/faq/#wow-classic-subscription']],
    actions: [['Start the free trial', 'https://worldofwarcraft.blizzard.com/en-gb/start?seq=1']],
  },
  {
    id: 'wow-forever-subscription',
    category: 'getting-started',
    question: 'Do you have to pay for World of Warcraft: Forever?',
    answer: 'WoW: Forever is included in your existing WoW subscription or game time. There is no separate Forever subscription or required base-game purchase. Access to the Skyborne race and Zephras Isle starting experience requires the Skyborne Heroic Pack or higher.',
    terms: 'is wow forever free cost how much pay separate different subscription buy play game time included upgrade starter skyborne',
    explore: [['What is WoW: Forever?', '/faq/#what-is-wow-forever'], ['How to install WoW: Forever', '/faq/#install-wow-forever']],
  },
  {
    id: 'wow-classic-subscription',
    category: 'getting-started',
    question: 'Can you play WoW Classic with the same subscription as Retail?',
    answer: 'Yes. An active WoW subscription or paid game time covers WoW Classic, WoW: Forever and Retail through The War Within on the same WoW account. The Retail free trial is limited to Retail through level 20.',
    terms: 'does classic require subscription different separate wow classic free cost hardcore era anniversary season of discovery trial',
    explore: [['Compare the Classic versions', '/faq/#which-wow-classic'], ['Browse WoW game time', storePath]],
  },
  {
    id: 'do-i-need-to-buy-midnight',
    category: 'getting-started',
    question: 'Do I need to buy Midnight or any earlier WoW expansions?',
    answer: 'A subscription or game time includes Retail expansions through The War Within and lets you level to 80. Buy Midnight to play its campaign and reach level 90. You can start Classic or Forever with your subscription or game time.',
    terms: 'buy all every expansions older included base game retail midnight latest cap returning purchase housing',
    explore: [['Midnight campaign order', '/faq/#midnight-campaign-order'], ['Browse WoW game time and expansions', storePath]],
  },
  {
    id: 'which-wow-classic',
    category: 'getting-started',
    question: 'Which version of WoW Classic should I play?',
    answer: 'Choose Classic Era for the original level 1–60 game, Classic Hardcore for permanent death, or Season of Discovery to try new class roles and encounters. Burning Crusade Anniversary and Mists of Pandaria Classic are separate progression routes. Forever is its own reimagining of early Azeroth.',
    terms: 'classic era anniversary hardcore sod mop tbc which version realm choose patch progression servers vanilla difference forever',
    explore: [['How Classic access works', '/faq/#wow-classic-subscription'], ['Explore Classic Azeroth', '/atlas/#classic/world']],
  },
  {
    id: 'install-wow-forever',
    category: 'getting-started',
    question: 'How do I install World of Warcraft: Forever?',
    answer: 'Open the Battle.net desktop app, select World of Warcraft: Forever, then choose WoW: Forever under Game Version and click Install. If you have several WoW accounts, select the one with active game time or a subscription.',
    terms: 'download launch missing dropdown version select license region installed how to start forever',
    explore: [['Forever subscription requirements', '/faq/#wow-forever-subscription']],
  },
  {
    id: 'play-wow-forever-with-friends',
    category: 'getting-started',
    question: 'How do I play WoW: Forever with friends?',
    answer: 'Create characters in the same region, faction and ruleset as your friends. WoW: Forever keeps Horde and Alliance parties separate, and characters in different rulesets cannot group for dungeons, raids or organised PvP.',
    terms: 'cross faction cross realm friend party group pve pvp hardcore ruleset server region forever',
    explore: [['What is WoW: Forever?', '/faq/#what-is-wow-forever']],
  },
  {
    id: 'return-to-wow',
    category: 'getting-started',
    question: 'Where should I start if I haven’t played WoW in years?',
    answer: 'For an old Retail character, use the Returning Player Experience if the game offers it. The guided quests help you relearn the character, then you can follow the War Within recap toward Midnight. For a fresh character, start at Exile’s Reach and follow Dragonflight.',
    terms: 'coming back returning veteran old account subscription which expansion new character catch up',
    explore: [['Where new players start', '/faq/#where-do-new-retail-players-start'], ['What you need to play Midnight', '/faq/#do-i-need-to-buy-midnight']],
  },
  {
    id: 'what-is-wow-forever',
    category: 'getting-started',
    question: 'What is World of Warcraft: Forever?',
    answer: 'Forever is a permanent edition of WoW set in a reimagined early Azeroth. It follows the original level 1–60 journey and adds new stories and places, including Zephras Isle, the Skyborne starting zone.',
    terms: 'classic vanilla game versions edition skyborne',
    explore: [['Map of Zephras Isle', '/forever/zephras-isle/']],
  },
  {
    id: 'where-do-new-retail-players-start',
    category: 'getting-started',
    question: 'Where do new Retail players start?',
    answer: 'New players begin at Exile’s Reach, an introductory island that teaches movement, combat and questing. After Exile’s Reach, the Retail starter route takes players into Dragonflight.',
    terms: 'beginner first character tutorial starting zone exiles reach',
    explore: [['Explore the Dragon Isles', '/dragonflight/dragon-isles/']],
  },
  {
    id: 'wow-map-coordinates',
    category: 'maps-and-coordinates',
    question: 'How do WoW map coordinates work?',
    answer: 'On a zone map, the first coordinate is measured from the left and the second from the top. A pin at 40, 60 is 40% across and 60% down the map. Include the zone or map ID when sharing coordinates, since the same numbers can point to different places on different maps.',
    terms: 'coords position x y location map pin c_map',
    explore: [['Open the atlas', '/atlas/']],
  },
  {
    id: 'how-to-use-way-command',
    category: 'maps-and-coordinates',
    question: 'How do I use a /way command in WoW?',
    answer: 'Install TomTom for your WoW edition, then paste a single /way command into chat. For a route with several stops, type /ttpaste and paste the list into TomTom’s window. Each line creates a waypoint.',
    terms: 'waypoints copy paste coords coordinates tomtom route addon',
    actions: [['Download TomTom', 'https://www.curseforge.com/wow/addons/tomtom']],
  },
  {
    id: 'share-retail-map-pin',
    category: 'maps-and-coordinates',
    question: 'Can I share a map pin in Retail without an addon?',
    answer: 'Yes. In current Retail, place a pin on the world map and Shift-click it to copy a /mappin command. Anyone you send it to can paste the command into chat to recreate the pin. You can show player and cursor coordinates under Gameplay → Interface.',
    terms: 'mappin coordinates base game vanilla share copy paste waypoint',
  },
  {
    id: 'deadmines-entrance',
    category: 'maps-and-coordinates',
    question: 'Where is the entrance to the Deadmines?',
    answer: 'The entrance is in Moonbrook in southwestern Westfall. Enter the mine tunnels in town and follow them to the instance portal.',
    terms: 'dungeon location classic retail alliance cave',
    explore: [
      ['Follow the Defias Brotherhood quest chain', defiasChainPath('classic')],
      ['Westfall in Classic', '/classic/eastern-kingdoms/westfall/'],
      ['Westfall in Retail', '/midnight/eastern-kingdoms/westfall/'],
    ],
  },
  {
    id: 'chromie-time-location',
    category: 'quests-and-leveling',
    question: 'Where is Chromie, and how does Chromie Time work?',
    answer: 'In Retail, Alliance players can find Chromie by the Stormwind Embassy. Horde players can find her by the Orgrimmar Embassy in the Valley of Spirits. Eligible characters can ask her to start an older expansion’s campaign and level through its scaled content.',
    terms: 'timewalking choose expansion campaign level scaling horde alliance alts',
    explore: [
      ['Stormwind City', '/midnight/eastern-kingdoms/elwynn-forest/stormwind-city/'],
      ['Orgrimmar', '/midnight/kalimdor/durotar/orgrimmar/'],
    ],
  },
  {
    id: 'how-to-find-next-quest',
    category: 'quests-and-leveling',
    question: 'How do I find the next quest in a chain?',
    answer: 'Check the campaign chapter in your quest log and look for quests you still need to complete. In Retail, install BtWQuests with the module for your expansion to see completed quests, prerequisites and branches. If a quest giver is missing, check whether a previous quest changes the area or moves the character.',
    terms: 'questline quest chain missing npc prerequisites objectives story campaign quest giver',
    actions: [['Download BtWQuests', 'https://www.curseforge.com/wow/addons/btw-quests']],
  },
  {
    id: 'midnight-campaign-order',
    category: 'quests-and-leveling',
    question: 'What order should I play the Midnight campaign in?',
    answer: 'Start in Eversong Woods. Then complete Zul’Aman, Harandar and Arator’s Journey in whichever order you prefer. Those three storylines lead into Voidstorm.',
    terms: 'retail midnight expansion campaign leveling story order eversong zulaman harandar arator voidstorm',
    explore: [
      ['Eversong Woods', '/midnight/quelthalas/eversong-woods/'],
      ['Zul’Aman', '/midnight/quelthalas/zulaman/'],
      ['Harandar', '/midnight/quelthalas/harandar/'],
    ],
  },
  {
    id: 'onyxia-attunement-forever',
    category: 'quests-and-leveling',
    question: 'How do I unlock Onyxia’s Lair in WoW: Forever?',
    answer: 'Carry the Drakefire Amulet in your bags. Alliance players start with Helendis Riverhorn at Morgan’s Vigil in the Burning Steppes. Horde players start with Warlord Goretooth in Kargath in the Badlands. Both questlines eventually send you to Upper Blackrock Spire for the Blood of the Black Dragon Champion.',
    terms: 'raid attunement onyxias lair onyxia blackrock drakkisath dustwallow marsh ony',
    explore: [
      ['Burning Steppes', '/forever/eastern-kingdoms/burning-steppes/'],
      ['Badlands', '/forever/eastern-kingdoms/badlands/'],
      ['Dustwallow Marsh', '/forever/kalimdor/dustwallow-marsh/'],
    ],
  },
  {
    id: 'xalatath-first-appearance',
    category: 'characters-and-npcs',
    question: 'When did Xal’atath first appear in World of Warcraft?',
    answer: 'Players first encountered Xal’atath in Legion (2016), as the voice inside the Blade of the Black Empire. The dagger was the Shadow Priest artifact weapon.',
    terms: 'xalatath added debut first appearance npc patch',
    explore: [
      ['View the Blade of the Black Empire', '/models/xalatath-blade/'],
      ['Explore K’aresh', '/the-war-within/karesh/'],
    ],
  },
  {
    id: 'you-are-not-prepared',
    category: 'characters-and-npcs',
    question: 'Who says “You are not prepared!” in WoW?',
    answer: 'Illidan Stormrage says it in The Burning Crusade’s opening cinematic and during the final encounter in the Black Temple. The original raid arrived in patch 2.1 in May 2007.',
    terms: 'dialogue voice line boss quote illidan black temple tbc added',
    actions: [['Watch the opening cinematic', 'https://www.youtube.com/watch?v=IBHL_-biMrQ']],
    explore: [
      ['Black Temple map', '/atlas/retail/black-temple/'],
      ['Illidan’s Black Temple model', '/models/illidan-stormrage-black-temple/'],
    ],
  },
  {
    id: 'anduin-age-classic',
    category: 'characters-and-npcs',
    question: 'How old was Anduin Wrynn in the original WoW?',
    answer: 'Anduin was 10 years old in the original World of Warcraft. He was Stormwind’s boy king after his father, Varian, disappeared.',
    terms: 'age classic vanilla anduin prince boy king human stormwind',
    explore: [
      ['Anduin’s boy king model', '/models/anduin-boy-king/'],
      ['Stormwind City in Classic', '/classic/eastern-kingdoms/elwynn-forest/stormwind-city/'],
    ],
  },
  {
    id: 'how-old-is-illidan',
    category: 'characters-and-npcs',
    question: 'How old is Illidan Stormrage?',
    answer: 'Illidan was already over 10,000 years old by the Third War. His imprisonment alone lasted 10,000 years and ended when Tyrande freed him to fight the Burning Legion.',
    terms: 'age birth canon how long prison jail maiev third war',
    explore: [['View Illidan Stormrage', '/models/illidan-stormrage/']],
  },
  {
    id: 'how-tall-is-chromie',
    category: 'characters-and-npcs',
    question: 'How tall is Chromie in gnome form?',
    answer: 'WoWCosmos measures Chromie’s Dragonflight gnome model at about 1.17 metres, or 3 feet 10 inches. That is an in-game model measurement for this appearance. Chromie’s height in lore is unconfirmed.',
    terms: 'height npc size model units estimate chronormu visage bronze dragon',
    explore: [['Compare Chromie’s 3D model', '/models/chromie/']],
  },
  {
    id: 'azeroth-size-vs-earth',
    category: 'lore-and-world-size',
    question: 'How big is Azeroth compared with Earth?',
    answer: worldSizeAnswer,
    details: worldSizeDetails,
    terms: 'planet circumference diameter size landmass lore book chronicles canon globe how big wow world kilometers kilometres miles continent eastern kingdoms kalimdor outland northrend pandaria draenor broken isles kul tiras zandalar bastion dragon isles khaz algar quelthalas expansion dimensions map scale',
    explore: [['Explore Azeroth on the globe', '/atlas/#retail/world'], ['See the Westfall estimate', '/faq/#westfall-football-pitches'], ['Read Chronicle Volume 1', bookPath('chronicle-volume-1')]],
  },
  {
    id: 'westfall-football-pitches',
    category: 'lore-and-world-size',
    question: 'How many football pitches fit on Westfall’s map?',
    answer: 'About 950 standard football pitches fit in Westfall’s playable map frame in Warlords of Draenor. The estimate includes water and borders inside the frame.',
    terms: 'fields soccer zone area map size wow km2 how big is westfall game yards expansion',
    explore: [['See Westfall on the atlas', '/midnight/eastern-kingdoms/westfall/']],
  },
  {
    id: 'azeroth-moons',
    category: 'lore-and-world-size',
    question: 'How many moons does Azeroth have?',
    answer: 'Azeroth has two named moons, the White Lady and the Blue Child. The White Lady is the larger of the two and is associated with Elune.',
    terms: 'elune lunar satellite moon white lady blue child planets',
    explore: [
      ['The White Lady', '/midnight/worlds/moons/white-lady/'],
      ['The Blue Child', '/midnight/worlds/moons/blue-child/'],
    ],
  },
  {
    id: 'outland-and-draenor',
    category: 'lore-and-world-size',
    question: 'Is Outland the same as Draenor?',
    answer: 'Outland is what remains of the original Draenor after Ner’zhul opened portals that tore the world apart. Warlords of Draenor takes you to Draenor in an alternate timeline, before that world’s Horde crossed into Azeroth.',
    terms: 'dark portal shattered world time travel burning crusade outlands alternate draenor',
    explore: [
      ['Outland in The Burning Crusade', '/burning-crusade/outland/'],
      ['Draenor in Warlords of Draenor', '/warlords-of-draenor/draenor/'],
    ],
  },
  ...travelFaqs,
  ...itemFaqs,
];
