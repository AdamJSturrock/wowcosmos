import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import opentype from 'opentype.js';
import { libraryCoverLayer } from './library-card-cover.js';
import { pageSocialCards } from './page-social-cards.js';
import { audioTours, voiceForTour } from '../src/audio-tours-data.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { socialDestination } from '../src/social-catalog.js';

const totalUnique3DModels = new Set([
  ...Object.values(boss3DManifest).map(entry => entry.file),
  ...Object.values(showcase3DManifest).map(entry => entry.file),
]).size;
const formattedModelCount = totalUnique3DModels.toLocaleString('en-US');

export const SOCIAL_CARD_WIDTH = 1200;
export const SOCIAL_CARD_HEIGHT = 630;

const artworkWidth = 683;
const badgeRight = 1138;
const badgeBottom = 593;
export const panoramaWidth = 1160;
export const panoramaHeight = 510;
const cardArt = 'brand/social/card-art/';
const pngOptions = { compressionLevel: 8, palette: true, quality: 90, effort: 3, dither: .58 };
const assetsByRoot = new Map();

const themes = {
  astral: { line: '#bd8be7', glow: '#743bb7', light: '#e8c6ff', shade: '#25123b' },
  ember: { line: '#e4a46e', glow: '#ad512c', light: '#ffe5aa', shade: '#3d1a20' },
  verdant: { line: '#93ccaa', glow: '#3a9a78', light: '#dcf6d3', shade: '#15332e' },
  tide: { line: '#86beeb', glow: '#28659b', light: '#c4ebff', shade: '#122b40' },
  gilded: { line: '#d7bb85', glow: '#95722f', light: '#fff0bf', shade: '#322331' },
};

function themeFor(entry) {
  const context = `${entry.title} ${entry.kicker}`;
  if (/emerald|ardenweald|dream|harandar|verdant/i.test(context)) return themes.verdant;
  if (/fire|molten|inferno|fel|sargeras|burning|blast|volcan|flame/i.test(context)) return themes.ember;
  if (/dalaran|argus|void|nether|shadowlands|astral|great dark beyond/i.test(context)) return themes.astral;
  if (/water|northrend|azure|frost|tide|vashj|kultiras|kul tiras|ocean|sea|moon/i.test(context)) return themes.tide;
  if (/titan|ulduar|dorn|tanaris|tazavesh|silithus|azeroth|goblin|stone/i.test(context)) return themes.gilded;
  return themes.astral;
}

function cacheFor(root) {
  if (!assetsByRoot.has(root)) {
    assetsByRoot.set(root, {
      artwork: new Map(),
      expansionLogos: new Map(),
      backdrops: new Map(),
      editorialArt: new Map(),
      libraryCovers: new Map(),
      logo: sharp(join(root, 'src/brand-lockup.webp')).resize(415, 139, { fit: 'inside' }).png().toBuffer(),
      panoramaLogo: sharp(join(root, 'src/brand-lockup.webp')).resize(252, 84, { fit: 'inside' }).png().toBuffer(),
      badgeLogo: sharp(join(root, 'src/brand-lockup.webp')).resize(205, 68, { fit: 'inside', withoutEnlargement: true }).png().toBuffer(),
      font: readFile(join(root, 'brand/social/cinzel.ttf')).then(bytes => opentype.parse(Uint8Array.from(bytes).buffer)),
    });
  }
  return assetsByRoot.get(root);
}

export function mapArtworkPlacement(width, height, span = [.15, .85]) {
  const scaledWidth = Math.round(width / height * SOCIAL_CARD_HEIGHT);
  const center = (span[0] + span[1]) / 2;
  const rightLimit = 1166 - (span[1] - center) * scaledWidth;
  const desiredCenter = Math.min(875, rightLimit);
  const origin = Math.round(desiredCenter - center * scaledWidth);
  const left = Math.max(0, origin);
  const inset = left - origin;
  return { left, inset, scaledWidth, width: Math.min(scaledWidth - inset, SOCIAL_CARD_WIDTH - left) };
}

async function resizeArtwork(root, path, crop, fit, focus) {
  let source;
  try {
    source = await readFile(join(root, path));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }

  let image = sharp(source);
  let { width, height } = await image.metadata();
  if (Array.isArray(crop) && crop.length === 4 && crop.every(Number.isInteger)) {
    const [left, top, cropWidth, cropHeight] = crop;
    if (left >= 0 && top >= 0 && cropWidth > 0 && cropHeight > 0 && left + cropWidth <= width && top + cropHeight <= height) {
      width = cropWidth;
      height = cropHeight;
      image = image.extract({ left, top, width, height });
    }
  }

  const fillsHeight = fit === 'height';
  const placement = fillsHeight ? mapArtworkPlacement(width, height, focus) :
    { left: SOCIAL_CARD_WIDTH - artworkWidth, inset: 0, width: artworkWidth, scaledWidth: artworkWidth };
  const layerWidth = placement.width;
  image = image.resize(placement.scaledWidth, SOCIAL_CARD_HEIGHT, {
    fit: fillsHeight ? 'cover' : fit, background: '#00000000',
  });
  if (placement.inset || layerWidth !== placement.scaledWidth) {
    image = image.extract({ left: placement.inset, top: 0, width: layerWidth, height: SOCIAL_CARD_HEIGHT });
  }
  if (fillsHeight || fit === 'cover') {
    const fade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${layerWidth}" height="${SOCIAL_CARD_HEIGHT}">
      <linearGradient id="fade" x2="32%" y2="0%"><stop stop-opacity="0"/><stop offset="1" stop-opacity="1"/></linearGradient>
      <rect width="100%" height="100%" fill="url(#fade)"/>
    </svg>`);
    image = image.ensureAlpha().composite([{ input: fade, blend: 'dest-in' }]);
  }
  return { data: await image.webp({ quality: 87 }).toBuffer(), left: placement.left };
}

export function cachedSourceName(url) {
  return createHash('sha256').update(url).digest('hex').slice(0, 20) + '.webp';
}

async function artworkFor(entry, root, cache) {
  const paths = [
    entry.surface && [`${cardArt}world-${entry.surface}.webp`, undefined, 'contain'],
    entry.art && [entry.art, entry.artCrop, entry.artLayout === 'map' ? 'height' : 'cover'],
    entry.sourceArt && [cardArt + cachedSourceName(entry.sourceArt), undefined, 'height'],
  ].filter(Boolean);
  for (const [path, crop, fit] of paths) {
    const key = JSON.stringify([path, crop, fit, entry.mapFocus]);
    if (!cache.has(key)) {
      if (cache.size >= 96) cache.delete(cache.keys().next().value);
      cache.set(key, resizeArtwork(root, path, crop, fit, entry.mapFocus));
    }
    const artwork = await cache.get(key);
    if (artwork) return artwork;
  }
  return null;
}

async function normalizeBadge(path) {
  const { data, info } = await sharp(path).ensureAlpha().trim({ background: '#00000000', threshold: 8 })
    .raw().toBuffer({ resolveWithObject: true });
  // Translucent glow has less visual weight than the solid lettering.
  let coverage = 0;
  for (let pixel = 3; pixel < data.length; pixel += 4) coverage += (data[pixel] / 255) ** 1.5;
  const scale = Math.min(Math.sqrt(11200 / coverage), 222 / info.width, 102 / info.height);
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize({ width: Math.round(info.width * scale) }).png().toBuffer({ resolveWithObject: true });
}

function expansionBadge(entry, root, cache) {
  const path = entry.expansionLogo;
  if (!path) return null;
  if (!cache.expansionLogos.has(path)) cache.expansionLogos.set(path, normalizeBadge(join(root, path)));
  return cache.expansionLogos.get(path);
}

function badgeLayer({ data, info }) {
  return { input: data, left: badgeRight - info.width, top: badgeBottom - info.height };
}

function realmBackdrop(entry, root, cache) {
  const path = entry.backdrop;
  if (!path) return null;
  if (!cache.backdrops.has(path)) {
    cache.backdrops.set(path, sharp(join(root, path))
      .resize(SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT, { fit: 'cover' })
      .modulate({ brightness: .64 }).png().toBuffer());
  }
  return cache.backdrops.get(path);
}

function wrapTitle(font, value, size, width, options) {
  const lines = [];
  let line = '';
  for (const word of value.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.getAdvanceWidth(next, size, options) > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return [...lines, line];
}

// Embedding glyph outlines keeps the card identical on hosts without installed fonts.
function layoutType(font, value, { size, width, height, tracking = 0 }) {
  const options = { letterSpacing: tracking / size };
  const lines = wrapTitle(font, value, size, width, options);
  const paths = lines.map((line, row) => font.getPath(line, 0, row * size * 1.07, size, options));
  const boxes = paths.map(path => path.getBoundingBox());
  const left = Math.min(...boxes.map(box => box.x1));
  const right = Math.max(...boxes.map(box => box.x2));
  const top = Math.min(...boxes.map(box => box.y1));
  const bottom = Math.max(...boxes.map(box => box.y2));
  const scale = Math.min(1, width / (right - left), height / (bottom - top));
  return { paths, left, top, scale, width: (right - left) * scale, height: (bottom - top) * scale };
}

function typeLayer(layout, x, y, color, weight) {
  const { paths, left, top, scale } = layout;
  return `<g transform="translate(${x} ${y}) scale(${scale}) translate(${-left} ${-top})" fill="${color}" stroke="${color}" stroke-width="${weight}" stroke-linejoin="round">${
    paths.map(path => `<path d="${path.toPathData(2)}"/>`).join('')
  }</g>`;
}

function starField(theme, key) {
  let seed = 2166136261;
  for (const character of String(key)) seed = Math.imul(seed ^ character.codePointAt(0), 16777619);
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  return Array.from({ length: 180 }, () => {
    const x = Math.round(47 + next() * 1105);
    const y = Math.round(39 + next() * 550);
    const radius = (0.43 + next() * 1.27).toFixed(2);
    const opacity = ((x < 610 ? .31 : .72) * next()).toFixed(2);
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${theme.light}" opacity="${opacity}"/>`;
  }).join('');
}

function star(x, y, size, fill, opacity = 1) {
  return `<path d="M0 -${size} 2 -2 ${size} 0 2 2 0 ${size} -2 2 -${size} 0 -2 -2Z" transform="translate(${x} ${y})" fill="${fill}" opacity="${opacity}"/>`;
}

function svgCard(contents) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SOCIAL_CARD_WIDTH}" height="${SOCIAL_CARD_HEIGHT}" viewBox="0 0 ${SOCIAL_CARD_WIDTH} ${SOCIAL_CARD_HEIGHT}">${contents}</svg>`);
}

function cosmos(theme, key, hasArtwork) {
  return svgCard(`
    <defs>
      <linearGradient id="ground" x2="1" y2="1">
        <stop stop-color="#100b19"/><stop offset=".56" stop-color="${theme.shade}"/><stop offset="1" stop-color="#090711"/>
      </linearGradient>
      <radialGradient id="nebula" cx=".76" cy=".50" r=".34" gradientTransform="translate(0 .26) scale(1 .56)">
        <stop stop-color="${theme.glow}" stop-opacity=".7"/><stop offset=".5" stop-color="${theme.glow}" stop-opacity=".27"/><stop offset="1" stop-color="${theme.glow}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="body" cx=".34" cy=".25" r=".72">
        <stop offset="0" stop-color="${theme.line}"/><stop offset=".26" stop-color="${theme.glow}"/>
        <stop offset=".69" stop-color="${theme.shade}"/><stop offset="1" stop-color="#0c0912"/>
      </radialGradient>
      <linearGradient id="ring" x2="1" y2="0">
        <stop stop-color="${theme.line}" stop-opacity=".48"/><stop offset=".46" stop-color="${theme.light}" stop-opacity=".88"/><stop offset="1" stop-color="${theme.glow}" stop-opacity=".21"/>
      </linearGradient>
      <clipPath id="planet"><circle cx="935" cy="315" r="147"/></clipPath>
    </defs>
    <path d="M0 0H1200V630H0Z" fill="url(#ground)"/>
    <path d="M0 0H1200V630H0Z" fill="url(#nebula)" transform="rotate(-13 911 314) scale(1.18 1.25) translate(-142 -58)"/>
    ${starField(theme, key)}
    ${hasArtwork ? '' : `
      <g fill="none" stroke="${theme.line}">
        <circle cx="935" cy="315" r="213" opacity=".2"/>
        <circle cx="935" cy="315" r="188" opacity=".26" stroke-dasharray="1 6"/>
        <path d="M935 84V101M935 529V546M705 315H722M1148 315H1166" opacity=".52"/>
      </g>
      <g transform="rotate(-23 935 315)" fill="none" stroke="url(#ring)">
        <ellipse cx="935" cy="315" rx="237" ry="68" opacity=".44" stroke-width="1.5"/>
        <ellipse cx="935" cy="315" rx="217" ry="56" opacity=".36"/>
      </g>
      <circle cx="935" cy="315" r="147" fill="url(#body)" stroke="${theme.line}" stroke-opacity=".37"/>
      <g clip-path="url(#planet)" fill="none" stroke="${theme.light}" opacity=".27">
        <path d="M783 247Q936 314 1087 247M783 278Q936 346 1087 278M783 308Q935 380 1087 308M783 341Q935 407 1087 341M790 371Q937 432 1080 371M825 407Q938 449 1048 407"/>
        <ellipse cx="935" cy="315" rx="106" ry="147" opacity=".47"/>
        <ellipse cx="935" cy="315" rx="60" ry="147" opacity=".47"/>
      </g>
      <path d="M698 315A237 68 0 0 0 1172 315M719 315A216 55 0 0 0 1151 315" transform="rotate(-23 935 315)" fill="none" stroke="url(#ring)" stroke-width="1.4"/>
      ${star(1063, 141, 18, theme.light, .87)}
      ${star(750, 389, 12, theme.light, .7)}
      <circle cx="1127" cy="218" r="6" fill="${theme.line}"/>
      <circle cx="805" cy="183" r="3" fill="${theme.light}" opacity=".63"/>
    `}
  `);
}

function domainMark(font, y) {
  const domain = layoutType(font, 'wowcosmos.com', { size: 20, width: 175, height: 20, tracking: 1.35 });
  return typeLayer(domain, 43, y, '#f9f2ff', .55);
}

function cornerShade() {
  return `
    <defs>
      <radialGradient id="corner" cx="91%" cy="92%" r="21%">
        <stop stop-color="#080710" stop-opacity=".79"/><stop offset="1" stop-color="#080710" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <path d="M0 0H1200V630H0Z" fill="url(#corner)"/>
  `;
}

function frame(theme, hasArtwork, kickerY, typography, hasBackdrop, hasBadge) {
  const artworkTreatment = hasArtwork ? `
    <defs>
      <linearGradient id="scrim" x2="1" y2="0">
        <stop stop-color="#100b19" stop-opacity="${hasBackdrop ? .62 : 1}"/>
        <stop offset=".43" stop-color="#100b19" stop-opacity="${hasBackdrop ? .84 : 1}"/>
        <stop offset=".60" stop-color="#100b19" stop-opacity=".66"/>
        <stop offset=".82" stop-color="#100b19" stop-opacity=".11"/>
        <stop offset="1" stop-color="#100b19" stop-opacity=".20"/>
      </linearGradient>
      <linearGradient id="shade" x2="0" y2="1">
        <stop stop-color="${theme.shade}" stop-opacity=".33"/>
        <stop offset=".31" stop-color="${theme.shade}" stop-opacity=".05"/>
        <stop offset=".68" stop-color="#0b0812" stop-opacity=".05"/>
        <stop offset="1" stop-color="#0b0812" stop-opacity=".66"/>
      </linearGradient>
    </defs>
    <path d="M0 0H1200V630H0Z" fill="url(#shade)"/>
    <path d="M0 0H1200V630H0Z" fill="url(#scrim)"/>
    <g fill="none" stroke="${theme.line}" opacity=".28">
      <circle cx="953" cy="310" r="222" stroke-dasharray="1 7"/>
      <path d="M953 76V95M953 526V545M721 310H739M1172 310H1189"/>
    </g>` : '';
  return svgCard(`
    ${artworkTreatment}
    ${hasBadge ? cornerShade() : ''}
    <rect x="19.5" y="19.5" width="1161" height="591" rx="2" fill="none" stroke="${theme.line}" stroke-opacity=".35"/>
    <rect x="29.5" y="29.5" width="1141" height="571" rx="1" fill="none" stroke="${theme.line}" stroke-opacity=".15"/>
    <g fill="none" stroke="${theme.line}" stroke-width="2">
      <path d="M20 79V20H81M1119 20H1180V79M20 551V610H81M1119 610H1180V551" opacity=".82"/>
      <path d="M73 527H122M146 527H334" opacity=".62"/>
    </g>
    ${star(134, 527, 6, theme.light, .87)}
    ${star(80, kickerY + 8, 8, theme.line, .96)}
    ${typography}
  `);
}

async function renderPanorama(entry, root, cache, theme) {
  const [map, logo, font, badge] = await Promise.all([
    sharp(join(root, entry.art)).resize(panoramaWidth, panoramaHeight, { fit: 'contain', background: '#080b14' }).png().toBuffer(),
    cache.panoramaLogo,
    cache.font,
    expansionBadge(entry, root, cache),
  ]);
  const title = entry.hash ? entry.title : 'The Great Dark Beyond';
  const heading = layoutType(font, title, { size: 43, width: 812, height: 40 });
  const context = layoutType(font, entry.kicker.toUpperCase(), { size: 17, width: 812, height: 20, tracking: 2.4 });
  const trim = svgCard(`
    <path d="M20 107H1180" stroke="${theme.line}" stroke-opacity=".7"/>
    ${cornerShade()}
    ${domainMark(font, 570)}
    <rect x="19.5" y="13.5" width="1161" height="604" rx="2" fill="none" stroke="${theme.line}" stroke-opacity=".55"/>
    <path d="M298 37V85" stroke="${theme.line}" stroke-opacity=".4"/>
    ${typeLayer(context, 327, 29, theme.light, .4)}
    ${typeLayer(heading, 327, 50, '#f9f2ff', .9)}
  `);
  return sharp({ create: { width: SOCIAL_CARD_WIDTH, height: SOCIAL_CARD_HEIGHT, channels: 3, background: '#100b19' } })
    .composite([{ input: map, left: 20, top: 107 }, { input: trim }, { input: logo, left: 28, top: 21 }, badgeLayer(badge)])
    .png(pngOptions).toBuffer();
}

export async function renderSocialCard(entry, projectRoot) {
  const root = projectRoot instanceof URL ? fileURLToPath(projectRoot) : projectRoot;
  const cache = cacheFor(root);
  const theme = themeFor(entry);
  if (entry.artLayout === 'panorama') return renderPanorama(entry, root, cache, theme);
  const title = entry.cardTitle || entry.title;
  const kicker = entry.kicker || 'Warcraft atlas';
  const titleSize = title.length < 19 ? 83 : title.length < 31 ? 72 : 60;
  const [logo, artwork, font, badge, backdrop] = await Promise.all([
    cache.logo,
    artworkFor(entry, root, cache.artwork),
    cache.font,
    expansionBadge(entry, root, cache),
    realmBackdrop(entry, root, cache),
  ]);
  const heading = layoutType(font, title, { size: titleSize, width: artworkWidth, height: 187 });
  const context = layoutType(font, kicker.toUpperCase(), { size: 23, width: 570, height: 56, tracking: 2.6 });
  const titleY = 480 - heading.height;
  const kickerY = titleY - context.height - 24;
  const typography = [
    typeLayer(heading, 72, titleY, '#f9f2ff', 1.35),
    typeLayer(context, 100, kickerY, theme.light, .45),
    domainMark(font, 570),
  ].join('');
  const layers = [];
  if (backdrop) layers.push({ input: backdrop });
  if (artwork) layers.push({ input: artwork.data, top: 0, left: artwork.left });
  return sharp(cosmos(theme, entry.cardKey || entry.key || title, Boolean(artwork) || entry.artLayout === 'map'))
    .composite([
      ...layers,
      { input: frame(theme, Boolean(artwork || backdrop), kickerY, typography, Boolean(backdrop), Boolean(badge)), top: 0, left: 0 },
      { input: logo, left: 68, top: 54 },
      ...(badge ? [badgeLayer(badge)] : []),
    ])
    .png(pngOptions)
    .toBuffer();
}

export async function renderLibraryCard(book, projectRoot) {
  const root = projectRoot instanceof URL ? fileURLToPath(projectRoot) : projectRoot;
  const cache = cacheFor(root);
  const backdropPath = 'brand/social/library-archive.jpg';
  if (!cache.backdrops.has(backdropPath)) {
    cache.backdrops.set(backdropPath, sharp(join(root, backdropPath))
      .resize(SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT, { fit: 'cover' }).jpeg({ quality: 93 }).toBuffer());
  }
  const [backdrop, logo, font, cover] = await Promise.all([
    cache.backdrops.get(backdropPath), cache.panoramaLogo, cache.font, libraryCoverLayer(book, cache.libraryCovers),
  ]);
  const palette = {
    Novel: '#efc995', 'Lore & history': '#f0cf94', 'World guide': '#b6e1ce',
    'Comics & manga': '#eeb8c3', Anthology: '#e0ceff', Film: '#f4bc99', Tabletop: '#b9d5f0',
  };
  const accent = palette[book?.category] || '#efc995';
  const size = book ? (book.title.length > 53 ? 53 : 69) : 87;
  const heading = layoutType(font, book?.title || 'Warcraft Lore Library', { size, width: 668, height: 235 });
  const context = book && layoutType(font, book.category.toUpperCase(), { size: 22, width: 665, height: 23, tracking: 2.9 });
  const authors = book?.authors.slice(0, 2).join(' · ') || '';
  const credit = book ? [authors && (book.authors.length > 2 ? authors + ' et al.' : authors), book.edition.published?.slice(0, 4)].filter(Boolean).join(' · ') : 'Novels · Comics · Histories';
  const headingY = 335 - heading.height / 2;
  const overlay = svgCard(`
    <defs><linearGradient id="library-shade" x2="1" y2="0">
      <stop stop-color="#100a15" stop-opacity=".62"/><stop offset=".51" stop-color="#100a15" stop-opacity=".47"/>
      <stop offset=".78" stop-color="#100a15" stop-opacity="0"/>
    </linearGradient></defs>
    <rect width="1200" height="630" fill="url(#library-shade)"/>
${cover}
    <rect x="22" y="22" width="1156" height="586" rx="6" fill="none" stroke="${accent}" stroke-opacity=".45"/>
    <path d="M22 83V22H83M1117 22h61v61M22 547v61h61m1034 0h61v-61"
      fill="none" stroke="${accent}" stroke-opacity=".83" stroke-width="2"/>
    <path d="M66 135h250M66 518h255" stroke="${accent}" stroke-opacity=".54"/>
    ${context ? typeLayer(context, 67, headingY - 46, accent, .4) : ''}
    ${typeLayer(heading, 64, headingY, '#fff2df', .95)}
    ${credit ? typeLayer(layoutType(font, credit, { size: 26, width: 625, height: 28 }), 68, headingY + heading.height + 23, '#efdecc', .25) : ''}
    ${domainMark(font, 560)}
  `);
  return sharp(backdrop).composite([{ input: overlay }, { input: logo, left: 63, top: 44 }])
    .jpeg({ quality: 85, mozjpeg: true }).toBuffer();
}

export async function renderLandingCard(projectRoot) {
  const root = projectRoot instanceof URL ? fileURLToPath(projectRoot) : projectRoot;
  const cache = cacheFor(root);
  const cardW = 196;
  const cardH = 382;
  const cardTop = 124;
  const cardXs = [546, 762, 978];
  const cardMask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}">
    <rect width="${cardW}" height="${cardH}" rx="12" fill="#fff"/>
  </svg>`);

  const prepCard = file => sharp(join(root, file))
    .resize(cardW, cardH, { fit: 'cover', position: 'top' })
    .ensureAlpha()
    .composite([{ input: cardMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  const [backdrop, logo, font, foreverCard, midnightCard, classicCard] = await Promise.all([
    sharp(join(root, 'src/home-hero-cosmos.webp')).resize(SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT, { fit: 'cover' }).png().toBuffer(),
    cache.logo,
    cache.font,
    prepCard('src/home-card-forever.webp'),
    prepCard('src/home-card-midnight.webp'),
    prepCard('src/home-card-classic.webp'),
  ]);

  const kicker = layoutType(font, 'WARCRAFT OBSERVATORY', { size: 20, width: 460, height: 24, tracking: 2.8 });
  const heading = layoutType(font, 'CHOOSE YOUR WORLD', { size: 58, width: 455, height: 150 });
  const sub = layoutType(font, 'Forever · Midnight · Classic', { size: 22, width: 460, height: 28, tracking: 1.2 });
  const overlay = svgCard(`
    <defs>
      <linearGradient id="landing-shade" x2="1" y2="0">
        <stop offset="0" stop-color="#0b0814" stop-opacity=".92"/>
        <stop offset=".46" stop-color="#100c1c" stop-opacity=".78"/>
        <stop offset=".75" stop-color="#100c1c" stop-opacity=".28"/>
        <stop offset="1" stop-color="#0b0814" stop-opacity=".46"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#landing-shade)"/>
    <rect x="20" y="20" width="1160" height="590" rx="6" fill="none" stroke="#bd8be7" stroke-opacity=".45"/>
    <path d="M20 76V20H76M1124 20h56v56M20 554v56h56m1048 0h56v-56" fill="none" stroke="#efc98e" stroke-opacity=".8" stroke-width="2"/>
    <path d="M62 214h380M62 508h380" stroke="#bd8be7" stroke-opacity=".45"/>
    ${typeLayer(kicker, 64, 240, '#efc98e', .4)}
    ${typeLayer(heading, 62, 282, '#f9f2ff', 1.1)}
    ${typeLayer(sub, 64, 446, '#ddd0ff', .35)}
    ${domainMark(font, 558)}
  `);

  const cardFrames = svgCard(`
    <rect x="${cardXs[0]}" y="${cardTop}" width="${cardW}" height="${cardH}" rx="12" fill="none" stroke="#f5b95b" stroke-opacity=".72" stroke-width="2"/>
    <rect x="${cardXs[1]}" y="${cardTop - 16}" width="${cardW}" height="${cardH}" rx="12" fill="none" stroke="#c9a6ff" stroke-opacity=".88" stroke-width="2.5"/>
    <rect x="${cardXs[2]}" y="${cardTop}" width="${cardW}" height="${cardH}" rx="12" fill="none" stroke="#4ce37d" stroke-opacity=".72" stroke-width="2"/>
  `);

  return sharp(backdrop)
    .composite([
      { input: overlay },
      { input: foreverCard, left: cardXs[0], top: cardTop },
      { input: midnightCard, left: cardXs[1], top: cardTop - 16 },
      { input: classicCard, left: cardXs[2], top: cardTop },
      { input: cardFrames },
      { input: logo, left: 60, top: 58 },
    ])
    .png(pngOptions)
    .toBuffer();
}

const TOUR_HERO_ART = {
  'arthas-menethil': 'src/home-tour-arthas.webp',
  'bronzebeard-legacy': 'src/audio-tours/titles/title-bronzebeard-ironforge.webp',
  'sylvanas-windrunner': 'src/home-tour-sylvanas.webp',
  'thrall-son-of-frostwolf': 'src/audio-tours/titles/expansion-warlords.webp',
  'anduin-wrynn': 'src/audio-tours/titles/title-anduin-stormwind.webp',
  'illidan-stormrage': 'src/home-tour-illidan.webp',
  'fall-of-lordaeron': 'src/audio-tours/titles/chronicle-fall-of-lordaeron.webp',
  'ancient-kalimdor': 'src/audio-tours/titles/chronicle-ancient-kalimdor.webp',
  'stormwind-first-war': 'src/audio-tours/titles/chronicle-stormwind-first-war.webp',
  'shattered-outland': 'src/audio-tours/titles/chronicle-shattered-outland.webp',
  'northrend-frozen-roof': 'src/audio-tours/titles/chronicle-northrend-frozen-roof.webp',
  'pandaria-mists': 'src/audio-tours/titles/chronicle-pandaria-mists.webp',
  'broken-isles-legion': 'src/audio-tours/titles/chronicle-broken-isles-legion.webp',
  'great-sea-empires': 'src/audio-tours/titles/chronicle-great-sea-empires.webp',
  'dragon-isles-awakening': 'src/audio-tours/titles/chronicle-dragon-isles-awakening.webp',
  'khaz-algar-worldsoul': 'src/audio-tours/titles/chronicle-khaz-algar-worldsoul.webp',
  'realms-of-death-and-elements': 'src/audio-tours/titles/chronicle-realms-of-death-and-elements.webp',
  'great-dark-beyond': 'src/audio-tours/titles/chronicle-great-dark-beyond.webp',
  'expansion-classic': 'src/audio-tours/titles/expansion-classic.webp',
  'expansion-burning-crusade': 'src/audio-tours/titles/expansion-burning-crusade.webp',
  'expansion-wrath': 'src/audio-tours/titles/expansion-wrath.webp',
  'expansion-cataclysm': 'src/audio-tours/titles/expansion-cataclysm.webp',
  'expansion-mists': 'src/audio-tours/titles/expansion-mists.webp',
  'expansion-warlords': 'src/audio-tours/titles/expansion-warlords.webp',
  'expansion-legion': 'src/audio-tours/titles/expansion-legion.webp',
  'expansion-battle-for-azeroth': 'src/audio-tours/titles/expansion-battle-for-azeroth.webp',
  'expansion-shadowlands': 'src/audio-tours/titles/expansion-shadowlands.webp',
  'expansion-dragonflight': 'src/audio-tours/titles/expansion-dragonflight.webp',
  'expansion-the-war-within': 'src/audio-tours/titles/expansion-the-war-within.webp',
  'expansion-midnight': 'src/audio-tours/titles/expansion-midnight.webp',
  'jaina-proudmoore': 'src/audio-tours/titles/title-jaina-proudmoore.webp',
  'medivh-last-guardian': 'src/audio-tours/titles/title-medivh-karazhan.webp',
  'queen-azshara': 'src/audio-tours/titles/title-queen-azshara.webp',
  'deathwing-earth-warder': 'src/audio-tours/titles/title-deathwing-cataclysm.webp',
  'kaelthas-sunstrider': 'src/audio-tours/titles/title-kaelthas-sunwell.webp',
  'xalatath-harbinger': 'src/audio-tours/titles/title-xalatath-harbinger.webp',
  'sargeras-burning-crusade': 'src/audio-tours/titles/chronicle-sargeras-burning-crusade.webp',
  'titan-pantheon-facilities': 'src/audio-tours/titles/chronicle-titan-pantheon-facilities.webp',
  'elemental-lords-planes': 'src/audio-tours/titles/chronicle-elemental-lords-planes.webp',
  'cosmic-void': 'src/audio-tours/titles/chronicle-cosmic-void.webp',
  'old-gods-black-empire': 'src/audio-tours/titles/chronicle-old-gods-black-empire.webp',
  'war-of-the-three-hammers': 'src/audio-tours/titles/chronicle-war-of-the-three-hammers.webp',
  'raid-molten-core': 'src/audio-tours/titles/raid-molten-core.webp',
  'raid-blackwing-lair': 'src/audio-tours/titles/raid-blackwing-lair.webp',
  'raid-temple-of-ahnqiraj': 'src/audio-tours/titles/raid-temple-of-ahnqiraj.webp',
  'raid-karazhan': 'src/audio-tours/titles/raid-karazhan.webp',
  'raid-black-temple': 'src/audio-tours/titles/raid-black-temple.webp',
  'raid-sunwell-plateau': 'src/audio-tours/titles/raid-sunwell-plateau.webp',
  'raid-naxxramas': 'src/audio-tours/titles/raid-naxxramas.webp',
  'raid-ulduar': 'src/audio-tours/titles/raid-ulduar.webp',
  'raid-icecrown-citadel': 'src/audio-tours/titles/raid-icecrown-citadel.webp',
  'raid-firelands': 'src/audio-tours/titles/raid-firelands.webp',
  'raid-dragon-soul': 'src/audio-tours/titles/raid-dragon-soul.webp',
  'raid-throne-of-thunder': 'src/audio-tours/titles/raid-throne-of-thunder.webp',
  'raid-siege-of-orgrimmar': 'src/audio-tours/titles/raid-siege-of-orgrimmar.webp',
  'raid-blackrock-foundry': 'src/audio-tours/titles/raid-blackrock-foundry.webp',
  'raid-hellfire-citadel': 'src/audio-tours/titles/raid-hellfire-citadel.webp',
  'raid-the-nighthold': 'src/audio-tours/titles/raid-the-nighthold.webp',
  'raid-tomb-of-sargeras': 'src/audio-tours/titles/raid-tomb-of-sargeras.webp',
  'raid-antorus': 'src/audio-tours/titles/raid-antorus.webp',
  'raid-the-eternal-palace': 'src/audio-tours/titles/raid-the-eternal-palace.webp',
  'raid-nyalotha': 'src/audio-tours/titles/raid-nyalotha.webp',
  'raid-castle-nathria': 'src/audio-tours/titles/raid-castle-nathria.webp',
  'raid-sepulcher': 'src/audio-tours/titles/raid-sepulcher.webp',
  'raid-amirdrassil': 'src/audio-tours/titles/raid-amirdrassil.webp',
  'raid-nerub-ar-palace': 'src/audio-tours/titles/raid-nerub-ar-palace.webp',
  'raid-the-voidspire': 'src/audio-tours/titles/raid-the-voidspire.webp',
  'raid-march-on-queldanas': 'src/audio-tours/titles/raid-march-on-queldanas.webp',
  'raid-blackrock-depths': 'src/audio-tours/titles/raid-blackrock-depths.webp',
  'raid-zulgurub': 'src/audio-tours/titles/raid-zulgurub.webp',
  'raid-serpentshrine-cavern': 'src/audio-tours/titles/raid-serpentshrine-cavern.webp',
  'raid-the-eye': 'src/audio-tours/titles/raid-the-eye.webp',
  'raid-battle-for-mount-hyjal': 'src/audio-tours/titles/raid-battle-for-mount-hyjal.webp',
  'raid-zulaman': 'src/audio-tours/titles/raid-zulaman.webp',
  'raid-trial-of-the-crusader': 'src/audio-tours/titles/raid-trial-of-the-crusader.webp',
  'raid-blackwing-descent': 'src/audio-tours/titles/raid-blackwing-descent.webp',
  'raid-the-bastion-of-twilight': 'src/audio-tours/titles/raid-the-bastion-of-twilight.webp',
  'raid-mogushan-vaults': 'src/audio-tours/titles/raid-mogushan-vaults.webp',
  'raid-highmaul': 'src/audio-tours/titles/raid-highmaul.webp',
  'raid-the-emerald-nightmare': 'src/audio-tours/titles/raid-the-emerald-nightmare.webp',
  'raid-battle-of-dazaralor': 'src/audio-tours/titles/raid-battle-of-dazaralor.webp',
  'raid-sanctum-of-domination': 'src/audio-tours/titles/raid-sanctum-of-domination.webp',
  'raid-vault-of-the-incarnates': 'src/audio-tours/titles/raid-vault-of-the-incarnates.webp',
  'raid-manaforge-omega': 'src/audio-tours/titles/raid-manaforge-omega.webp',
  'raid-ruins-of-ahnqiraj': 'src/audio-tours/titles/raid-ruins-of-ahnqiraj.webp',
  'raid-gruuls-lair': 'src/audio-tours/titles/raid-gruuls-lair.webp',
  'raid-magtheridons-lair': 'src/audio-tours/titles/raid-magtheridons-lair.webp',
  'raid-vault-of-archavon': 'src/audio-tours/titles/raid-vault-of-archavon.webp',
  'raid-the-obsidian-sanctum': 'src/audio-tours/titles/raid-the-obsidian-sanctum.webp',
  'raid-the-eye-of-eternity': 'src/audio-tours/titles/raid-the-eye-of-eternity.webp',
  'raid-onyxias-lair': 'src/audio-tours/titles/raid-onyxias-lair.webp',
  'raid-the-ruby-sanctum': 'src/audio-tours/titles/raid-the-ruby-sanctum.webp',
  'raid-baradin-hold': 'src/audio-tours/titles/raid-baradin-hold.webp',
  'raid-throne-of-the-four-winds': 'src/audio-tours/titles/raid-throne-of-the-four-winds.webp',
  'raid-heart-of-fear': 'src/audio-tours/titles/raid-heart-of-fear.webp',
  'raid-terrace-of-endless-spring': 'src/audio-tours/titles/raid-terrace-of-endless-spring.webp',
  'raid-trial-of-valor': 'src/audio-tours/titles/raid-trial-of-valor.webp',
  'raid-uldir': 'src/audio-tours/titles/raid-uldir.webp',
  'raid-crucible-of-storms': 'src/audio-tours/titles/raid-crucible-of-storms.webp',
  'raid-aberrus-the-shadowed-crucible': 'src/audio-tours/titles/raid-aberrus-the-shadowed-crucible.webp',
  'raid-liberation-of-undermine': 'src/audio-tours/titles/raid-liberation-of-undermine.webp',
  'raid-the-dreamrift': 'src/audio-tours/titles/raid-the-dreamrift.webp',
  'raid-sporefall': 'src/audio-tours/titles/raid-sporefall.webp',
  'raid-the-tidebound-grotto': 'src/audio-tours/titles/raid-the-tidebound-grotto.webp',
  'raid-the-venomous-abyss': 'src/audio-tours/titles/raid-the-venomous-abyss.webp',
  'raid-the-unbinding-of-kithix': 'src/audio-tours/titles/raid-the-unbinding-of-kithix.webp',
};

const TOUR_HERO_CUTOUT = {
  'arthas-menethil': { path: 'src/audio-tours/cutouts/arthas-menethil.webp', width: 420, height: 590, left: 750, top: 24 },
  'bronzebeard-legacy': { path: 'src/audio-tours/cutouts/bronzebeard-legacy.webp', width: 495, height: 450, left: 685, top: 112 },
  'sylvanas-windrunner': { path: 'src/audio-tours/cutouts/sylvanas-windrunner.webp', width: 420, height: 590, left: 744, top: 24 },
  'thrall-son-of-frostwolf': { path: 'src/audio-tours/cutouts/thrall-son-of-frostwolf.webp', width: 430, height: 590, left: 742, top: 24 },
  'anduin-wrynn': { path: 'src/audio-tours/cutouts/anduin-wrynn.webp', width: 470, height: 590, left: 712, top: 24 },
  'illidan-stormrage': { path: 'src/audio-tours/cutouts/illidan-stormrage.webp', width: 530, height: 510, left: 656, top: 66 },
  'jaina-proudmoore': { path: 'src/audio-tours/cutouts/jaina-proudmoore.webp', width: 410, height: 590, left: 752, top: 24 },
  'medivh-last-guardian': { path: 'src/audio-tours/cutouts/medivh-last-guardian.webp', width: 410, height: 590, left: 752, top: 24 },
  'queen-azshara': { path: 'src/audio-tours/cutouts/queen-azshara.webp', width: 520, height: 500, left: 664, top: 72 },
  'deathwing-earth-warder': { path: 'src/audio-tours/cutouts/deathwing-earth-warder.webp', width: 530, height: 490, left: 658, top: 78 },
  'kaelthas-sunstrider': { path: 'src/audio-tours/cutouts/kaelthas-sunstrider.webp', width: 410, height: 590, left: 752, top: 24 },
  'xalatath-harbinger': { path: 'src/audio-tours/cutouts/xalatath-harbinger.webp', width: 460, height: 590, left: 720, top: 24 },
};

function tourWaveformSvg(x, y, color) {
  const heights = [10, 20, 14, 24, 12];
  return `<g fill="${color}" opacity=".92">${heights.map((h, i) =>
    `<rect x="${x + i * 7}" y="${y + (24 - h) / 2}" width="4" height="${h}" rx="2"/>`).join('')}</g>`;
}

export async function renderTourCard(tour, projectRoot) {
  const root = projectRoot instanceof URL ? fileURLToPath(projectRoot) : projectRoot;
  const cache = cacheFor(root);

  if (!tour) {
    const totalChapters = audioTours.reduce((sum, item) => sum + item.stops.length, 0);
    const cardW = 196;
    const cardH = 382;
    const cardTop = 124;
    const cardXs = [546, 762, 978];
    const cardMask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}">
      <rect width="${cardW}" height="${cardH}" rx="12" fill="#fff"/>
    </svg>`);
    const prepCard = file => sharp(join(root, file))
      .resize(cardW, cardH, { fit: 'cover', position: 'center' })
      .ensureAlpha()
      .composite([{ input: cardMask, blend: 'dest-in' }])
      .png()
      .toBuffer();

    const [backdrop, logo, font, arthasCard, illidanCard, sylvanasCard] = await Promise.all([
      sharp(join(root, 'src/home-hero-cosmos.webp')).resize(SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT, { fit: 'cover' }).png().toBuffer(),
      cache.logo,
      cache.font,
      prepCard('src/home-tour-arthas.webp'),
      prepCard('src/home-tour-illidan.webp'),
      prepCard('src/home-tour-sylvanas.webp'),
    ]);

    const kicker = layoutType(font, 'GUIDED AUDIO TOURS', { size: 20, width: 420, height: 24, tracking: 2.8 });
    const heading = layoutType(font, 'HEAR AZEROTH’S SAGAS', { size: 54, width: 455, height: 150 });
    const sub = layoutType(font, `${audioTours.length} Tours · ${totalChapters} Voiced Chapters`, { size: 21, width: 460, height: 28, tracking: 1.0 });
    const overlay = svgCard(`
      <defs>
        <linearGradient id="tours-shade" x2="1" y2="0">
          <stop offset="0" stop-color="#0b0814" stop-opacity=".94"/>
          <stop offset=".48" stop-color="#100c1c" stop-opacity=".82"/>
          <stop offset=".78" stop-color="#100c1c" stop-opacity=".32"/>
          <stop offset="1" stop-color="#0b0814" stop-opacity=".48"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#tours-shade)"/>
      <rect x="20" y="20" width="1160" height="590" rx="6" fill="none" stroke="#efc98e" stroke-opacity=".48"/>
      <path d="M20 76V20H76M1124 20h56v56M20 554v56h56m1048 0h56v-56" fill="none" stroke="#efc98e" stroke-opacity=".85" stroke-width="2"/>
      <path d="M62 214h380M62 508h380" stroke="#efc98e" stroke-opacity=".42"/>
      ${tourWaveformSvg(64, 238, '#efc98e')}
      ${typeLayer(kicker, 110, 241, '#efc98e', .4)}
      ${typeLayer(heading, 62, 286, '#fff6e8', 1.1)}
      ${typeLayer(sub, 64, 452, '#e2d6f8', .35)}
      ${domainMark(font, 558)}
    `);
    const cardFrames = svgCard(`
      <rect x="${cardXs[0]}" y="${cardTop}" width="${cardW}" height="${cardH}" rx="12" fill="none" stroke="#86beeb" stroke-opacity=".78" stroke-width="2"/>
      <rect x="${cardXs[1]}" y="${cardTop - 16}" width="${cardW}" height="${cardH}" rx="12" fill="none" stroke="#93ccaa" stroke-opacity=".88" stroke-width="2.5"/>
      <rect x="${cardXs[2]}" y="${cardTop}" width="${cardW}" height="${cardH}" rx="12" fill="none" stroke="#bd8be7" stroke-opacity=".78" stroke-width="2"/>
    `);
    return sharp(backdrop)
      .composite([
        { input: overlay },
        { input: arthasCard, left: cardXs[0], top: cardTop },
        { input: illidanCard, left: cardXs[1], top: cardTop - 16 },
        { input: sylvanasCard, left: cardXs[2], top: cardTop },
        { input: cardFrames },
        { input: logo, left: 60, top: 58 },
      ])
      .png(pngOptions)
      .toBuffer();
  }

  const theme = themeFor({ title: tour.title, kicker: tour.regionLabel || '' });
  const voice = voiceForTour(tour);
  const firstStop = tour.stops[0];
  const dest = firstStop ? socialDestination(firstStop.route) : null;
  const heroArtPath = TOUR_HERO_ART[tour.id];
  const cutoutSpec = TOUR_HERO_CUTOUT[tour.id];

  const [logo, font, heroBackdrop, heroCutout, destArtwork, destBackdrop] = await Promise.all([
    cache.logo,
    cache.font,
    heroArtPath
      ? sharp(join(root, heroArtPath)).resize(SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT, { fit: 'cover', position: 'center' }).png().toBuffer().catch(() => null)
      : null,
    cutoutSpec
      ? sharp(join(root, cutoutSpec.path))
          .resize(cutoutSpec.width, cutoutSpec.height, { fit: 'inside', withoutEnlargement: true })
          .png()
          .toBuffer()
          .catch(() => null)
      : null,
    !heroArtPath && dest ? artworkFor(dest, root, cache.artwork) : null,
    !heroArtPath && dest ? realmBackdrop(dest, root, cache) : null,
  ]);

  const categoryText = tour.category === 'expansion-story'
    ? 'AUDIO TOUR · EXPANSION STORY'
    : tour.category === 'character-saga'
      ? 'AUDIO TOUR · CHARACTER SAGA'
      : tour.category === 'raid-chronicle'
        ? 'AUDIO TOUR · RAID LORE TOUR'
        : 'AUDIO TOUR · WORLD CHRONICLE';
  const titleSize = tour.title.length < 24 ? 72 : tour.title.length < 38 ? 58 : 48;
  const heading = layoutType(font, tour.title, { size: titleSize, width: heroCutout ? 565 : 650, height: 210 });
  const kicker = layoutType(font, categoryText, { size: 20, width: 540, height: 26, tracking: 2.5 });
  const metaLine = layoutType(
    font,
    `Narrated by ${voice.shortName} · ${tour.durationLabel}`,
    { size: 22, width: 630, height: 28, tracking: 0.7 },
  );
  const titleY = 426 - heading.height;
  const kickerY = titleY - 42;

  const playMedallion = heroCutout ? '' : `
    <g transform="translate(972 315)">
      <circle r="76" fill="#0d0917" fill-opacity=".56" stroke="${theme.line}" stroke-opacity=".75" stroke-width="2"/>
      <circle r="62" fill="none" stroke="#efc98e" stroke-opacity=".52" stroke-dasharray="3 6"/>
      <polygon points="-14,-24 28,0 -14,24" fill="#fff3d6" fill-opacity=".94"/>
    </g>`;

  const overlay = svgCard(`
    <defs>
      <linearGradient id="tour-scrim" x2="1" y2="0">
        <stop offset="0" stop-color="#0d0916" stop-opacity=".95"/>
        <stop offset=".48" stop-color="#100b19" stop-opacity=".86"/>
        <stop offset=".72" stop-color="#100b19" stop-opacity=".42"/>
        <stop offset="1" stop-color="#0d0916" stop-opacity=".28"/>
      </linearGradient>
      <linearGradient id="tour-shade" x2="0" y2="1">
        <stop stop-color="${theme.shade}" stop-opacity=".38"/>
        <stop offset=".5" stop-color="#0d0916" stop-opacity=".12"/>
        <stop offset="1" stop-color="#090610" stop-opacity=".72"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#tour-shade)"/>
    <rect width="1200" height="630" fill="url(#tour-scrim)"/>
    <rect x="20" y="20" width="1160" height="590" rx="6" fill="none" stroke="${theme.line}" stroke-opacity=".44"/>
    <path d="M20 79V20H81M1119 20H1180V79M20 551V610H81M1119 610H1180V551" fill="none" stroke="#efc98e" stroke-opacity=".84" stroke-width="2"/>
    <path d="M72 524H388" stroke="${theme.line}" stroke-opacity=".52"/>
    ${playMedallion}
    ${tourWaveformSvg(72, kickerY - 2, '#efc98e')}
    ${typeLayer(kicker, 118, kickerY + 1, '#efc98e', .4)}
    ${typeLayer(heading, 72, titleY, '#faf3ff', 1.25)}
    ${typeLayer(metaLine, 72, 456, theme.light, .35)}
    ${domainMark(font, 562)}
  `);

  const base = heroBackdrop
    ? sharp(heroBackdrop)
    : sharp(cosmos(theme, `tour-${tour.id}`, Boolean(destArtwork)));

  const layers = [];
  if (!heroBackdrop && destBackdrop) layers.push({ input: destBackdrop });
  if (!heroBackdrop && destArtwork) layers.push({ input: destArtwork.data, top: 0, left: destArtwork.left });
  layers.push({ input: overlay, top: 0, left: 0 });
  if (heroCutout && cutoutSpec) {
    const meta = await sharp(heroCutout).metadata();
    const left = Math.round(cutoutSpec.left + (cutoutSpec.width - (meta.width || cutoutSpec.width)) / 2);
    const top = Math.round(cutoutSpec.top + (cutoutSpec.height - (meta.height || cutoutSpec.height)) / 2);
    layers.push({ input: heroCutout, left, top });
  }
  layers.push({ input: logo, left: 68, top: 50 });

  return base.composite(layers).png(pngOptions).toBuffer();
}

export const sectionSocialCards = [
  ...pageSocialCards,
  {
    path: '/social/models.png',
    kicker: 'INTERACTIVE 3D STUDIO',
    title: 'Warcraft 3D Model Viewer',
    subtitle: `${formattedModelCount} Animated Bosses, Heroes, Weapons, Mounts & Starships`,
    backdrop: 'src/audio-tours/art/raid-icecrown-frozen-throne.webp',
  },
  {
    path: '/social/models-embed-docs.png',
    kicker: '3D EMBED API · DEVELOPER DOCS',
    title: 'Embed WoW 3D Models',
    subtitle: `${formattedModelCount}+ Free iframe Embeds, Live Playground & postMessage API`,
    backdrop: 'src/social-galaxy-legion.webp',
  },
  {
    path: '/social/videos.png',
    kicker: 'CURATED ARCHIVE',
    title: 'Warcraft Lore Videos',
    subtitle: 'Timelines, Deep Dives & Official Animated Shorts',
    backdrop: 'src/social-galaxy-wrath.webp',
  },
  {
    path: '/social/community.png',
    kicker: 'AZEROTH DIRECTORY',
    title: 'Warcraft Community Hub',
    subtitle: 'Top Creators, Ranked Fan Sites & Interactive Maps',
    backdrop: 'src/social-galaxy-dragonflight.webp',
  },
  {
    path: '/social/store.png',
    kicker: 'COMPLETE CATALOG',
    title: 'WoWCosmos Store',
    subtitle: 'Warcraft Books, Blizzard Gear & Battle.net Keys',
    backdrop: 'src/social-galaxy-midnight.webp',
  },
  {
    path: '/social/digital-store.png',
    kicker: 'DIGITAL KEYS',
    title: 'Battle.net Digital Store',
    subtitle: 'Game Time, Gift Cards & Warcraft PC Keys',
    backdrop: 'src/social-galaxy-the-war-within.webp',
  },
  {
    path: '/social/boss-quiz.png',
    layout: 'boss-quiz',
    kicker: '3D SILHOUETTE QUIZ · 4 VARIANTS',
    title: "Who's That Raid Boss?!",
    subtitle: '3D Silhouette Quiz · 439+ Raid Bosses · 2,982 Pets · Daily & Ranked',
    backdrop: 'src/audio-tours/art/raid-icecrown-frozen-throne.webp',
  },
  {
    path: '/social/wowguesser.png',
    layout: 'wowguesser',
    kicker: '360° AZEROTH CHALLENGE',
    title: 'WoWGuesser',
    subtitle: '360° Azeroth Panoramas · Daily Challenge · Lore Rivals',
    backdrop: 'src/home-feature-wowguesser.webp',
  },
  {
    path: '/social/space.png',
    layout: 'space-sim',
    kicker: 'WARCRAFT COSMOS SIMULATOR',
    title: 'Great Dark Beyond',
    subtitle: '3D Warcraft Space Flight Simulator · 8 Starships · 12 Star Systems',
    backdrop: 'src/home-hero-cosmos.webp',
  },
  {
    path: '/social/merchandise.png',
    kicker: 'OFFICIAL COLLECTIBLES',
    title: 'Warcraft Merchandise',
    subtitle: 'Statues, Replicas, Board Games & Gaming Gear',
    backdrop: 'src/social-galaxy-legion.webp',
  },
];

const SECTION_THEMES = {
  '/social/models.png': themes.astral,
  '/social/models-embed-docs.png': themes.tide,
  '/social/videos.png': themes.tide,
  '/social/community.png': themes.gilded,
  '/social/store.png': themes.astral,
  '/social/digital-store.png': themes.ember,
  '/social/boss-quiz.png': themes.ember,
  '/social/trivia.png': themes.gilded,
  '/social/wowguesser.png': themes.gilded,
  '/social/space.png': themes.tide,
  '/social/merchandise.png': themes.verdant,
};

const gameCardPngOptions = { compressionLevel: 9, palette: false };

function centeredTypeLayer(layout, centerX, y, color, weight) {
  return typeLayer(layout, Math.round(centerX - layout.width / 2), y, color, weight);
}

function sunburstWedges(cx, cy, radius, count, fill, opacity) {
  const step = (Math.PI * 2) / count;
  return Array.from({ length: count }, (_, i) => {
    const a0 = i * step;
    const a1 = a0 + step * 0.46;
    const x1 = (cx + Math.cos(a0) * radius).toFixed(1);
    const y1 = (cy + Math.sin(a0) * radius).toFixed(1);
    const x2 = (cx + Math.cos(a1) * radius).toFixed(1);
    const y2 = (cy + Math.sin(a1) * radius).toFixed(1);
    return `<polygon points="${cx},${cy} ${x1},${y1} ${x2},${y2}" fill="${fill}" fill-opacity="${opacity}"/>`;
  }).join('');
}

async function loadLogoContain(root, relPath, width, height) {
  return sharp(join(root, relPath))
    .resize(width, height, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer({ resolveWithObject: true });
}

async function renderBossQuizCard(section, root, cache) {
  const [badgeLogo, font, mainLogo, worldBossLogo, heroLogo, battlePetLogo] = await Promise.all([
    cache.badgeLogo,
    cache.font,
    loadLogoContain(root, 'src/quiz-logo-raid-boss.webp', 640, 410),
    loadLogoContain(root, 'src/quiz-logo-world-boss.webp', 224, 108),
    loadLogoContain(root, 'src/quiz-logo-hero.webp', 224, 108),
    loadLogoContain(root, 'src/quiz-logo-battle-pet.webp', 172, 110),
  ]);

  const variants = [
    { logo: worldBossLogo, count: '80+', label: 'WORLD BOSSES', accent: '#35e07d', countColor: '#76ffb0', glow: '#147a44', y: 92 },
    { logo: heroLogo, count: '103', label: 'LORE HEROES', accent: '#4cb8ff', countColor: '#8ad8ff', glow: '#155799', y: 228 },
    { logo: battlePetLogo, count: '2,982', label: 'BATTLE PETS', accent: '#ff9d2e', countColor: '#ffcb70', glow: '#994b0c', y: 364 },
  ];

  const cardX = 762;
  const cardW = 396;
  const cardH = 122;
  const logoSlotW = 238;

  const modesKicker = layoutType(font, '4 PLAYABLE 3D VARIANTS', { size: 18, width: 340, height: 22, tracking: 2.0 });
  const taglineText = (section.subtitle || '3D Silhouette Quiz · 439+ Raid Bosses · 2,982 Pets · Daily & Ranked').toUpperCase();
  const tagline = layoutType(font, taglineText, { size: 22, width: 874, height: 26, tracking: 0.85 });
  const domain = layoutType(font, 'WOWCOSMOS.COM', { size: 19, width: 195, height: 22, tracking: 1.4 });

  const variantCardsSvg = variants.map((v, idx) => {
    const countLayout = layoutType(font, v.count, { size: 32, width: 132, height: 34, tracking: 0.8 });
    const labelLayout = layoutType(font, v.label, { size: 14.5, width: 138, height: 20, tracking: 1.1 });
    const textCenterX = cardX + logoSlotW + Math.round((cardW - logoSlotW - 8) / 2);
    const totalH = countLayout.height + 10 + labelLayout.height;
    const countY = Math.round(v.y + (cardH - totalH) / 2);
    const labelY = countY + Math.round(countLayout.height) + 10;
    return `
      <rect x="${cardX + 6}" y="${v.y + 6}" width="${cardW}" height="${cardH}" rx="12" fill="#06070d" fill-opacity=".86"/>
      <rect x="${cardX}" y="${v.y}" width="${cardW}" height="${cardH}" rx="12" fill="#0b1020" fill-opacity=".93" stroke="#08090f" stroke-width="5"/>
      <rect x="${cardX + 2.5}" y="${v.y + 2.5}" width="${cardW - 5}" height="${cardH - 5}" rx="10" fill="url(#bq-card-glow-${idx})" stroke="${v.accent}" stroke-width="2.5"/>
      <line x1="${cardX + logoSlotW}" y1="${v.y + 18}" x2="${cardX + logoSlotW}" y2="${v.y + cardH - 18}" stroke="${v.accent}" stroke-opacity=".35" stroke-width="1.5"/>
      ${centeredTypeLayer(countLayout, textCenterX, countY, v.countColor, .95)}
      ${centeredTypeLayer(labelLayout, textCenterX, labelY, '#f3f7ff', .45)}
    `;
  }).join('');

  const backgroundSvg = svgCard(`
    <defs>
      <radialGradient id="bq-cyan" cx=".30" cy=".45" r=".58">
        <stop offset="0" stop-color="#3de6ff"/>
        <stop offset=".42" stop-color="#0b8ae0"/>
        <stop offset="1" stop-color="#06285e"/>
      </radialGradient>
      <linearGradient id="bq-red" x1=".55" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ff2e45"/>
        <stop offset=".52" stop-color="#b81028"/>
        <stop offset="1" stop-color="#4e0614"/>
      </linearGradient>
      <radialGradient id="bq-hero-spot" cx="358" cy="288" r="355" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#fff4c4" stop-opacity=".28"/>
        <stop offset=".45" stop-color="#45e2ff" stop-opacity=".14"/>
        <stop offset="1" stop-color="#0a1633" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="bq-badge-back" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#060914" stop-opacity=".68"/>
        <stop offset=".55" stop-color="#060914" stop-opacity=".28"/>
        <stop offset="1" stop-color="#060914" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="bq-vignette" cx=".5" cy=".5" r=".72">
        <stop offset=".55" stop-color="#05070e" stop-opacity="0"/>
        <stop offset="1" stop-color="#05070e" stop-opacity=".48"/>
      </radialGradient>
      <pattern id="bq-halftone" width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="6" cy="6" r="2.1" fill="#070812" fill-opacity=".18"/>
      </pattern>
      <clipPath id="bq-left-clip"><polygon points="0,0 792,0 608,630 0,630"/></clipPath>
      <clipPath id="bq-right-clip"><polygon points="792,0 1200,0 1200,630 608,630"/></clipPath>
      ${variants.map((v, idx) => `
        <linearGradient id="bq-card-glow-${idx}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${v.glow}" stop-opacity=".30"/>
          <stop offset=".55" stop-color="#0b1020" stop-opacity=".10"/>
          <stop offset="1" stop-color="${v.glow}" stop-opacity=".22"/>
        </linearGradient>
      `).join('')}
    </defs>

    <g clip-path="url(#bq-left-clip)">
      <rect width="1200" height="630" fill="url(#bq-cyan)"/>
      ${sunburstWedges(356, 282, 920, 18, '#8bf4ff', .24)}
      ${sunburstWedges(356, 282, 920, 9, '#031c45', .15)}
    </g>

    <g clip-path="url(#bq-right-clip)">
      <rect width="1200" height="630" fill="url(#bq-red)"/>
      ${sunburstWedges(1140, 180, 980, 22, '#ff8e96', .14)}
      ${sunburstWedges(1140, 180, 980, 11, '#2d030b', .26)}
    </g>

    <rect width="1200" height="630" fill="url(#bq-halftone)"/>
    <rect width="1200" height="630" fill="url(#bq-vignette)"/>

    <line x1="792" y1="-12" x2="608" y2="642" stroke="#08090f" stroke-width="24"/>
    <line x1="792" y1="-12" x2="608" y2="642" stroke="#ffd93d" stroke-width="7"/>
    <line x1="792" y1="-12" x2="608" y2="642" stroke="#fff7c2" stroke-width="2"/>

    <circle cx="358" cy="288" r="355" fill="url(#bq-hero-spot)"/>
    <ellipse cx="140" cy="58" rx="172" ry="64" fill="url(#bq-badge-back)"/>

    <rect x="766" y="40" width="396" height="38" rx="19" fill="#07080f" fill-opacity=".86"/>
    <rect x="762" y="36" width="396" height="38" rx="19" fill="#0d1122" fill-opacity=".95" stroke="#ffd93d" stroke-width="2.2"/>
    ${centeredTypeLayer(modesKicker, cardX + cardW / 2, 46, '#ffd93d', .65)}

    ${variantCardsSvg}

    <rect x="40" y="524" width="1132" height="74" rx="12" fill="#05060b" fill-opacity=".88"/>
    <rect x="34" y="518" width="1132" height="74" rx="12" fill="#0b0e18" fill-opacity=".95" stroke="#ffd93d" stroke-width="2.6"/>
    ${centeredTypeLayer(tagline, 492, Math.round(518 + (74 - tagline.height) / 2), '#fff9e6', .6)}
    <line x1="946" y1="534" x2="946" y2="576" stroke="#ffd93d" stroke-opacity=".48" stroke-width="1.8"/>
    ${centeredTypeLayer(domain, 1054, Math.round(518 + (74 - domain.height) / 2), '#ffd93d', .65)}

    <rect x="5" y="5" width="1190" height="620" fill="none" stroke="#08090f" stroke-width="10"/>
    <rect x="16" y="16" width="1168" height="598" rx="4" fill="none" stroke="#ffd93d" stroke-opacity=".55" stroke-width="1.5"/>
  `);

  const mainLeft = Math.round(358 - mainLogo.info.width / 2);
  const mainTop = Math.round(290 - mainLogo.info.height / 2);

  const composites = [
    { input: mainLogo.data, left: mainLeft, top: mainTop },
    { input: badgeLogo, left: 36, top: 24 },
    ...variants.map(v => ({
      input: v.logo.data,
      left: Math.round(cardX + (logoSlotW - v.logo.info.width) / 2),
      top: Math.round(v.y + (cardH - v.logo.info.height) / 2),
    })),
  ];

  return sharp(backgroundSvg)
    .composite(composites)
    .png(gameCardPngOptions)
    .toBuffer();
}

async function renderWowGuesserCard(section, root, cache) {
  const [backdrop, badgeLogo, font, heroLogo] = await Promise.all([
    sharp(join(root, section.backdrop || 'src/home-feature-wowguesser.webp'))
      .resize(SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT, { fit: 'cover', position: 'center' })
      .modulate({ brightness: 0.72, saturation: 1.06 })
      .png()
      .toBuffer(),
    cache.badgeLogo,
    cache.font,
    loadLogoContain(root, 'src/wowguesser-logo.webp', 750, 388),
  ]);

  const metaText = (section.subtitle || '360° Azeroth Panoramas · Daily Challenge · Lore Rivals').toUpperCase();
  const metaLine = layoutType(font, metaText, { size: 23.5, width: 880, height: 28, tracking: 1.25 });
  const domain = layoutType(font, 'WOWCOSMOS.COM', { size: 19, width: 190, height: 22, tracking: 1.4 });

  const pillW = 924;
  const pillX = Math.round((SOCIAL_CARD_WIDTH - pillW) / 2);
  const pillY = 478;
  const pillH = 62;

  const overlay = svgCard(`
    <defs>
      <radialGradient id="wg-vignette" cx=".5" cy=".46" r=".66">
        <stop offset=".28" stop-color="#0b0816" stop-opacity=".14"/>
        <stop offset=".72" stop-color="#090714" stop-opacity=".56"/>
        <stop offset="1" stop-color="#06040e" stop-opacity=".86"/>
      </radialGradient>
      <radialGradient id="wg-gold-aura" cx=".5" cy=".41" r=".38">
        <stop offset="0" stop-color="#ffcf6b" stop-opacity=".40"/>
        <stop offset=".45" stop-color="#a66cf0" stop-opacity=".18"/>
        <stop offset="1" stop-color="#090714" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="wg-logo-core" cx=".5" cy=".42" r=".31">
        <stop offset="0" stop-color="#0b0718" stop-opacity=".62"/>
        <stop offset=".75" stop-color="#0b0718" stop-opacity=".22"/>
        <stop offset="1" stop-color="#0b0718" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="wg-badge-back" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#070512" stop-opacity=".76"/>
        <stop offset=".55" stop-color="#070512" stop-opacity=".32"/>
        <stop offset="1" stop-color="#070512" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="wg-bottom-fade" x2="0" y2="1">
        <stop offset="0" stop-color="#070510" stop-opacity="0"/>
        <stop offset=".68" stop-color="#070510" stop-opacity=".18"/>
        <stop offset="1" stop-color="#070510" stop-opacity=".86"/>
      </linearGradient>
    </defs>

    <rect width="1200" height="630" fill="url(#wg-vignette)"/>
    <rect width="1200" height="630" fill="url(#wg-bottom-fade)"/>
    <rect width="1200" height="630" fill="url(#wg-gold-aura)"/>
    <ellipse cx="600" cy="264" rx="400" ry="188" fill="url(#wg-logo-core)"/>
    <ellipse cx="144" cy="66" rx="176" ry="64" fill="url(#wg-badge-back)"/>

    <g fill="none" stroke="#f0cc82" opacity=".24">
      <circle cx="600" cy="262" r="245" stroke-dasharray="2 8"/>
      <circle cx="600" cy="262" r="292" stroke-opacity=".55"/>
    </g>
    ${star(234, 152, 11, '#ffe8b0', .86)}
    ${star(968, 146, 13, '#ffe8b0', .88)}
    ${star(1056, 286, 9, '#d8b7ff', .76)}

    <rect x="20" y="20" width="1160" height="590" rx="6" fill="none" stroke="#e9c47a" stroke-opacity=".52" stroke-width="1.5"/>
    <rect x="30" y="30" width="1140" height="570" rx="3" fill="none" stroke="#bd8be7" stroke-opacity=".22"/>
    <path d="M20 82V20H82M1118 20h62v62M20 548v62h62m1036 0h62v-62" fill="none" stroke="#f5d288" stroke-opacity=".90" stroke-width="2.5"/>

    <rect x="${pillX}" y="${pillY + 4}" width="${pillW}" height="${pillH}" rx="31" fill="#05040c" fill-opacity=".68"/>
    <rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="31" fill="#0b0816" fill-opacity=".86" stroke="#ebca80" stroke-opacity=".82" stroke-width="1.8"/>
    ${centeredTypeLayer(metaLine, 600, Math.round(pillY + (pillH - metaLine.height) / 2), '#fff4d6', .55)}

    ${centeredTypeLayer(domain, 600, 566, '#f6e7c4', .55)}
  `);

  const heroLeft = Math.round((SOCIAL_CARD_WIDTH - heroLogo.info.width) / 2);
  const heroTop = Math.round(264 - heroLogo.info.height / 2);

  return sharp(backdrop)
    .composite([
      { input: overlay, top: 0, left: 0 },
      { input: heroLogo.data, left: heroLeft, top: heroTop },
      { input: badgeLogo, left: 42, top: 32 },
    ])
    .png(gameCardPngOptions)
    .toBuffer();
}

async function renderSpaceSimCard(section, root, cache) {
  const [backdrop, badgeLogo, font, heroLogo] = await Promise.all([
    sharp(join(root, section.backdrop || 'src/home-hero-cosmos.webp'))
      .resize(SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT, { fit: 'cover', position: 'center' })
      .png()
      .toBuffer(),
    cache.badgeLogo,
    cache.font,
    loadLogoContain(root, 'src/space-sim-logo.webp', 688, 430),
  ]);

  const metaText = (section.subtitle || '3D Warcraft Space Flight Simulator · 8 Starships · 12 Star Systems').toUpperCase();
  const metaLine = layoutType(font, metaText, { size: 22.5, width: 938, height: 28, tracking: 1.05 });
  const domain = layoutType(font, 'WOWCOSMOS.COM', { size: 19, width: 190, height: 22, tracking: 1.4 });

  const pillW = 984;
  const pillX = Math.round((SOCIAL_CARD_WIDTH - pillW) / 2);
  const pillY = 486;
  const pillH = 60;

  const overlay = svgCard(`
    <defs>
      <radialGradient id="sp-fel-bloom" cx=".34" cy=".42" r=".32">
        <stop offset="0" stop-color="#22e088" stop-opacity=".28"/>
        <stop offset=".48" stop-color="#2ac7ff" stop-opacity=".14"/>
        <stop offset="1" stop-color="#040712" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="sp-light-bloom" cx=".67" cy=".39" r=".34">
        <stop offset="0" stop-color="#ffd06b" stop-opacity=".34"/>
        <stop offset=".48" stop-color="#8b62ff" stop-opacity=".18"/>
        <stop offset="1" stop-color="#040712" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="sp-vignette" cx=".5" cy=".48" r=".70">
        <stop offset=".42" stop-color="#040610" stop-opacity="0"/>
        <stop offset="1" stop-color="#03050d" stop-opacity=".78"/>
      </radialGradient>
      <radialGradient id="sp-badge-back" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#040610" stop-opacity=".76"/>
        <stop offset=".55" stop-color="#040610" stop-opacity=".30"/>
        <stop offset="1" stop-color="#040610" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="sp-pill-stroke" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#5ae8a8" stop-opacity=".82"/>
        <stop offset=".45" stop-color="#6dd4ff" stop-opacity=".86"/>
        <stop offset="1" stop-color="#f5ce7c" stop-opacity=".90"/>
      </linearGradient>
      <linearGradient id="sp-frame-stroke" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#6dd4ff" stop-opacity=".58"/>
        <stop offset=".5" stop-color="#bd8be7" stop-opacity=".42"/>
        <stop offset="1" stop-color="#f5ce7c" stop-opacity=".62"/>
      </linearGradient>
    </defs>

    <rect width="1200" height="630" fill="url(#sp-fel-bloom)"/>
    <rect width="1200" height="630" fill="url(#sp-light-bloom)"/>
    <rect width="1200" height="630" fill="url(#sp-vignette)"/>
    <ellipse cx="144" cy="66" rx="176" ry="64" fill="url(#sp-badge-back)"/>

    <g fill="none" stroke="#8ad8ff" opacity=".22">
      <circle cx="600" cy="256" r="246" stroke-dasharray="1 7"/>
      <ellipse cx="600" cy="256" rx="390" ry="126" transform="rotate(-11 600 256)" stroke="#f5ce7c" stroke-opacity=".34"/>
    </g>
    ${star(224, 178, 12, '#8ef5ff', .85)}
    ${star(988, 166, 15, '#ffe8ae', .92)}
    ${star(1042, 396, 10, '#a8dfff', .78)}
    ${star(178, 404, 9, '#7cffbe', .74)}

    <rect x="20" y="20" width="1160" height="590" rx="6" fill="none" stroke="url(#sp-frame-stroke)" stroke-width="1.6"/>
    <rect x="30" y="30" width="1140" height="570" rx="3" fill="none" stroke="#8ad8ff" stroke-opacity=".16"/>
    <path d="M20 82V20H82M1118 20h62v62M20 548v62h62m1036 0h62v-62" fill="none" stroke="#f5ce7c" stroke-opacity=".88" stroke-width="2.4"/>

    <rect x="${pillX}" y="${pillY + 4}" width="${pillW}" height="${pillH}" rx="30" fill="#03050c" fill-opacity=".70"/>
    <rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="30" fill="#070b18" fill-opacity=".88" stroke="url(#sp-pill-stroke)" stroke-width="1.8"/>
    ${centeredTypeLayer(metaLine, 600, Math.round(pillY + (pillH - metaLine.height) / 2), '#f2f7ff', .55)}

    ${centeredTypeLayer(domain, 600, 568, '#d9e8ff', .55)}
  `);

  const heroLeft = Math.round((SOCIAL_CARD_WIDTH - heroLogo.info.width) / 2);
  const heroTop = Math.round(256 - heroLogo.info.height / 2);

  return sharp(backdrop)
    .composite([
      { input: overlay, top: 0, left: 0 },
      { input: heroLogo.data, left: heroLeft, top: heroTop },
      { input: badgeLogo, left: 42, top: 32 },
    ])
    .png(gameCardPngOptions)
    .toBuffer();
}

async function renderEditorialCard(card, root, cache) {
  const landscapeWidth = 850;
  if (!cache.editorialArt.has(card.backdrop)) {
    cache.editorialArt.set(card.backdrop, sharp(join(root, card.backdrop))
      .resize(landscapeWidth, SOCIAL_CARD_HEIGHT, { fit: 'cover' })
      .modulate({ brightness: .94, saturation: .89 }).toBuffer());
  }
  const [logo, font, landscape] = await Promise.all([
    cache.panoramaLogo,
    cache.font,
    cache.editorialArt.get(card.backdrop),
  ]);
  const theme = themes[card.theme] ?? themeFor(card);
  const title = layoutType(font, card.title, { size: 70, width: 645, height: 186 });
  const kicker = layoutType(font, card.kicker.toUpperCase(), { size: 22, width: 615, height: 40, tracking: 1.8 });
  const subtitle = card.subtitle
    ? layoutType(font, card.subtitle, { size: 27, width: 595, height: 66, tracking: .4 })
    : null;
  const titleY = Math.round(323 - title.height / 2 - (subtitle?.height ?? 0) / 2);
  const kickerY = Math.round(titleY - kicker.height - 26);
  const subtitleY = Math.round(titleY + title.height + 24);
  const overlay = svgCard(`
    <defs>
      <linearGradient id="editorial-ink" x1="0" x2="1" y1="0" y2="0">
        <stop stop-color="#0c0c17"/>
        <stop offset=".30" stop-color="#0c0c17"/>
        <stop offset=".52" stop-color="#0c0c17" stop-opacity=".91"/>
        <stop offset=".65" stop-color="#0c0c17" stop-opacity=".48"/>
        <stop offset=".86" stop-color="#0c0c17" stop-opacity=".06"/>
        <stop offset="1" stop-color="#0c0c17" stop-opacity=".18"/>
      </linearGradient>
      <linearGradient id="editorial-light" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#090610" stop-opacity=".30"/>
        <stop offset=".50" stop-color="#090610" stop-opacity="0"/>
        <stop offset="1" stop-color="#090610" stop-opacity=".56"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#editorial-ink)"/>
    <rect width="1200" height="630" fill="url(#editorial-light)"/>
    <rect x="25.5" y="25.5" width="1149" height="579" rx="2" fill="none" stroke="${theme.light}" stroke-opacity=".30"/>
    <path d="M26 94V26H94m1012 0h68v68M26 536v68h68m1012 0h68v-68" fill="none" stroke="${theme.light}" stroke-opacity=".76"/>
    ${typeLayer(kicker, 78, kickerY, theme.light, .40)}
    ${typeLayer(title, 78, titleY, '#fff8eb', .90)}
    ${subtitle ? typeLayer(subtitle, 78, subtitleY, '#e3d3f0', .28) : ''}
    <path d="M78 541h85" stroke="${theme.line}" stroke-width="2"/>
    ${star(175, 541, 6, theme.light, .9)}
  `);

  return sharp({ create: {
    width: SOCIAL_CARD_WIDTH, height: SOCIAL_CARD_HEIGHT, channels: 3, background: '#0c0c17',
  } }).composite([
    { input: landscape, left: SOCIAL_CARD_WIDTH - landscapeWidth, top: 0 },
    { input: overlay, left: 0, top: 0 },
    { input: logo, left: 78, top: 63 },
  ]).png(pngOptions).toBuffer();
}

export async function renderSectionCard(section, projectRoot) {
  const root = projectRoot instanceof URL ? fileURLToPath(projectRoot) : projectRoot;
  const cache = cacheFor(root);
  if (section.layout === 'editorial') return renderEditorialCard(section, root, cache);
  if (section.layout === 'boss-quiz') return renderBossQuizCard(section, root, cache);
  if (section.layout === 'wowguesser') return renderWowGuesserCard(section, root, cache);
  if (section.layout === 'space-sim') return renderSpaceSimCard(section, root, cache);
  const theme = SECTION_THEMES[section.path] || themeFor({ title: section.title || '', kicker: section.kicker || '' });

  const [logo, font, backdrop, hero] = await Promise.all([
    cache.logo,
    cache.font,
    section.backdrop ? realmBackdrop(section, root, cache).catch(() => null) : null,
    section.hero ? loadLogoContain(root, section.hero, 392, 392) : null,
  ]);

  const title = section.title || 'WoWCosmos';
  const kickerText = (section.kicker || 'WARCRAFT OBSERVATORY').toUpperCase();
  const titleSize = title.length < 18 ? 76 : title.length < 24 ? 68 : 62;
  const heading = layoutType(font, title, { size: titleSize, width: hero ? 660 : 740, height: 170 });
  const kicker = layoutType(font, kickerText, { size: 22, width: hero ? 620 : 680, height: 28, tracking: 2.8 });
  const subtitle = section.subtitle
    ? layoutType(font, section.subtitle, { size: 25, width: hero ? 650 : 720, height: 70, tracking: 0.5 })
    : null;

  const gapKicker = 22;
  const gapSubtitle = subtitle ? 24 : 0;
  const blockHeight = kicker.height + gapKicker + heading.height + gapSubtitle + (subtitle ? subtitle.height : 0);
  const kickerY = Math.round(Math.max(210, 360 - blockHeight / 2));
  const titleY = kickerY + kicker.height + gapKicker;
  const subtitleY = titleY + heading.height + gapSubtitle;

  const overlay = svgCard(`
    <defs>
      <linearGradient id="section-scrim" x2="1" y2="0">
        <stop offset="0" stop-color="#0b0814" stop-opacity=".92"/>
        <stop offset=".48" stop-color="#100b19" stop-opacity=".82"/>
        <stop offset=".76" stop-color="#100b19" stop-opacity=".36"/>
        <stop offset="1" stop-color="#0b0814" stop-opacity=".28"/>
      </linearGradient>
      <linearGradient id="section-shade" x2="0" y2="1">
        <stop stop-color="${theme.shade}" stop-opacity=".34"/>
        <stop offset=".46" stop-color="#0d0916" stop-opacity=".08"/>
        <stop offset="1" stop-color="#090610" stop-opacity=".70"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#section-shade)"/>
    <rect width="1200" height="630" fill="url(#section-scrim)"/>
    <g fill="none" stroke="${theme.line}" opacity=".26">
      <circle cx="962" cy="315" r="218" stroke-dasharray="1 7"/>
      <circle cx="962" cy="315" r="168" opacity=".62"/>
      <path d="M962 84V104M962 526V546M731 315H751M1173 315H1190"/>
    </g>
    ${star(1086, 152, 14, theme.light, .82)}
    ${star(820, 446, 10, theme.light, .68)}
    <rect x="19.5" y="19.5" width="1161" height="591" rx="2" fill="none" stroke="${theme.line}" stroke-opacity=".40"/>
    <rect x="29.5" y="29.5" width="1141" height="571" rx="1" fill="none" stroke="${theme.line}" stroke-opacity=".16"/>
    <g fill="none" stroke="${theme.line}" stroke-width="2">
      <path d="M20 79V20H81M1119 20H1180V79M20 551V610H81M1119 610H1180V551" opacity=".84"/>
      <path d="M72 526H122M146 526H388" opacity=".58"/>
    </g>
    ${star(134, 526, 6, theme.light, .88)}
    ${star(80, kickerY + Math.round(kicker.height / 2), 8, theme.line, .96)}
    ${typeLayer(kicker, 102, kickerY, theme.light, .45)}
    ${typeLayer(heading, 72, titleY, '#f9f2ff', 1.3)}
    ${subtitle ? typeLayer(subtitle, 72, subtitleY, '#e6dcf5', .35) : ''}
    ${domainMark(font, 566)}
  `);

  const base = backdrop
    ? sharp(backdrop)
    : sharp(cosmos(theme, section.path || title, false));

  const layers = [
    { input: overlay, top: 0, left: 0 },
    { input: logo, left: 68, top: 52 },
  ];
  if (hero) layers.push({
    input: hero.data,
    left: 962 - Math.round(hero.info.width / 2),
    top: 315 - Math.round(hero.info.height / 2),
  });
  return base.composite(layers).png(pngOptions).toBuffer();
}
