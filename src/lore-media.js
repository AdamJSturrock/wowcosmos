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

const chartProviders = {
  'wow.zamimg.com': 'Wowhead',
  'gearhunter.net': 'GearHunter',
  'wowforeveratlas.com': 'WoW Forever Atlas',
  'warcraft.wiki.gg': 'Warcraft Wiki',
  'forever.azerpug.com': 'AzerPUG',
};

function chartArtwork(place, name, article) {
  if (!place?.image) return;
  const link = readableReference(place.art) || readableReference(place.source) || readableReference(article);
  const imageProvider = chartProviders[new URL(place.image, import.meta.url).hostname];
  const sourceProvider = place.art && chartProviders[new URL(place.art, import.meta.url).hostname];
  const provider = imageProvider || sourceProvider;
  const credit = place.generatedChart ? 'WoWCosmos · Illustrated map'
    : provider ? `Blizzard map via ${provider}` : 'Atlas map artwork';
  return { image: place.image, name: `Map of ${name}`, credit, url: link?.href, chart: true };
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
  if (art) frames.push({ image: asset(`lore-${art[0]}`), name: place?.name || id, credit: blizzard, url: blizzardMedia + art[1] });
  if (wikiImage?.[0]) {
    const [image, file, , author] = wikiImage;
    frames.push({ image, name: place.name, url: file, credit: `${author} · Warcraft Wiki` });
  }
  if (id === 'mardum') {
    const [name, url] = mardumSkyImage;
    frames.push({ image: url, name, url, credit: 'Blizzard screenshot via Wowhead' });
  }
  if (id === 'worlds') {
    const image = asset(`social-galaxy-${expansion.id}`);
    frames.push({ image, name: `Great Dark Beyond in ${expansion.name}`, credit: 'WoWCosmos atlas view', url: image });
  }
  const chart = chartArtwork(place, place?.name, wikiImage?.[2]) || chartArtwork(region, region?.name, wikiLoreMedia[region?.id]?.[2]) ||
    (id !== 'worlds' && chartArtwork(catalog, 'Azeroth'));
  if (chart) frames.push(chart);
  const onAzeroth = id !== 'worlds' && (place?.world || region?.world || 'azeroth') === 'azeroth';
  const fallback = onAzeroth ? {
    image: asset('retail-world'), name: 'Map of Azeroth', credit: 'Blizzard map', chart: true,
  } : unchartedArtwork;
  if (!frames.length) frames.push(fallback);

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
  return { frames, fallback, references };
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

export function createLoreGallery(container) {
  const figure = document.createElement('figure');
  figure.className = 'lore-gallery';
  figure.innerHTML = `<div class="lore-gallery-art"><img alt="" decoding="async" referrerpolicy="no-referrer"></div>
    <figcaption><span></span><div class="lore-gallery-controls">
      <button type="button" aria-label="Previous lore image">‹</button>
      <span aria-live="polite"></span>
      <button type="button" aria-label="Next lore image">›</button>
    </div></figcaption>`;
  container.append(figure);
  const picture = figure.querySelector('img');
  const credit = figure.querySelector('figcaption > span');
  const controls = figure.querySelector('.lore-gallery-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const position = controls.querySelector('span');
  const unavailable = new Set();
  let frames;
  let index = 0;
  let key;
  let fallback;

  function update() {
    const frame = frames[index];
    figure.toggleAttribute('data-chart', Boolean(frame.chart));
    picture.alt = frame.name;
    picture.src = frame.image;
    if (frame.url) {
      const link = document.createElement('a');
      link.href = frame.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = frame.credit + ' ↗';
      credit.replaceChildren(link);
    } else credit.textContent = frame.credit;
    position.textContent = `${index + 1} / ${frames.length}`;
    controls.hidden = frames.length < 2;
  }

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
    unavailable.add(frames[index].image);
    frames = frames.filter(frame => !unavailable.has(frame.image));
    if (!frames.length && fallback && !unavailable.has(fallback.image)) frames = [fallback];
    if (!frames.length) return void (figure.hidden = true);
    index = Math.min(index, frames.length - 1);
    update();
  });

  return ({ frames: entries, fallback: spare }) => {
    const revision = JSON.stringify(entries);
    fallback = spare;
    if (revision === key) return;
    key = revision;
    frames = entries.filter(frame => !unavailable.has(frame.image));
    if (!frames.length && fallback && !unavailable.has(fallback.image)) frames = [fallback];
    index = 0;
    figure.hidden = !frames.length;
    if (frames.length) update();
  };
}
