import { readFileSync } from 'node:fs';
import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  localizePath,
  ogLocaleMetaHtml,
  tr,
} from '../src/i18n.js';
import { atlasRootPath, modelAtlasPath, modelsEmbedDocsPath, modelsEmbedPath, modelsPath, tourPath, toursPath } from '../src/library-paths.js';
import { expansions } from '../src/expansion-timeline.js';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { bossRowKey, visibleShardCount } from '../src/model-catalog-counts.js';
import { itemModelShards } from '../src/item-model-shards.js';
import { getShowcaseLore } from '../src/model-lore.js';
import { dungeonInstances, instanceCatalog, raidInstances } from '../src/instances-data.js';
import { formatTemplate } from './catalogue-page.js';
import { renderSiteFooter } from './site-footer.js';
import { renderSiteHeader } from './site-nav.js';
import { SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from './render-social-card.js';

const productionOrigin = 'https://wowcosmos.com';
export const modelsSocialImagePath = '/social/models.png';

const chamberBackdropsMod = await import('../src/chamber-backdrops.js').catch(() => null);
const plinthsMod = await import('../src/plinths-manifest.js').catch(() => null);
const catalogShardsMod = await import('../src/catalog-shards-manifest.js').catch(() => null);

const DEFAULT_CHAMBER_GROUPS = [
  { id: 'studio', label: 'Studio Modes' },
  { id: 'classic', label: 'Warcraft Chambers' },
];

const DEFAULT_CHAMBERS = [
  { id: 'obsidian', label: 'Obsidian Void', shortLabel: 'Obsidian', group: 'studio' },
  { id: 'slate', label: 'Stormwind Slate', shortLabel: 'Slate', group: 'studio' },
  { id: 'parchment', label: 'Chronicle Parchment', shortLabel: 'Parchment', group: 'studio' },
  { id: 'transparent', label: 'Transparent Alpha', shortLabel: 'Transparent', group: 'studio' },
  { id: 'icecrown', label: 'Icecrown Citadel', shortLabel: 'Icecrown', group: 'classic' },
  { id: 'black-temple', label: 'Black Temple', shortLabel: 'Black Temple', group: 'classic' },
  { id: 'firelands', label: 'Firelands', shortLabel: 'Firelands', group: 'classic' },
  { id: 'ulduar', label: 'Ulduar Planetarium', shortLabel: 'Ulduar', group: 'classic' },
  { id: 'karazhan', label: 'Karazhan Spire', shortLabel: 'Karazhan', group: 'classic' },
  { id: 'nyalotha', label: "Ny'alotha", shortLabel: "Ny'alotha", group: 'classic' },
  { id: 'hallowfall', label: 'Hallowfall Crystal', shortLabel: 'Hallowfall', group: 'classic' },
];

const CHAMBER_GROUPS = chamberBackdropsMod?.CHAMBER_BACKDROP_GROUPS || DEFAULT_CHAMBER_GROUPS;
const CHAMBER_LIST = chamberBackdropsMod?.CHAMBER_BACKDROPS || DEFAULT_CHAMBERS;
const PLINTH_GROUPS_LIST = plinthsMod?.PLINTH_GROUPS || [];
const THEMED_PLINTHS_LIST = plinthsMod?.THEMED_PLINTHS || [];
const SIMPLE_FINISHES_LIST = plinthsMod?.SIMPLE_PLINTH_FINISHES || [];

const DEFAULT_DOSSIER_SLUG = 'arthas-lich-king';
let defaultDossierRecord = null;
try {
  const rawDossiers = JSON.parse(readFileSync(new URL('../src/models-dossier.json', import.meta.url), 'utf8'));
  defaultDossierRecord = rawDossiers?.[DEFAULT_DOSSIER_SLUG] || null;
} catch {
  defaultDossierRecord = null;
}

function cleanDossierText(text) {
  return String(text || '').replace(/\s*—\s*/g, ' - ').trim();
}

function formatDossierHeight(meters) {
  const h = Number(meters);
  if (!Number.isFinite(h) || h <= 0) return '';
  const mStr = h >= 100 ? `${Math.round(h)}m` : `${h.toFixed(1)}m`;
  const ftVal = h * 3.28084;
  const ftStr = ftVal < 1 ? `${ftVal.toFixed(1)} ft` : `${Math.round(ftVal)} ft`;
  return `${mStr} (${ftStr})`;
}

function dossierCategoryLabel(cat, locale) {
  if (cat === 'hero') return tr('Hero', locale);
  if (cat === 'weapon') return tr('Weapon', locale);
  if (cat === 'armor') return tr('Armor', locale);
  if (cat === 'item') return tr('Item', locale);
  if (cat === 'artifact') return tr('Legion Artifact', locale);
  if (cat === 'mount') return tr('Mount', locale);
  if (cat === 'pet') return tr('Battle Pet', locale);
  if (cat === 'world-boss') return tr('World Boss', locale);
  if (cat === 'rare') return tr('Rare Mob', locale);
  if (cat === 'starship') return tr('Vehicle', locale);
  if (cat === 'monument') return tr('Monument', locale);
  if (cat === 'raid') return tr('Raid Boss', locale);
  return tr('Dungeon Boss', locale);
}

function renderDefaultModelDossier(locale, locModels) {
  const manifestEntry = showcase3DManifest[DEFAULT_DOSSIER_SLUG] || {};
  const fallbackLore = getShowcaseLore(DEFAULT_DOSSIER_SLUG) || {};
  const rec = defaultDossierRecord || {
    lore: fallbackLore.lore || '',
    title: fallbackLore.title || 'Sovereign of the Frozen Throne',
    faction: fallbackLore.faction || 'The Scourge',
    origin: fallbackLore.origin || 'Icecrown Citadel, Northrend',
    era: fallbackLore.era || 'Wrath of the Lich King',
    wiki: fallbackLore.wiki || 'Arthas_Menethil',
    tagline: 'FROSTMOURNE HUNGERS.',
    height: Number(manifestEntry.height) || 6.06,
    anims: Array.isArray(manifestEntry.animations) ? manifestEntry.animations : [],
    emitters: Number(manifestEntry.m2Emitters) || 0,
    atlas: '#retail/icecrown-citadel',
    tourId: 'arthas-menethil',
    tourTitle: 'Arthas Menethil: The Fall of a Prince',
    related: [],
  };

  const modelName = cleanDossierText(manifestEntry.name || 'Arthas Menethil (The Lich King)');
  const catLabel = dossierCategoryLabel(manifestEntry.category || 'hero', locale);
  const eraText = cleanDossierText(rec.era || 'Wrath of the Lich King');
  const eyebrow = [catLabel, eraText].filter(Boolean).join(' · ');
  const epithet = cleanDossierText(rec.title || '');
  const tagline = cleanDossierText(rec.tagline || '');
  const loreText = cleanDossierText(rec.lore || '');
  const originText = cleanDossierText(rec.origin || '');
  const factionText = cleanDossierText(rec.faction || '');
  const heightText = formatDossierHeight(rec.height);
  const anims = Array.isArray(rec.anims) ? rec.anims : [];
  const emitters = Number(rec.emitters) || 0;
  const emittersText = emitters > 0
    ? `${emitters} ${tr(emitters === 1 ? 'emitter' : 'emitters', locale)}`
    : tr('None', locale);
  const atlasUrl = modelAtlasPath(rec, locale);
  const wikiSlug = String(rec.wiki || '').trim();
  const tourId = String(rec.tourId || '').trim();
  const related = Array.isArray(rec.related) ? rec.related : [];
  const normLocModels = locModels.endsWith('/') ? locModels : `${locModels}/`;

  const animsHtml = anims.length
    ? anims.map(anim => `<span class="model-dossier-pill">${escape(cleanDossierText(anim))}</span>`).join('')
    : `<span class="model-dossier-pill model-dossier-pill--muted">${escape(tr('Static model', locale))}</span>`;

  return `<!--MODEL_DOSSIER_START-->
  <section id="model-dossier" class="model-dossier" data-model-dossier aria-labelledby="dossier-heading">
    <div class="model-dossier-inner">
      <header class="model-dossier-head">
        <p class="model-dossier-eyebrow" data-dossier-eyebrow>${escape(eyebrow)}</p>
        <h2 id="dossier-heading" class="model-dossier-title" data-dossier-title>${escape(modelName)}</h2>
        <p class="model-dossier-epithet" data-dossier-epithet${epithet ? '' : ' hidden'}>${escape(epithet)}</p>
        <p class="model-dossier-tagline" data-dossier-tagline${tagline ? '' : ' hidden'}>${tagline ? `&ldquo;${escape(tagline)}&rdquo;` : ''}</p>
      </header>

      <div class="model-dossier-grid">
        <div class="model-dossier-story">
          <p class="model-dossier-lore" data-dossier-lore>${escape(loreText)}</p>
          <div class="model-dossier-links" data-dossier-links>
            <a class="model-dossier-action model-dossier-action--primary" href="${escape(atlasUrl)}">
              <span>${escape(tr('View in Atlas', locale))}</span>
              <span aria-hidden="true">→</span>
            </a>
            ${tourId ? `<a class="model-dossier-action model-dossier-action--tour" href="${escape(tourPath(tourId, locale))}">
              ${brandIcon('headphones', { size: 15 })}
              <span>${escape(tr('Hear Audio Tour', locale))}</span>
            </a>` : ''}
            ${wikiSlug ? `<a class="model-dossier-action" href="https://warcraft.wiki.gg/wiki/${encodeURIComponent(wikiSlug)}" target="_blank" rel="noopener noreferrer">
              <span>${escape(tr('Read on Warcraft Wiki', locale))}</span>
              <span aria-hidden="true">↗</span>
            </a>` : ''}
            <button type="button" class="model-dossier-action model-dossier-action--embed" data-dossier-embed>
              <span class="models-code-glyph" aria-hidden="true">&lt;/&gt;</span>
              <span>${escape(tr('Copy Embed Code', locale))}</span>
            </button>
          </div>
        </div>

        <div class="model-dossier-specs">
          <dl class="model-dossier-facts" data-dossier-facts>
            <div class="model-dossier-fact">
              <dt>${escape(tr('Category', locale))}</dt>
              <dd>${escape(catLabel)}</dd>
            </div>
            ${eraText ? `<div class="model-dossier-fact">
              <dt>${escape(tr('Expansion Era', locale))}</dt>
              <dd>${escape(eraText)}</dd>
            </div>` : ''}
            ${originText ? `<div class="model-dossier-fact">
              <dt>${escape(tr('Origin / Location', locale))}</dt>
              <dd>${escape(originText)}</dd>
            </div>` : ''}
            ${factionText ? `<div class="model-dossier-fact">
              <dt>${escape(tr('Faction / Raid', locale))}</dt>
              <dd>${escape(factionText)}</dd>
            </div>` : ''}
            ${heightText ? `<div class="model-dossier-fact">
              <dt>${escape(tr('In-game model height', locale))}</dt>
              <dd class="model-dossier-fact-height">
                <span>${escape(heightText)}</span>
                <button type="button" class="model-dossier-compare-btn" data-dossier-compare="anduin-high-king">${escape(tr('Compare vs Human', locale))}</button>
              </dd>
            </div>` : ''}
            <div class="model-dossier-fact">
              <dt>${escape(tr('Animations', locale))}</dt>
              <dd class="model-dossier-pills">${animsHtml}</dd>
            </div>
            <div class="model-dossier-fact">
              <dt>${escape(tr('Particle Emitters', locale))}</dt>
              <dd>${escape(emittersText)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div class="model-dossier-related" data-dossier-related${related.length ? '' : ' hidden'}>
        <h3 class="model-dossier-related-heading">${escape(tr('Related 3D Models', locale))}</h3>
        <div class="model-dossier-related-grid">
          ${related.map(rel => `<a class="model-dossier-rel-card" href="${escape(normLocModels)}${escape(rel.s)}/" data-dossier-rel-slug="${escape(rel.s)}">
            <span class="model-dossier-rel-name">${escape(cleanDossierText(rel.n))}</span>
            <span class="model-dossier-rel-cat">${escape(dossierCategoryLabel(rel.c, locale))}</span>
          </a>`).join('')}
        </div>
      </div>
    </div>
  </section>
  <!--MODEL_DOSSIER_END-->`;
}

function renderEmbedPlinthOptgroups() {
  const simpleOpts = SIMPLE_FINISHES_LIST.map(f =>
    `<option value="simple:${escape(f.id)}">Simple · ${escape(f.label)}</option>`,
  ).join('');
  const themedGroups = PLINTH_GROUPS_LIST.map(grp => {
    const items = THEMED_PLINTHS_LIST.filter(p => p.group === grp.id);
    if (!items.length) return '';
    return `<optgroup label="${escape(grp.label)}">${items.map(p =>
      `<option value="${escape(p.id)}">${escape(p.name)}</option>`,
    ).join('')}</optgroup>`;
  }).join('');
  return `<optgroup label="Simple Circle Finishes">${simpleOpts}</optgroup>${themedGroups}`;
}

const catalogBosses = new Map(Object.entries(boss3DManifest).map(([id, entry]) => [bossRowKey(entry, id), entry]));
const boss3DCount = catalogBosses.size;
const showcaseEntries = Object.entries(showcase3DManifest);
const catalogShards = { ...catalogShardsMod?.catalogShardsManifest, ...itemModelShards };
const shardCountFor = (id) => visibleShardCount(catalogShards[id]);
const itemCountFor = category => Object.values(itemModelShards).filter(shard => shard.category === category)
  .reduce((sum, shard) => sum + visibleShardCount(shard), 0);
const showcaseHeroCount = showcaseEntries.filter(([, entry]) => entry.category === 'hero').length;
const showcaseWeaponCount = showcaseEntries.filter(([, entry]) => entry.category === 'weapon').length + itemCountFor('weapon');
const showcaseArmorCount = itemCountFor('armor');
const showcaseOtherItemCount = itemCountFor('item');
const showcaseArtifactCount = shardCountFor('artifacts');
const showcaseMountCount = showcaseEntries.filter(([, entry]) => entry.category === 'mount').length + shardCountFor('mounts');
const showcasePetCount = shardCountFor('pets');
const showcaseWorldBossCount = showcaseEntries.filter(([, entry]) => entry.category === 'world-boss').length + shardCountFor('world-bosses');
const showcaseRareCount = shardCountFor('rares');
const showcaseStarshipCount = showcaseEntries.filter(([, entry]) => entry.category === 'starship').length;
const showcaseMonumentCount = showcaseEntries.filter(([, entry]) => entry.category === 'monument').length;
const shardTotalEntries = Object.keys(catalogShards).reduce((sum, id) => sum + shardCountFor(id), 0);
const totalCatalogEntries = boss3DCount + showcaseEntries.length + shardTotalEntries;
const raidBossCount = [...catalogBosses.values()].filter(entry => {
  const inst = instanceCatalog.find(i => i.id === entry.instanceId);
  return inst?.kind === 'raid';
}).length;
const dungeonBossCount = boss3DCount - raidBossCount;

const initialShowcasePreview = [
  'arthas-menethil',
  'illidan-stormrage',
  'sylvanas-windrunner',
  'xalatath',
  'deathwing-earth-warder',
  'alexstrasza-dragon',
  'frostmourne',
  'invincible',
  'the-vindicaar',
  'tempest-keep',
  'the-fel-hammer',
  'the-exodar',
  'dark-portal',
  'dalaran',
].map(slug => [slug, showcase3DManifest[slug]]).filter(([, entry]) => Boolean(entry));

const lightingSwatches = [
  { key: 'neutral', shortLabel: 'Off', label: 'Colour Lighting Off (Neutral)', color: '#e2e8f0' },
  { key: 'gold', label: 'Azeroth Gold', color: '#efc98e' },
  { key: 'celestial', label: 'Celestial Starlight', color: '#93c5fd' },
  { key: 'frost', label: 'Icecrown Frost', color: '#7dd3fc' },
  { key: 'fel', label: 'Fel Emerald', color: '#4ade80' },
  { key: 'ember', label: 'Firelands Ember', color: '#fb923c' },
  { key: 'void', label: 'Void Amethyst', color: '#c084fc' },
];

function renderEmbedBackdropOptgroups() {
  const byGroup = new Map();
  for (const b of CHAMBER_LIST) {
    if (!b || b.id === 'auto') continue;
    const g = b.group || 'classic';
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(b);
  }
  const out = [];
  for (const grp of CHAMBER_GROUPS) {
    const list = byGroup.get(grp.id) || [];
    if (!list.length) continue;
    out.push(
      `<optgroup label="${escape(String(grp.label || '').replace(/\s*—\s*/g, ': '))}">${list.map(b => {
        const cleanLabel = String(b.label || b.shortLabel || b.id).replace(/\s*—\s*/g, ': ');
        return `<option value="${escape(b.id)}"${b.id === 'obsidian' ? ' selected' : ''}>${escape(cleanLabel)}</option>`;
      }).join('')}</optgroup>`,
    );
  }
  return out.join('');
}

export function renderModelsPage(origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const canonical = new URL(localizePath(modelsPath, locale), origin).href;
  const ogImage = new URL(modelsSocialImagePath, origin).href;
  const locAtlas = localizePath(atlasRootPath, locale);
  const locTours = localizePath(toursPath, locale);
  const locModels = localizePath(modelsPath, locale);
  const locEmbed = localizePath(modelsEmbedPath, locale);
  const locEmbedDocs = localizePath(modelsEmbedDocsPath, locale);

  const title = formatTemplate(
    'models.title',
    '3D Model Viewer · {count} WoW Bosses, Heroes, Weapons & Mounts · WoWCosmos',
    { count: totalCatalogEntries },
    locale,
  );
  const description = formatTemplate(
    'models.description',
    'Explore {count} animated World of Warcraft 3D models in full screen: {bosses} raid and dungeon bosses, iconic heroes, legendary weapons, mounts, Draenei starships, and monuments inside authentic Warcraft chambers with side-by-side scale compare and 360-degree video export.',
    { count: totalCatalogEntries, bosses: boss3DCount },
    locale,
  );
  const keywords = formatTemplate(
    'models.keywords',
    'World of Warcraft 3D model viewer, WoW boss 3D models, Lich King 3D model, Frostmourne 3D model, Illidan 3D model, Warcraft starships 3D, WoWCosmos',
    undefined,
    locale,
  );
  const imageAlt = formatTemplate(
    'models.imageAlt',
    'WoWCosmos Interactive 3D Model Viewer featuring World of Warcraft bosses, heroes, weapons, mounts, and starships',
    undefined,
    locale,
  );

  const linkedData = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tr('WoWCosmos 3D Model Viewer', locale),
    url: canonical,
    description,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web',
    inLanguage: locale,
    isAccessibleForFree: true,
    image: ogImage,
    publisher: {
      '@type': 'Organization',
      name: 'WoWCosmos',
      url: origin,
    },
  };

  const categoryTabs = [
    { key: 'all', label: tr('All', locale), count: totalCatalogEntries },
    { key: 'hero', label: tr('Heroes', locale), count: showcaseHeroCount },
    { key: 'weapon', label: tr('Weapons', locale), count: showcaseWeaponCount },
    ...(showcaseArmorCount ? [{ key: 'armor', label: tr('Armor', locale), count: showcaseArmorCount }] : []),
    ...(showcaseOtherItemCount ? [{ key: 'item', label: tr('Other Items', locale), count: showcaseOtherItemCount }] : []),
    ...(showcaseArtifactCount > 0 ? [{ key: 'artifact', label: tr('Artifacts', locale), count: showcaseArtifactCount }] : []),
    { key: 'mount', label: tr('Mounts', locale), count: showcaseMountCount },
    ...(showcasePetCount > 0 ? [{ key: 'pet', label: tr('Battle Pets', locale), count: showcasePetCount }] : []),
    { key: 'world-boss', label: tr('World Bosses', locale), count: showcaseWorldBossCount },
    ...(showcaseRareCount > 0 ? [{ key: 'rare', label: tr('Rare Mobs', locale), count: showcaseRareCount }] : []),
    { key: 'starship', label: tr('Ships & Vehicles', locale), count: showcaseStarshipCount },
    { key: 'monument', label: tr('Monuments', locale), count: showcaseMonumentCount },
    { key: 'raid', label: tr('Raid Bosses', locale), count: raidBossCount },
    { key: 'dungeon', label: tr('Dungeon Bosses', locale), count: dungeonBossCount },
  ];

  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0d0b16">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(canonical)}">
${alternateLinksHtml(modelsPath, origin).join('\n')}
  <link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/brand/icon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" sizes="180x180">
  <link rel="manifest" href="/brand/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Bangers&family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,700;1,800;1,900&family=Chakra+Petch:ital,wght@1,700&family=Cinzel:wght@500;600;700;800;900&family=DM+Sans:wght@400;500;600;700&family=Metal+Mania&family=Permanent+Marker&display=swap">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(canonical)}">
  <meta property="og:image" content="${escape(ogImage)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="${SOCIAL_CARD_WIDTH}">
  <meta property="og:image:height" content="${SOCIAL_CARD_HEIGHT}">
  <meta property="og:image:alt" content="${escape(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(ogImage)}">
  <meta name="twitter:image:alt" content="${escape(imageAlt)}">
  <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>
  <link rel="stylesheet" href="/src/site-nav.css">
  <link rel="stylesheet" href="/src/site-footer.css">
  <link rel="stylesheet" href="/src/brand-icons.css">
  <link rel="stylesheet" href="/src/models.css">
  <script type="module" src="/src/analytics.js"></script>
  <script type="module" src="/src/site-nav.js"></script>
  <script type="module" src="/src/models-page.js"></script>
</head>
<body class="models-body">
  ${renderSiteHeader({ page: '3D Models', basePath: modelsPath, locale })}

  <main
    class="models-shell"
    data-models-shell
    data-initial-model=""
    data-initial-slug=""
    data-locale="${escape(locale)}"
    data-atlas-href="${escape(locAtlas)}"
    data-tours-href="${escape(locTours)}"
    data-models-path="${escape(locModels)}"
    data-embed-path="${escape(locEmbed)}"
    data-embed-docs-path="${escape(locEmbedDocs)}"
    data-production-origin="${escape(productionOrigin)}"
    data-label-copied="${escape(tr('Link Copied', locale))}"
    data-label-manual-copy="${escape(tr('Link selected. Use your device’s copy command.', locale))}"
    data-label-copy="${escape(tr('Copy Link', locale))}"
    data-label-discord-copied="${escape(tr('Copied for Discord!', locale))}"
    data-label-minimize-info="${escape(tr('Minimize model info', locale))}"
    data-label-expand-info="${escape(tr('Expand model info', locale))}"
    data-label-loading="${escape(tr('Loading 3D model...', locale))}"
    data-label-error="${escape(tr('Could not load this 3D model. Check your connection or try another model.', locale))}"
    data-label-webgl-error="${escape(tr('3D viewing needs WebGL. Enable hardware acceleration or try another browser.', locale))}"
    data-label-retry-catalog="${escape(tr('Some models could not load. Retry', locale))}"
    data-label-no-results="${escape(tr('No matching 3D models found.', locale))}"
    data-label-load-more="${escape(tr('Show More Models', locale))}"
    data-label-animations="${escape(tr('animations', locale))}"
    data-label-emitters="${escape(tr('particle emitters', locale))}"
    data-label-models="${escape(tr('models', locale))}"
    data-label-static="${escape(tr('Static model', locale))}"
    data-label-hero="${escape(tr('Hero', locale))}"
    data-label-weapon="${escape(tr('Weapon', locale))}"
    data-label-armor="${escape(tr('Armor', locale))}"
    data-label-item="${escape(tr('Item', locale))}"
    data-label-artifact="${escape(tr('Legion Artifact', locale))}"
    data-label-mount="${escape(tr('Mount', locale))}"
    data-label-pet="${escape(tr('Battle Pet', locale))}"
    data-label-world-boss="${escape(tr('World Boss', locale))}"
    data-label-rare="${escape(tr('Rare Mob', locale))}"
    data-label-starship="${escape(tr('Vehicle', locale))}"
    data-label-monument="${escape(tr('Monument', locale))}"
    data-label-raid="${escape(tr('Raid Boss', locale))}"
    data-label-dungeon="${escape(tr('Dungeon Boss', locale))}"
    data-label-view-atlas="${escape(tr('View in Atlas', locale))}"
    data-label-hear-story="${escape(tr('Hear Their Story', locale))}"
    data-label-play="${escape(tr('Play animation', locale))}"
    data-label-pause="${escape(tr('Pause animation', locale))}"
    data-label-enter-fs="${escape(tr('Enter full screen', locale))}"
    data-label-exit-fs="${escape(tr('Exit full screen', locale))}"
  >
    <div class="models-drawer-backdrop" data-models-backdrop hidden></div>

    <!-- ── COLLAPSIBLE 3D CATALOG SIDEBAR ──────────────────────────── -->
    <aside id="models-catalog" class="models-catalog" data-models-catalog aria-label="${escape(tr('3D Model Catalog', locale))}">
      <div class="models-catalog-head">
        <div class="models-catalog-title-group">
          <span class="models-kicker">${escape(tr('Interactive 3D Studio', locale))}</span>
          <div class="models-catalog-counts">
            <strong data-catalog-count>${totalCatalogEntries}</strong>
            <span>${escape(tr('3D Models', locale))}</span>
          </div>
        </div>
        <div class="models-catalog-head-actions">
          <button type="button" class="models-icon-btn" data-model-random aria-label="${escape(tr('Random 3D model', locale))}" title="${escape(tr('Random 3D model', locale))}">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14 3h3v3M3 14l4-4 3 3 7-7M14 17h3v-3M3 6l4 4"/>
            </svg>
          </button>
          <button type="button" class="models-icon-btn models-catalog-close" data-catalog-close aria-label="${escape(tr('Hide catalog', locale))}" title="${escape(tr('Hide catalog', locale))}">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M12.5 5 7.5 10l5 5"/>
            </svg>
          </button>
        </div>
      </div>

      <div class="models-filters">
        <label class="models-search-wrap">
          <span class="sr-only">${escape(tr('Search 3D models', locale))}</span>
          <svg class="models-search-icon" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="8.8" cy="8.8" r="5.8"/>
            <path d="m13.2 13.2 3.8 3.8" stroke-linecap="round"/>
          </svg>
          <input
            type="search"
            class="models-search-input"
            data-models-search
            placeholder="${escape(formatTemplate('models.searchPlaceholder', 'Search {count} bosses, heroes, weapons, mounts...', { count: totalCatalogEntries }, locale))}"
            autocomplete="off"
            spellcheck="false"
          >
        </label>

        <div class="models-cat-pills" role="group" aria-label="${escape(tr('Filter by category', locale))}">
          ${categoryTabs.map((tab, index) => `
          <button
            type="button"
            class="models-cat-pill"
            data-cat-filter="${escape(tab.key)}"
            aria-pressed="${index === 0 ? 'true' : 'false'}"
          >
            <span>${escape(tab.label)}</span>
            <small data-cat-count="${escape(tab.key)}">${tab.count}</small>
          </button>`).join('')}
        </div>

        <label class="models-select-wrap">
          <span class="sr-only">${escape(tr('Filter by expansion', locale))}</span>
          <select class="models-select" data-expansion-filter>
            <option value="all">${escape(tr('All Expansions', locale))} (${expansions.length})</option>
            ${expansions.map(exp => `<option value="${escape(exp.id)}">${escape(tr(exp.name, locale))}</option>`).join('')}
          </select>
        </label>
      </div>

      <div class="models-list" data-models-list role="listbox" aria-label="${escape(tr('Available 3D models', locale))}">
        ${initialShowcasePreview.map(([slug, entry], index) => `
        <button
          type="button"
          class="models-list-item${index === 0 ? ' is-active' : ''}"
          role="option"
          aria-selected="${index === 0 ? 'true' : 'false'}"
          data-model-key="showcase:${escape(slug)}"
        >
          <span class="models-list-name">${escape(entry.name)}</span>
          <span class="models-list-meta">${escape(tr(entry.category === 'starship' ? 'Vehicle' : entry.category === 'monument' ? 'Monument' : entry.category === 'weapon' ? 'Weapon' : entry.category === 'mount' ? 'Mount' : entry.category === 'world-boss' ? 'World Boss' : 'Hero', locale))}</span>
        </button>`).join('')}
      </div>

      <div class="models-catalog-foot">
        <a class="models-catalog-docs-link" href="${escape(locEmbedDocs)}">
          <span class="models-code-glyph" aria-hidden="true">&lt;/&gt;</span>
          <span>${escape(tr('Embed Docs & API', locale))}</span>
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </aside>

    <!-- ── FULL-SCREEN INTERACTIVE 3D STUDIO STAGE ──────────────────── -->
    <section
      class="models-stage"
      data-models-stage
      data-lighting="frost"
      data-transparent="false"
      data-backdrop-mode="obsidian"
      data-mobile-controls="closed"
      data-mobile-info="closed"
      data-mobile-forge="closed"
      aria-label="${escape(tr('Interactive 3D Stage', locale))}"
    >
      <div class="models-stage-glow" aria-hidden="true"></div>
      <div class="models-splash-backdrop" data-models-splash-bg aria-hidden="true">
        <canvas class="models-splash-bg-canvas" data-splash-bg-canvas></canvas>
        <div class="models-splash-bar models-splash-bar--top"></div>
      </div>
      <div class="models-canvas-host" data-models-canvas></div>
      <div class="models-splash-frame" aria-hidden="true">
        <div class="models-splash-bar models-splash-bar--bottom"></div>
        <div class="models-splash-sparks"></div>
        <div class="models-splash-flash"></div>
      </div>

      <!-- Loading & Error Overlays -->
      <div class="models-overlay models-loading" data-models-loading role="status" aria-live="polite">
        <div class="models-spinner" aria-hidden="true"></div>
        <span data-models-loading-text>${escape(tr('Loading 3D model...', locale))}</span>
      </div>
      <div class="models-overlay models-error" data-models-error hidden role="alert">
        <p data-models-error-text>${escape(tr('Could not load this 3D model. Check your connection or try another model.', locale))}</p>
        <button type="button" class="models-action-btn" data-models-retry>${escape(tr('Retry', locale))}</button>
      </div>

      <!-- Floating True-Scale Comparison Ruler Overlay -->
      <div class="models-compare-ruler" data-compare-ruler hidden role="region" aria-label="${escape(tr('True-scale model comparison', locale))}">
        <div class="models-compare-summary">
          <span class="models-compare-icon" aria-hidden="true">${brandIcon('scale', { size: 16 })}</span>
          <strong data-compare-label>Comparing models...</strong>
          <span class="models-compare-badge" data-compare-badge hidden></span>
        </div>
        <div class="models-compare-bars" data-compare-bars aria-hidden="true"></div>
        <div class="models-compare-actions" data-compare-toolbar role="toolbar" focusgroup="toolbar wrap" aria-label="${escape(tr('Comparison scale controls', locale))}">
          <div class="models-compare-group" role="group" aria-label="${escape(tr('Scale ratio mode', locale))}">
            <button type="button" class="models-chip-btn models-compare-seg" data-compare-scale="true" aria-pressed="true" title="${escape(tr('Render models at true 1:1 height ratio', locale))}">${escape(tr('True 1:1', locale))}</button>
            <button type="button" class="models-chip-btn models-compare-seg" data-compare-scale="fitted" aria-pressed="false" title="${escape(tr('Cap visual ratio at 1:6 so giant bosses stay side-by-side readable', locale))}">${escape(tr('Fitted', locale))}</button>
          </div>
          <span class="models-compare-sep" role="separator" aria-orientation="vertical"></span>
          <div class="models-compare-group" role="group" aria-label="${escape(tr('Height source', locale))}">
            <button type="button" class="models-chip-btn models-compare-seg" data-compare-hsrc="encounter" aria-pressed="true" title="${escape(tr('Use in-game WoW DB2 encounter scale (includes raid boss sizing)', locale))}">${escape(tr('In-Game', locale))}</button>
            <button type="button" class="models-chip-btn models-compare-seg" data-compare-hsrc="natural" aria-pressed="false" title="${escape(tr('Use intrinsic M2 mesh proportions without raid-boss scale inflation', locale))}">${escape(tr('Natural', locale))}</button>
          </div>
          <span class="models-compare-sep" role="separator" aria-orientation="vertical"></span>
          <button type="button" class="models-chip-btn" data-compare-ruler-toggle aria-pressed="true" title="${escape(tr('Toggle 3D metric height ruler backdrop', locale))}">${escape(tr('Ruler', locale))}</button>
          <button type="button" class="models-chip-btn" data-compare-swap title="${escape(tr('Swap primary and compared model', locale))}">⇄ ${escape(tr('Swap', locale))}</button>
          <button type="button" class="models-chip-btn models-chip-btn--danger" data-compare-exit>✕ ${escape(tr('Exit', locale))}</button>
        </div>
      </div>

      <!-- Top-Left Floating Model Info HUD -->
      <header class="models-hud-top">
        <div class="models-hud-identity" data-hud-identity data-hud-collapsed="false">
          <button
            type="button"
            class="models-hud-collapse-btn"
            data-hud-collapse
            aria-expanded="true"
            aria-controls="models-hud-details"
            aria-label="${escape(tr('Minimize model info', locale))}"
            title="${escape(tr('Minimize model info', locale))}"
          ><span class="models-hud-collapse-glyph" data-hud-collapse-glyph aria-hidden="true">−</span></button>
          <div class="models-hud-titlebar">
            <h1 class="models-hud-title" data-model-title>Arthas Menethil (The Lich King)</h1>
            <button
              type="button"
              class="models-hud-info-toggle"
              data-mobile-info-toggle
              aria-expanded="false"
              aria-controls="models-hud-details"
              aria-label="${escape(tr('Toggle model details', locale))}"
            >
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m5.5 7.5 4.5 4.5 4.5-4.5"/>
              </svg>
            </button>
          </div>
          <div id="models-hud-details" class="models-hud-details" data-mobile-info-panel>
            <div class="models-hud-details-head">
              <strong class="models-hud-details-title" data-model-title-mirror>Arthas Menethil (The Lich King)</strong>
              <button
                type="button"
                class="models-icon-btn models-hud-info-close"
                data-mobile-info-close
                aria-label="${escape(tr('Close model details', locale))}"
              >
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M5 5l10 10M15 5 5 15"/>
                </svg>
              </button>
            </div>
            <div class="models-hud-badges">
              <span class="models-badge models-badge--cat" data-model-badge>${escape(tr('Hero', locale))}</span>
              <span class="models-badge models-badge--sub" data-model-exp>Wrath of the Lich King</span>
            </div>
            <p class="models-hud-subtitle" data-model-subtitle>${escape(formatTemplate('models.defaultSubtitle', '{raids} Raids · {dungeons} Dungeons · {count} 3D Models', { raids: raidInstances.length, dungeons: dungeonInstances.length, count: totalCatalogEntries }, locale))}</p>
            <div class="models-era-strip" data-model-eras hidden role="group" aria-label="${escape(tr('Character era evolution', locale))}"></div>
            <div class="models-variants" data-model-variants hidden role="group" aria-label="${escape(tr('Model variants', locale))}"></div>
            <div class="models-hud-actions">
              <a class="models-chip-link" data-model-atlas-link href="${escape(locAtlas)}">${escape(tr('View in Atlas', locale))} <span aria-hidden="true">→</span></a>
              <a class="models-chip-link models-chip-link--lore" data-model-lore-jump href="#model-dossier">
                <span aria-hidden="true">📖</span>
                <span>${escape(tr('Lore & Info', locale))}</span>
              </a>
              <a class="models-chip-link models-chip-link--tour" data-model-tour-link href="${escape(locTours)}" hidden>
                ${brandIcon('headphones', { size: 14 })}
                <span>${escape(tr('Hear Their Story', locale))}</span>
              </a>
              <button
                type="button"
                class="models-chip-btn models-chip-btn--share"
                data-model-share
                popovertarget="models-share-popover"
                aria-label="${escape(tr('Share 3D model', locale))}"
                title="${escape(tr('Share link & social cards', locale))}"
              >
                <svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="15" cy="4.5" r="2.2"/><circle cx="5" cy="10" r="2.2"/><circle cx="15" cy="15.5" r="2.2"/>
                  <path d="m7 9 6-3.4M7 11l6 3.4"/>
                </svg>
                <span>${escape(tr('Share', locale))}</span>
              </button>
              <button type="button" class="models-chip-btn models-chip-btn--embed" data-model-embed>
                <span class="models-code-glyph" aria-hidden="true">&lt;/&gt;</span>
                <span>${escape(tr('Embed', locale))}</span>
              </button>
              <button type="button" class="models-chip-btn" data-model-random>${escape(tr('Random', locale))}</button>
            </div>
          </div>
        </div>

        <!-- Top-Right Stage Controls -->
        <div class="models-stage-tools" role="toolbar" aria-label="${escape(tr('Viewport controls', locale))}">
          <button
            type="button"
            class="models-tool-btn models-tool-btn--catalog"
            data-catalog-toggle
            aria-controls="models-catalog"
            aria-expanded="true"
            aria-label="${escape(tr('Catalog', locale))}"
            title="${escape(tr('Toggle catalog', locale))}"
          >
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M3 5h14M3 10h10M3 15h14"/>
            </svg>
            <span class="models-tool-label">${escape(tr('Catalog', locale))}</span>
          </button>

          <button
            type="button"
            class="models-tool-btn models-tool-btn--compare"
            data-compare-toggle
            popovertarget="models-compare-popover"
            aria-pressed="false"
            aria-label="${escape(tr('Compare', locale))}"
            title="${escape(tr('Compare 2 models side-by-side at true Warcraft scale', locale))}"
          >
            ${brandIcon('scale', { size: 16 })}
            <span class="models-tool-label">${escape(tr('Compare', locale))}</span>
          </button>

          <button
            type="button"
            class="models-tool-btn models-tool-btn--splash"
            data-splash-toggle
            aria-pressed="false"
            aria-label="${escape(tr('Splash', locale))}"
            title="${escape(tr('Toggle Borderlands comic splash', locale))}"
          >
            ${brandIcon('bolt', { size: 16 })}
            <span class="models-tool-label">${escape(tr('Splash', locale))}</span>
          </button>

          <button type="button" class="models-tool-btn" data-camera-reset aria-label="${escape(tr('Reset camera', locale))}" title="${escape(tr('Reset camera (R)', locale))}">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4.5 10a5.5 5.5 0 1 0 1.4-3.7L4 8.2M4 4.5v3.7h3.7"/>
            </svg>
            <span class="models-tool-label">${escape(tr('Reset', locale))}</span>
          </button>

          <button type="button" class="models-tool-btn" data-snapshot-btn aria-label="${escape(tr('Save PNG snapshot', locale))}" title="${escape(tr('Save PNG snapshot', locale))}">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3.5 6.5h2.4l1.4-2h5.4l1.4 2h2.4a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 15V8a1.5 1.5 0 0 1 1.5-1.5Z"/>
              <circle cx="10" cy="11.3" r="2.7"/>
            </svg>
            <span class="models-tool-label">PNG</span>
          </button>

          <button type="button" class="models-tool-btn models-tool-btn--record" data-record-360 aria-pressed="false" aria-label="${escape(tr('Record 360-degree turntable video', locale))}" title="${escape(tr('Record 360-degree turntable WebM video', locale))}">
            ${brandIcon('film', { size: 16 })}
            <span class="models-tool-label" data-record-label>${escape(tr('Record 360°', locale))}</span>
          </button>

          <button type="button" class="models-tool-btn models-tool-btn--accent" data-fullscreen-toggle aria-pressed="false" aria-label="${escape(tr('Enter full screen', locale))}" title="${escape(tr('Full screen (F)', locale))}">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4"/>
            </svg>
            <span class="models-tool-label" data-fullscreen-label>${escape(tr('Full Screen', locale))}</span>
          </button>
        </div>
      </header>

      <!-- Borderlands-Style Kinetic Splash Banner -->
      <div class="models-splash-banner" data-models-splash aria-hidden="true">
        <div class="models-splash-lockup">
          <div class="models-splash-kicker-row">
            <span class="models-splash-tag" data-splash-tag>${escape(tr('Hero', locale))}</span>
          </div>
          <div class="models-splash-flourish" aria-hidden="true"></div>
          <p class="models-splash-name" data-splash-name data-text="ARTHAS MENETHIL">Arthas Menethil</p>
          <p class="models-splash-tagline" data-splash-tagline>FROSTMOURNE HUNGERS.</p>
          <p class="models-splash-sub" data-splash-sub>Wrath of the Lich King</p>
        </div>
      </div>

      <!-- Auto-Hiding Borderlands Splash Quick Controls (Nav, Replay Slam, Poster PNG, Exit) -->
      <div class="models-splash-quickbar" data-splash-quickbar role="toolbar" aria-label="${escape(tr('Splash controls', locale))}">
        <button type="button" class="models-splash-qbtn" data-splash-prev aria-label="${escape(tr('Previous character splash', locale))}" title="${escape(tr('Previous (Left Arrow)', locale))}">‹</button>
        <button type="button" class="models-splash-qbtn models-splash-qbtn--label" data-splash-replay title="${escape(tr('Replay splash entrance (Space)', locale))}">↻ <span>${escape(tr('Replay', locale))}</span></button>
        <button type="button" class="models-splash-qbtn models-splash-qbtn--label" data-splash-poster title="${escape(tr('Download 1920x1080 Borderlands Splash Poster PNG', locale))}">${brandIcon('frame', { size: 15 })} <span>${escape(tr('Poster PNG', locale))}</span></button>
        <button type="button" class="models-splash-qbtn" data-splash-next aria-label="${escape(tr('Next character splash', locale))}" title="${escape(tr('Next (Right Arrow)', locale))}">›</button>
        <button type="button" class="models-splash-qbtn models-splash-qbtn--exit" data-splash-exit aria-label="${escape(tr('Exit splash mode', locale))}" title="${escape(tr('Exit splash (Esc)', locale))}">✕</button>
      </div>

      <!-- Share 3D Model Popover (Social Platforms + Direct Link + Native Share) -->
      <div id="models-share-popover" class="models-popover models-share-popover" popover="auto" data-share-popover>
        <div class="models-popover-head">
          <div>
            <span class="models-kicker">${escape(tr('Share 3D Model', locale))}</span>
            <strong class="models-popover-title" data-share-model-name>Arthas Menethil (The Lich King)</strong>
          </div>
          <button type="button" class="models-icon-btn" data-share-popover-close aria-label="${escape(tr('Close share menu', locale))}">✕</button>
        </div>

        <div class="models-share-url-row">
          <label class="sr-only" for="models-share-url-input">${escape(tr('Model link', locale))}</label>
          <input
            id="models-share-url-input"
            type="url"
            class="models-share-url-input"
            data-share-url
            readonly
            value="${escape(productionOrigin)}${escape(locModels)}"
            spellcheck="false"
          >
          <button type="button" class="models-share-copy-btn" data-model-copy>${escape(tr('Copy Link', locale))}</button>
        </div>

        <label class="models-share-toggle">
          <input type="checkbox" data-share-include-view checked>
          <span>${escape(tr('Include current camera angle & stage styling', locale))}</span>
        </label>

        <div class="models-share-grid" role="group" aria-label="${escape(tr('Share to social platforms', locale))}">
          <a class="models-share-platform models-share-platform--x" data-share-platform="x" href="https://x.com/intent/tweet" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            <span>X / Twitter</span>
          </a>
          <a class="models-share-platform models-share-platform--reddit" data-share-platform="reddit" href="https://www.reddit.com/submit" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20Zm5.5-10.3a1.4 1.4 0 0 0-2.4-.9 6.9 6.9 0 0 0-3.7-1.2l.7-3 2.2.5a1 1 0 1 0 .1-.7l-2.6-.6a.35.35 0 0 0-.4.25l-.8 3.35a6.9 6.9 0 0 0-3.7 1.2 1.4 1.4 0 1 0-1.5 2.3 2.8 2.8 0 0 0 0 .4c0 2.1 2.5 3.8 5.6 3.8s5.6-1.7 5.6-3.8c0-.14 0-.28-.02-.4a1.4 1.4 0 0 0 .92-1.2Zm-8.5.7a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm5.5 2.6c-.7.7-1.9.8-2.5.8s-1.8-.1-2.5-.8a.26.26 0 0 1 .37-.37c.46.46 1.4.62 2.13.62s1.67-.16 2.13-.62a.26.26 0 0 1 .37.37Zm-.5-1.6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>
            <span>Reddit</span>
          </a>
          <a class="models-share-platform models-share-platform--bsky" data-share-platform="bluesky" href="https://bsky.app/intent/compose" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M5.2 3.8c2.6 2 5.4 6 6.8 8.3 1.4-2.3 4.2-6.3 6.8-8.3 1.9-1.4 4.9-2.5 4.9 1 0 .7-.4 5.9-.6 6.7-.8 2.9-3.7 3.7-6.3 3.2 4.5.8 5.7 3.3 3.2 5.8-4.7 4.8-6.8-1.2-7.3-2.8-.1-.3-.2-.5-.2-.3 0-.2-.1 0-.2.3-.5 1.6-2.6 7.6-7.3 2.8-2.5-2.5-1.3-5 3.2-5.8-2.6.5-5.5-.3-6.3-3.2-.2-.8-.6-6-.6-6.7 0-3.5 3-2.4 4.9-1Z"/></svg>
            <span>Bluesky</span>
          </a>
          <button type="button" class="models-share-platform models-share-platform--discord" data-share-discord>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3c-.2.4-.5.9-.6 1.3a18.3 18.3 0 0 0-5.6 0c-.2-.4-.4-.9-.6-1.3-1.7.3-3.4.8-4.9 1.5C.6 9.1-.3 13.7.2 18.2a19.9 19.9 0 0 0 6 3c.5-.6.9-1.4 1.3-2.1-.7-.3-1.4-.6-2-.9.2-.1.3-.3.5-.4a14 14 0 0 0 12 0l.5.4c-.6.4-1.3.7-2 .9.4.8.8 1.5 1.3 2.1a19.8 19.8 0 0 0 6-3c.6-5.2-.9-9.7-3.5-13.8ZM8 15.4c-1.2 0-2.1-1.1-2.1-2.4 0-1.3.9-2.4 2.1-2.4s2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm8 0c-1.2 0-2.1-1.1-2.1-2.4 0-1.3.9-2.4 2.1-2.4s2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z"/></svg>
            <span>Discord</span>
          </button>
          <a class="models-share-platform models-share-platform--facebook" data-share-platform="facebook" href="https://www.facebook.com/sharer/sharer.php" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3Z"/></svg>
            <span>Facebook</span>
          </a>
          <a class="models-share-platform models-share-platform--whatsapp" data-share-platform="whatsapp" href="https://wa.me/" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.6 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.5-.1-1-.3-1.8-.7-3.1-1.3-5.1-4.5-5.3-4.7-.1-.2-1.3-1.7-1.3-3.2 0-1.5.8-2.3 1.1-2.6.3-.3.6-.4.8-.4h.6c.2 0 .5-.1.7.5.2.6.9 2.1 1 2.3.1.2.1.3 0 .5-.1.2-.2.3-.3.5l-.4.5c-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.8 1.8.3.2.5.1.7-.1.2-.2.8-.9 1-1.3.2-.3.4-.3.7-.2.3.1 1.9.9 2.2 1.1.3.2.6.2.7.4.1.2.1.9-.1 1.5Z"/></svg>
            <span>WhatsApp</span>
          </a>
          <a class="models-share-platform models-share-platform--telegram" data-share-platform="telegram" href="https://t.me/share/url" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M21.5 4.2 2.9 11.4c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 11-7c.5-.3 1-.1.6.2l-8.9 8.1-.3 4.8c.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.3-1.6Z"/></svg>
            <span>Telegram</span>
          </a>
          <a class="models-share-platform models-share-platform--email" data-share-platform="email" href="mailto:">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>
            <span>${escape(tr('Email', locale))}</span>
          </a>
        </div>

        <button type="button" class="models-share-native-btn" data-share-native hidden>
          <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11.5V15a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3.5"/>
          </svg>
          <span>${escape(tr('More sharing options…', locale))}</span>
        </button>

        <p class="models-share-status" data-share-status role="status" aria-live="polite"></p>
      </div>

      <!-- Side-by-Side Compare Model Picker Popover -->
      <div id="models-compare-popover" class="models-popover models-compare-popover" popover="auto" data-compare-popover>
        <div class="models-popover-head">
          <div>
            <span class="models-kicker">${escape(tr('True-Scale Comparison', locale))}</span>
            <strong class="models-popover-title">${escape(tr('Pick a 2nd Model to Compare', locale))}</strong>
          </div>
          <button type="button" class="models-icon-btn" data-compare-popover-close aria-label="${escape(tr('Close compare picker', locale))}">✕</button>
        </div>
        <div class="models-compare-presets" role="group" aria-label="${escape(tr('Quick scale presets', locale))}">
          <button type="button" class="models-dock-pill" data-compare-quick="anduin-high-king">${escape(tr('vs Human (2.0m)', locale))}</button>
          <button type="button" class="models-dock-pill" data-compare-quick="arthas-lich-king">${escape(tr('vs Lich King', locale))}</button>
          <button type="button" class="models-dock-pill" data-compare-quick="deathwing-cataclysm">${escape(tr('vs Deathwing', locale))}</button>
          <button type="button" class="models-dock-pill" data-compare-quick="boss-198">${escape(tr('vs Ragnaros', locale))}</button>
        </div>
        <label class="models-search-wrap">
          <span class="sr-only">${escape(tr('Search model to compare', locale))}</span>
          <input type="search" class="models-search-input" data-compare-search placeholder="${escape(tr('Search any boss, hero, weapon, mount...', locale))}" autocomplete="off" spellcheck="false">
        </label>
        <div class="models-compare-results" data-compare-results></div>
      </div>

      <!-- Grouped Warcraft Chamber Backdrop Picker Popover -->
      <div id="models-chamber-popover" class="models-popover models-chamber-popover" popover="auto" data-chamber-popover>
        <div class="models-popover-head">
          <div>
            <span class="models-kicker">${escape(tr('Warcraft Stage Chamber', locale))}</span>
            <strong class="models-popover-title">${escape(tr('Choose Chamber Backdrop', locale))}</strong>
          </div>
          <button type="button" class="models-icon-btn" data-chamber-popover-close aria-label="${escape(tr('Close chamber picker', locale))}">✕</button>
        </div>
        <button type="button" class="models-chamber-auto-btn" data-chamber-pick="auto" aria-pressed="false">
          <span class="models-chamber-swatch-mini" data-chamber-auto-preview></span>
          <span class="models-chamber-auto-copy">
            <strong>${brandIcon('sparkle', { size: 14 })} ${escape(tr('Auto (Location Match)', locale))}</strong>
            <small data-chamber-auto-name>Icecrown Citadel</small>
          </span>
        </button>
        <div class="models-chamber-groups" data-chamber-groups></div>
      </div>

      <!-- AAA Plinth Style & Theme Picker Popover -->
      <div id="models-plinth-popover" class="models-popover models-plinth-popover" popover="auto" data-plinth-popover>
        <div class="models-popover-head">
          <div>
            <span class="models-kicker">${escape(tr('3D Stage Plinth', locale))}</span>
            <strong class="models-popover-title">${escape(tr('Choose Plinth Style', locale))}</strong>
          </div>
          <button type="button" class="models-icon-btn" data-plinth-popover-close aria-label="${escape(tr('Close plinth picker', locale))}">✕</button>
        </div>
        <div class="models-plinth-modes" role="group" aria-label="${escape(tr('Plinth mode', locale))}">
          <button type="button" class="models-plinth-mode-btn" data-plinth-mode="none" aria-pressed="false">${escape(tr('None', locale))}</button>
          <button type="button" class="models-plinth-mode-btn" data-plinth-mode="simple" aria-pressed="false">${escape(tr('Simple', locale))}</button>
          <button type="button" class="models-plinth-mode-btn" data-plinth-mode="themed" aria-pressed="true">${escape(tr('Themed', locale))}</button>
        </div>
        <div class="models-plinth-simple-panel" data-plinth-simple-panel hidden>
          <div class="models-chamber-group-title">${escape(tr('Circle Finish & Color', locale))}</div>
          <div class="models-plinth-finishes" data-plinth-finishes></div>
        </div>
        <div class="models-plinth-themed-panel" data-plinth-themed-panel>
          <button type="button" class="models-chamber-auto-btn" data-plinth-pick="auto" aria-pressed="true">
            <span class="models-plinth-auto-thumb" data-plinth-auto-preview></span>
            <span class="models-chamber-auto-copy">
              <strong>${brandIcon('sparkle', { size: 14 })} ${escape(tr('Auto (Lore Match)', locale))}</strong>
              <small data-plinth-auto-name>Icecrown Runeforge</small>
            </span>
          </button>
          <div class="models-chamber-groups" data-plinth-groups></div>
        </div>
      </div>

      <!-- Artifact Forge: Dual-Wield / Off-Hand Mode, 6 Upgrade Styles & Color Tint Swatches (Side Card on Desktop, Slide-Up Sheet on Mobile) -->
      <section
        id="models-artifact-forge"
        class="models-artifact-forge"
        data-artifact-forge
        data-forge-collapsed="false"
        hidden
        aria-label="${escape(tr('Artifact appearances and wield options', locale))}"
      >
        <div class="models-forge-mobile-head">
          <span class="models-dock-grabber" aria-hidden="true"></span>
          <div class="models-forge-header">
            <div class="models-forge-heading">
              <span class="models-kicker" data-forge-kicker>${escape(tr('Artifact Forge', locale))}</span>
              <strong class="models-forge-active-title" data-forge-active-title>${escape(tr('Appearances', locale))}</strong>
            </div>
            <div class="models-forge-head-actions">
              <button
                type="button"
                class="models-icon-btn models-forge-collapse-btn"
                data-forge-collapse
                aria-expanded="true"
                aria-controls="models-forge-body"
                aria-label="${escape(tr('Collapse appearance forge', locale))}"
                title="${escape(tr('Collapse appearance forge', locale))}"
              >
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m5.5 7.5 4.5 4.5 4.5-4.5"/>
                </svg>
              </button>
              <button
                type="button"
                class="models-icon-btn models-forge-mobile-close"
                data-mobile-forge-close
                aria-label="${escape(tr('Close appearance forge', locale))}"
              >
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M5 5l10 10M15 5 5 15"/>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div id="models-forge-body" class="models-forge-body" data-forge-body>
          <div class="models-forge-section" data-forge-wield-section hidden>
            <div class="models-forge-section-head">
              <span class="models-forge-label">${escape(tr('Wield Style', locale))}</span>
              <span class="models-forge-meta" data-forge-wield-meta></span>
            </div>
            <div class="models-forge-wield-bar" data-forge-wield-bar role="toolbar" focusgroup="toolbar wrap" aria-label="${escape(tr('Wield display mode', locale))}"></div>
          </div>

          <div class="models-forge-section" data-forge-tints-section hidden>
            <div class="models-forge-section-head">
              <span class="models-forge-label">${escape(tr('Color Tint', locale))}</span>
              <span class="models-forge-meta" data-forge-tint-meta></span>
            </div>
            <div class="models-forge-swatches" data-forge-swatches role="toolbar" focusgroup="toolbar wrap" aria-label="${escape(tr('Artifact color tints', locale))}"></div>
          </div>

          <div class="models-forge-section" data-forge-styles-section hidden>
            <div class="models-forge-section-head">
              <span class="models-forge-label">${escape(tr('Upgraded Appearances', locale))}</span>
              <span class="models-forge-meta" data-forge-style-meta></span>
            </div>
            <div class="models-forge-styles" data-forge-styles role="group" aria-label="${escape(tr('Artifact upgrade styles', locale))}"></div>
          </div>
        </div>
      </section>
      <p class="sr-only" role="status" aria-live="polite" data-forge-status></p>

      <!-- Mobile Quick-Access Artifact Bar (Wield Toggle + Instant Tint Swatches + Open Full Styles Sheet) -->
      <div
        class="models-forge-quickbar"
        data-forge-quickbar
        hidden
        role="toolbar"
        focusgroup="toolbar wrap"
        aria-label="${escape(tr('Quick artifact options', locale))}"
      >
        <div class="models-forge-quick-wield" data-forge-quick-wield hidden></div>
        <span class="models-forge-quick-sep" data-forge-quick-sep role="separator" aria-orientation="vertical" hidden></span>
        <div class="models-forge-quick-swatches" data-forge-quick-swatches role="group" aria-label="${escape(tr('Color tints', locale))}" hidden></div>
        <button
          type="button"
          class="models-forge-quick-more"
          data-mobile-forge-toggle
          aria-expanded="false"
          aria-controls="models-artifact-forge"
        >
          <span class="models-forge-quick-dot" data-forge-quick-dot aria-hidden="true"></span>
          <span data-forge-quick-label>${escape(tr('Styles', locale))}</span>
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m4 10 4-4 4 4"/>
          </svg>
        </button>
      </div>

      <!-- Mobile Backdrop & Compact Floating Bottom Pill Bar -->
      <div class="models-controls-backdrop" data-controls-backdrop hidden></div>

      <div class="models-mobile-bar" data-mobile-bar role="toolbar" aria-label="${escape(tr('Quick 3D controls', locale))}">
        <button
          type="button"
          class="models-mobile-bar-icon"
          data-mobile-play
          aria-label="${escape(tr('Pause animation', locale))}"
        >
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>
        </button>

        <button
          type="button"
          class="models-mobile-bar-primary"
          data-mobile-controls-toggle
          aria-expanded="false"
          aria-controls="models-dock"
        >
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <path d="M3 5.5h14M3 10h14M3 14.5h14"/>
            <circle cx="7" cy="5.5" r="2" fill="currentColor" stroke="none"/>
            <circle cx="13" cy="10" r="2" fill="currentColor" stroke="none"/>
            <circle cx="8.5" cy="14.5" r="2" fill="currentColor" stroke="none"/>
          </svg>
          <span>${escape(tr('Controls', locale))}</span>
        </button>

        <button
          type="button"
          class="models-mobile-bar-icon"
          data-mobile-spin
          aria-pressed="true"
          aria-label="${escape(tr('Toggle turntable spin', locale))}"
        >
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M16 10a6 6 0 1 1-1.7-4.2L16 7.5M16 3.5v4h-4"/>
          </svg>
        </button>
      </div>

      <!-- Bottom Floating 3D Studio Controls Dock (Slide-up Sheet on Mobile) -->
      <div id="models-dock" class="models-dock" data-models-dock role="region" aria-label="${escape(tr('3D viewer controls', locale))}">
        <div class="models-dock-mobile-head">
          <span class="models-dock-grabber" aria-hidden="true"></span>
          <div class="models-dock-mobile-titlebar">
            <strong class="models-dock-mobile-title">${escape(tr('3D Controls', locale))}</strong>
            <button
              type="button"
              class="models-icon-btn models-dock-mobile-close"
              data-mobile-controls-close
              aria-label="${escape(tr('Close controls', locale))}"
            >
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M5 5l10 10M15 5 5 15"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="models-dock-row models-dock-row--anim" data-anim-row>
          <button type="button" class="models-dock-play" data-anim-play aria-label="${escape(tr('Pause animation', locale))}">
            <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>
          </button>
          <label class="models-anim-select-wrap">
            <span class="sr-only">${escape(tr('Animation clip', locale))}</span>
            <select class="models-anim-select" data-anim-select></select>
          </label>
          <div class="models-scrubber-wrap">
            <input type="range" class="models-scrubber" data-anim-scrubber min="0" max="1" step="0.002" value="0" aria-label="${escape(tr('Scrub animation timeline', locale))}">
            <span class="models-scrubber-time" data-anim-time>0.0s</span>
          </div>
          <button type="button" class="models-dock-pill" data-anim-speed title="${escape(tr('Animation speed', locale))}">1×</button>
          <button type="button" class="models-dock-pill" data-anim-intro title="${escape(tr('Play dramatic entrance pose', locale))}">${escape(tr('Action Pose', locale))}</button>
        </div>

        <div class="models-dock-row models-dock-row--studio">
          <button
            type="button"
            class="models-dock-pill models-chamber-trigger"
            data-chamber-trigger
            popovertarget="models-chamber-popover"
            title="${escape(tr('Choose Warcraft chamber backdrop', locale))}"
          >
            ${brandIcon('temple', { size: 15 })}
            <span data-chamber-trigger-label>${escape(tr('Chamber: Obsidian', locale))}</span>
          </button>

          <button
            type="button"
            class="models-dock-pill models-plinth-trigger"
            data-plinth-trigger
            popovertarget="models-plinth-popover"
            title="${escape(tr('Choose 3D plinth style & Warcraft base', locale))}"
          >
            <span aria-hidden="true">◈</span>
            <span data-plinth-trigger-label>${escape(tr('Plinth: Auto', locale))}</span>
          </button>

          <span class="models-sheet-label">${escape(tr('Camera Framing', locale))}</span>
          <div class="models-dock-group models-camera-group" role="group" aria-label="${escape(tr('Camera framing', locale))}">
            <button type="button" class="models-dock-pill" data-camera-preset="full" aria-pressed="true">${escape(tr('Full', locale))}</button>
            <button type="button" class="models-dock-pill" data-camera-preset="hero" aria-pressed="false">${escape(tr('Hero', locale))}</button>
            <button type="button" class="models-dock-pill" data-camera-preset="portrait" aria-pressed="false">${escape(tr('Portrait', locale))}</button>
            <button type="button" class="models-dock-pill" data-camera-preset="closeup" aria-pressed="false">${escape(tr('Close-Up', locale))}</button>
            <button type="button" class="models-dock-pill" data-camera-preset="distant" aria-pressed="false">${escape(tr('Distant', locale))}</button>
            <button type="button" class="models-dock-pill" data-camera-preset="low" aria-pressed="false">${escape(tr('Low', locale))}</button>
            <button type="button" class="models-dock-pill" data-camera-preset="side" aria-pressed="false">${escape(tr('Side', locale))}</button>
            <button type="button" class="models-dock-pill" data-camera-preset="back" aria-pressed="false">${escape(tr('Back', locale))}</button>
          </div>

          <span class="models-sheet-label">${escape(tr('Render Style', locale))}</span>
          <div class="models-dock-group models-style-group" role="group" aria-label="${escape(tr('Render style', locale))}">
            <button type="button" class="models-dock-pill" data-style-mode="classic" aria-pressed="true">${escape(tr('Classic', locale))}</button>
            <button type="button" class="models-dock-pill" data-style-mode="comic" aria-pressed="false">${escape(tr('Comic', locale))}</button>
            <button type="button" class="models-dock-pill" data-style-mode="wireframe" aria-pressed="false">${escape(tr('Wireframe', locale))}</button>
          </div>

          <span class="models-sheet-label">${escape(tr('Lighting', locale))}</span>
          <div class="models-dock-group models-lighting-group" role="group" aria-label="${escape(tr('Lighting preset', locale))}">
            ${lightingSwatches.map(swatch => `
            <button
              type="button"
              class="models-swatch"
              data-lighting-preset="${escape(swatch.key)}"
              aria-pressed="${swatch.key === 'frost' ? 'true' : 'false'}"
              aria-label="${escape(tr(swatch.label, locale))}"
              title="${escape(tr(swatch.label, locale))}"
              style="--swatch:${swatch.color}"
            ></button>`).join('')}
          </div>

          <span class="models-sheet-label">${escape(tr('Stage Options', locale))}</span>
          <div class="models-dock-group models-stage-options-group" role="group" aria-label="${escape(tr('Stage options', locale))}">
            <button type="button" class="models-dock-pill" data-toggle-turntable aria-pressed="true">${escape(tr('Turntable', locale))}</button>
            <button type="button" class="models-dock-pill" data-toggle-particles aria-pressed="true">${escape(tr('Particles', locale))}</button>
            <button type="button" class="models-dock-pill" data-toggle-transparent aria-pressed="false">${escape(tr('Transparent', locale))}</button>
          </div>
        </div>

        <div class="models-sheet-tools-wrap">
          <span class="models-sheet-label">${escape(tr('Quick Tools', locale))}</span>
          <div class="models-sheet-tools" role="group" aria-label="${escape(tr('Stage tools', locale))}">
            <button
              type="button"
              class="models-dock-pill models-sheet-tool-btn"
              data-mobile-proxy="compare"
              popovertarget="models-compare-popover"
              aria-pressed="false"
            >
              ${brandIcon('scale', { size: 15 })}
              <span>${escape(tr('Compare', locale))}</span>
            </button>
            <button type="button" class="models-dock-pill models-sheet-tool-btn" data-mobile-proxy="reset">
              <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4.5 10a5.5 5.5 0 1 0 1.4-3.7L4 8.2M4 4.5v3.7h3.7"/>
              </svg>
              <span>${escape(tr('Reset', locale))}</span>
            </button>
            <button type="button" class="models-dock-pill models-sheet-tool-btn" data-mobile-proxy="snapshot">
              <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3.5 6.5h2.4l1.4-2h5.4l1.4 2h2.4a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 15V8a1.5 1.5 0 0 1 1.5-1.5Z"/>
                <circle cx="10" cy="11.3" r="2.7"/>
              </svg>
              <span>PNG</span>
            </button>
            <button type="button" class="models-dock-pill models-sheet-tool-btn models-sheet-tool-btn--record" data-mobile-proxy="record" aria-pressed="false">
              ${brandIcon('film', { size: 15 })}
              <span data-mobile-record-label>${escape(tr('Record 360°', locale))}</span>
            </button>
            <button type="button" class="models-dock-pill models-sheet-tool-btn models-sheet-tool-btn--accent" data-mobile-proxy="fullscreen" aria-pressed="false">
              <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4"/>
              </svg>
              <span data-mobile-fullscreen-label>${escape(tr('Full Screen', locale))}</span>
            </button>
          </div>
        </div>

        <p class="models-dock-hint">${escape(tr('Drag to orbit · Scroll to zoom · Right-drag to pan · Space play/pause · F full screen · ←/→ browse', locale))}</p>
      </div>
    </section>

    <!-- ── INTERACTIVE 3D EMBED BUILDER MODAL ───────────────────────── -->
    <dialog
      id="models-embed-dialog"
      class="models-embed-dialog"
      closedby="any"
      aria-labelledby="models-embed-title"
    >
      <div class="embed-modal-head">
        <div>
          <span class="models-kicker">${escape(tr('Embeddable 3D Player', locale))}</span>
          <h1 id="models-embed-title" class="embed-modal-title">${escape(tr('Embed 3D Model', locale))}</h1>
          <p class="embed-modal-sub" data-embed-modal-name>Arthas Menethil (The Lich King)</p>
        </div>
        <form method="dialog">
          <button type="submit" class="embed-modal-close" value="close" aria-label="${escape(tr('Close embed builder', locale))}">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M5 5l10 10M15 5 5 15"/>
            </svg>
          </button>
        </form>
      </div>

      <div class="embed-modal-body">
        <div class="embed-modal-preview-col">
          <div class="embed-preview-viewport">
            <div class="embed-preview-sizebar">
              <span class="embed-size-badge" data-embed-size-badge>800 × 520 px</span>
              <span class="embed-size-hint">${escape(tr('Orbit, zoom, or pan inside preview, then click Use Preview Angle', locale))}</span>
            </div>
            <div class="embed-preview-shell" data-embed-preview-shell data-size-preset="standard">
              <iframe
                class="embed-preview-frame"
                data-embed-preview
                src="about:blank"
                title="${escape(tr('Live 3D model embed preview', locale))}"
                loading="lazy"
                allow="fullscreen; accelerometer"
                allowfullscreen
              ></iframe>
            </div>
          </div>

          <div class="embed-snippet-box">
            <div class="embed-snippet-label">HTML <code>&lt;iframe&gt;</code></div>
            <pre class="embed-code-block"><code data-embed-code></code></pre>
            <div class="embed-modal-actions">
              <button type="button" class="embed-primary-btn" data-embed-copy-code autofocus>${escape(tr('Copy Embed Code', locale))}</button>
              <button type="button" class="models-chip-btn" data-embed-copy-url>${escape(tr('Copy Embed URL', locale))}</button>
              <a class="embed-docs-cta" href="${escape(locEmbedDocs)}">${escape(tr('Developer Docs & Live Examples', locale))} <span aria-hidden="true">→</span></a>
            </div>
          </div>
        </div>

        <div class="embed-modal-controls">
          <fieldset class="embed-ctrl-group">
            <legend class="embed-ctrl-label">${escape(tr('Size Preset', locale))}</legend>
            <div class="embed-ctrl-pills">
              <button type="button" class="models-dock-pill" data-embed-size="responsive" aria-pressed="false">16:9 Responsive</button>
              <button type="button" class="models-dock-pill" data-embed-size="standard" aria-pressed="true">800×520</button>
              <button type="button" class="models-dock-pill" data-embed-size="square" aria-pressed="false">400×400 Square</button>
              <button type="button" class="models-dock-pill" data-embed-size="card" aria-pressed="false">320×420 Card</button>
            </div>
          </fieldset>

          <div class="embed-ctrl-group">
            <label class="embed-ctrl-group">
              <span class="embed-ctrl-label">${escape(tr('Chamber Backdrop', locale))}</span>
              <select class="models-select" data-embed-bg-select>
                <option value="auto">${escape(tr('Auto (Location Match)', locale))}</option>
                ${renderEmbedBackdropOptgroups()}
              </select>
            </label>
            <div class="embed-ctrl-pills">
              <button type="button" class="models-dock-pill" data-embed-bg="obsidian" aria-pressed="true">${escape(tr('Obsidian', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-bg="auto" aria-pressed="false">${escape(tr('Auto Chamber', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-bg="slate" aria-pressed="false">${escape(tr('Slate', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-bg="parchment" aria-pressed="false">${escape(tr('Parchment', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-bg="transparent" aria-pressed="false">${escape(tr('Transparent', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-bg="custom" aria-pressed="false">${escape(tr('Hex', locale))}</button>
              <input type="color" class="embed-color-input" data-embed-hex value="#1a1628" aria-label="${escape(tr('Custom background color', locale))}">
            </div>
          </div>

          <fieldset class="embed-ctrl-group">
            <legend class="embed-ctrl-label">${escape(tr('Camera Shot & Angle', locale))}</legend>
            <div class="embed-ctrl-pills">
              <button type="button" class="models-dock-pill" data-embed-opt-camera="full" aria-pressed="true">${escape(tr('Full Body', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-camera="hero" aria-pressed="false">${escape(tr('Hero 3/4', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-camera="portrait" aria-pressed="false">${escape(tr('Portrait', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-camera="closeup" aria-pressed="false">${escape(tr('Face Close-Up', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-camera="distant" aria-pressed="false">${escape(tr('Distant', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-camera="low" aria-pressed="false">${escape(tr('Low Angle', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-camera="side" aria-pressed="false">${escape(tr('Side', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-camera="back" aria-pressed="false">${escape(tr('Back', locale))}</button>
            </div>
            <div class="embed-cam-actions">
              <button type="button" class="models-dock-pill embed-capture-btn" data-embed-capture-camera>${brandIcon('pin', { size: 14 })} ${escape(tr('Use Preview Angle', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-reset-camera>↺ ${escape(tr('Reset Camera', locale))}</button>
            </div>
            <div class="embed-cam-sliders">
              <label class="embed-slider-row">
                <span>Orbit</span>
                <input type="range" data-embed-cam-yaw min="-180" max="180" step="1" value="8">
                <output data-embed-cam-val="yaw">8°</output>
              </label>
              <label class="embed-slider-row">
                <span>Tilt</span>
                <input type="range" data-embed-cam-pitch min="-75" max="75" step="1" value="5">
                <output data-embed-cam-val="pitch">5°</output>
              </label>
              <label class="embed-slider-row">
                <span>Zoom</span>
                <input type="range" data-embed-cam-zoom min="0.2" max="3.0" step="0.02" value="1.00">
                <output data-embed-cam-val="zoom">1.00×</output>
              </label>
              <label class="embed-slider-row">
                <span>Pan X</span>
                <input type="range" data-embed-cam-panx min="-1.5" max="1.5" step="0.02" value="0">
                <output data-embed-cam-val="panX">0.00</output>
              </label>
              <label class="embed-slider-row">
                <span>Pan Y</span>
                <input type="range" data-embed-cam-pany min="-1.5" max="1.5" step="0.02" value="0">
                <output data-embed-cam-val="panY">0.00</output>
              </label>
            </div>
          </fieldset>

          <fieldset class="embed-ctrl-group">
            <legend class="embed-ctrl-label">${escape(tr('Render Style', locale))}</legend>
            <div class="embed-ctrl-pills">
              <button type="button" class="models-dock-pill" data-embed-opt-style="classic" aria-pressed="true">${escape(tr('Classic', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-style="comic" aria-pressed="false">${escape(tr('Comic', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-style="wireframe" aria-pressed="false">${escape(tr('Wireframe', locale))}</button>
            </div>
          </fieldset>

          <fieldset class="embed-ctrl-group">
            <legend class="embed-ctrl-label">${escape(tr('Lighting', locale))}</legend>
            <div class="embed-ctrl-pills">
              ${lightingSwatches.map(swatch => `
              <button
                type="button"
                class="models-dock-pill embed-light-pill"
                data-embed-opt-lighting="${escape(swatch.key)}"
                aria-pressed="${swatch.key === 'gold' ? 'true' : 'false'}"
              >
                <span class="embed-light-dot${swatch.key === 'neutral' ? ' embed-light-dot--neutral' : ''}" style="--swatch:${swatch.color}" aria-hidden="true"></span>
                <span>${escape(swatch.shortLabel ? tr(swatch.shortLabel, locale) : swatch.key.charAt(0).toUpperCase() + swatch.key.slice(1))}</span>
              </button>`).join('')}
            </div>
          </fieldset>

          <label class="embed-ctrl-group">
            <span class="embed-ctrl-label">${escape(tr('Animation Clip', locale))}</span>
            <select class="models-select" data-embed-opt-anim>
              <option value="Ready">Ready</option>
            </select>
          </label>

          <fieldset class="embed-ctrl-group">
            <legend class="embed-ctrl-label">${escape(tr('Controls Bar', locale))}</legend>
            <div class="embed-ctrl-pills">
              <button type="button" class="models-dock-pill" data-embed-opt-controls="1" aria-pressed="true">${escape(tr('Full', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-controls="minimal" aria-pressed="false">${escape(tr('Minimal', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-opt-controls="0" aria-pressed="false">${escape(tr('Hidden', locale))}</button>
            </div>
          </fieldset>

          <div class="embed-ctrl-group">
            <label class="embed-ctrl-group">
              <span class="embed-ctrl-label">${escape(tr('3D Plinth', locale))}</span>
              <select class="models-select" data-embed-plinth-select>
                <option value="auto" selected>${escape(tr('Themed · Auto (Lore Match)', locale))}</option>
                <option value="none">${escape(tr('None (Floating)', locale))}</option>
                ${renderEmbedPlinthOptgroups()}
              </select>
            </label>
            <div class="embed-ctrl-pills">
              <button type="button" class="models-dock-pill" data-embed-plinth-mode="none" aria-pressed="false">${escape(tr('None', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-plinth-mode="simple" aria-pressed="false">${escape(tr('Simple', locale))}</button>
              <button type="button" class="models-dock-pill" data-embed-plinth-mode="themed" aria-pressed="true">${escape(tr('Themed', locale))}</button>
            </div>
          </div>

          <fieldset class="embed-ctrl-group">
            <legend class="embed-ctrl-label">${escape(tr('Options', locale))}</legend>
            <div class="embed-checks-grid">
              <label class="embed-check"><input type="checkbox" data-embed-opt-turntable checked> <span>${escape(tr('Turntable Spin', locale))}</span></label>
              <label class="embed-check"><input type="checkbox" data-embed-opt-particles checked> <span>${escape(tr('Particle FX', locale))}</span></label>
              <label class="embed-check"><input type="checkbox" data-embed-opt-title checked> <span>${escape(tr('Title Badge', locale))}</span></label>
              <label class="embed-check"><input type="checkbox" data-embed-opt-autoplay checked> <span>${escape(tr('Autoplay', locale))}</span></label>
            </div>
          </fieldset>
        </div>
      </div>
    </dialog>
  </main>
  ${renderSiteFooter({ locale, basePath: modelsPath })}

  ${renderDefaultModelDossier(locale, locModels)}
</body>
</html>\n`;
}
