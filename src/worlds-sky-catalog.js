const darkPortal = ['Beyond the Dark Portal, chapter 16', 'https://www.simonandschuster.com/books/World-of-Warcraft-Beyond-the-Dark-Portal/Aaron-Rosenberg/WORLD-OF-WARCRAFT/9781668289594'];
export const outlandSkyLoreSource = ['Beyond the Dark Portal, p. 418', darkPortal[1]];
export const mardumSkyImage = ['Mardum’s sky in-game', 'https://wow.zamimg.com/uploads/screenshots/normal/569962-.jpg'];

const doomOfKaresh = ['The Doom of K’aresh, chapter 3', 'https://blz-contentstack-assets.akamaized.net/v3/assets/blt3452e3b114fab0cd/blte78b568064cc8b3e/686741316616e57623594461/WOW_Karesh_EN.pdf?pubDate=20250708'];
const bloodTies = ['Blood Ties, Christie Golden', 'https://www.penguinrandomhouse.com/books/538376/blood-ties-world-of-warcraft-midnight-by-christie-golden/'];
const illidan = ['Illidan, William King', 'https://www.penguinrandomhouse.com/books/251956/world-of-warcraft-illidan-by-william-king/'];
const catalog = [
  {
    id: 'stars',
    label: 'Stars',
    entries: [
      ['Draenor’s sun', 'Khadgar sees a dull red sun in a vision of Draenor in The Last Guardian. The arakkoa harnessed sunlight to power their devices.',
        [['The Last Guardian, pp. 144 and 405', 'https://warcraft.wiki.gg/wiki/Sun#Draenor'], ['Spires of the Betrayer', 'https://warcraft.wiki.gg/wiki/Spires_of_the_Betrayer']], 'draenor-sun'],
      ['Argus’ early sun', 'A memory shared with Alleria shows the worldsoul of Argus finding warmth near an unnamed sun. The world forms around the worldsoul as it grows. The account gives the sun’s place in Argus’ formation.',
        [['The Emerald Star, p. 25', 'https://bnetcmsus-a.akamaihd.net/cms/template_resource/U5IQKY6K35271505861653212.pdf#page=25']], 'argus-sun'],
      ['Nathreza’s green sun', 'Illidan describes a tiny green sun orbiting Nathreza every few minutes, alongside dozens of small moons. Its current fate is unknown.', [illidan], 'nathreza-sun'],
      ['Tarratus’ sun', 'The keystone from Antorus describes the prison world of Tarratus and its unusually radiant sun. The star’s name and the system’s location are unknown.',
        [['Tarratus Keystone', 'https://www.wowhead.com/item=151958/tarratus-keystone']], 'tarratus-sun'],
      ['Meter and Ti’meter', 'These twin suns lit K’aresh before Dimensius consumed them. The K’areshi held off the Void beneath barriers that became their only source of light and warmth.', [doomOfKaresh]],
      ['Shadowmoon star lore', 'Seer Kazal names the blazing star, chill star, Destroyer’s star and battle star in Draenor’s skies. Each has a different omen in Shadowmoon astrology. The atlas colours mark the different tales.',
        [['Blazing star', 'https://www.wowhead.com/quest=39020/a-burning-path-through-time'], ['Chill star', 'https://www.wowhead.com/quest=39021/a-frozen-path-through-time'], ['Destroyer’s star', 'https://warcraft.wiki.gg/wiki/A_Shattered_Path_Through_Time_(Warlords_of_Draenor)'], ['Battle star', 'https://warcraft.wiki.gg/wiki/A_Call_to_Battle_(Warlords_of_Draenor)']], 'shadowmoon-star-lore'],
    ],
  },
  {
    id: 'constellations',
    label: 'Constellations',
    entries: [
      ['Turalyon’s Hammer', 'Khadgar names this constellation while on Draenor. Arator points it out above Silvermoon in A Whisper of Warning, and Blood Ties describes it as barely visible from Outland. The atlas shows an illustrative pattern.',
        [darkPortal, ['A Whisper of Warning, p. 26', 'https://bnetcmsus-a.akamaihd.net/cms/template_resource/1PZND2M7A5OY1714690946816.pdf#page=26'], bloodTies], 'turalyons-hammer'],
      ['The Staff, the Tome and the Seer', 'Medivh’s charts name three patterns in Draenor’s sky. Every 547 years, a reddish point appears inside the Tome, a comet crosses the Staff and a full moon aligns with the Seer.', [darkPortal], 'draenor-constellations'],
      ['A Nightborne constellation', 'The Stars’ Design describes a spellblade patterned after a cherished Nightborne constellation. The item leaves the constellation unnamed.',
        [['The Stars’ Design', 'https://www.wowhead.com/item=139559/the-stars-design']]],
      ['Ysera’s constellation', 'Stars take the shape of a dragon as Ysera’s spirit rises above the Temple of Elune in Val’sharah.',
        [['Blizzard’s Val’sharah cinematic', 'https://www.youtube.com/watch?v=P4lRZ3mJQOM']]],
      ['The Bear', 'The licensed Warcraft RPG mentions the Bear in its description of a furbolg amulet. This entry comes from the tabletop sourcebook.',
        [['Magic & Mayhem, p. 127', 'https://public.ds003.info/wcbooks/rpg/Warcraft%20RPG%20-%20Magic%20_%20Mayhem.pdf']]],
      ['Halls of Lightning star patterns', 'Astronomical artwork appears in the Halls of Lightning, including the celestial display at Loken’s throne. The patterns in the dungeon have no established in-universe names.',
        [['Loken’s celestial display', 'https://warcraft.wiki.gg/wiki/Terrestrial_Watchtower']]],
      ['Shadowmoon alignments', 'Seer Kazal describes the sign of the emissary and alignments associated with arena combat, Apexis crystals and unusually capable small creatures.',
        [['Emissary of War', 'https://warcraft.wiki.gg/wiki/Emissary_of_War_(Warlords_of_Draenor)'], ['Seer Kazal’s other omens', 'https://warcraft.wiki.gg/wiki/Constellation#Seer_Kazal']], 'shadowmoon-alignments'],
    ],
  },
  {
    id: 'comets',
    label: 'Comets',
    entries: [
      ['An’shuul, the Cosmic Wanderer', 'Beacon to the Beyond opens gates to the Void and redirects An’shuul’s orbit. Screams of a Forgotten Sky also names it as an abyssal comet. Its usual path is unknown.',
        [['Beacon to the Beyond', 'https://www.wowhead.com/item=203963/beacon-to-the-beyond'], ['Screams of a Forgotten Sky', 'https://www.wowhead.com/spell=1242897/screams-of-a-forgotten-sky-anshuul']], 'anshuul'],
      ['An’xoth', 'An abyssal comet named by Screams of a Forgotten Sky, a trinket from Dimensius in Manaforge Omega. Its usual path is unknown.',
        [['An’xoth’s item effect', 'https://www.wowhead.com/spell=1242875/screams-of-a-forgotten-sky-anxoth'], ['Screams of a Forgotten Sky', 'https://www.wowhead.com/item=242399/screams-of-a-forgotten-sky']], 'anxoth'],
      ['An’zuq', 'An abyssal comet named by Screams of a Forgotten Sky. Its usual path is unknown.',
        [['An’zuq’s item effect', 'https://www.wowhead.com/spell=1242895/screams-of-a-forgotten-sky-anzuq'], ['Screams of a Forgotten Sky', 'https://www.wowhead.com/item=242399/screams-of-a-forgotten-sky']], 'anzuq'],
      ['Draenor’s unnamed comet', 'Khadgar predicts that a comet will pass through the Staff as seen from Draenor. The crossing is part of the rare alignment Ner’zhul uses to open his portals.', [darkPortal], 'draenor-comet'],
    ],
  },
  {
    id: 'sightings',
    label: 'Sightings',
    entries: [
      ['The skies of Mardum', 'A large green planet fills part of Mardum’s sky, behind a band of debris. Three smaller bodies and a golden point are shown to either side. Their identities and distances are unknown.',
        [['Demon Hunter starting experience', 'https://worldofwarcraft.blizzard.com/en-us/news/20231211/becoming-illidari-a-look-at-the-demon-hunter'], mardumSkyImage], 'mardum-sky'],
      ['A sailor’s constant star', 'The Lost Sailors’ Memorial in Drustvar tells of a sailor who follows a star to navigate at sea. Its name is unknown.',
        [['Lost Sailors’ Memorial', 'https://warcraft.wiki.gg/wiki/Lost_Sailors%27_Memorial']]],
      ['Uldum’s star orbs', 'The Chamber of the Stars holds orbs named for the Morning Star, Evening Star, North Star and Shooting Star. Their astronomical counterparts are unknown.',
        [['After the Fall', 'https://www.wowhead.com/quest=27624/after-the-fall']]],
      ['The worlds of Star Augur Etraeus', 'The Nighthold encounter shows icy worlds, a world devastated by the Legion and worlds touched by the Void. Their positions are unknown.',
        [['The Nighthold raid preview', 'https://news.blizzard.com/en-us/article/20407404/raid-preview-the-nighthold']]],
      ['Dimensius’ orbiting Voidstars', 'In Manaforge Omega, Dimensius makes orbiting Voidstars explode. The encounter records black holes forming in their place.',
        [['Supernova, encounter ability', 'https://www.wowhead.com/spell=1232973/supernova']]],
      ['Draenor’s Dark Star', 'The Shadowmoon gave this name to a dark presence in the sky. Velen identifies it as K’ara, a fallen naaru ejected from the draenei ship.',
        [['The Prophet’s Final Message', 'https://www.wowhead.com/quest=37322/the-prophets-final-message']]],
      ['The Bleeding Hollow’s Blood Moon', 'A blood magic ritual in Zeth’Gol brings a red moon into Tanaan Jungle’s sky and empowers Kilrogg Deadeye.',
        [['Blood Moon event', 'https://warcraft.wiki.gg/wiki/Blood_Moon']]],
      ['The Night Warrior’s moon', 'The White Lady darkens over Darkshore when Tyrande invokes Elune’s most ruthless phase.',
        [['The Night Warrior', 'https://warcraft.wiki.gg/wiki/The_Night_Warrior']]],
    ],
  },
];

export function worldSkyRecord(id) {
  for (const category of catalog) {
    const match = category.entries.find(entry => entry[3] === id);
    if (!match) continue;
    const [name, description, sources] = match;
    return { name, description, sources, category: category.label };
  }
}

export function addSkyCatalog(element) {
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'worlds-sky-catalog-launch';
  launcher.textContent = 'Sky catalog';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-controls', 'worlds-sky-catalog');

  const dialog = document.createElement('dialog');
  dialog.id = 'worlds-sky-catalog';
  dialog.className = 'worlds-observatory-dialog worlds-sky-catalog';
  dialog.setAttribute('aria-labelledby', 'worlds-sky-catalog-title');
  dialog.innerHTML = `
    <header>
      <h2 id="worlds-sky-catalog-title">Sky catalog</h2>
      <form method="dialog"><button type="submit" aria-label="Close sky catalog" autofocus>×</button></form>
    </header>
    <div class="sky-catalog-filters" role="group" aria-label="Sky catalog category">
      ${catalog.map(({ id, label }, index) => `<button type="button" data-sky-category="${id}" aria-controls="sky-catalog-${id}" aria-pressed="${index === 0}">${label}</button>`).join('')}
    </div>
    ${catalog.map(({ id, label, entries }, index) => `
      <section class="sky-catalog-entries" id="sky-catalog-${id}" aria-label="${label}" ${index === 0 ? '' : 'hidden'}>
        ${entries.map(([name, description, sources, record]) => `<article class="sky-catalog-entry${record ? ' stellar-record' : ''}"${record ? ` data-stellar-record="${record}" tabindex="-1"` : ''}>
          <h3>${name}</h3>
          <p>${description}</p>
          <ul aria-label="Sources">${sources.map(([label, url]) => `<li><a href="${url}" target="_blank" rel="noopener">${label}<span aria-hidden="true"> ↗</span></a></li>`).join('')}</ul>
        </article>`).join('')}
      </section>`).join('')}`;

  const filters = dialog.querySelectorAll('[data-sky-category]');
  const sections = dialog.querySelectorAll('.sky-catalog-entries');
  function showCategory(id) {
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.getAttribute('aria-controls') === id));
    for (const section of sections) section.hidden = section.id !== id;
  }

  function open(record) {
    const entry = record && dialog.querySelector(`[data-stellar-record="${record}"]`);
    if (entry) showCategory(entry.parentElement.id);
    if (!dialog.open) dialog.showModal();
    if (entry) {
      entry.focus({ preventScroll: true });
      entry.scrollIntoView({ block: 'nearest' });
    }
  }

  for (const filter of filters) {
    filter.addEventListener('click', () => showCategory(filter.getAttribute('aria-controls')));
  }
  launcher.addEventListener('click', () => open());
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
  element.append(dialog);
  return { launcher, open };
}
