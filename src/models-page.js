import {
  createBoss3DStage,
  defaultLightingForExpansion,
  loadBoss3DManifest,
  loadShowcase3DManifest,
  resolveBoss3DModel,
  resolveShowcase3DModel,
} from './boss-viewer-3d.js';
import { instanceById } from './instances-data.js';
import { expansionById } from './expansion-timeline.js';
import { buildEmbedUrl, buildIframeSnippet } from './models-embed-docs.js';

const SHOWCASE_ROUTES = {
  'arthas-menethil': '#retail/northrend/icecrown',
  'illidan-stormrage': '#retail/outland/shadowmoon-valley',
  'sylvanas-windrunner': '#retail/eastern-kingdoms/tirisfal-glades',
  'xalatath': '#retail/quelthalas/eversong-woods',
  'deathwing-earth-warder': '#retail/deepholm',
  'alexstrasza': '#retail/dragon-isles/waking-shores',
  'alexstrasza-dragon': '#retail/dragon-isles/waking-shores',
  'anduin-wrynn': '#retail/eastern-kingdoms/stormwind-city',
  'garrosh-hellscream': '#retail/kalimdor/orgrimmar',
  'guldan': '#retail/broken-isles/broken-shore',
  'jaina-proudmoore': '#retail/kul-tiras/tiragarde-sound',
  'kaelthas-sunstrider': '#retail/outland/netherstorm',
  'khadgar': '#retail/broken-isles/dalaran',
  'magni-bronzebeard': '#retail/eastern-kingdoms/ironforge',
  'malfurion': '#retail/kalimdor/valsharah',
  'medivh': '#retail/eastern-kingdoms/deadwind-pass',
  'queen-azshara': '#retail/nazjatar',
  'thrall': '#retail/kalimdor/durotar',
  'tyrande': '#retail/kalimdor/teldrassil',
  'varian': '#retail/eastern-kingdoms/stormwind-city',
  'the-vindicaar': '#retail/argus',
  'the-xenedar': '#retail/argus/krokuun',
  'the-exodar': '#retail/kalimdor/azuremyst-isle',
  'the-genedar': '#retail/outland/nagrand',
  'tempest-keep': '#retail/outland/netherstorm',
  'the-fel-hammer': '#retail/mardum',
  'dalaran': '#retail/broken-isles/dalaran',
  'dark-portal': '#retail/eastern-kingdoms/blasted-lands',
};

const SHOWCASE_EXPANSIONS = {
  'arthas-menethil': 'wrath',
  'illidan-stormrage': 'burning-crusade',
  'sylvanas-windrunner': 'shadowlands',
  'xalatath': 'midnight',
  'deathwing-earth-warder': 'cataclysm',
  'alexstrasza': 'dragonflight',
  'alexstrasza-dragon': 'dragonflight',
  'anduin-wrynn': 'the-war-within',
  'garrosh-hellscream': 'mists-of-pandaria',
  'guldan': 'legion',
  'jaina-proudmoore': 'battle-for-azeroth',
  'kaelthas-sunstrider': 'burning-crusade',
  'khadgar': 'legion',
  'magni-bronzebeard': 'the-war-within',
  'malfurion': 'legion',
  'medivh': 'burning-crusade',
  'queen-azshara': 'battle-for-azeroth',
  'thrall': 'cataclysm',
  'tyrande': 'shadowlands',
  'varian': 'legion',
  'the-vindicaar': 'legion',
  'the-xenedar': 'legion',
  'the-exodar': 'burning-crusade',
  'the-genedar': 'burning-crusade',
  'tempest-keep': 'burning-crusade',
  'the-fel-hammer': 'legion',
  'dalaran': 'wrath',
  'dark-portal': 'burning-crusade',
};

const FEATURED_SLUGS = [
  'arthas-menethil',
  'illidan-stormrage',
  'sylvanas-windrunner',
  'xalatath',
  'deathwing-earth-warder',
  'alexstrasza-dragon',
  'queen-azshara',
  'the-vindicaar',
  'tempest-keep',
  'the-fel-hammer',
  'the-exodar',
  'the-genedar',
  'the-xenedar',
  'dark-portal',
  'dalaran',
];

const PLAY_ICON = '<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M5.5 3.8v12.4L16 10 5.5 3.8Z"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5V4Zm6.5 0H15v12h-3.5V4Z"/></svg>';
const SPEED_STEPS = [1, 0.5, 0.25, 1.5];
const PAGE_SIZE = 120;

async function initModelsStudio(root) {
  const stageEl = root.querySelector('[data-models-stage]');
  const canvasHost = root.querySelector('[data-models-canvas]');
  const loadingEl = root.querySelector('[data-models-loading]');
  const loadingTextEl = root.querySelector('[data-models-loading-text]');
  const errorEl = root.querySelector('[data-models-error]');
  const errorTextEl = root.querySelector('[data-models-error-text]');
  const retryBtn = root.querySelector('[data-models-retry]');

  const catalogEl = root.querySelector('[data-models-catalog]');
  const backdropEl = root.querySelector('[data-models-backdrop]');
  const listEl = root.querySelector('[data-models-list]');
  const countEl = root.querySelector('[data-catalog-count]');
  const searchInput = root.querySelector('[data-models-search]');
  const catButtons = [...root.querySelectorAll('[data-cat-filter]')];
  const expansionSelect = root.querySelector('[data-expansion-filter]');

  const titleEl = root.querySelector('[data-model-title]');
  const subtitleEl = root.querySelector('[data-model-subtitle]');
  const badgeEl = root.querySelector('[data-model-badge]');
  const expEl = root.querySelector('[data-model-exp]');
  const variantsEl = root.querySelector('[data-model-variants]');
  const atlasLinkEl = root.querySelector('[data-model-atlas-link]');
  const copyBtn = root.querySelector('[data-model-copy]');
  const embedBtn = root.querySelector('[data-model-embed]');
  const randomBtns = [...root.querySelectorAll('[data-model-random]')];

  const embedDialog = root.querySelector('#models-embed-dialog');
  const embedModalName = embedDialog?.querySelector('[data-embed-modal-name]');
  const embedPreviewShell = embedDialog?.querySelector('[data-embed-preview-shell]');
  const embedPreview = embedDialog?.querySelector('[data-embed-preview]');
  const embedCodeEl = embedDialog?.querySelector('[data-embed-code]');
  const embedCopyCodeBtn = embedDialog?.querySelector('[data-embed-copy-code]');
  const embedCopyUrlBtn = embedDialog?.querySelector('[data-embed-copy-url]');
  const embedSizeBtns = [...(embedDialog?.querySelectorAll('[data-embed-size]') || [])];
  const embedBgBtns = [...(embedDialog?.querySelectorAll('[data-embed-bg]') || [])];
  const embedHexInput = embedDialog?.querySelector('[data-embed-hex]');
  const embedStyleBtns = [...(embedDialog?.querySelectorAll('[data-embed-opt-style]') || [])];
  const embedLightingBtns = [...(embedDialog?.querySelectorAll('[data-embed-opt-lighting]') || [])];
  const embedAnimSelect = embedDialog?.querySelector('[data-embed-opt-anim]');
  const embedControlBtns = [...(embedDialog?.querySelectorAll('[data-embed-opt-controls]') || [])];
  const embedTurntableCheck = embedDialog?.querySelector('[data-embed-opt-turntable]');
  const embedPedestalCheck = embedDialog?.querySelector('[data-embed-opt-pedestal]');
  const embedParticlesCheck = embedDialog?.querySelector('[data-embed-opt-particles]');
  const embedTitleCheck = embedDialog?.querySelector('[data-embed-opt-title]');
  const embedAutoplayCheck = embedDialog?.querySelector('[data-embed-opt-autoplay]');

  const catalogToggleBtn = root.querySelector('[data-catalog-toggle]');
  const catalogCloseBtn = root.querySelector('[data-catalog-close]');
  const cameraResetBtn = root.querySelector('[data-camera-reset]');
  const snapshotBtn = root.querySelector('[data-snapshot-btn]');
  const fullscreenBtn = root.querySelector('[data-fullscreen-toggle]');
  const fullscreenLabelEl = root.querySelector('[data-fullscreen-label]');

  const animRow = root.querySelector('[data-anim-row]');
  const playBtn = root.querySelector('[data-anim-play]');
  const animSelect = root.querySelector('[data-anim-select]');
  const scrubber = root.querySelector('[data-anim-scrubber]');
  const timeEl = root.querySelector('[data-anim-time]');
  const speedBtn = root.querySelector('[data-anim-speed]');
  const introBtn = root.querySelector('[data-anim-intro]');
  const styleButtons = [...root.querySelectorAll('[data-style-mode]')];
  const lightingButtons = [...root.querySelectorAll('[data-lighting-preset]')];
  const turntableBtn = root.querySelector('[data-toggle-turntable]');
  const particlesBtn = root.querySelector('[data-toggle-particles]');
  const transparentBtn = root.querySelector('[data-toggle-transparent]');

  const d = root.dataset;
  const atlasHref = d.atlasHref || '/atlas/';
  const modelsBasePath = d.modelsPath || '/models/';
  const embedBasePath = d.embedPath || '/models/embed/';
  const prodEmbedBase = `${(d.productionOrigin || 'https://wowcosmos.com').replace(/\/$/, '')}/models/embed/`;
  const mobileQuery = matchMedia('(max-width: 960px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    catalog: [],
    filtered: [],
    renderedLimit: PAGE_SIZE,
    category: 'all',
    expansion: 'all',
    query: '',
    activeItem: null,
    activeVariantIndex: 0,
    speedIndex: 0,
    paused: false,
    turntable: !reducedMotion,
    particles: true,
    transparent: false,
    styleMode: 'classic',
    lighting: 'gold',
    duration: 0,
    scrubbing: false,
    stage: null,
    loadSeq: 0,
  };

  function categoryLabel(cat) {
    if (cat === 'hero') return d.labelHero || 'Hero';
    if (cat === 'starship') return d.labelStarship || 'Starship';
    if (cat === 'monument') return d.labelMonument || 'Monument';
    if (cat === 'raid') return d.labelRaid || 'Raid Boss';
    return d.labelDungeon || 'Dungeon Boss';
  }

  function setDrawerOpen(open) {
    if (mobileQuery.matches) {
      root.dataset.mobileDrawer = open ? 'open' : 'closed';
      if (backdropEl) backdropEl.hidden = !open;
      catalogToggleBtn?.setAttribute('aria-expanded', open ? 'true' : 'false');
    } else {
      root.dataset.catalogCollapsed = open ? 'false' : 'true';
      catalogToggleBtn?.setAttribute('aria-expanded', open ? 'true' : 'false');
      requestAnimationFrame(() => state.stage?.resize());
    }
  }

  function isCatalogOpen() {
    if (mobileQuery.matches) return root.dataset.mobileDrawer === 'open';
    return root.dataset.catalogCollapsed !== 'true';
  }

  if (mobileQuery.matches) {
    root.dataset.mobileDrawer = 'closed';
    catalogToggleBtn?.setAttribute('aria-expanded', 'false');
  }

  catalogToggleBtn?.addEventListener('click', () => setDrawerOpen(!isCatalogOpen()));
  catalogCloseBtn?.addEventListener('click', () => setDrawerOpen(false));
  backdropEl?.addEventListener('click', () => setDrawerOpen(false));

  // Start downloading Three.js engine in parallel with manifests so the first 3D model renders immediately.
  const stageWarmup = ensureStage().catch(() => null);
  const [showcaseManifest, bossManifest] = await Promise.all([
    loadShowcase3DManifest(),
    loadBoss3DManifest(),
  ]);
  void stageWarmup;

  const featuredOrder = new Map(FEATURED_SLUGS.map((slug, idx) => [slug, idx]));
  const items = [];
  const showcaseFiles = new Set();

  for (const [slug, entry] of Object.entries(showcaseManifest.entries || {})) {
    const expId = SHOWCASE_EXPANSIONS[slug] || 'midnight';
    const exp = expansionById.get(expId);
    const cat = entry.category || 'hero';
    showcaseFiles.add(entry.file);
    items.push({
      key: `showcase:${slug}`,
      param: slug,
      kind: 'showcase',
      slug,
      name: entry.name || slug,
      category: cat,
      expansion: expId,
      expansionName: exp?.name || '',
      instanceName: '',
      atlasRoute: SHOWCASE_ROUTES[slug] || '',
      lighting: entry.lighting || defaultLightingForExpansion(expId, 'raid'),
      animations: entry.animations || [],
      emitterCount: entry.m2Emitters || 0,
      modelCount: Array.isArray(entry.models) ? entry.models.length : 1,
      featuredRank: featuredOrder.has(slug) ? featuredOrder.get(slug) : 99,
      searchText: `${entry.name || ''} ${slug} ${cat} ${exp?.name || ''}`.toLowerCase(),
    });
  }

  // Sort boss entries by numeric encounter ID ascending so canonical lower IDs win when deduplicating
  // exact same-instance/same-model duplicates (e.g. 20th Anniversary Deadmines 2620-2624 vs 89-93).
  const bossEntriesSorted = Object.entries(bossManifest.entries || {})
    .sort((a, b) => Number(a[0]) - Number(b[0]));
  const seenBossSignature = new Set();
  const bossItemsById = new Map();

  for (const [bossId, entry] of bossEntriesSorted) {
    const inst = instanceById.get(entry.instanceId);
    const expId = entry.expansion || inst?.expansion || 'classic';
    const exp = expansionById.get(expId);
    const cat = inst?.kind === 'raid' ? 'raid' : 'dungeon';
    const bossItem = {
      key: `boss:${bossId}`,
      param: `boss-${bossId}`,
      kind: 'boss',
      bossId: Number(bossId),
      name: entry.name || `Boss #${bossId}`,
      category: cat,
      expansion: expId,
      expansionName: exp?.name || '',
      instanceId: entry.instanceId || '',
      instanceName: inst?.name || entry.instanceId || '',
      atlasRoute: entry.instanceId ? `#retail/${entry.instanceId}` : '',
      lighting: entry.lighting || defaultLightingForExpansion(expId, cat),
      animations: entry.animations || [],
      emitterCount: entry.m2Emitters || 0,
      modelCount: Array.isArray(entry.models) ? entry.models.length : 1,
      featuredRank: 1000,
      searchText: `${entry.name || ''} ${inst?.name || ''} ${entry.instanceId || ''} ${exp?.name || ''} ${cat} ${bossId}`.toLowerCase(),
    };
    bossItemsById.set(String(bossId), bossItem);

    const normName = String(entry.name || '').trim().toLowerCase();
    const sig = `${normName}|${entry.instanceId || ''}|${Math.round((Number(entry.height) || 0) * 100)}|${Math.round((Number(entry.radius) || 0) * 100)}`;
    if (normName && seenBossSignature.has(sig)) continue;
    if (normName) seenBossSignature.add(sig);
    items.push(bossItem);
  }

  items.sort((a, b) => {
    if (a.featuredRank !== b.featuredRank) return a.featuredRank - b.featuredRank;
    if (a.kind !== b.kind) return a.kind === 'showcase' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  state.catalog = items;

  function applyFilters() {
    const q = state.query.trim().toLowerCase();
    state.filtered = state.catalog.filter(item => {
      if (state.category !== 'all' && item.category !== state.category) return false;
      if (state.expansion !== 'all' && item.expansion !== state.expansion) return false;
      if (q && !item.searchText.includes(q)) return false;
      return true;
    });
    state.renderedLimit = PAGE_SIZE;
    if (countEl) countEl.textContent = String(state.filtered.length);
    renderList();
  }

  function renderList() {
    if (!listEl) return;
    if (!state.filtered.length) {
      const empty = document.createElement('p');
      empty.className = 'models-list-empty';
      empty.textContent = d.labelNoResults || 'No matching 3D models found.';
      listEl.replaceChildren(empty);
      return;
    }

    const slice = state.filtered.slice(0, state.renderedLimit);
    const frag = document.createDocumentFragment();
    for (const item of slice) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'models-list-item';
      const active = state.activeItem?.key === item.key;
      if (active) btn.classList.add('is-active');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.dataset.modelKey = item.key;

      const nameSpan = document.createElement('span');
      nameSpan.className = 'models-list-name';
      nameSpan.textContent = item.name;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'models-list-meta';
      const parts = [item.instanceName || categoryLabel(item.category)];
      if (item.expansionName) parts.push(item.expansionName);
      if (item.modelCount > 1) parts.push(`${item.modelCount} ${d.labelModels || 'models'}`);
      metaSpan.textContent = parts.join(' · ');

      btn.append(nameSpan, metaSpan);
      btn.addEventListener('click', () => {
        selectItem(item, 0);
        if (mobileQuery.matches) setDrawerOpen(false);
      });
      frag.append(btn);
    }

    if (state.filtered.length > state.renderedLimit) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'models-load-more';
      const remaining = state.filtered.length - state.renderedLimit;
      moreBtn.textContent = `${d.labelLoadMore || 'Show More Models'} (+${remaining})`;
      moreBtn.addEventListener('click', () => {
        state.renderedLimit += PAGE_SIZE;
        renderList();
      });
      frag.append(moreBtn);
    }

    listEl.replaceChildren(frag);
  }

  function syncListHighlight() {
    if (!listEl) return;
    for (const el of listEl.querySelectorAll('.models-list-item')) {
      const active = el.dataset.modelKey === state.activeItem?.key;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', active ? 'true' : 'false');
    }
  }

  function syncDockState(stageState) {
    if (!stageState) return;
    const hasClips = Array.isArray(stageState.clips) && stageState.clips.length > 0;
    if (animRow) animRow.hidden = !hasClips;

    if (hasClips && animSelect) {
      const existing = [...animSelect.options].map(opt => opt.value).join('|');
      const incoming = stageState.clips.map(c => c.name).join('|');
      if (existing !== incoming) {
        animSelect.replaceChildren(
          ...stageState.clips.map(clip => {
            const opt = document.createElement('option');
            opt.value = clip.name;
            opt.textContent = clip.name;
            return opt;
          }),
        );
      }
      if (stageState.activeClip && animSelect.value !== stageState.activeClip) {
        animSelect.value = stageState.activeClip;
      }
    }

    state.paused = Boolean(stageState.paused);
    if (playBtn) {
      playBtn.innerHTML = state.paused ? PLAY_ICON : PAUSE_ICON;
      playBtn.setAttribute('aria-label', state.paused ? (d.labelPlay || 'Play animation') : (d.labelPause || 'Pause animation'));
    }

    state.duration = stageState.duration || 0;
    if (scrubber && !state.scrubbing && state.duration > 0) {
      scrubber.value = String(Math.min(1, Math.max(0, stageState.time / state.duration)));
    }
    if (timeEl) {
      timeEl.textContent = `${(stageState.time || 0).toFixed(1)}s`;
    }

    state.styleMode = stageState.styleMode || state.styleMode;
    for (const btn of styleButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.styleMode === state.styleMode ? 'true' : 'false');
    }

    state.lighting = stageState.lighting || state.lighting;
    if (stageEl) stageEl.dataset.lighting = state.lighting;
    for (const btn of lightingButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.lightingPreset === state.lighting ? 'true' : 'false');
    }

    state.turntable = Boolean(stageState.turntable);
    turntableBtn?.setAttribute('aria-pressed', state.turntable ? 'true' : 'false');

    state.particles = Boolean(stageState.particlesEnabled);
    particlesBtn?.setAttribute('aria-pressed', state.particles ? 'true' : 'false');

    state.transparent = Boolean(stageState.transparent);
    if (stageEl) stageEl.dataset.transparent = state.transparent ? 'true' : 'false';
    transparentBtn?.setAttribute('aria-pressed', state.transparent ? 'true' : 'false');
  }

  async function ensureStage() {
    if (state.stage) return state.stage;
    if (!state.stagePromise) {
      state.stagePromise = createBoss3DStage(canvasHost, {
        turntable: state.turntable,
        lighting: state.lighting,
        styleMode: state.styleMode,
        transparent: state.transparent,
        particles: state.particles,
        onStateChange: syncDockState,
      }).then(stage => {
        state.stage = stage;
        return stage;
      }).catch(err => {
        state.stagePromise = null;
        throw err;
      });
    }
    return state.stagePromise;
  }

  function updateUrl(item, variantIndex) {
    try {
      const url = new URL(location.href);
      url.searchParams.set('model', item.param);
      url.searchParams.delete('boss');
      if (variantIndex > 0) url.searchParams.set('variant', String(variantIndex));
      else url.searchParams.delete('variant');
      history.replaceState(null, '', `${modelsBasePath}${url.search}`);
    } catch {}
  }

  function renderVariantButtons(resolved, item) {
    if (!variantsEl) return;
    const models = Array.isArray(resolved?.models) ? resolved.models : [];
    if (models.length <= 1) {
      variantsEl.hidden = true;
      variantsEl.replaceChildren();
      return;
    }
    variantsEl.hidden = false;
    variantsEl.replaceChildren(
      ...models.map((sub, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'models-dock-pill';
        btn.textContent = sub.name || `${item.name} #${idx + 1}`;
        btn.setAttribute('aria-pressed', idx === state.activeVariantIndex ? 'true' : 'false');
        btn.addEventListener('click', () => selectItem(item, idx));
        return btn;
      }),
    );
  }

  async function selectItem(item, variantIndex = 0, { updateHistory = true } = {}) {
    if (!item) return;
    const seq = ++state.loadSeq;
    state.activeItem = item;
    state.activeVariantIndex = variantIndex;
    syncListHighlight();

    if (titleEl) titleEl.textContent = item.name;
    if (badgeEl) badgeEl.textContent = categoryLabel(item.category);
    if (expEl) {
      expEl.textContent = item.expansionName || '';
      expEl.hidden = !item.expansionName;
    }
    if (atlasLinkEl) {
      atlasLinkEl.href = item.atlasRoute ? `${atlasHref}${item.atlasRoute}` : atlasHref;
    }

    if (errorEl) errorEl.hidden = true;
    if (loadingEl) {
      loadingEl.hidden = false;
      if (loadingTextEl) loadingTextEl.textContent = d.labelLoading || 'Loading 3D model...';
    }

    if (updateHistory) updateUrl(item, variantIndex);

    try {
      const [stage, resolved] = await Promise.all([
        ensureStage(),
        item.kind === 'showcase'
          ? resolveShowcase3DModel(item.slug, variantIndex)
          : resolveBoss3DModel(item.bossId, variantIndex),
      ]);
      if (seq !== state.loadSeq) return;
      if (!resolved) throw new Error('Model unavailable');

      renderVariantButtons(resolved, item);
      const loaded = await stage.loadModel(resolved, {
        lighting: state.lighting,
        triggerSplash: false,
      });
      if (seq !== state.loadSeq) return;

      const metaParts = [];
      if (item.instanceName) metaParts.push(item.instanceName);
      if (loaded?.clips?.length) {
        metaParts.push(`${loaded.clips.length} ${d.labelAnimations || 'animations'}`);
      } else {
        metaParts.push(d.labelStatic || 'Static model');
      }
      if (loaded?.emitterCount > 0) {
        metaParts.push(`${loaded.emitterCount} ${d.labelEmitters || 'particle emitters'}`);
      }
      if (subtitleEl) subtitleEl.textContent = metaParts.join(' · ');
      if (loadingEl) loadingEl.hidden = true;
    } catch (err) {
      if (seq !== state.loadSeq) return;
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) errorEl.hidden = false;
      if (errorTextEl) errorTextEl.textContent = d.labelError || err?.message || 'Could not load 3D model.';
    }
  }

  function pickRandomItem() {
    const pool = state.filtered.length ? state.filtered : state.catalog;
    if (!pool.length) return;
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pick.key === state.activeItem?.key) {
      pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    }
    selectItem(pick, 0);
  }

  function stepItem(delta) {
    const pool = state.filtered.length ? state.filtered : state.catalog;
    if (!pool.length) return;
    const idx = Math.max(0, pool.findIndex(item => item.key === state.activeItem?.key));
    const next = pool[(idx + delta + pool.length) % pool.length];
    selectItem(next, 0);
  }

  // Wire catalog filters
  searchInput?.addEventListener('input', () => {
    state.query = searchInput.value;
    applyFilters();
  });

  for (const btn of catButtons) {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.catFilter || 'all';
      for (const other of catButtons) {
        other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
      }
      applyFilters();
    });
  }

  expansionSelect?.addEventListener('change', () => {
    state.expansion = expansionSelect.value || 'all';
    applyFilters();
  });

  for (const btn of randomBtns) {
    btn.addEventListener('click', pickRandomItem);
  }

  retryBtn?.addEventListener('click', () => {
    if (state.activeItem) selectItem(state.activeItem, state.activeVariantIndex, { updateHistory: false });
  });

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      copyBtn.textContent = d.labelCopied || 'Link Copied';
      setTimeout(() => {
        copyBtn.textContent = d.labelCopy || 'Copy Link';
      }, 1800);
    } catch {}
  });

  // ── Interactive </> Embed Builder Modal ───────────────────────────────
  const embedState = {
    model: 'arthas-menethil',
    name: 'Arthas Menethil (The Lich King)',
    variant: 0,
    size: 'standard',
    bg: 'studio',
    bgHex: '#1a1628',
    style: 'classic',
    lighting: 'gold',
    anim: 'Stand',
    controls: '1',
    turntable: true,
    pedestal: true,
    particles: true,
    title: true,
    autoplay: true,
  };
  let embedFrameTimer = 0;

  function syncEmbedButtons(buttons, dataKey, activeValue) {
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', btn.dataset[dataKey] === activeValue ? 'true' : 'false');
    }
  }

  function updateEmbedBuilder({ immediateFrame = false } = {}) {
    if (!embedDialog) return;
    const snippet = buildIframeSnippet(embedState, {
      base: prodEmbedBase,
      title: `${embedState.name || embedState.model} 3D Model on WoWCosmos`,
    });
    if (embedCodeEl) embedCodeEl.textContent = snippet;
    if (embedPreviewShell) {
      embedPreviewShell.dataset.transparentPreview = embedState.bg === 'transparent' ? 'true' : 'false';
    }

    clearTimeout(embedFrameTimer);
    if (!embedDialog.open || !embedPreview) return;

    const localPreviewUrl = buildEmbedUrl(embedState, embedBasePath);
    const applySrc = () => {
      if (embedDialog.open && embedPreview.getAttribute('src') !== localPreviewUrl) {
        embedPreview.setAttribute('src', localPreviewUrl);
      }
    };
    if (immediateFrame) applySrc();
    else embedFrameTimer = setTimeout(applySrc, 180);
  }

  function populateEmbedAnimOptions() {
    if (!embedAnimSelect) return;
    const liveClips = animSelect
      ? [...animSelect.options].map(opt => opt.value).filter(Boolean)
      : [];
    const fallbackClips = Array.isArray(state.activeItem?.animations) && state.activeItem.animations.length
      ? state.activeItem.animations
      : ['Stand'];
    const clips = liveClips.length ? liveClips : fallbackClips;
    embedAnimSelect.replaceChildren(
      ...clips.map(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        return opt;
      }),
    );
    const activeAnim = animSelect?.value || clips[0] || 'Stand';
    embedState.anim = clips.includes(activeAnim) ? activeAnim : clips[0];
    embedAnimSelect.value = embedState.anim;
  }

  function openEmbedModal() {
    if (!embedDialog || typeof embedDialog.showModal !== 'function') return;
    embedState.model = state.activeItem?.param || 'arthas-menethil';
    embedState.name = state.activeItem?.name || embedState.model;
    embedState.variant = state.activeVariantIndex || 0;
    embedState.style = state.styleMode || 'classic';
    embedState.lighting = state.lighting || 'gold';
    embedState.bg = state.transparent ? 'transparent' : 'studio';
    embedState.turntable = state.turntable;
    embedState.pedestal = !state.transparent;
    embedState.particles = state.particles;
    embedState.autoplay = !state.paused;

    if (embedModalName) embedModalName.textContent = embedState.name;
    populateEmbedAnimOptions();

    syncEmbedButtons(embedSizeBtns, 'embedSize', embedState.size);
    syncEmbedButtons(embedBgBtns, 'embedBg', embedState.bg);
    syncEmbedButtons(embedStyleBtns, 'embedOptStyle', embedState.style);
    syncEmbedButtons(embedLightingBtns, 'embedOptLighting', embedState.lighting);
    syncEmbedButtons(embedControlBtns, 'embedOptControls', embedState.controls);
    if (embedTurntableCheck) embedTurntableCheck.checked = embedState.turntable;
    if (embedPedestalCheck) embedPedestalCheck.checked = embedState.pedestal;
    if (embedParticlesCheck) embedParticlesCheck.checked = embedState.particles;
    if (embedTitleCheck) embedTitleCheck.checked = embedState.title;
    if (embedAutoplayCheck) embedAutoplayCheck.checked = embedState.autoplay;

    embedDialog.showModal();
    updateEmbedBuilder({ immediateFrame: true });
  }

  embedBtn?.addEventListener('click', openEmbedModal);

  if (embedDialog) {
    embedDialog.addEventListener('close', () => {
      embedDialog.returnValue = '';
      clearTimeout(embedFrameTimer);
      if (embedPreview) embedPreview.setAttribute('src', 'about:blank');
    });

    // Safari fallback for <dialog closedby="any"> light-dismiss
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = embedDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      embedDialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
      embedDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) embedDialog.close();
      });
    }

    for (const btn of embedSizeBtns) {
      btn.addEventListener('click', () => {
        embedState.size = btn.dataset.embedSize || 'standard';
        syncEmbedButtons(embedSizeBtns, 'embedSize', embedState.size);
        updateEmbedBuilder();
      });
    }

    for (const btn of embedBgBtns) {
      btn.addEventListener('click', () => {
        embedState.bg = btn.dataset.embedBg || 'studio';
        syncEmbedButtons(embedBgBtns, 'embedBg', embedState.bg);
        if (embedState.bg === 'transparent') {
          embedState.pedestal = false;
          if (embedPedestalCheck) embedPedestalCheck.checked = false;
        }
        updateEmbedBuilder();
      });
    }

    embedHexInput?.addEventListener('input', () => {
      embedState.bgHex = embedHexInput.value || '#1a1628';
      embedState.bg = 'custom';
      syncEmbedButtons(embedBgBtns, 'embedBg', 'custom');
      updateEmbedBuilder();
    });

    for (const btn of embedStyleBtns) {
      btn.addEventListener('click', () => {
        embedState.style = btn.dataset.embedOptStyle || 'classic';
        syncEmbedButtons(embedStyleBtns, 'embedOptStyle', embedState.style);
        updateEmbedBuilder();
      });
    }

    for (const btn of embedLightingBtns) {
      btn.addEventListener('click', () => {
        embedState.lighting = btn.dataset.embedOptLighting || 'gold';
        syncEmbedButtons(embedLightingBtns, 'embedOptLighting', embedState.lighting);
        updateEmbedBuilder();
      });
    }

    embedAnimSelect?.addEventListener('change', () => {
      embedState.anim = embedAnimSelect.value || 'Stand';
      updateEmbedBuilder();
    });

    for (const btn of embedControlBtns) {
      btn.addEventListener('click', () => {
        embedState.controls = btn.dataset.embedOptControls || '1';
        syncEmbedButtons(embedControlBtns, 'embedOptControls', embedState.controls);
        updateEmbedBuilder();
      });
    }

    embedTurntableCheck?.addEventListener('change', () => {
      embedState.turntable = embedTurntableCheck.checked;
      updateEmbedBuilder();
    });
    embedPedestalCheck?.addEventListener('change', () => {
      embedState.pedestal = embedPedestalCheck.checked;
      updateEmbedBuilder();
    });
    embedParticlesCheck?.addEventListener('change', () => {
      embedState.particles = embedParticlesCheck.checked;
      updateEmbedBuilder();
    });
    embedTitleCheck?.addEventListener('change', () => {
      embedState.title = embedTitleCheck.checked;
      updateEmbedBuilder();
    });
    embedAutoplayCheck?.addEventListener('change', () => {
      embedState.autoplay = embedAutoplayCheck.checked;
      updateEmbedBuilder();
    });

    const wireModalCopy = (button, getValue) => {
      if (!button) return;
      const defaultLabel = button.textContent;
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(getValue());
          button.textContent = 'Copied!';
          setTimeout(() => {
            button.textContent = defaultLabel;
          }, 1700);
        } catch {}
      });
    };

    wireModalCopy(embedCopyCodeBtn, () => embedCodeEl?.textContent || '');
    wireModalCopy(embedCopyUrlBtn, () => buildEmbedUrl(embedState, prodEmbedBase));
  }

  // Wire studio viewport toolbar
  cameraResetBtn?.addEventListener('click', () => state.stage?.resetCamera());
  snapshotBtn?.addEventListener('click', () => {
    const slug = state.activeItem?.param || 'wowcosmos-3d';
    state.stage?.snapshotPNG(`wowcosmos-${slug}.png`);
  });

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (root.requestFullscreen) {
        await root.requestFullscreen();
      }
    } catch {}
  }

  fullscreenBtn?.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    const isFs = Boolean(document.fullscreenElement);
    fullscreenBtn?.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    fullscreenBtn?.setAttribute('aria-label', isFs ? (d.labelExitFs || 'Exit full screen') : (d.labelEnterFs || 'Enter full screen'));
    if (fullscreenLabelEl) {
      fullscreenLabelEl.textContent = isFs ? (d.labelExitFs || 'Exit Full Screen') : (d.labelEnterFs || 'Full Screen');
    }
    requestAnimationFrame(() => state.stage?.resize());
  });

  // Wire bottom studio controls dock
  playBtn?.addEventListener('click', () => state.stage?.setPaused(!state.paused));
  animSelect?.addEventListener('change', () => {
    if (animSelect.value) state.stage?.playClip(animSelect.value, { fade: 0.2 });
  });
  scrubber?.addEventListener('pointerdown', () => { state.scrubbing = true; });
  scrubber?.addEventListener('pointerup', () => { state.scrubbing = false; });
  scrubber?.addEventListener('input', () => {
    state.stage?.setPaused(true);
    const ratio = Number(scrubber.value);
    const seconds = state.duration > 0 ? ratio * state.duration : ratio;
    state.stage?.scrubTo(seconds);
  });
  speedBtn?.addEventListener('click', () => {
    state.speedIndex = (state.speedIndex + 1) % SPEED_STEPS.length;
    const rate = SPEED_STEPS[state.speedIndex];
    speedBtn.textContent = `${rate}×`;
    state.stage?.setSpeed(rate);
  });
  introBtn?.addEventListener('click', () => state.stage?.playEntranceThenIdle());

  for (const btn of styleButtons) {
    btn.addEventListener('click', () => {
      state.stage?.applyStyleMode(btn.dataset.styleMode);
    });
  }

  for (const btn of lightingButtons) {
    btn.addEventListener('click', () => {
      state.stage?.applyLighting(btn.dataset.lightingPreset);
    });
  }

  turntableBtn?.addEventListener('click', () => state.stage?.setTurntable(!state.turntable));
  particlesBtn?.addEventListener('click', () => state.stage?.setParticlesEnabled(!state.particles));
  transparentBtn?.addEventListener('click', () => state.stage?.setTransparent(!state.transparent));

  // Double-click canvas to reset camera
  canvasHost?.addEventListener('dblclick', () => state.stage?.resetCamera());

  // Keyboard shortcuts
  document.addEventListener('keydown', (event) => {
    if (embedDialog?.open) return;
    const tag = event.target?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (event.key === '/' && !isTyping) {
      event.preventDefault();
      if (!isCatalogOpen()) setDrawerOpen(true);
      searchInput?.focus();
      return;
    }
    if (isTyping || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === ' ') {
      event.preventDefault();
      state.stage?.setPaused(!state.paused);
    } else if (event.key === 'f' || event.key === 'F') {
      toggleFullscreen();
    } else if (event.key === 'r' || event.key === 'R') {
      state.stage?.resetCamera();
    } else if (event.key === 'ArrowRight' || event.key === ']') {
      stepItem(1);
    } else if (event.key === 'ArrowLeft' || event.key === '[') {
      stepItem(-1);
    } else if (event.key === 'Escape' && mobileQuery.matches && isCatalogOpen()) {
      setDrawerOpen(false);
    }
  });

  // Resolve initial model from URL query (?model=arthas-menethil or ?model=boss-1636 or ?boss=1636)
  applyFilters();
  const params = new URLSearchParams(location.search);
  const rawModel = (params.get('model') || '').trim().toLowerCase();
  const rawBoss = (params.get('boss') || '').trim();
  const initialVariant = Math.max(0, Number.parseInt(params.get('variant') || '0', 10) || 0);
  const aliasTarget = showcaseManifest.aliases?.[rawModel];

  let initialItem = null;
  if (rawBoss) {
    initialItem = state.catalog.find(item => item.kind === 'boss' && String(item.bossId) === rawBoss)
      || bossItemsById.get(rawBoss)
      || null;
  } else if (rawModel) {
    const bossMatch = /^boss-(\d+)$/.exec(rawModel);
    if (bossMatch) {
      initialItem = state.catalog.find(item => item.kind === 'boss' && String(item.bossId) === bossMatch[1])
        || bossItemsById.get(bossMatch[1])
        || null;
    } else {
      const slug = aliasTarget || rawModel;
      initialItem = state.catalog.find(item => item.kind === 'showcase' && item.slug === slug)
        || state.catalog.find(item => item.kind === 'boss' && String(item.bossId) === rawModel)
        || bossItemsById.get(rawModel)
        || null;
    }
  }
  if (!initialItem) {
    initialItem = state.catalog.find(item => item.slug === 'arthas-menethil') || state.catalog[0];
  }

  const initialStyle = params.get('style');
  const initialLighting = params.get('lighting');
  if (initialStyle && ['classic', 'comic', 'wireframe'].includes(initialStyle)) {
    state.styleMode = initialStyle;
  }
  if (initialLighting && ['gold', 'frost', 'fel', 'ember', 'void'].includes(initialLighting)) {
    state.lighting = initialLighting;
  }
  await selectItem(initialItem, initialVariant, { updateHistory: false });
  if (initialStyle && ['classic', 'comic', 'wireframe'].includes(initialStyle)) {
    state.stage?.applyStyleMode(initialStyle);
  }
  if (initialLighting && ['gold', 'frost', 'fel', 'ember', 'void'].includes(initialLighting)) {
    state.stage?.applyLighting(initialLighting);
  }
}

const shell = document.querySelector('[data-models-shell]');
if (shell) {
  initModelsStudio(shell);
}
