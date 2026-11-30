import { wikiLoreMedia } from './lore-wiki-media.js';
import { mardumSkyImage } from './worlds-sky-catalog.js';

const asset = name => new URL(`./${name}.webp`, import.meta.url).href;
const blizzardMedia = 'https://bnetcmsus-a.akamaihd.net/cms/content_entry_media/';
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

export const unchartedArtwork = {
  image: asset('lore-uncharted-world'),
  name: 'Illustration of an uncharted world',
  credit: 'WoWCosmos · AI illustration',
  url: asset('lore-uncharted-world'),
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

export function placeMedia({ id, place, region, catalog, expansion, source, loreSources = [] }) {
  const modernEversong = catalog.id === 'retail' && (!place?.region || place.region === 'quelthalas' || place.region === 'eversong-woods');
  const modernSilvermoon = place?.zone === 'eversong-woods' && catalog.id === 'retail' && expansion.id === 'midnight';
  const useMidnight = id === 'eversong-woods' ? modernEversong
    : id === 'silvermoon-city' ? modernSilvermoon : catalog.id === 'retail' && expansion.id === 'midnight';
  const art = (useMidnight && midnightArt[id]) || (expansion.id !== 'shadowlands' && laterArt[id]);
  const frames = [];
  const key = place?.region ? place.region + '/' + id : id;
  const wikiImage = wikiLoreMedia[key];
  if (art) {
    const url = blizzardMedia + art[1];
    frames.push({ image: asset(`lore-${art[0]}`), fullImage: url, name: place?.name || id, credit: blizzard, url });
  }
  if (wikiImage?.[0]) {
    const [thumbnail, file, , author, title, localImage] = wikiImage;
    const fullImage = thumbnail.replace(/\/thumb\/([^/]+)\/[^/?]+/, '/$1');
    frames.push({ image: localImage ? asset(localImage) : thumbnail, fullImage, name: title || place?.name || id, url: file, credit: `${author} · Warcraft Wiki` });
  }
  if (id === 'mardum') {
    const [name, url] = mardumSkyImage;
    frames.push({ image: url, name, url, credit: 'Blizzard screenshot via Wowhead' });
  }
  const world = place?.world || region?.world;
  if (!frames.length && world && world !== 'azeroth') frames.push(unchartedArtwork);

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
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    if (icon) {
      const logo = document.createElement('img');
      logo.src = icon;
      logo.alt = '';
      logo.width = logo.height = 16;
      logo.addEventListener('error', () => logo.remove(), { once: true });
      link.append(logo);
    }
    link.append(provider && provider !== label && provider !== blizzard ? `${provider} · ${label}` : label, ' ↗');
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
  const figure = document.createElement('figure');
  figure.className = 'lore-gallery';
  figure.hidden = true;
  figure.innerHTML = `<div class="lore-gallery-art">
    <div class="lore-gallery-fill" aria-hidden="true" hidden>
      <img alt="" decoding="async" referrerpolicy="no-referrer">
      <img alt="" decoding="async" referrerpolicy="no-referrer">
    </div>
    <img class="lore-gallery-image" alt="" decoding="async" referrerpolicy="no-referrer">
    <button class="lore-art-size" type="button" aria-label="Expand artwork" aria-haspopup="dialog">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-6 6M10 20H4v-6M4 20l6-6"/></svg>
    </button>
  </div>
    <figcaption><span></span><div class="lore-gallery-controls">
      <button type="button" aria-label="Previous lore image">‹</button>
      <span aria-live="polite"></span>
      <button type="button" aria-label="Next lore image">›</button>
    </div></figcaption>`;
  container.append(figure);

  const dialog = document.createElement('dialog');
  dialog.className = 'lore-art-dialog';
  dialog.setAttribute('aria-label', 'Expanded lore artwork');
  dialog.innerHTML = `<button class="lore-art-size" type="button" aria-label="Close expanded artwork" autofocus>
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
