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
  'expansion-classic': { src: '/covers/chronicle-volume-3-512.webp', title: 'World of Warcraft: Classic', credit: 'Warcraft Chronicle', kind: 'character' },
  'expansion-burning-crusade': { src: '/covers/beyond-the-dark-portal-512.webp', title: 'The Burning Crusade', credit: 'Beyond the Dark Portal', kind: 'character' },
  'expansion-wrath': { src: '/covers/arthas-rise-of-the-lich-king-512.webp', title: 'Wrath of the Lich King', credit: 'Rise of the Lich King', kind: 'character' },
  'expansion-cataclysm': { src: '/covers/the-shattering-512.webp', title: 'Cataclysm', credit: 'The Shattering', kind: 'character' },
  'expansion-mists': { src: '/covers/exploring-azeroth-pandaria-512.webp', title: 'Mists of Pandaria', credit: 'Exploring Azeroth', kind: 'character' },
  'expansion-warlords': { src: '/covers/rise-of-the-horde-512.webp', title: 'Warlords of Draenor', credit: 'Warcraft Chronicle', kind: 'character' },
  'expansion-legion': { src: '/covers/illidan-512.webp', title: 'Legion', credit: 'Warcraft Novel Art', kind: 'character' },
  'expansion-battle-for-azeroth': { src: '/covers/before-the-storm-512.webp', title: 'Battle for Azeroth', credit: 'Before the Storm', kind: 'character' },
  'expansion-shadowlands': { src: '/covers/grimoire-of-the-shadowlands-and-beyond-512.webp', title: 'Shadowlands', credit: 'Grimoire of the Shadowlands', kind: 'character' },
  'expansion-dragonflight': { src: '/covers/the-dragonflight-codex-512.webp', title: 'Dragonflight', credit: 'The Dragonflight Codex', kind: 'character' },
  'expansion-the-war-within': { src: '/covers/crossroads-the-war-within-anthology-512.webp', title: 'The War Within', credit: 'The War Within', kind: 'character' },
  'expansion-midnight': { src: '/src/lore-silvermoon.webp', title: 'Midnight · Quel’Thalas', credit: 'Blizzard Entertainment', kind: 'concept' },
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

// Curated companion Warcraft books for every audio tour (shown in Beat 3 & End-of-Tour recommendations).
export const tourRecommendedBooks = {
  'arthas-menethil': [
    { id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' },
    { id: 'exploring-azeroth-northrend', title: 'Exploring Azeroth: Northrend' },
  ],
  'bronzebeard-legacy': [
    { id: 'exploring-azeroth-eastern-kingdoms', title: 'Exploring Azeroth: Eastern Kingdoms' },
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
    { id: 'shadows-rising', title: 'Shadows Rising' },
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
    { id: 'illidan', title: 'Illidan' },
    { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' },
  ],
  'great-sea-empires': [
    { id: 'exploring-azeroth-islands-and-isles', title: 'Exploring Azeroth: Islands and Isles' },
    { id: 'jaina-proudmoore-tides-of-war', title: 'Jaina Proudmoore: Tides of War' },
  ],
  'dragon-isles-awakening': [
    { id: 'the-dragonflight-codex', title: 'The Dragonflight Codex' },
    { id: 'dawn-of-the-aspects', title: 'Dawn of the Aspects' },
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
    { id: 'exploring-azeroth-eastern-kingdoms', title: 'Exploring Azeroth: Eastern Kingdoms' },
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
    { id: 'dawn-of-the-aspects', title: 'Dawn of the Aspects' },
  ],
  'expansion-the-war-within': [
    { id: 'crossroads-the-war-within-anthology', title: 'Crossroads: The War Within' },
    { id: 'the-voices-within', title: 'The Voices Within' },
  ],
  'expansion-midnight': [
    { id: 'sylvanas', title: 'Sylvanas' },
    { id: 'crossroads-the-war-within-anthology', title: 'Crossroads: The War Within' },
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

  const books = tourRecommendedBooks[tour.id] || [];
  const secondaryBook = books[1] || books[0];
  const secondaryBookCue = secondaryBook
    ? {
      src: `/covers/${secondaryBook.id}-512.webp`,
      title: secondaryBook.title,
      credit: 'Warcraft Lore Library',
      kind: 'character',
    }
    : null;

  // Beat 1 (0%–30%): Establish the location with zone concept art when available.
  if (ratio < 0.3 && zoneCue) return withBookLink(zoneCue);

  // Match the currently spoken sentence to a character portrait or lore artwork cue.
  const matched = sentence ? topicArtworkCues.find(cue => cue.pattern.test(sentence)) : null;

  // Beat 2 (30%–68%): Highlight the character, relic, or event currently being narrated.
  if (ratio < 0.68) {
    if (matched) {
      return withBookLink({ src: matched.src, title: matched.title, credit: matched.credit, kind: matched.kind });
    }
    return withBookLink(fallback);
  }

  // Beat 3 (68%–100%): Evolve to a fresh closing visual (companion book or returning scenic art).
  if (matched && matched.src !== fallback.src && matched.src !== zoneCue?.src) {
    return withBookLink({ src: matched.src, title: matched.title, credit: matched.credit, kind: matched.kind });
  }
  if (secondaryBookCue && secondaryBookCue.src !== fallback.src) {
    return withBookLink(secondaryBookCue);
  }
  return withBookLink(zoneCue || fallback);
}

export function createAudioTourStage(container) {
  if (!container) {
    return { show() {}, hide() {}, clear() {} };
  }

  const slotA = container.querySelector('[data-stage-slot="a"]');
  const slotB = container.querySelector('[data-stage-slot="b"]');
  const captionTitle = container.querySelector('.audio-stage-title');
  const captionCredit = container.querySelector('.audio-stage-credit');
  const captionCta = container.querySelector('.audio-stage-cta');
  const linkEl = container.querySelector('.audio-stage-link');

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
