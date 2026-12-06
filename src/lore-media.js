import { getLocale, tr } from './i18n.js';
import { bookCitationPath } from './library-links.js';
import { wikiLoreMedia } from './lore-wiki-media.js';
import { mardumSkyImage } from './worlds-sky-catalog.js';

const asset = name => new URL(`./${name}.webp`, import.meta.url).href;
const blizzardMedia = 'https://bnetcmsus-a.akamaihd.net/cms/';
const blizzard = 'Blizzard Entertainment';
const wiki = 'https://warcraft.wiki.gg/wiki/';

const midnightArt = {
  'eversong-woods': ['eversong','0AHWE1190TFY1756517969034.png'],
  'silvermoon-city': ['silvermoon','V6YJ79TEVD8D1759255819752.png'],
  zulaman: ['zulaman','6EZ7OIPNC5LP1756519258871.png'],
  harandar: ['harandar','8HS55FPH90RV1756519275830.png'],
  predacea: ['voidstorm','L0WZ4KKL8GA81756519287342.png'],
};
const laterArt = {
  karesh: ['karesh','LS3GPBFP097A1752607525287.png'],
  'tazavesh-the-veiled-market': ['tazavesh','hj/HJ7UEM2EHELZ1752608207188.png'],
};
const blizzardPreviews = {
  'draenor/talador': ['gallery/MPGUHQ24EVLO1405550420554.jpg', '14833868'],
  'emerald-dream-echo': ['content_entry_media/WMV150BYV40T1693945699734.png', '24020034'],
  'emerald-dream': ['content_entry_media/QB7K00WKKFZR1693945699298.png', '23999605'],
  'emerald-dream/amirdrassil-in-the-dream': ['content_entry_media/6K6Z89WII3L01693945700775.png', '23999605'],
  naigtal: ['content_entry_media/BZ4MWORXCDQC1777415621947.png', '24266797'],
  'shadowlands/ardenweald': ['page_media/AJB7K0WX56GI1590489981107.jpg', '23434527'],
  'shadowlands/bastion': ['blog_header/sn/SNMSPLA4B4HZ1572643755610.jpg', '23187292'],
  'shadowlands/korthia': ['gallery/QDGD2PYYEBUC1623299514476.jpg', '23674945'],
  'shadowlands/maldraxxus': ['gallery/3GTHCL0CM9M91591826464276.jpg', '23451089'],
  'shadowlands/oribos': ['blog_header/g3/G3QKSFB3QBVY1590078027127.jpg', '23429193'],
  'shadowlands/revendreth': ['gallery/OTW4RDWOMMKE1587519459150.jpg', '23391567'],
  'shadowlands/the-maw': ['blog_header/g7/G7KVXK3CNQ281623301128134.jpg', '23674945'],
  val: ['content_entry_media/8FDMQTC5QKFP1777415625345.png', '24266797'],
  'zephras-isle': ['content_entry_media/YR7DZUTSQ1GZ1789335694504.png', '24304071'],
};
const atlasIllustrations = {
  argus: ['argus-skybox', 'Argus seen from space'],
  'argus/the-vindicaar': ['vindicaar-exterior', 'The Vindicaar above Argus'],
  deepholm: ['realm-earth-sky', 'The caverns of Deepholm'],
  'netherlight-temple': ['world-surface-netherlight-temple', 'The Netherlight Temple'],
  shadowlands: ['shadowlands-mist', 'The In-Between of the Shadowlands'],
};
const localConceptArt = {
  'outland/hellfire-peninsula': ['lore-hellfire-peninsula', 'Hellfire Peninsula & the Dark Portal', 'Peter Lee / Blizzard Entertainment'],
};

const wikiFrame = (thumbPath, fileName, title, author = 'Blizzard') => {
  const image = `https://warcraft.wiki.gg/images/thumb/${thumbPath}`;
  const fullImage = image.replace(/\/thumb\/([^/]+)\/[^/?]+/, '/$1');
  return {
    image,
    fullImage,
    name: title,
    url: `${wiki}File:${fileName}`,
    credit: `${author} · Warcraft Wiki`,
  };
};

// Era-specific Blizzard artwork & screenshots so Classic/Forever pages never display
// post-Cataclysm, BfA, or Midnight artwork (and vice versa).
const eraSpecificFrames = {
  kalimdor: {
    classic: [
      wikiFrame('Classic_-_Barrens.jpg/560px-Classic_-_Barrens.jpg?a50318', 'Classic_-_Barrens.jpg', 'Classic Kalimdor'),
    ],
  },
  'eastern-kingdoms': {
    classic: [
      wikiFrame('Stormwind_City_Classic.jpg/560px-Stormwind_City_Classic.jpg?2baf25', 'Stormwind_City_Classic.jpg', 'Classic Eastern Kingdoms'),
    ],
  },
  'kalimdor/the-barrens': {
    classic: [
      wikiFrame('Classic_-_Barrens.jpg/560px-Classic_-_Barrens.jpg?a50318', 'Classic_-_Barrens.jpg', 'The Barrens (Classic)'),
      wikiFrame('Crossroads.jpg/560px-Crossroads.jpg?853af5', 'Crossroads.jpg', 'The Crossroads in the Barrens'),
    ],
  },
  'kalimdor/orgrimmar': {
    classic: [
      wikiFrame('Orgrimmar_concept.jpg/560px-Orgrimmar_concept.jpg?114d7f', 'Orgrimmar_concept.jpg', 'Orgrimmar — Thrall’s Classic Capital'),
    ],
  },
  'eastern-kingdoms/stormwind-city': {
    classic: [
      wikiFrame('Stormwind_City_Classic.jpg/560px-Stormwind_City_Classic.jpg?2baf25', 'Stormwind_City_Classic.jpg', 'Stormwind City (Classic)'),
      wikiFrame('Stormwind_Gate.jpg/560px-Stormwind_Gate.jpg?717f24', 'Stormwind_Gate.jpg', 'Valley of Heroes, Stormwind Gate'),
    ],
  },
  'eastern-kingdoms/stormwind': {
    classic: [
      wikiFrame('Stormwind_City_Classic.jpg/560px-Stormwind_City_Classic.jpg?2baf25', 'Stormwind_City_Classic.jpg', 'Stormwind City'),
      wikiFrame('Stormwind_Gate.jpg/560px-Stormwind_Gate.jpg?717f24', 'Stormwind_Gate.jpg', 'Valley of Heroes, Stormwind Gate'),
    ],
  },
  'kalimdor/silithus': {
    classic: [
      wikiFrame('Silithus.jpg/560px-Silithus.jpg?9099ce', 'Silithus.jpg', 'Silithus before Sargeras’s Sword (Classic)'),
    ],
  },
  'kalimdor/thousand-needles': {
    classic: [
      wikiFrame('Classic_-_Thousand_Needles.jpg/560px-Classic_-_Thousand_Needles.jpg?c3717a', 'Classic_-_Thousand_Needles.jpg', 'Thousand Needles Canyon (Classic)'),
      wikiFrame('Shimmering_Flats.jpg/560px-Shimmering_Flats.jpg?3ff3db', 'Shimmering_Flats.jpg', 'The Shimmering Flats (Classic)'),
    ],
  },
  'kalimdor/desolace': {
    classic: [
      wikiFrame('Kodo_Graveyard.jpg/560px-Kodo_Graveyard.jpg?4a77c9', 'Kodo_Graveyard.jpg', 'Kodo Graveyard in Classic Desolace'),
    ],
  },
  'kalimdor/azshara': {
    classic: [
      wikiFrame('Azshara.jpg/560px-Azshara.jpg?201a87', 'Azshara.jpg', 'Classic Azshara Coast & Highborne Ruins'),
    ],
  },
  'kalimdor/darkshore': {
    classic: [
      wikiFrame('Darkshore.jpg/560px-Darkshore.jpg?fa7d59', 'Darkshore.jpg', 'Classic Darkshore'),
      wikiFrame('Auberdine.jpg/560px-Auberdine.jpg?31f5ad', 'Auberdine.jpg', 'Auberdine Harbor (Classic)'),
    ],
  },
  'kalimdor/teldrassil': {
    classic: [
      wikiFrame('Teldrassil.jpg/560px-Teldrassil.jpg?b699fd', 'Teldrassil.jpg', 'Teldrassil (Classic)'),
    ],
    retail: [
      wikiFrame('Teldrassil_burning.jpg/560px-Teldrassil_burning.jpg?b8192b', 'Teldrassil_burning.jpg', 'The Burning of Teldrassil'),
    ],
  },
  'eastern-kingdoms/arathi-highlands': {
    classic: [
      wikiFrame('Arathi_Highlands.jpg/560px-Arathi_Highlands.jpg?4e1384', 'Arathi_Highlands.jpg', 'Classic Arathi Highlands'),
    ],
  },
  'eastern-kingdoms/western-plaguelands': {
    classic: [
      wikiFrame('Sorrow_hill.jpg/560px-Sorrow_hill.jpg?98c0aa', 'Sorrow_hill.jpg', 'Sorrow Hill, Classic Western Plaguelands'),
      wikiFrame('Andorhal.jpg/560px-Andorhal.jpg?b3d529', 'Andorhal.jpg', 'Ruins of Andorhal (Classic)'),
    ],
  },
  'eastern-kingdoms/loch-modan': {
    classic: [
      wikiFrame('Loch_Modan.jpg/560px-Loch_Modan.jpg?905bf1', 'Loch_Modan.jpg', 'Classic Loch Modan'),
      wikiFrame('Loch_Modan_Stonewrought_Dam.jpg/560px-Loch_Modan_Stonewrought_Dam.jpg?f3d75f', 'Loch_Modan_Stonewrought_Dam.jpg', 'Intact Stonewrought Dam (Classic)'),
    ],
    retail: [
      wikiFrame('Stonewrought_Dam_%28Cataclysm%29.jpg/560px-Stonewrought_Dam_%28Cataclysm%29.jpg?535efe', 'Stonewrought_Dam_(Cataclysm).jpg', 'Shattered Stonewrought Dam (Cataclysm)'),
    ],
  },
  'eastern-kingdoms/hillsbrad-foothills': {
    classic: [
      wikiFrame('Southshore.jpg/560px-Southshore.jpg?faadd5', 'Southshore.jpg', 'Southshore Harbor (Classic)'),
    ],
    retail: [
      wikiFrame('Ruins_of_Southshore_%28Cataclysm%29.jpg/560px-Ruins_of_Southshore_%28Cataclysm%29.jpg?831765', 'Ruins_of_Southshore_(Cataclysm).jpg', 'Blighted Ruins of Southshore (Cataclysm)'),
    ],
  },
  'eastern-kingdoms/badlands': {
    retail: [
      wikiFrame('Scar_of_the_Worldbreaker.jpg/560px-Scar_of_the_Worldbreaker.jpg?ee658e', 'Scar_of_the_Worldbreaker.jpg', 'Scar of the Worldbreaker, Badlands (Cataclysm)'),
    ],
  },
  'eastern-kingdoms/blasted-lands': {
    retail: [
      wikiFrame('Dark_Portal_Active_Red.jpg/560px-Dark_Portal_Active_Red.jpg?c90cdb', 'Dark_Portal_Active_Red.jpg', 'The Red Dark Portal, Blasted Lands'),
    ],
  },
  'quelthalas/eversong-woods': {
    'burning-crusade': [
      wikiFrame('Eversong_Woods_concept_art_1.jpg/560px-Eversong_Woods_concept_art_1.jpg?aabb2a', 'Eversong_Woods_concept_art_1.jpg', 'Eversong Woods (The Burning Crusade)'),
    ],
  },
  'eastern-kingdoms/eversong-woods': {
    'burning-crusade': [
      wikiFrame('Eversong_Woods_concept_art_1.jpg/560px-Eversong_Woods_concept_art_1.jpg?aabb2a', 'Eversong_Woods_concept_art_1.jpg', 'Eversong Woods (The Burning Crusade)'),
    ],
  },
  'quelthalas/silvermoon-city': {
    'burning-crusade': [
      wikiFrame('Silvermoon_City_Concept_art.jpg/560px-Silvermoon_City_Concept_art.jpg?aa40c1', 'Silvermoon_City_Concept_art.jpg', 'Silvermoon City (The Burning Crusade)'),
    ],
  },
  'eastern-kingdoms/silvermoon-city': {
    'burning-crusade': [
      wikiFrame('Silvermoon_City_Concept_art.jpg/560px-Silvermoon_City_Concept_art.jpg?aa40c1', 'Silvermoon_City_Concept_art.jpg', 'Silvermoon City (The Burning Crusade)'),
    ],
  },
  'eastern-kingdoms/isle-of-queldanas': {
    'burning-crusade': [
      wikiFrame('Isle_of_Quel%27Danas.jpg/560px-Isle_of_Quel%27Danas.jpg?d95db8', "Isle_of_Quel'Danas.jpg", "Isle of Quel'Danas & the Sunwell"),
    ],
  },
  'kalimdor/silithus-before-the-wound': {
    retail: [
      wikiFrame('Silithus.jpg/560px-Silithus.jpg?9099ce', 'Silithus.jpg', 'Silithus before Sargeras’s Sword'),
    ],
  },
};

function selectEraFrames(key, catalog, expansion) {
  const byEra = eraSpecificFrames[key];
  if (!byEra) return null;
  const edition = catalog?.id || 'retail';
  const expId = expansion?.id;
  if (expId && byEra[expId]) return byEra[expId];
  if (edition === 'classic' || edition === 'forever') {
    return byEra[edition] || byEra.classic || null;
  }
  if (expId === 'classic' || expId === 'burning-crusade' || expId === 'wrath') {
    return byEra.classic || null;
  }
  return byEra.retail || null;
}
const verifiedReferences = {
  'eversong-woods': [wiki + 'Eversong_Woods', 'https://www.wowhead.com/zone=15968/eversong-woods'],
  'silvermoon-city': [wiki + 'Silvermoon_City'],
  zulaman: [wiki + "Zul%27Aman"],
  harandar: [wiki + 'Harandar'],
  karesh: [wiki + "K%27aresh"],
  'tazavesh-the-veiled-market': [wiki + 'Tazavesh,_the_Veiled_Market'],
  worlds: [wiki + 'Great_Dark_Beyond'],
  azeroth: [wiki + 'Azeroth'],
};

function readableReference(url, allowScreenshot = false) {
  try {
    const link = new URL(url);
    if (allowScreenshot && link.origin === 'https://wow.zamimg.com' && link.pathname.startsWith('/uploads/screenshots/')) return link;
    if (link.protocol !== 'https:' || /\.(?:webp|jpe?g|png|gif|svg|avif)$/i.test(link.pathname)) return;
    if (link.hostname === 'wow.zamimg.com' || link.hostname === 'gearhunter.net' ||
        link.hostname === 'wowforeveratlas.com' || link.hostname === 'forever.azerpug.com') return;
    return link;
  } catch { /* Missing or local artwork references have no external source page. */ }
}

function referenceProvider(hostname) {
  if (hostname === 'www.wowhead.com' || hostname === 'wowhead.com' || hostname === 'wow.zamimg.com') return ['Wowhead', asset('lore-wowhead')];
  if (hostname === 'warcraft.wiki.gg') return ['Warcraft Wiki', asset('lore-warcraft-wiki')];
  if (hostname === 'wowpedia.fandom.com') return ['Wowpedia'];
  if (hostname.endsWith('.blizzard.com')) return [blizzard];
  return [];
}

export function loreReferences(sources) {
  const seen = new Set();
  return sources.flatMap(([label, url]) => {
    const link = readableReference(url, true);
    if (!link || seen.has(link.href)) return [];
    seen.add(link.href);
    const [provider, icon] = referenceProvider(link.hostname);
    return [{ label: label || provider || link.hostname, provider, icon, url: link.href }];
  });
}

export function placeMedia({ id, place, catalog, expansion, source, loreSources = [] }) {
  const isMidnight = !expansion?.id || expansion.id === 'midnight';
  const modernEversong = catalog.id === 'retail' && isMidnight && (!place?.region || place.region === 'quelthalas' || place.region === 'eversong-woods');
  const modernSilvermoon = place?.zone === 'eversong-woods' && catalog.id === 'retail' && isMidnight;
  const useMidnight = id === 'eversong-woods' ? modernEversong
    : id === 'silvermoon-city' ? modernSilvermoon : catalog.id === 'retail' && expansion?.id === 'midnight';
  const art = (useMidnight && midnightArt[id]) || (expansion?.id !== 'shadowlands' && laterArt[id]);
  const frames = [];
  const key = place?.region ? place.region + '/' + id : id;
  const wikiImage = wikiLoreMedia[key];
  const eraFrames = selectEraFrames(key, catalog, expansion);
  const localArt = localConceptArt[key];
  const preview = blizzardPreviews[key];
  const illustration = atlasIllustrations[key];
  if (art) {
    const url = blizzardMedia + 'content_entry_media/' + art[1];
    frames.push({ image: asset(`lore-${art[0]}`), fullImage: url, name: place?.name || id, credit: blizzard, url });
  }
  if (eraFrames?.length) {
    frames.push(...eraFrames);
  } else if (localArt) {
    const [file, name, credit] = localArt;
    const image = asset(file);
    frames.push({ image, fullImage: image, name, credit, url: wikiImage?.[2] });
  } else if (wikiImage?.[0]) {
    const [thumbnail, file, , author, title, localImage] = wikiImage;
    const fullImage = thumbnail.replace(/\/thumb\/([^/]+)\/[^/?]+/, '/$1');
    frames.push({ image: localImage ? asset(localImage) : thumbnail, fullImage, name: title || place?.name || id, url: file, credit: `${author} · Warcraft Wiki` });
  }
  if (preview) {
    const [path, article] = preview;
    frames.push({
      image: blizzardMedia + path, name: place?.name || id,
      url: `https://news.blizzard.com/en-us/article/${article}`, credit: blizzard,
    });
  }
  if (!frames.length && illustration) {
    const [file, name] = illustration;
    const image = asset(file);
    frames.push({ image, name, credit: 'WoWCosmos · AI illustration', url: image });
  }
  if (id === 'mardum') {
    const [name, url] = mardumSkyImage;
    frames.push({ image: url, name, url, credit: 'Blizzard screenshot via Wowhead' });
  }

  const refs = (verifiedReferences[id] || []).filter(url =>
    url !== 'https://www.wowhead.com/zone=15968/eversong-woods' || modernEversong);
  const references = loreReferences([
    ...refs.map(url => [undefined, url]),
    [undefined, wikiImage?.[2]],
    [source?.name, source?.url],
    ...loreSources.map(({ name, url }) => [name, url]),
    [undefined, place?.source],
    [undefined, place?.art],
  ]);
  return { frames, references };
}

export function renderLoreReferences(container, references) {
  container.replaceChildren(...references.map(({ label, provider, icon, url }) => {
    const link = document.createElement('a');
    link.className = 'lore-reference';
    const book = bookCitationPath(label, url);
    link.href = book || url;
    if (!book) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    if (icon && !book) {
      const logo = document.createElement('img');
      logo.src = icon;
      logo.alt = '';
      logo.width = logo.height = 16;
      logo.addEventListener('error', () => logo.remove(), { once: true });
      link.append(logo);
    }
    link.append(!book && provider && provider !== label && provider !== blizzard ? `${provider} · ${label}` : label, book ? ' ›' : ' ↗');
    return link;
  }));
}

function setArtworkCredit(container, frame) {
  if (!frame.url) {
    container.textContent = frame.credit;
    return;
  }
  const link = document.createElement('a');
  link.href = frame.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = frame.credit + ' ↗';
  container.replaceChildren(link);
}

export function createLoreGallery(container) {
  const L = text => tr(text, getLocale());
  const figure = document.createElement('figure');
  figure.className = 'lore-gallery';
  figure.hidden = true;
  figure.innerHTML = `<div class="lore-gallery-art">
    <div class="lore-gallery-fill" aria-hidden="true" hidden>
      <img alt="" decoding="async" referrerpolicy="no-referrer">
      <img alt="" decoding="async" referrerpolicy="no-referrer">
    </div>
    <img class="lore-gallery-image" alt="" decoding="async" referrerpolicy="no-referrer">
    <button class="lore-art-size" type="button" aria-label="${L('Expand artwork')}" aria-haspopup="dialog">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-6 6M10 20H4v-6M4 20l6-6"/></svg>
    </button>
  </div>
    <figcaption><span></span><div class="lore-gallery-controls">
      <button type="button" aria-label="${L('Previous lore image')}">‹</button>
      <span aria-live="polite"></span>
      <button type="button" aria-label="${L('Next lore image')}">›</button>
    </div></figcaption>`;
  container.append(figure);

  const dialog = document.createElement('dialog');
  dialog.className = 'lore-art-dialog';
  dialog.setAttribute('aria-label', L('Expanded lore artwork'));
  dialog.innerHTML = `<button class="lore-art-size" type="button" aria-label="${L('Close expanded artwork')}" autofocus>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4l-6 6m0-6v6h6M4 20l6-6m0 6v-6H4"/></svg>
  </button>
  <figure><img alt="" decoding="async" referrerpolicy="no-referrer"><figcaption></figcaption></figure>`;
  document.body.append(dialog);

  const art = figure.querySelector('.lore-gallery-art');
  const picture = art.querySelector('.lore-gallery-image');
  const fill = art.querySelector('.lore-gallery-fill');
  const credit = figure.querySelector('figcaption > span');
  const expand = figure.querySelector('.lore-art-size');
  const expandedPicture = dialog.querySelector('img');
  const expandedCredit = dialog.querySelector('figcaption');
  const controls = figure.querySelector('.lore-gallery-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const position = controls.querySelector('span');
  const unavailable = new Set();
  let frames = [];
  let index = 0;
  let key;

  // Keep the expand button in place until activation when a sharing panel is open.
  expand.addEventListener('mousedown', event => {
    if (event.button === 0) event.preventDefault();
  });
  expand.addEventListener('click', () => {
    const frame = frames[index];
    if (!frame) return;
    expandedPicture.alt = frame.name;
    expandedPicture.src = frame.image;
    setArtworkCredit(expandedCredit, frame);
    dialog.showModal();
    if (frame.fullImage && frame.fullImage !== frame.image) {
      const original = new Image();
      original.referrerPolicy = 'no-referrer';
      original.src = frame.fullImage;
      original.decode().then(() => {
        if (dialog.open && frames[index] === frame) expandedPicture.src = original.src;
      }).catch(() => {});
    }
  });
  function close() {
    if (dialog.open) dialog.close();
  }
  dialog.querySelector('button').addEventListener('click', close);
  dialog.addEventListener('close', () => {
    if (!dialog.open) expandedPicture.removeAttribute('src');
  });
  expandedPicture.addEventListener('error', () => {
    const frame = frames[index];
    if (dialog.open && frame && expandedPicture.src !== frame.image) expandedPicture.src = frame.image;
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) close();
  });

  function framePicture() {
    const portrait = picture.naturalHeight > picture.naturalWidth;
    art.toggleAttribute('data-portrait', portrait);
    fill.hidden = !portrait;
    if (portrait) for (const copy of fill.children) copy.src = picture.src;
  }

  function update() {
    const frame = frames[index];
    figure.hidden = !frame;
    art.removeAttribute('data-portrait');
    fill.hidden = true;
    if (!frame) {
      picture.removeAttribute('src');
      return;
    }
    picture.alt = frame.name;
    if (picture.src !== frame.image) picture.src = frame.image;
    else if (picture.complete) framePicture();
    setArtworkCredit(credit, frame);
    position.textContent = `${index + 1} / ${frames.length}`;
    controls.hidden = frames.length < 2;
  }

  picture.addEventListener('load', framePicture);

  function move(direction) {
    index = (index + direction + frames.length) % frames.length;
    update();
  }
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  figure.addEventListener('keydown', event => {
    if (controls.hidden || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  picture.addEventListener('error', () => {
    const current = frames[index];
    if (!current) return;
    unavailable.add(current.image);
    frames = frames.filter(frame => !unavailable.has(frame.image));
    index = Math.max(0, Math.min(index, frames.length - 1));
    update();
  });

  function render({ frames: entries }) {
    const revision = JSON.stringify(entries);
    if (revision === key) return;
    close();
    key = revision;
    frames = entries.filter(frame => !unavailable.has(frame.image));
    index = 0;
    update();
  }

  return { render, close };
}
