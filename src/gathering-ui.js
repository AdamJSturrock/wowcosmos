// Interactive Gathering Resources Panel, Node Inspector Card, & Zone Lore Summary UI.
// Uses native Popover API (popover="auto") + CSS Anchor Positioning with clean fallbacks.

import { escape } from './cartography.js';
import {
  GATHERING_CATEGORIES,
  GATHERING_CAT_BY_ID,
  formatSingleWaypoint,
  formatTomTomRoute,
  getCachedCatalog,
  getCachedShard,
  getZoneMatchingNodes,
  isGatheringActive,
  loadGatheringShard,
  shardForState,
  summarizeResources,
} from './gathering.js';
import { availableAtExpansion } from './expansion-timeline.js';

const STORAGE_KEY = 'atlas-gathering-prefs';

export const CATEGORY_SVG = {
  herb: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M3.2 12.8C2.9 7.6 6.4 3.4 13 2.8c-.4 6.6-4.5 10.1-9.8 10Zm1.2-1.2 5.4-5.4"/></svg>',
  mine: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 1.8 13.4 6l-2.1 7.6H4.7L2.6 6 8 1.8Z"/></svg>',
  fish: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M11.6 8c-1.8 2.6-4.4 3.4-6.9 2.9C3 10.5 1.8 9.2 1.8 8s1.2-2.5 2.9-2.9c2.5-.5 5.1.3 6.9 2.9Zm0 0 2.9-2.6v5.2L11.6 8Z"/></svg>',
  treasure: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="2.2" y="4.2" width="11.6" height="8.2" rx="1.8"/><path d="M2.2 7.5h11.6" stroke="#180c22" stroke-width="1.4"/><rect x="6.9" y="6.2" width="2.2" height="2.8" rx=".5" fill="#ffe694"/></svg>',
  gas: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><circle cx="5.6" cy="9.4" r="3"/><circle cx="10.4" cy="9.6" r="2.6"/><circle cx="8" cy="6.6" r="3.3"/></svg>',
};

async function copyToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* Fall through to execCommand fallback */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function loadSavedGatheringPrefs(defaultState) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return {
      ...defaultState,
      enabled: Boolean(parsed.enabled),
      categories: {
        ...defaultState.categories,
        ...(parsed.categories || {}),
      },
      rareOnly: Boolean(parsed.rareOnly),
      showRoute: Boolean(parsed.showRoute),
      maxSkill: Number.isFinite(parsed.maxSkill) ? parsed.maxSkill : null,
    };
  } catch {
    return defaultState;
  }
}

function saveGatheringPrefs(gs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      enabled: Boolean(gs.enabled),
      categories: gs.categories,
      rareOnly: Boolean(gs.rareOnly),
      showRoute: Boolean(gs.showRoute),
      maxSkill: gs.maxSkill,
    }));
  } catch { /* Ignore storage quota / privacy errors */ }
}

function getScopedZoneIds(state, shard) {
  if (!shard?.zones) return { zoneIds: [], scopeLabel: '' };
  const mapCatalog = state.catalog;
  const focusedZoneId = state.zone || (state.region && shard.zones[state.region] ? state.region : null);
  if (focusedZoneId && shard.zones[focusedZoneId]) {
    const place = mapCatalog.zoneById.get(focusedZoneId) || mapCatalog.regionById.get(focusedZoneId);
    return { zoneIds: [focusedZoneId], scopeLabel: place?.name || focusedZoneId, focusedZoneId };
  }
  if (state.region) {
    const reg = mapCatalog.regionById.get(state.region);
    const ids = [];
    for (const pid of Object.keys(shard.zones)) {
      const z = mapCatalog.zoneById.get(pid);
      if (z && z.region === state.region) ids.push(pid);
      else if (pid === state.region) ids.push(pid);
    }
    if (ids.length) {
      return { zoneIds: ids, scopeLabel: reg?.name || state.region, focusedZoneId: null };
    }
  }
  const ids = [];
  for (const pid of Object.keys(shard.zones)) {
    const z = mapCatalog.zoneById.get(pid);
    const reg = z ? mapCatalog.regionById.get(z.region) : mapCatalog.regionById.get(pid);
    if (!reg) continue;
    if (state.edition === 'retail' && !availableAtExpansion(state.expansion, reg.id)) continue;
    ids.push(pid);
  }
  return {
    zoneIds: ids,
    scopeLabel: shardForState(state.edition, state.expansion).label,
    focusedZoneId: null,
  };
}

export function createGatheringController({
  state,
  toggleBtn,
  panelEl,
  nodeCardEl,
  onStateChange,
  onNavigateZone,
}) {
  let loadingShardId = null;
  let loadError = null;
  let activeNodeHit = null;
  let copyTimer = null;

  function ensureLoaded(triggerRender = true) {
    const info = shardForState(state.edition, state.expansion);
    if (getCachedCatalog() && getCachedShard(info.id)) {
      loadingShardId = null;
      loadError = null;
      return Promise.resolve({ catalog: getCachedCatalog(), shard: getCachedShard(info.id) });
    }
    loadingShardId = info.id;
    loadError = null;
    if (triggerRender) renderPanel();
    return loadGatheringShard(info.id)
      .then(result => {
        if (loadingShardId === info.id) loadingShardId = null;
        renderPanel();
        renderToggle();
        onStateChange();
        return result;
      })
      .catch(err => {
        if (loadingShardId === info.id) loadingShardId = null;
        loadError = err?.message || 'Unable to load gathering data.';
        renderPanel();
        return null;
      });
  }

  function commit(options = {}) {
    saveGatheringPrefs(state.gathering);
    renderToggle();
    renderPanel();
    if (!options.keepNodeCard && !isGatheringActive(state.gathering)) {
      closeNodeCard();
    }
    onStateChange();
  }

  function renderToggle() {
    if (!toggleBtn) return;
    const gs = state.gathering;
    const active = isGatheringActive(gs);
    toggleBtn.setAttribute('aria-pressed', String(active));
    toggleBtn.classList.toggle('is-active', active);

    const dotsEl = toggleBtn.querySelector('.gathering-toggle-dots');
    if (dotsEl) {
      if (!active) {
        dotsEl.innerHTML = '';
        dotsEl.hidden = true;
      } else {
        const activeCats = gs.nodeId != null
          ? [getCachedCatalog()?.nodes?.[gs.nodeId]?.cat].filter(Boolean)
          : GATHERING_CATEGORIES.filter(c => gs.categories[c.id]).map(c => c.id);
        dotsEl.innerHTML = activeCats.slice(0, 4).map(cid => {
          const c = GATHERING_CAT_BY_ID.get(cid);
          return `<span class="gathering-dot" style="--dot-color:${c?.color || '#58df7c'}"></span>`;
        }).join('');
        dotsEl.hidden = activeCats.length === 0;
      }
    }
  }

  function renderPanel() {
    if (!panelEl) return;
    const gs = state.gathering;
    const info = shardForState(state.edition, state.expansion);
    const catalog = getCachedCatalog();
    const shard = getCachedShard(info.id);
    const isLoading = loadingShardId === info.id && !shard;

    const { zoneIds, scopeLabel, focusedZoneId } = getScopedZoneIds(state, shard);
    const summary = summarizeResources(shard, catalog, zoneIds, gs);
    const activeNodeMeta = gs.nodeId != null && catalog?.nodes ? catalog.nodes[gs.nodeId] : null;
    const active = isGatheringActive(gs);

    const categoriesHtml = GATHERING_CATEGORIES
      .filter(cat => cat.id !== 'gas' || summary.hasGas || gs.categories.gas)
      .map(cat => {
        const pressed = Boolean(gs.enabled && gs.categories[cat.id] && gs.nodeId == null);
        const count = summary.catCounts[cat.id] || 0;
        return `<button type="button" class="gath-cat-btn${pressed ? ' is-on' : ''}" data-gath-cat="${cat.id}" aria-pressed="${pressed}" style="--cat-color:${cat.color};--cat-bg:${cat.bg}">
          <span class="gath-cat-ico">${CATEGORY_SVG[cat.id]}</span>
          <span class="gath-cat-name">${escape(cat.short)}</span>
          <span class="gath-cat-count">${count.toLocaleString()}</span>
        </button>`;
      }).join('');

    const skillHtml = info.supportsSkillFilter ? `
      <div class="gath-skill-row">
        <label class="gath-skill-label" for="gath-skill-range">
          <span>Max skill</span>
          <strong class="gath-skill-val">${gs.maxSkill != null ? `≤ ${gs.maxSkill}` : 'All levels'}</strong>
        </label>
        <div class="gath-skill-controls">
          <input id="gath-skill-range" class="gath-skill-range" type="range" min="1" max="${info.skillCap}" step="5" value="${gs.maxSkill ?? info.skillCap}" data-gath-skill>
          ${gs.maxSkill != null ? '<button type="button" class="gath-mini-reset" data-gath-skill-reset>Reset</button>' : ''}
        </div>
      </div>` : '';

    const activeFilterChip = activeNodeMeta ? `
      <div class="gath-isolated-chip" style="--cat-color:${GATHERING_CAT_BY_ID.get(activeNodeMeta.cat)?.color || '#f2b84b'}">
        <span class="gath-cat-ico">${CATEGORY_SVG[activeNodeMeta.cat] || ''}</span>
        <span>Showing only <strong>${escape(activeNodeMeta.name)}</strong></span>
        <button type="button" data-gath-clear-node aria-label="Clear resource filter">×</button>
      </div>` : '';

    let listBodyHtml = '';
    if (isLoading) {
      listBodyHtml = '<div class="gath-empty">Loading gathering nodes…</div>';
    } else if (loadError) {
      listBodyHtml = `<div class="gath-empty">${escape(loadError)}</div>`;
    } else if (!summary.items.length) {
      listBodyHtml = `<div class="gath-empty">${
        !active
          ? 'Enable a profession above to reveal nodes on the map.'
          : 'No matching resources in this view.'
      }</div>`;
    } else {
      listBodyHtml = summary.items.slice(0, 80).map(item => {
        const c = GATHERING_CAT_BY_ID.get(item.cat);
        return `<button type="button" class="gath-item${item.selected ? ' is-selected' : ''}" data-gath-node="${item.nodeId}" style="--cat-color:${c?.color || '#58df7c'}">
          <span class="gath-item-dot" aria-hidden="true">${CATEGORY_SVG[item.cat] || ''}</span>
          <span class="gath-item-name">${escape(item.name)}${item.rare ? '<span class="gath-rare-star" title="Rare spawn">★</span>' : ''}</span>
          ${item.skill != null ? `<span class="gath-item-skill" title="Required skill ${item.skill}">${item.skill}</span>` : ''}
          <span class="gath-item-count">${item.count.toLocaleString()}</span>
        </button>`;
      }).join('');
    }

    const canCopyRoute = Boolean(focusedZoneId && active && summary.visibleTotal > 0);
    const searchEl = panelEl.querySelector('[data-gath-search]');
    const wasSearchFocused = searchEl && document.activeElement === searchEl;
    const selStart = wasSearchFocused ? searchEl.selectionStart : null;
    const selEnd = wasSearchFocused ? searchEl.selectionEnd : null;

    panelEl.innerHTML = `
      <div class="gath-head">
        <div class="gath-head-title">
          <h3>Resources</h3>
          <span class="gath-edition-pill">${escape(info.label)}</span>
        </div>
        <div class="gath-head-actions">
          <button type="button" class="gath-power-btn${active ? ' is-on' : ''}" data-gath-power aria-pressed="${active}">
            ${active ? 'On' : 'Off'}
          </button>
          <button type="button" class="gath-close-btn" data-gath-close aria-label="Close resources panel">×</button>
        </div>
      </div>

      <div class="gath-scope">
        <span class="gath-scope-place">${escape(scopeLabel || info.label)}</span>
        <span class="gath-scope-count">${active ? `${summary.visibleTotal.toLocaleString()} shown` : `${summary.allTotal.toLocaleString()} nodes`}</span>
      </div>

      <div class="gath-cats" role="group" aria-label="Gathering professions">
        ${categoriesHtml}
      </div>

      <div class="gath-toggles">
        <button type="button" class="gath-chip-toggle${gs.rareOnly ? ' is-on' : ''}" data-gath-rare aria-pressed="${Boolean(gs.rareOnly)}">
          <span aria-hidden="true">★</span> Rare only
        </button>
        <button type="button" class="gath-chip-toggle${gs.showRoute ? ' is-on' : ''}" data-gath-route aria-pressed="${Boolean(gs.showRoute)}" title="${focusedZoneId ? 'Draw optimal farming circuit in this zone' : 'Zoom into a zone to draw a farming circuit'}">
          <span aria-hidden="true">⟁</span> Farming loop
        </button>
      </div>

      ${skillHtml}
      ${activeFilterChip}

      <div class="gath-search-wrap">
        <input type="search" class="gath-search" data-gath-search placeholder="Filter herb, ore, fish…" value="${escape(gs.query || '')}" aria-label="Filter resources by name">
      </div>

      <div class="gath-list" role="region" aria-label="Matching resources">
        ${listBodyHtml}
      </div>

      <div class="gath-foot">
        <button type="button" class="gath-route-copy" data-gath-copy-route ${canCopyRoute ? '' : 'disabled'} title="${focusedZoneId ? 'Copy TomTom /way farming loop for this zone' : 'Select a zone first to export its farming loop'}">
          ${focusedZoneId ? `Copy /way Loop · ${escape(scopeLabel)}` : 'Zoom into a zone to copy /way loop'}
        </button>
        <span class="gath-foot-hint">${focusedZoneId ? 'Click any pin for /way coords' : 'Click a zone badge to zoom in'}</span>
      </div>
    `;

    if (wasSearchFocused) {
      const nextSearch = panelEl.querySelector('[data-gath-search]');
      if (nextSearch) {
        nextSearch.focus({ preventScroll: true });
        if (selStart != null && selEnd != null) {
          try { nextSearch.setSelectionRange(selStart, selEnd); } catch { /* ignore */ }
        }
      }
    }
  }

  function showNodeCard(hit, clientX, clientY) {
    if (!nodeCardEl || !hit || hit.kind !== 'node') return;
    activeNodeHit = hit;
    const meta = hit.meta;
    const cat = GATHERING_CAT_BY_ID.get(meta.cat);
    const info = shardForState(state.edition, state.expansion);
    const shard = getCachedShard(info.id);
    const catalog = getCachedCatalog();

    // Count how many spawns of this exact node exist in this zone
    let sameCount = 0;
    const zNodes = shard?.zones?.[hit.zoneId]?.nodes;
    if (zNodes) {
      for (let i = 0; i < zNodes.length; i += 3) {
        if (zNodes[i] === hit.nodeId) sameCount++;
      }
    }

    const isIsolated = state.gathering.nodeId != null && Number(state.gathering.nodeId) === Number(hit.nodeId);
    const coordStr = `${(hit.ux * 100).toFixed(1)}, ${(hit.uy * 100).toFixed(1)}`;
    const wayCmd = formatSingleWaypoint({
      x: hit.ux,
      y: hit.uy,
      mapId: hit.mapId,
      meta,
    });

    nodeCardEl.style.setProperty('--cat-color', cat?.color || '#58df7c');
    nodeCardEl.style.setProperty('--cat-bg', cat?.bg || '#10351f');
    nodeCardEl.innerHTML = `
      <div class="gath-card-head">
        <span class="gath-card-ico">${CATEGORY_SVG[meta.cat] || ''}</span>
        <div class="gath-card-titles">
          <h4>${escape(meta.name)}${meta.rare ? ' <span class="gath-rare-star">★</span>' : ''}</h4>
          <p>${escape(cat?.label || meta.cat)} · ${escape(hit.zoneName)}</p>
        </div>
        <button type="button" class="gath-card-close" data-gath-card-close aria-label="Close node details">×</button>
      </div>
      <div class="gath-card-meta">
        <span>Coords <strong>${coordStr}</strong></span>
        ${meta.skill != null ? `<span>Skill <strong>${meta.skill}+</strong></span>` : ''}
        <span><strong>${sameCount}</strong> in zone</span>
      </div>
      <code class="gath-card-way">${escape(wayCmd)}</code>
      <div class="gath-card-actions">
        <button type="button" class="gath-card-btn is-primary" data-gath-card-copy>Copy /way</button>
        <button type="button" class="gath-card-btn" data-gath-card-isolate>${isIsolated ? 'Show all' : 'Only this'}</button>
        <button type="button" class="gath-card-btn" data-gath-card-loop>Copy loop</button>
      </div>
    `;

    nodeCardEl.hidden = false;
    // Clamp inside viewport so it never clips off-screen
    const cardRect = nodeCardEl.getBoundingClientRect();
    const pad = 14;
    let left = clientX + 14;
    let top = clientY - cardRect.height / 2;
    if (left + cardRect.width > window.innerWidth - pad) {
      left = clientX - cardRect.width - 14;
    }
    left = Math.max(pad, Math.min(window.innerWidth - cardRect.width - pad, left));
    top = Math.max(pad + 48, Math.min(window.innerHeight - cardRect.height - pad - 56, top));
    nodeCardEl.style.left = `${Math.round(left)}px`;
    nodeCardEl.style.top = `${Math.round(top)}px`;

    // Store copy payload for click actions
    nodeCardEl.dataset.way = wayCmd;
    nodeCardEl.dataset.zoneId = hit.zoneId;
    nodeCardEl.dataset.nodeId = String(hit.nodeId);
    nodeCardEl.dataset.zoneName = hit.zoneName;
    if (catalog) onStateChange();
  }

  function closeNodeCard() {
    if (!nodeCardEl) return;
    const wasOpen = !nodeCardEl.hidden || activeNodeHit != null;
    activeNodeHit = null;
    nodeCardEl.hidden = true;
    if (wasOpen) onStateChange();
  }

  function getSelectedNodeKey() {
    return activeNodeHit?.key || null;
  }

  // Event wiring on toggle button (auto-load shard on open!)
  toggleBtn?.addEventListener('click', () => {
    if (!state.gathering.enabled) {
      state.gathering.enabled = true;
      saveGatheringPrefs(state.gathering);
      renderToggle();
    }
    ensureLoaded(true).then(() => {
      renderPanel();
      onStateChange();
    });
  });

  // Panel click & input delegation
  panelEl?.addEventListener('click', async event => {
    const closeBtn = event.target.closest('[data-gath-close]');
    if (closeBtn) {
      try { panelEl.hidePopover?.(); } catch { panelEl.hidden = true; }
      return;
    }

    const powerBtn = event.target.closest('[data-gath-power]');
    if (powerBtn) {
      const next = !isGatheringActive(state.gathering);
      state.gathering.enabled = next;
      if (next && !Object.values(state.gathering.categories).some(Boolean)) {
        state.gathering.categories.herb = true;
        state.gathering.categories.mine = true;
        state.gathering.categories.fish = true;
      }
      if (next) await ensureLoaded(true);
      commit();
      return;
    }

    const catBtn = event.target.closest('[data-gath-cat]');
    if (catBtn) {
      const cid = catBtn.dataset.gathCat;
      if (!state.gathering.enabled) {
        state.gathering.enabled = true;
        for (const k of Object.keys(state.gathering.categories)) state.gathering.categories[k] = false;
        state.gathering.categories[cid] = true;
      } else if (state.gathering.nodeId != null) {
        state.gathering.nodeId = null;
        state.gathering.categories[cid] = true;
      } else {
        state.gathering.categories[cid] = !state.gathering.categories[cid];
        if (!Object.values(state.gathering.categories).some(Boolean)) {
          state.gathering.enabled = false;
        }
      }
      await ensureLoaded(false);
      commit();
      return;
    }

    if (event.target.closest('[data-gath-rare]')) {
      state.gathering.enabled = true;
      state.gathering.rareOnly = !state.gathering.rareOnly;
      state.gathering.nodeId = null;
      await ensureLoaded(false);
      commit();
      return;
    }

    if (event.target.closest('[data-gath-route]')) {
      state.gathering.enabled = true;
      state.gathering.showRoute = !state.gathering.showRoute;
      await ensureLoaded(false);
      commit();
      return;
    }

    if (event.target.closest('[data-gath-skill-reset]')) {
      state.gathering.maxSkill = null;
      commit();
      return;
    }

    if (event.target.closest('[data-gath-clear-node]')) {
      state.gathering.nodeId = null;
      commit();
      return;
    }

    const nodeBtn = event.target.closest('[data-gath-node]');
    if (nodeBtn) {
      const nid = Number(nodeBtn.dataset.gathNode);
      state.gathering.enabled = true;
      state.gathering.hoveredNodeId = null;
      state.gathering.nodeId = state.gathering.nodeId === nid ? null : nid;
      await ensureLoaded(false);
      commit();
      return;
    }

    const copyBtn = event.target.closest('[data-gath-copy-route]');
    if (copyBtn && !copyBtn.disabled) {
      const info = shardForState(state.edition, state.expansion);
      const shard = getCachedShard(info.id);
      const catalog = getCachedCatalog();
      const { focusedZoneId, scopeLabel } = getScopedZoneIds(state, shard);
      if (!focusedZoneId || !shard || !catalog) return;
      const nodes = getZoneMatchingNodes(shard, catalog, focusedZoneId, state.gathering);
      const text = formatTomTomRoute(nodes, scopeLabel);
      const ok = await copyToClipboard(text);
      if (ok) {
        const stopCount = Math.min(24, nodes.length);
        const orig = copyBtn.textContent;
        copyBtn.textContent = `✓ Copied ${stopCount} /way stops!`;
        copyBtn.classList.add('is-copied');
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyBtn.textContent = orig;
          copyBtn.classList.remove('is-copied');
        }, 2000);
      }
      return;
    }
  });

  // Hovering a resource in the list pulses & highlights its pins live on the map!
  panelEl?.addEventListener('pointerover', event => {
    const nodeBtn = event.target.closest('[data-gath-node]');
    const nextHover = nodeBtn ? Number(nodeBtn.dataset.gathNode) : null;
    if (nextHover !== state.gathering.hoveredNodeId) {
      state.gathering.hoveredNodeId = nextHover;
      if (isGatheringActive(state.gathering)) onStateChange();
    }
  });
  panelEl?.addEventListener('pointerleave', () => {
    if (state.gathering.hoveredNodeId != null) {
      state.gathering.hoveredNodeId = null;
      if (isGatheringActive(state.gathering)) onStateChange();
    }
  });

  panelEl?.addEventListener('input', event => {
    const search = event.target.closest('[data-gath-search]');
    if (search) {
      state.gathering.query = search.value;
      if (search.value.trim() && !state.gathering.enabled) {
        state.gathering.enabled = true;
      }
      state.gathering.nodeId = null;
      renderPanel();
      renderToggle();
      onStateChange();
      return;
    }
    const skill = event.target.closest('[data-gath-skill]');
    if (skill) {
      const val = Number(skill.value);
      const max = Number(skill.max);
      state.gathering.maxSkill = val >= max ? null : val;
      state.gathering.enabled = true;
      saveGatheringPrefs(state.gathering);
      renderPanel();
      renderToggle();
      onStateChange();
    }
  });

  // Node inspector card events
  nodeCardEl?.addEventListener('click', async event => {
    if (event.target.closest('[data-gath-card-close]')) {
      closeNodeCard();
      return;
    }
    const copyOne = event.target.closest('[data-gath-card-copy]');
    if (copyOne) {
      const ok = await copyToClipboard(nodeCardEl.dataset.way || '');
      if (ok) {
        copyOne.textContent = '✓ Copied!';
        setTimeout(() => { copyOne.textContent = 'Copy /way'; }, 1600);
      }
      return;
    }
    const isolateBtn = event.target.closest('[data-gath-card-isolate]');
    if (isolateBtn) {
      const nid = Number(nodeCardEl.dataset.nodeId);
      state.gathering.nodeId = state.gathering.nodeId === nid ? null : nid;
      isolateBtn.textContent = state.gathering.nodeId === nid ? 'Show all' : 'Only this';
      commit({ keepNodeCard: true });
      return;
    }
    const loopBtn = event.target.closest('[data-gath-card-loop]');
    if (loopBtn) {
      const nid = Number(nodeCardEl.dataset.nodeId);
      const zoneId = nodeCardEl.dataset.zoneId;
      const zoneName = nodeCardEl.dataset.zoneName;
      const info = shardForState(state.edition, state.expansion);
      const shard = getCachedShard(info.id);
      const catalog = getCachedCatalog();
      if (!shard || !catalog) return;
      const nodes = getZoneMatchingNodes(shard, catalog, zoneId, {
        ...state.gathering,
        nodeId: nid,
      });
      const text = formatTomTomRoute(nodes, `${zoneName} · ${catalog.nodes[nid]?.name || ''}`);
      const ok = await copyToClipboard(text);
      if (ok) {
        state.gathering.nodeId = nid;
        state.gathering.showRoute = true;
        commit({ keepNodeCard: true });
        loopBtn.textContent = '✓ Copied loop!';
        setTimeout(() => { loopBtn.textContent = 'Copy loop'; }, 1800);
      }
    }
  });

  // Close node card on Escape or outside click
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeNodeHit) {
      closeNodeCard();
    }
  });

  function onMapSelectNode(hit, clientX, clientY) {
    if (!hit) {
      closeNodeCard();
      return;
    }
    if (hit.kind === 'cluster') {
      closeNodeCard();
      onNavigateZone?.(hit.zoneId);
      return;
    }
    showNodeCard(hit, clientX, clientY);
  }

  function sync() {
    renderToggle();
    if (isGatheringActive(state.gathering)) {
      ensureLoaded(false);
    }
    // Refresh panel contents if it is currently open
    const isOpen = panelEl && (panelEl.matches?.(':popover-open') || panelEl.classList?.contains(':popover-open'));
    if (isOpen) {
      ensureLoaded(false);
      renderPanel();
    }
    // Hide node card if edition/zone switched away from the inspected node
    if (activeNodeHit && state.zone && activeNodeHit.zoneId !== state.zone) {
      closeNodeCard();
    }
  }

  /**
   * Builds an inline "Gathering Resources" summary block for the Place Lore drawer.
   */
  function buildLoreResourcesHtml(placeId) {
    if (!placeId) return '';
    const info = shardForState(state.edition, state.expansion);
    const shard = getCachedShard(info.id);
    const catalog = getCachedCatalog();
    if (!shard || !catalog) {
      // Trigger background prefetch so opening lore populates effortlessly
      ensureLoaded(false);
      return '';
    }
    if (!shard.zones?.[placeId]?.nodes?.length) return '';
    const summary = summarizeResources(shard, catalog, [placeId], null);
    if (!summary.allTotal) return '';
    const topItems = summary.items.slice(0, 12);
    return `
      <details class="lore-gathering-box" open>
        <summary class="lore-gathering-summary">
          <span>Gathering Resources</span>
          <small>${summary.allTotal.toLocaleString()} nodes · ${escape(info.label)}</small>
        </summary>
        <div class="lore-gathering-chips">
          ${topItems.map(it => {
            const c = GATHERING_CAT_BY_ID.get(it.cat);
            return `<button type="button" class="lore-gath-chip" data-lore-gather-node="${it.nodeId}" style="--cat-color:${c?.color || '#58df7c'}">
              <span class="gath-cat-ico">${CATEGORY_SVG[it.cat] || ''}</span>
              <span>${escape(it.name)}</span>
              <small>${it.count}</small>
            </button>`;
          }).join('')}
        </div>
        <button type="button" class="lore-gath-show-all" data-lore-gather-all>Show all resources on map</button>
      </details>
    `;
  }

  return {
    sync,
    ensureLoaded,
    renderPanel,
    renderToggle,
    onMapSelectNode,
    closeNodeCard,
    getSelectedNodeKey,
    buildLoreResourcesHtml,
  };
}
