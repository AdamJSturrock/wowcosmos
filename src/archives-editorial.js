export const archiveEditorial = {
  'black-temple-2020': {
    intro: 'Hurricane turns the final climb through Illidan’s Outland stronghold into a raid trailer.',
    sections: [
      {
        id: 'watch-for',
        title: 'Watch for the change of scale',
        text: 'Follow the eye from the fortress and its armies to the fighters inside. The raid makes players learn a route room by room. A trailer can collapse that route into a few cuts and make the whole assault feel like one event.',
      },
      {
        id: 'raid-route',
        title: 'Walk the route afterward',
        text: 'Find the entrance on the Shadowmoon Valley side of Outland. In the raid tour, follow the way through the sewers and up to the summit where the raid meets Illidan.',
      },
    ],
    relatedIds: ['harbingers-illidan', 'black-temple-raid-tour', 'ulduar-2026'],
    exhibitIds: ['black-temple'],
    spotlightImage: '/src/audio-tours/art/raid-black-temple-illidan.webp',
    imageAlt: 'Illidan stands in front of the Black Temple holding two luminous warglaives.',
    imagePosition: '72% 48%',
    imageCaption: 'Illidan at the Black Temple. Contextual illustration.',
  },
  'harbingers-illidan': {
    intro: 'A demon hunter recruit learns what joining the Illidari will cost before they can take the fight to the Legion.',
    sections: [{
      id: 'perspective',
      title: 'Look at Illidan from inside the temple',
      text: 'The raid asks players to bring Illidan down. This Legion short follows a recruit willing to take his orders. See the fan trailer first for the raiders’ perspective, then watch the short to see the conflict from within the Illidari.',
    }],
    relatedIds: ['black-temple-2020', 'illidan-novel'],
    exhibitIds: ['black-temple'],
    imageAlt: 'Fantasy portrait of Illidan Stormrage.',
    imageCaption: 'Illidan Stormrage. Contextual illustration.',
  },
  'illidan-novel': {
    intro: 'William King’s novel follows the Illidari during The Burning Crusade, alongside characters coming for Illidan and those willing to fight under him.',
    sections: [{
      id: 'reading-order',
      title: 'Read after Harbingers',
      text: 'The short gives you a recruit’s immediate experience. The novel has more room for Maiev’s pursuit, the Illidari’s training, and what Illidan is trying to accomplish while Outland’s factions fight over his territory.',
    }],
    relatedIds: ['harbingers-illidan', 'black-temple-raid-tour'],
    exhibitIds: ['black-temple'],
    image: '/src/audio-tours/titles/raid-black-temple.webp',
    imageCaption: 'Black Temple concept art by WoWCosmos.',
  },
  'black-temple-raid-tour': {
    sections: [{
      id: 'follow-the-raid',
      title: 'Listen with the atlas open',
      text: 'Start at the first entrance and use the atlas to keep your place after each encounter. Shade of Akama and the Reliquary of Souls mark very different parts of the structure before the route ends on the summit.',
    }],
    relatedIds: ['black-temple-2020', 'harbingers-illidan', 'illidan-novel'],
    exhibitIds: ['black-temple'],
  },
  'naxxramas-2017': {
    intro: 'This fan film looks back at the forty-player Naxxramas of original WoW.',
    sections: [{
      id: 'which-naxxramas',
      title: 'Find the original raid in the Eastern Plaguelands',
      text: 'Use the Classic atlas when matching this film to the map. The later Wrath of the Lich King incarnation is in Dragonblight, in Northrend.',
    }],
    relatedIds: ['black-temple-2020', 'ulduar-2026', 'gates-of-ahnqiraj-war-effort'],
    image: '/src/lore-eastern-plaguelands.webp',
    imageCaption: 'Eastern Plaguelands, the Classic raid’s location. Contextual illustration.',
  },
  'ulduar-2026': {
    sections: [{
      id: 'follow-the-approach',
      title: 'Follow the approach into the mountain',
      text: 'Open the Storm Peaks on the atlas to find the raid. Ulduar progresses from a siege outside to the chambers of the titan keepers, then down toward what the complex was built to contain.',
    }],
    relatedIds: ['naxxramas-2017', 'black-temple-2020'],
    image: '/src/audio-tours/titles/raid-ulduar.webp',
    imageAlt: 'Ulduar’s observatories and bridges rise from an icy mountain beneath an aurora.',
    imageCaption: 'Ulduar concept art by WoWCosmos.',
  },
  'three-sisters': {
    intro: 'Alleria asks Sylvanas and Vereesa to help reclaim Windrunner Spire. As they travel through the Ghostlands, a game from childhood gives them cover to ask questions they might otherwise avoid.',
    sections: [
      {
        id: 'childhood-game',
        title: 'Read the answers as carefully as the questions',
        text: 'The sisters play a game of two truths and a lie. Watch which memories each sister chooses and when she answers directly. The conversation is as important to the reunion as the fight at the spire.',
      },
      {
        id: 'windrunner-route',
        title: 'Continue with Alleria’s side of the story',
        text: 'Listen to A Thousand Years of War to see what changed while Alleria was away. Read Seasons afterward for a later moment when her old comrades give her a chance to stop and reflect.',
      },
    ],
    relatedIds: ['a-thousand-years-of-war', 'seasons', 'sylvanas-novel'],
    exhibitIds: ['windrunner-sisters'],
    imageAlt: 'Alleria Windrunner draws a glowing blue bow.',
    imagePosition: '50% 25%',
    imageCaption: 'Alleria Windrunner. Contextual illustration for the Windrunner exhibit.',
  },
  'seasons': {
    sections: [{
      id: 'at-the-table',
      title: 'Pay attention to what Alleria says at the table',
      text: 'This meal brings the Sons of Lothar together again. Read it after Three Sisters to compare how Alleria talks about her fears among old comrades with what she is willing to say to her family.',
    }],
    relatedIds: ['three-sisters', 'a-thousand-years-of-war', 'the-void-between'],
    exhibitIds: ['windrunner-sisters'],
  },
  'a-thousand-years-of-war': {
    intro: 'This three-part audio drama follows Alleria and Turalyon beyond Azeroth into the Army of the Light’s war against the Legion.',
    sections: [{
      id: 'when-to-listen',
      title: 'Listen before revisiting the spire',
      text: 'Alleria’s years away from Quel’Thalas help explain why the reunion in Three Sisters feels so uneasy. Start with the first part and listen in order as the couple’s paths diverge on the way to Argus.',
    }],
    relatedIds: ['three-sisters', 'seasons', 'singularity'],
    exhibitIds: ['windrunner-sisters'],
    image: '/src/audio-tours/titles/chronicle-cosmic-void.webp',
    imageCaption: 'The Cosmic Void. WoWCosmos concept art.',
  },
  'sylvanas-novel': {
    sections: [{
      id: 'family-and-memory',
      title: 'Read the reunion from Sylvanas’s side',
      text: 'The novel spends time on Sylvanas’s upbringing and the things she believed about duty before the fall of Quel’Thalas. Keep the family scenes from Three Sisters in mind as those loyalties change.',
    }],
    relatedIds: ['three-sisters', 'war-of-the-thorns', 'a-thousand-years-of-war'],
    exhibitIds: ['windrunner-sisters'],
    imageCaption: 'Sylvanas at Silvermoon. Contextual illustration.',
  },
  singularity: {
    sections: [{
      id: 'choose-an-edition',
      title: 'Choose how to follow Arator into the Void',
      text: 'Read the comic to linger on the visuals and follow the dialogue at your own pace. The motion edition adds voices and timing to the same encounter. If the family history is unfamiliar, start with Three Sisters and the Alleria audio drama.',
    }],
    relatedIds: ['a-thousand-years-of-war', 'three-sisters', 'the-void-between'],
  },
  'twilight-of-suramar': {
    sections: [{
      id: 'before-suramar',
      title: 'Read before entering Legion’s Suramar',
      text: 'Elisande faces the Legion with the Nightborne and the Nightwell at stake. Reading her decision here gives context to what players later encounter in the city and why its inhabitants respond so differently to outside help.',
    }],
    relatedIds: ['fault-lines', 'a-mountain-divided', 'tomb-of-sargeras-audio'],
  },
  mechagon: {
    sections: [{
      id: 'from-rumor-to-dungeon',
      title: 'Read the search, then explore the city',
      text: 'Start with Kervo’s discovery and then open Mechagon Island. Operation: Mechagon takes you from the surface into the mechanized city, where the comic’s ideas about replacing flesh with machinery become dungeon encounters.',
    }],
    relatedIds: ['the-speaker', 'azeroth-interiors'],
  },
  'tomb-of-sargeras-audio': {
    sections: [{
      id: 'legion-prologue',
      title: 'Listen before the Broken Shore assault',
      text: 'Follow Gul’dan and Khadgar to hear how the Tomb became the focus of the Legion’s return. The Broken Shore on the atlas shows why the Tomb and the island around it matter to the invasion.',
    }],
    relatedIds: ['twilight-of-suramar', 'harbingers-illidan', 'a-thousand-years-of-war'],
    image: '/src/audio-tours/titles/raid-tomb-of-sargeras.webp',
    imageAlt: 'Fel light breaks through the roof of a spired tomb on the Broken Shore.',
    imageCaption: 'Tomb of Sargeras concept art by WoWCosmos.',
  },
  'the-burdens-of-shaohao': {
    sections: [{
      id: 'shaohao-route',
      title: 'Follow the emperor across Pandaria',
      text: 'Start with the Jade Serpent and watch how the emperor’s tests change as he travels. Keep the Jade Forest, Krasarang Wilds, and Kun-Lai Summit on your map to connect the settings to the stories players still encounter there.',
    }],
    relatedIds: ['li-lis-travel-journal', 'pearl-of-pandaria'],
    exhibitIds: ['stories-of-pandaria'],
    imageCaption: 'Emperor Shaohao. Contextual illustration.',
  },
  'li-lis-travel-journal': {
    intro: 'Start on the Wandering Isle and follow Li Li Stormstout’s account of the places and people she encounters in Pandaria.',
    sections: [{
      id: 'three-journal-stops',
      title: 'Pick a chapter by place',
      text: 'Start in the Valley of the Four Winds with the farms and the Pools of Purity, then head to Krasarang Wilds to meet the anglers. Li Li’s accounts give those places the perspective of a traveler who is seeing them for the first time.',
    }],
    relatedIds: ['pearl-of-pandaria', 'the-burdens-of-shaohao'],
    exhibitIds: ['stories-of-pandaria'],
    imageAlt: 'Illustrated atlas map of Pandaria.',
    imageCaption: 'Pandaria from the WoWCosmos atlas.',
  },
  'pearl-of-pandaria': {
    sections: [{
      id: 'first-adventure',
      title: 'Read before following Li Li’s journal',
      text: 'The search for her uncle and the pearl is a complete adventure on its own. The journal is the next stop if you want to follow what Li Li notices once she can explore Pandaria for herself.',
    }],
    relatedIds: ['li-lis-travel-journal', 'the-burdens-of-shaohao'],
    exhibitIds: ['stories-of-pandaria'],
  },
  'doom-of-karesh-text': {
    sections: [{
      id: 'before-the-ruins',
      title: 'Read K’aresh before visiting its ruins',
      text: 'Start with the characters living on K’aresh before Dimensius arrives. Then open K’aresh on the atlas to see what remains. The corresponding audio edition is useful if you want to keep exploring while the story plays.',
    }],
    relatedIds: ['doom-of-karesh-audio', 'the-void-between'],
  },
  'doom-of-karesh-audio': {
    sections: [{
      id: 'listen-and-explore',
      title: 'Keep K’aresh open while listening',
      text: 'The recorded story gives the atlas a before picture. Listen for what the K’areshi are trying to preserve, then visit the shattered world to see the aftermath of Dimensius’s arrival.',
    }],
    relatedIds: ['doom-of-karesh-text', 'a-thousand-years-of-war'],
  },
  'dark-legacy-comics': {
    sections: [{
      id: 'where-to-start',
      title: 'Start with a situation you recognize',
      text: 'Open the strip index and pick a raid or guild mishap that sounds familiar. The joke often comes from what players do once the game’s rules collide with cooperation, impatience, or a chaotic voice chat.',
    }],
    relatedIds: ['warsong-gulch-experience', 'classic-launch-experience', 'looking-for-group'],
  },
  'the-remarkable-life-of-ibelin': {
    sections: [{
      id: 'the-community-story',
      title: 'Watch for the relationships behind the avatars',
      text: 'The animated scenes and saved conversations reconstruct parts of a role-playing community through its members’ memories. Follow it with the official Looking for Group documentary for a wider view of the game’s early social history.',
    }],
    relatedIds: ['looking-for-group-documentary', 'the-guild', 'running-of-the-gnomes'],
  },
  'gates-of-ahnqiraj-war-effort': {
    sections: [{
      id: 'shared-effort',
      title: 'Follow the war effort from supplies to Silithus',
      text: 'The gate opening depended on both realm-wide donations and the quest for the Scepter of the Shifting Sands. Find the two raids beyond the gates, then read how Classic’s engineers prepared for players to gather there again.',
    }],
    relatedIds: ['recreating-ahnqiraj', 'naxxramas-2017'],
    image: '/src/audio-tours/titles/raid-temple-of-ahnqiraj.webp',
    imageCaption: 'Temple of Ahn’Qiraj concept art by WoWCosmos.',
  },
};
