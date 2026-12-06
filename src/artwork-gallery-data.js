import { audioTours } from './audio-tours-data.js';
import {
  resolveStageCue,
  topicArtworkCues,
  tourFallbackArt,
  tourPresentation,
} from './audio-tour-stage.js';

export const GALLERY_SOURCES = [
  { id: 'all', label: 'All Artwork' },
  { id: 'wowcosmos', label: 'WoWCosmos Concept Art' },
  { id: 'official', label: 'Official Blizzard Art' },
  { id: 'atlas', label: 'WoWCosmos Atlas' },
  { id: 'community', label: 'Fan & Community Art' },
];

export const GALLERY_CATEGORIES = [
  { id: 'all', label: 'All Types' },
  { id: 'characters', label: 'Characters & Heroes' },
  { id: 'scenes', label: 'Zones & Iconic Scenes' },
  { id: 'cgi', label: 'CGI Cinematic' },
  { id: 'painting', label: 'Master Paintings' },
  { id: 'bosses', label: 'Raid Bosses' },
  { id: 'title-cards', label: 'Tour Title Cards' },
];

// Style tags for WoWCosmos-commissioned audio tour concept artworks
const CGI_CINEMATIC_FILES = new Set([
  'anduin-high-king-stormwind.webp',
  'anduin-domination.webp',
  'battle-for-lordaeron.webp',
  'jaina-lord-admiral.webp',
  'sylvanas-warchief.webp',
  'sylvanas-mawsworn.webp',
  'xalatath-dalaran.webp',
  'arthas-lordaeron-patricide.webp',
  'theramore-mana-bomb.webp',
  'azshara-sundering-bargain.webp',
  'medivh-karazhan-duel.webp',
  'illidan-skull-of-guldan.webp',
  'magni-diamond-ritual.webp',
  'thrall-garrosh-makgora.webp',
  'arthas-frostmourne-cavern.webp',
  'sylvanas-silvermoon-stand.webp',
]);

const MASTER_PAINTING_FILES = new Set([
  'anduin-boy-king.webp',
  'thrall-warchief.webp',
  'medivh-raven-prophet.webp',
  'kaelthas-fel.webp',
  'the-vindicaar.webp',
  'tempest-keep.webp',
  'the-fel-hammer.webp',
  'grim-batol.webp',
  'searing-gorge.webp',
  'jade-forest.webp',
  'deathwing-cataclysm-stormwind.webp',
  'arthas-burning-ships.webp',
  'sword-of-sargeras.webp',
]);

// Known direct official Blizzard / artist source links for featured Blizzard artworks
const OFFICIAL_SOURCE_LINKS = {
  '/src/lore-eversong.webp': {
    credit: 'Blizzard Entertainment',
    sourceUrl: 'https://worldofwarcraft.blizzard.com/en-us/midnight',
    sourceName: 'World of Warcraft: Midnight Official Media',
  },
  '/src/lore-silvermoon.webp': {
    credit: 'Blizzard Entertainment',
    sourceUrl: 'https://worldofwarcraft.blizzard.com/en-us/midnight',
    sourceName: 'World of Warcraft: Midnight Official Media',
  },
  '/src/lore-zulaman.webp': {
    credit: 'Blizzard Entertainment',
    sourceUrl: 'https://worldofwarcraft.blizzard.com/en-us/midnight',
    sourceName: 'World of Warcraft: Midnight Official Media',
  },
  '/src/lore-harandar.webp': {
    credit: 'Blizzard Entertainment',
    sourceUrl: 'https://worldofwarcraft.blizzard.com/en-us/midnight',
    sourceName: 'World of Warcraft: Midnight Official Media',
  },
  '/src/lore-voidstorm.webp': {
    credit: 'Blizzard Entertainment',
    sourceUrl: 'https://worldofwarcraft.blizzard.com/en-us/midnight',
    sourceName: 'World of Warcraft: Midnight Official Media',
  },
  '/src/lore-karesh.webp': {
    credit: 'Blizzard Entertainment',
    sourceUrl: 'https://worldofwarcraft.blizzard.com/',
    sourceName: 'Blizzard Entertainment Press Media',
  },
  '/src/lore-tazavesh.webp': {
    credit: 'Blizzard Entertainment',
    sourceUrl: 'https://worldofwarcraft.blizzard.com/',
    sourceName: 'Blizzard Entertainment Press Media',
  },
  '/src/lore-hellfire-peninsula.webp': {
    credit: 'Peter Lee / Blizzard Entertainment',
    sourceUrl: 'https://warcraft.wiki.gg/wiki/Hellfire_Peninsula',
    sourceName: 'Peter Lee · Blizzard Entertainment (Warcraft Wiki)',
  },
};

// Curated official zone/lore artworks from Blizzard Entertainment featured in the Atlas & Audio Tours
const FEATURED_OFFICIAL_LORE_ART = [
  { src: '/src/lore-eversong.webp', title: 'Eversong Woods · Midnight', kind: 'concept', tags: ['eversong', 'quelthalas', 'midnight', 'blood elves'] },
  { src: '/src/lore-silvermoon.webp', title: 'Silvermoon City Reborn · Midnight', kind: 'concept', tags: ['silvermoon', 'quelthalas', 'midnight', 'blood elves'] },
  { src: '/src/lore-zulaman.webp', title: 'Zul’Aman · Amani Forest Empire', kind: 'concept', tags: ['zulaman', 'amani', 'trolls', 'midnight'] },
  { src: '/src/lore-harandar.webp', title: 'Harandar · World Tree Roots', kind: 'concept', tags: ['harandar', 'haranir', 'midnight'] },
  { src: '/src/lore-voidstorm.webp', title: 'The Voidstorm · Midnight', kind: 'concept', tags: ['voidstorm', 'void', 'midnight'] },
  { src: '/src/lore-karesh.webp', title: 'K’aresh · Shattered Ethereal World', kind: 'concept', tags: ['karesh', 'ethereals', 'dimensius', 'void'] },
  { src: '/src/lore-tazavesh.webp', title: 'Tazavesh, the Veiled Market', kind: 'concept', tags: ['tazavesh', 'brokers', 'shadowlands', 'karesh'] },
  { src: '/src/lore-hellfire-peninsula.webp', title: 'Hellfire Peninsula & the Dark Portal', kind: 'concept', tags: ['hellfire peninsula', 'outland', 'dark portal', 'peter lee'] },
];

// Extensible registry for credited community & fan artworks (each entry requires explicit artist + outbound link).
export const COMMUNITY_FAN_ARTWORKS = [];

function basename(src) {
  return String(src || '').split('/').pop().split('?')[0].toLowerCase();
}

function classifySourceType(credit, explicitSourceType = '') {
  if (explicitSourceType) return explicitSourceType;
  const text = String(credit || '').trim();
  if (/^WoWCosmos (?:Concept|Original) Art\b/i.test(text)) return 'wowcosmos';
  if (/^WoWCosmos Atlas\b/i.test(text)) return 'atlas';
  if (/Blizzard Entertainment/i.test(text)) return 'official';
  if (text) return 'community';
  return 'official';
}

function defaultSourceMeta(src, sourceType, rawCredit, explicitSourceUrl = '') {
  const override = OFFICIAL_SOURCE_LINKS[src];
  if (override) {
    return {
      credit: override.credit,
      sourceUrl: override.sourceUrl,
      sourceName: override.sourceName,
    };
  }
  if (sourceType === 'official') {
    const file = basename(src);
    const slug = file.replace(/\.webp$/i, '').replace(/[-_]+/g, ' ');
    return {
      credit: rawCredit || 'Blizzard Entertainment',
      sourceUrl: explicitSourceUrl || `https://warcraft.wiki.gg/wiki/Special:Search?search=${encodeURIComponent(slug)}`,
      sourceName: 'Blizzard Entertainment · Official Warcraft Media',
    };
  }
  if (sourceType === 'wowcosmos') {
    return {
      credit: /^WoWCosmos Original Art\b/i.test(rawCredit) ? 'WoWCosmos Original Art' : 'WoWCosmos Concept Art',
      sourceUrl: null,
      sourceName: 'Commissioned for WoWCosmos Audio Tours',
    };
  }
  if (sourceType === 'atlas') {
    return {
      credit: 'WoWCosmos Atlas',
      sourceUrl: null,
      sourceName: 'Original WoWCosmos Atlas Artwork',
    };
  }
  return {
    credit: rawCredit || 'Community Artist',
    sourceUrl: explicitSourceUrl || null,
    sourceName: rawCredit || 'Community Fan Art',
  };
}

function classifyArtworkStyle(src, sourceType) {
  const file = basename(src);
  if (CGI_CINEMATIC_FILES.has(file)) return 'cgi';
  if (MASTER_PAINTING_FILES.has(file)) return 'painting';
  if (src.includes('/audio-tours/titles/')) return 'title-card';
  if (sourceType === 'atlas') return 'atlas';
  if (sourceType === 'official') return 'official';
  return 'painting';
}

function classifyCategory(src, kind, style) {
  const file = basename(src);
  if (style === 'title-card' || src.includes('/audio-tours/titles/')) return 'title-cards';
  if (kind === 'boss-cutout' || file.startsWith('boss-')) return 'bosses';
  if (kind === 'character') return 'characters';
  if (/^(anduin|arthas|azshara|deathwing|garrosh|guldan|illidan|jaina|kaelthas|khadgar|magni|medivh|sylvanas|thrall|tyrande|varian|xalatath|alleria|bolvar|sargeras|archimonde|kiljaeden|malganis|nerzhul|uther|antonidas|taretha|malfurion|maiev|cenarius|alexstrasza|ysera|nozdormu|malygos|nzoth|cthun|yoggsaron|voljin|cairne|baine|saurfang|velen|turalyon|tirion|moira|muradin|brann|falstad|orgrim|durotan|blackhand|grommash|kargath|mannoroth|azshara|lady-vashj|kelthuzad|anubarak|sindragosa|garona|lothar|aegwynn|algalon|lei-shen|denathrius|zovaal|fyrakk|iridikron|vyranoth|dimensius|ansurek|gallywix)-?/i.test(file)
    && !file.startsWith('battle-')
    && !file.startsWith('theramore-')
    && !file.startsWith('sword-')) {
    return 'characters';
  }
  return 'scenes';
}

function titleMatchesFilename(src, title) {
  const stem = basename(src)
    .replace(/\.webp$/i, '')
    .replace(/^(?:raid|lore|shadowlands|boss)-/i, '')
    .replace(/-portrait$/i, '');
  const normalizedTitle = String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const tokens = stem.split(/[-_]+/).filter(tok => tok.length >= 4);
  if (!tokens.length || !normalizedTitle) return false;
  return tokens.some(tok => normalizedTitle.includes(tok));
}

function slugifyId(src) {
  return String(src || '')
    .replace(/^\/src\//, '')
    .replace(/\.webp$/i, '')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

let cachedCatalog = null;

export function getArtworkGalleryCatalog() {
  if (cachedCatalog) return cachedCatalog;

  const bySrc = new Map();

  function upsert({
    src,
    title,
    credit = '',
    kind = 'concept',
    sourceUrl = '',
    sourceType: explicitSourceType = '',
    tags = [],
    priority = 0,
  }) {
    if (!src || !src.startsWith('/src/') || !src.endsWith('.webp')) return;
    // Skip book cover thumbnails (they have their own /library/ catalogue)
    if (src.startsWith('/src/books/')) return;
    // Skip tiny UI icons / flags / avatars
    if (src.startsWith('/src/community/')) return;

    const existing = bySrc.get(src);
    const sourceType = classifySourceType(credit, explicitSourceType);
    const style = classifyArtworkStyle(src, sourceType);
    const category = classifyCategory(src, kind, style);
    const meta = defaultSourceMeta(src, sourceType, credit, sourceUrl);

    if (existing) {
      if (priority > existing.priority) {
        if (existing.title && existing.title !== title) existing.tags.add(existing.title);
        existing.title = title || existing.title;
        existing.credit = meta.credit;
        existing.sourceType = sourceType;
        existing.sourceUrl = meta.sourceUrl;
        existing.sourceName = meta.sourceName;
        existing.style = style;
        existing.category = category;
        existing.priority = priority;
      } else if (title && title !== existing.title) {
        existing.tags.add(title);
      }
      for (const tag of tags) existing.tags.add(tag);
      return;
    }

    bySrc.set(src, {
      id: slugifyId(src),
      src,
      title: title || basename(src).replace(/\.webp$/i, '').replace(/[-_]+/g, ' '),
      credit: meta.credit,
      sourceType,
      sourceUrl: meta.sourceUrl,
      sourceName: meta.sourceName,
      style,
      category,
      kind,
      priority,
      tags: new Set(tags),
      tours: new Map(),
    });
  }

  // 1. All topic artwork cues (highest editorial priority — includes Wave 1/2/3 CGI & Master Paintings + Official Blizzard art)
  for (const cue of topicArtworkCues) {
    const file = basename(cue.src);
    const isFeaturedNew = CGI_CINEMATIC_FILES.has(file) || MASTER_PAINTING_FILES.has(file);
    const cuePriority = isFeaturedNew
      ? 100
      : cue.kind === 'character'
        ? 66
        : titleMatchesFilename(cue.src, cue.title)
          ? 64
          : 60;
    upsert({
      src: cue.src,
      title: cue.title,
      credit: cue.credit,
      kind: cue.kind || 'concept',
      sourceUrl: cue.sourceUrl || '',
      priority: cuePriority,
      tags: [
        isFeaturedNew ? 'featured' : '',
        CGI_CINEMATIC_FILES.has(file) ? 'cgi cinematic trailer' : '',
        MASTER_PAINTING_FILES.has(file) ? 'master painting chronicle' : '',
      ].filter(Boolean),
    });
  }

  // 2. Tour fallback art & presentation backdrops (title cards & key art)
  for (const [tourId, art] of Object.entries(tourFallbackArt)) {
    const tour = audioTours.find(item => item.id === tourId);
    upsert({
      src: art.src,
      title: art.title || tour?.title || tourId,
      credit: art.credit || 'WoWCosmos Original Art',
      kind: art.kind || 'concept',
      priority: 45,
      tags: tour ? [tour.title, tour.category] : [],
    });
    const entry = bySrc.get(art.src);
    if (entry && tour) {
      entry.tours.set(tour.id, { id: tour.id, title: tour.title, category: tour.category });
    }
  }

  for (const [tourId, pres] of Object.entries(tourPresentation)) {
    const tour = audioTours.find(item => item.id === tourId);
    if (pres?.backdrop) {
      upsert({
        src: pres.backdrop,
        title: tour ? `${tour.title} · Title Card` : tourId,
        credit: pres.backdrop.includes('/audio-tours/titles/')
          ? 'WoWCosmos Original Art'
          : (pres.backdrop.includes('/src/home-') ? 'WoWCosmos Atlas' : 'Blizzard Entertainment'),
        kind: 'concept',
        priority: 30,
        tags: tour ? [tour.title, tour.category, 'title card'] : ['title card'],
      });
      const entry = bySrc.get(pres.backdrop);
      if (entry && tour) {
        entry.tours.set(tour.id, { id: tour.id, title: tour.title, category: tour.category });
      }
    }
  }

  // 3. Curated Official Blizzard lore artworks
  for (const art of FEATURED_OFFICIAL_LORE_ART) {
    upsert({
      src: art.src,
      title: art.title,
      credit: OFFICIAL_SOURCE_LINKS[art.src]?.credit || 'Blizzard Entertainment',
      sourceUrl: OFFICIAL_SOURCE_LINKS[art.src]?.sourceUrl || '',
      kind: art.kind,
      priority: 70,
      tags: art.tags || [],
    });
  }

  // 4. Credited Fan & Community artworks (extensible)
  for (const art of COMMUNITY_FAN_ARTWORKS) {
    upsert({
      ...art,
      sourceType: 'community',
      priority: 85,
    });
  }

  // 5. Simulate all Audio Tours so every gallery artwork links directly to the Audio Tour(s) where it appears
  for (const tour of audioTours) {
    const seenSrcs = new Set();
    for (let stopIndex = 0; stopIndex < (tour.stops?.length || 0); stopIndex++) {
      const stop = tour.stops[stopIndex];
      const sentences = String(stop.narration || '')
        .split(/(?<=[.!?])\s+/)
        .map(s => s.trim())
        .filter(Boolean);
      let currentCue = null;
      const total = Math.max(1, sentences.length);
      for (let i = 0; i < sentences.length; i++) {
        const ratio = i / total;
        const cue = resolveStageCue({
          tour,
          stop,
          stopIndex,
          sentence: sentences[i],
          ratio,
          seenSrcs,
          currentCue,
        });
        if (cue?.src) {
          seenSrcs.add(cue.src);
          currentCue = cue;
          if (!bySrc.has(cue.src)) {
            upsert({
              src: cue.src,
              title: cue.title || stop.placeName || tour.title,
              credit: cue.credit || 'Blizzard Entertainment',
              kind: cue.kind || 'concept',
              sourceUrl: cue.sourceUrl || '',
              priority: 40,
            });
          }
          const entry = bySrc.get(cue.src);
          if (entry) {
            entry.tours.set(tour.id, { id: tour.id, title: tour.title, category: tour.category });
            if (stop.placeName) entry.tags.add(stop.placeName);
          }
        }
      }
    }
  }

  // Sort: Featured CGI Cinematics & Master Paintings first, then Official Concept Art, then Bosses & Title Cards
  const styleRank = { cgi: 0, painting: 1, official: 2, atlas: 3, 'title-card': 4 };
  const items = [...bySrc.values()]
    .map(item => ({
      id: item.id,
      src: item.src,
      title: item.title,
      credit: item.credit,
      sourceType: item.sourceType,
      sourceUrl: item.sourceUrl,
      sourceName: item.sourceName,
      style: item.style,
      category: item.category,
      kind: item.kind,
      featured: item.priority >= 100,
      tags: [...item.tags],
      tours: [...item.tours.values()].sort((a, b) => a.title.localeCompare(b.title)),
    }))
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      const rankDiff = (styleRank[a.style] ?? 9) - (styleRank[b.style] ?? 9);
      if (rankDiff !== 0) return rankDiff;
      if (a.tours.length !== b.tours.length) return b.tours.length - a.tours.length;
      return a.title.localeCompare(b.title);
    });

  cachedCatalog = items;
  return items;
}
