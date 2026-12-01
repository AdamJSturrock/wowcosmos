// Talk-track-synchronized concept art & character portrait stage for Audio Tours.
// Renders in front of the map canvas and strictly behind all atlas UI controls.

export const tourFallbackArt = {
  'arthas-menethil': { src: '/covers/arthas-rise-of-the-lich-king-512.webp', title: 'Arthas Menethil', credit: 'Warcraft Novel Art', kind: 'character' },
  'bronzebeard-legacy': { src: '/covers/exploring-azeroth-eastern-kingdoms-512.webp', title: 'Khaz Modan & the Bronzebeards', credit: 'Exploring Azeroth', kind: 'character' },
  'sylvanas-windrunner': { src: '/src/home-tour-sylvanas.webp', title: 'Sylvanas Windrunner', credit: 'Warcraft Chronicle', kind: 'character' },
  'thrall-son-of-frostwolf': { src: '/covers/thrall-twilight-of-the-aspects-512.webp', title: 'Thrall, Son of Frostwolf', credit: 'Warcraft Novel Art', kind: 'character' },
  'anduin-wrynn': { src: '/covers/before-the-storm-512.webp', title: 'Anduin Wrynn', credit: 'Warcraft Novel Art', kind: 'character' },
  'illidan-stormrage': { src: '/src/home-tour-illidan.webp', title: 'Illidan Stormrage', credit: 'Warcraft Chronicle', kind: 'character' },
  'fall-of-lordaeron': { src: '/src/lore-eastern-plaguelands.webp', title: 'The Fall of Lordaeron', credit: 'Warcraft Concept Art', kind: 'concept' },
  'ancient-kalimdor': { src: '/covers/the-well-of-eternity-512.webp', title: 'Ancient Kalimdor', credit: 'War of the Ancients', kind: 'character' },
  'stormwind-first-war': { src: '/covers/the-last-guardian-512.webp', title: 'Stormwind & the First War', credit: 'Warcraft Chronicle', kind: 'character' },
  'shattered-outland': { src: '/covers/beyond-the-dark-portal-512.webp', title: 'Shattered Outland', credit: 'Warcraft Chronicle', kind: 'character' },
  'northrend-frozen-roof': { src: '/covers/exploring-azeroth-northrend-512.webp', title: 'Northrend', credit: 'Exploring Azeroth', kind: 'character' },
  'pandaria-mists': { src: '/covers/exploring-azeroth-pandaria-512.webp', title: 'Mists of Pandaria', credit: 'Exploring Azeroth', kind: 'character' },
  'broken-isles-legion': { src: '/covers/illidan-512.webp', title: 'The Broken Isles', credit: 'Legion Chronicle', kind: 'character' },
  'great-sea-empires': { src: '/covers/exploring-azeroth-islands-and-isles-512.webp', title: 'Empires of the Great Sea', credit: 'Exploring Azeroth', kind: 'character' },
  'dragon-isles-awakening': { src: '/covers/the-dragonflight-codex-512.webp', title: 'The Dragon Isles', credit: 'The Dragonflight Codex', kind: 'character' },
  'khaz-algar-worldsoul': { src: '/covers/crossroads-the-war-within-anthology-512.webp', title: 'Khaz Algar & the Worldsoul', credit: 'The War Within', kind: 'character' },
  'realms-of-death-and-elements': { src: '/covers/grimoire-of-the-shadowlands-and-beyond-512.webp', title: 'Shadowlands & the Planes', credit: 'Grimoire of the Shadowlands', kind: 'character' },
  'great-dark-beyond': { src: '/src/home-hero-cosmos.webp', title: 'The Great Dark Beyond', credit: 'WoWCosmos Atlas', kind: 'concept' },
};

const topicArtworkCues = [
  { pattern: /\b(Sylvanas|Ranger-General|Banshee|Dark Lady)\b/i, src: '/src/home-tour-sylvanas.webp', title: 'Sylvanas Windrunner', credit: 'Character Portrait', kind: 'character' },
  { pattern: /\b(Lich King|Frostmourne|Frozen Throne|Helm of Domination|Icecrown)\b/i, src: '/src/home-tour-arthas.webp', title: 'The Frozen Throne', credit: 'Icecrown Citadel', kind: 'concept' },
  { pattern: /\b(Arthas|Menethil|Terenas|Uther)\b/i, src: '/covers/arthas-rise-of-the-lich-king-512.webp', title: 'Prince Arthas Menethil', credit: 'Rise of the Lich King', kind: 'character' },
  { pattern: /\b(Illidan|Betrayer|Black Temple|Demon Hunter)\b/i, src: '/src/home-tour-illidan.webp', title: 'Illidan Stormrage', credit: 'Character Portrait', kind: 'character' },
  { pattern: /\b(Thrall|Frostwolf|World-Shaman|Doomhammer)\b/i, src: '/covers/thrall-twilight-of-the-aspects-512.webp', title: 'Thrall, Son of Frostwolf', credit: 'Character Art', kind: 'character' },
  { pattern: /\b(Durnholde|Blackmoore|gladiator)\b/i, src: '/covers/lord-of-the-clans-512.webp', title: 'Lord of the Clans', credit: 'Warcraft Art', kind: 'character' },
  { pattern: /\b(Jaina|Proudmoore|Theramore)\b/i, src: '/covers/jaina-proudmoore-tides-of-war-512.webp', title: 'Jaina Proudmoore', credit: 'Character Art', kind: 'character' },
  { pattern: /\b(Anduin|Shalamayne|Varian|Lion)\b/i, src: '/covers/before-the-storm-512.webp', title: 'Anduin Wrynn', credit: 'Character Art', kind: 'character' },
  { pattern: /\b(Gilneas|Worgen|Greymane)\b/i, src: '/covers/curse-of-the-worgen-512.webp', title: 'Gilneas', credit: 'Warcraft Art', kind: 'character' },
  { pattern: /\b(Silvermoon|Sunwell)\b/i, src: '/src/lore-silvermoon.webp', title: 'Silvermoon & the Sunwell', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Quel’Thalas|Quel'Thalas|Eversong|Dead Scar)\b/i, src: '/src/lore-eversong.webp', title: 'Eversong Woods', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Stratholme|Plaguelands|Andorhal|Kel’Thuzad|Kel'Thuzad|Scourge)\b/i, src: '/src/lore-eastern-plaguelands.webp', title: 'Plaguelands of Lordaeron', credit: 'Warcraft Concept Art', kind: 'concept' },
  { pattern: /\b(Wildhammer|Hinterlands|Aerie Peak|gryphon)\b/i, src: '/src/lore-hinterlands.webp', title: 'The Hinterlands', credit: 'Warcraft Concept Art', kind: 'concept' },
  { pattern: /\b(Zul’Aman|Zul'Aman|Amani)\b/i, src: '/src/lore-zulaman.webp', title: 'Zul’Aman', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Harandar)\b/i, src: '/src/lore-harandar.webp', title: 'Harandar', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(K’aresh|K'aresh|Ethereal)\b/i, src: '/src/lore-karesh.webp', title: 'K’aresh', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Tazavesh)\b/i, src: '/src/lore-tazavesh.webp', title: 'Tazavesh', credit: 'Blizzard Entertainment', kind: 'concept' },
  { pattern: /\b(Dark Portal|Outland|Draenor|Hellfire)\b/i, src: '/covers/beyond-the-dark-portal-512.webp', title: 'Beyond the Dark Portal', credit: 'Warcraft Art', kind: 'character' },
  { pattern: /\b(Medivh|Karazhan|Sargeras)\b/i, src: '/covers/the-last-guardian-512.webp', title: 'The Last Guardian', credit: 'Warcraft Art', kind: 'character' },
  { pattern: /\b(Well of Eternity|Sundering|Azshara|Maelstrom)\b/i, src: '/covers/the-well-of-eternity-512.webp', title: 'The Well of Eternity', credit: 'War of the Ancients', kind: 'character' },
  { pattern: /\b(Shadowlands|Maw|Oribos|Zovaal|Jailer|Zereth Mortis)\b/i, src: '/covers/grimoire-of-the-shadowlands-and-beyond-512.webp', title: 'The Shadowlands', credit: 'Grimoire of the Shadowlands', kind: 'character' },
  { pattern: /\b(Pandaria|Shaohao|Vale of Eternal Blossoms|Jade Forest)\b/i, src: '/covers/exploring-azeroth-pandaria-512.webp', title: 'Pandaria', credit: 'Exploring Azeroth', kind: 'character' },
  { pattern: /\b(Dragon Isles|Aspects|Valdrakken|Amirdrassil|Alexstrasza)\b/i, src: '/covers/the-dragonflight-codex-512.webp', title: 'The Dragon Isles', credit: 'The Dragonflight Codex', kind: 'character' },
  { pattern: /\b(Khaz Algar|Dornogal|Ringing Deeps|Hallowfall|Radiant Song|Earthen|Xal’atath|Xal'atath)\b/i, src: '/covers/crossroads-the-war-within-anthology-512.webp', title: 'Khaz Algar', credit: 'The War Within', kind: 'character' },
  { pattern: /\b(Northrend|Ulduar|Storm Peaks|Dragonblight|Howling Fjord|Icecrown)\b/i, src: '/covers/exploring-azeroth-northrend-512.webp', title: 'Northrend', credit: 'Exploring Azeroth', kind: 'character' },
];

export function resolveStageCue({ tour, stop, sentence = '', ratio = 0, placeMediaFrame = null }) {
  if (!tour || !stop) return null;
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

  // Establish the location with zone concept art on the opening beat when available.
  if (ratio < 0.28 && zoneCue) return zoneCue;

  // Match the currently spoken sentence to a character portrait or lore artwork cue.
  if (sentence) {
    const matched = topicArtworkCues.find(cue => cue.pattern.test(sentence));
    if (matched) {
      // Alternate between zone art and topic art smoothly if the tour fallback is identical.
      if (ratio >= 0.72 && zoneCue && zoneCue.src !== matched.src) return zoneCue;
      return { src: matched.src, title: matched.title, credit: matched.credit, kind: matched.kind };
    }
  }

  return zoneCue || fallback;
}

export function createAudioTourStage(container) {
  if (!container) {
    return { show() {}, hide() {}, clear() {} };
  }

  const slotA = container.querySelector('[data-stage-slot="a"]');
  const slotB = container.querySelector('[data-stage-slot="b"]');
  const captionTitle = container.querySelector('.audio-stage-title');
  const captionCredit = container.querySelector('.audio-stage-credit');

  let activeSlot = 0; // 0 = A, 1 = B
  let currentSrc = '';
  let lastSwitchAt = 0;
  let pendingToken = 0;

  function applyCue(cue) {
    const nextSlot = activeSlot === 0 ? slotB : slotA;
    const prevSlot = activeSlot === 0 ? slotA : slotB;
    if (!nextSlot || !prevSlot) return;

    nextSlot.src = cue.src;
    nextSlot.alt = cue.title || '';
    nextSlot.dataset.kind = cue.kind || 'concept';
    container.dataset.kind = cue.kind || 'concept';
    nextSlot.classList.add('is-visible');
    prevSlot.classList.remove('is-visible');
    activeSlot = activeSlot === 0 ? 1 : 0;
    currentSrc = cue.src;
    lastSwitchAt = performance.now();

    if (captionTitle) captionTitle.textContent = cue.title || '';
    if (captionCredit) captionCredit.textContent = cue.credit || '';
    container.hidden = false;
    requestAnimationFrame(() => container.classList.add('is-active'));
  }

  function show(cue, { force = false } = {}) {
    if (!cue?.src) {
      hide();
      return;
    }
    if (cue.src === currentSrc && !container.hidden && container.classList.contains('is-active')) {
      return;
    }
    // Avoid rapid flickering between sentences; hold each artwork beat for at least 3.8s unless forced.
    if (!force && currentSrc && performance.now() - lastSwitchAt < 3800) {
      return;
    }

    const token = ++pendingToken;
    const preloader = new Image();
    preloader.decoding = 'async';
    preloader.onload = () => {
      if (token !== pendingToken) return;
      applyCue(cue);
    };
    preloader.onerror = () => {
      /* Keep previous artwork if an external preview fails to load. */
    };
    preloader.src = cue.src;
  }

  function hide() {
    pendingToken++;
    container.classList.remove('is-active');
  }

  function clear() {
    pendingToken++;
    currentSrc = '';
    container.classList.remove('is-active');
    slotA?.classList.remove('is-visible');
    slotB?.classList.remove('is-visible');
    container.hidden = true;
  }

  return { show, hide, clear };
}
