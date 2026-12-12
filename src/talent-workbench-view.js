import { talentIconTiles } from './talent-icon-tiles.js';

function html(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function iconImage(key) {
  const tile = Object.hasOwn(talentIconTiles, key) ? talentIconTiles[key] : null;
  if (!tile) return '';
  const [sheet, index] = tile;
  return `--icon-art:url('/src/talent-icons-${sheet}.webp');--icon-x:${(index % 8) * 100 / 7}%;--icon-y:${Math.floor(index / 8) * 100 / 7}%`;
}

function setIcon(el, key, name) {
  const style = iconImage(key);
  el.style.cssText = style;
  el.textContent = style ? '' : (name ?? '').split(/\s+/).slice(0, 2).map(word => word[0] ?? '').join('');
}

function layout(nodes, rule) {
  const xs = nodes.map(node => Number(node.x));
  const rows = [...new Set(nodes.map(node => Number(node.y)))].sort((a, b) => a - b);
  const minX = Math.min(...xs);
  const spanX = Math.max(...xs) - minX;
  const gap = rule === 'retail' ? 60 : 66;
  const byRow = new Map();
  for (const node of nodes) {
    const row = Number(node.y);
    const start = byRow.get(row) ?? [];
    start.push(Number(node.x));
    byRow.set(row, start);
  }
  const denseRow = Math.max(1, ...[...byRow.values()].map(positions => positions.length));
  const width = rule === 'retail' ? Math.min(850, 125 + 64 * denseRow) : 248;
  return {
    width, height: 28 + rows.length * gap,
    positions: new Map(nodes.map(node => [String(node.id), {
      x: spanX ? 12 + (Number(node.x) - minX) * 76 / spanX : 50,
      y: 37 + rows.indexOf(Number(node.y)) * gap,
    }])),
  };
}

function connectorPainter(scene, positions, tree, buttons) {
  const canvas = scene.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const pairs = tree.nodes.flatMap(node => (node.dependencies ?? []).map(dependency => {
    const from = String(typeof dependency === 'object' ? dependency.id : dependency);
    return [from, String(node.id)];
  })).filter(([from, to]) => positions.has(from) && positions.has(to) && from !== to);
  if (!pairs.length) return () => {};
  function paint() {
    const { width, height } = scene.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const [from, to] of pairs) {
      const start = positions.get(from);
      const end = positions.get(to);
      const x0 = start.x * width / 100;
      const x1 = end.x * width / 100;
      const active = buttons.get(from).dataset.selected === 'true';
      const connected = active && buttons.get(to).dataset.selected === 'true';
      ctx.beginPath();
      ctx.moveTo(x0, start.y);
      const half = (start.y + end.y) / 2;
      ctx.bezierCurveTo(x0, half, x1, half, x1, end.y);
      ctx.strokeStyle = connected ? '#f6cc83' : active ? '#a48665' : '#756687';
      ctx.lineWidth = connected ? 2.3 : 1.3;
      ctx.stroke();
    }
  }
  new ResizeObserver(paint).observe(scene);
  return paint;
}

function treePanel(tree, rule, heroOptions) {
  const id = html(tree.id);
  if (tree.rows) {
    return `<section class="talent-tree talent-tier-tree" data-tree-panel="${id}" aria-labelledby="tree-heading-${id}">
      <header class="talent-tree-header"><h2 id="tree-heading-${id}">${html(tree.name)}</h2></header>
      ${tree.rows.map(({ level, theme }, row) => `<section class="talent-tier-row">
        <h3>Level ${html(level)}${theme ? ` <small>${html(theme)}</small>` : ''}</h3>
        <div class="talent-tier-choices">${tree.nodes.filter(node => node.y === row).map(node => nodeButton(node)).join('')}</div>
      </section>`).join('')}
    </section>`;
  }
  const { width, height, positions } = layout(tree.nodes, rule);
  return `<section class="talent-tree" data-tree-panel="${id}" aria-labelledby="tree-heading-${id}">
    <header class="talent-tree-header"><h2 id="tree-heading-${id}">${html(tree.name)}</h2><span data-tree-points hidden></span>
      <button type="button" data-primary-tree="${id}" hidden>Choose specialization</button></header>
    ${tree.id === 'hero' && heroOptions?.length ? `<div class="talent-hero-labels">
      ${heroOptions.map(hero => `<span data-hero-path="${html(hero.id)}">${html(hero.name)}</span>`).join('')}
    </div>` : ''}
    <div class="talent-scroller" data-tree-scroller>
      <div class="talent-scene" style="--scene-width:${width}px;--scene-height:${height}px">
        <canvas aria-hidden="true"></canvas>
        ${tree.nodes.map(node => nodeButton(node, positions.get(String(node.id)))).join('')}
      </div>
    </div>
  </section>`;
}

function nodeButton(node, position) {
  const style = position ? ` style="--tile-x:${position.x}%;--tile-y:${position.y}px"` : '';
  return `<button type="button" class="talent-node" aria-controls="talent-inspector" data-node="${html(node.id)}"${style}>
    <span class="talent-icon" aria-hidden="true"></span>
    <span class="talent-node-name">${html(node.name)}</span>
    <span class="talent-rank" aria-hidden="true"></span>
  </button>`;
}

export function createWorkbenchView(root, model, rule) {
  const mobile = matchMedia('(max-width: 880px)');
  const hasManyTrees = model.trees.length > 1;
  const defaultTree = rule === 'point' && !mobile.matches ? 'all' : model.trees[0].id;
  root.classList.add('talent-workbench');
  root.dataset.view = 'tree';
  root.dataset.activeTree = defaultTree;
  root.innerHTML = `<div class="talent-commandbar">
    <div class="talent-budget" aria-label="Talent points" data-budget></div>
    <div class="talent-command-actions">
      <label class="talent-level">Level <select data-level aria-label="Character level">
        ${Array.from({ length: model.maxLevel - model.minLevel + 1 }, (_, index) => {
          const level = index + model.minLevel;
          return `<option value="${level}">${level}</option>`;
        }).join('')}
      </select></label>
      ${model.legacyMaximum ? `<label class="talent-level">Talented rank <select data-legacy aria-label="Talented Legacy rank">
        ${Array.from({ length: model.legacyMaximum + 1 }, (_, rank) => `<option value="${rank}">${rank}</option>`).join('')}
      </select></label>` : ''}
      <button type="button" data-undo disabled>Undo</button>
      <button type="button" data-reset>Reset</button>
      <button type="button" class="talent-share" data-share>Copy build link</button>
    </div>
  </div>
  ${model.importBuild ? `<details class="talent-loadout">
    <summary>In-game loadout code</summary>
    <form data-code-form>
      <label>Loadout code <input name="code" data-code autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <button type="submit">Import</button><button type="button" data-export>Copy code</button>
    </form>
  </details>` : ''}
  <label class="talent-fallback" data-copy-fallback hidden>Copy this text <input type="text" readonly></label>
  <p class="talent-status" role="status" data-status></p>
  <div class="talent-toolbar">
    <div class="talent-tabs" aria-label="Talent tree" role="group">
      ${hasManyTrees ? `${rule === 'point' ? '<button type="button" data-show-tree="all">All trees</button>' : ''}
      ${model.trees.map(tree => `<button type="button" data-show-tree="${html(tree.id)}">${html(tree.name)}</button>`).join('')}` : ''}
    </div>
    <label class="talent-find"><span>Find a talent</span><input type="search" data-find placeholder="Find a talent" autocomplete="off"></label>
    ${rule !== 'tier' ? '<button type="button" data-toggle-view aria-pressed="false">List view</button>' : ''}
  </div>
  <ul class="talent-find-results" data-find-results aria-label="Talent search results" hidden></ul>
  <div class="talent-desk">
    <div class="talent-board">
      ${model.trees.map(tree => treePanel(tree, rule, model.heroOptions)).join('')}
    </div>
    <aside class="talent-inspector" id="talent-inspector" aria-label="Talent details">
      <div data-inspector-empty><h2 id="talent-inspector-name">Talent details</h2><p>Select a talent to see its rank and requirements.</p></div>
      <div data-inspector-main hidden>
        <div class="talent-inspector-heading"><span class="talent-icon" aria-hidden="true"></span><div><h2 data-detail-name tabindex="-1"></h2><p data-detail-rank></p></div><button type="button" data-close-inspector aria-label="Close talent details">×</button></div>
        <p class="talent-detail-copy" data-detail-copy hidden></p>
        <label class="talent-choice" data-choice-label hidden>Talent choice <select data-choice></select></label>
        <p class="talent-detail-reason" data-detail-reason hidden></p>
        <p data-detail-requires class="talent-detail-requires" hidden></p>
        <div class="talent-detail-controls">
          <button type="button" data-adjust="1">Add point</button><button type="button" data-adjust="-1">Remove point</button>
        </div>
      </div>
    </aside>
  </div>`;

  const get = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  const buttons = new Map(all('[data-node]').map(button => [button.dataset.node, button]));
  const panelMap = new Map(all('[data-tree-panel]').map(panel => [panel.dataset.treePanel, panel]));
  const nodes = new Map(model.trees.flatMap(tree => tree.nodes.map(node => [String(node.id), node])));
  const painters = [];
  for (const tree of model.trees) {
    const scene = panelMap.get(tree.id).querySelector('.talent-scene');
    if (scene) painters.push(connectorPainter(scene, layout(tree.nodes, rule).positions, tree, buttons));
  }

  function showTree(id) {
    root.dataset.activeTree = id;
    for (const [key, panel] of panelMap) panel.hidden = id !== 'all' && key !== id;
    for (const tab of all('[data-show-tree]')) tab.setAttribute('aria-pressed', String(tab.dataset.showTree === id));
    for (const paint of painters) paint();
  }

  function refresh(state, inspected, entry, undoCount) {
    const { spent, pools, treePoints } = model.summary(state);
    get('[data-level]').value = String(state.level);
    if (model.legacyMaximum) get('[data-legacy]').value = String(state.legacy ?? 0);
    get('[data-undo]').disabled = !undoCount;
    get('[data-reset]').disabled = spent === 0;
    if (model.activeHero) {
      const chosen = model.activeHero(state);
      for (const label of all('[data-hero-path]')) {
        if (label.dataset.heroPath === String(chosen)) label.setAttribute('aria-current', 'true');
        else label.removeAttribute('aria-current');
      }
    }
    get('[data-budget]').innerHTML = pools.map(pool => `<div class="talent-point-pool">
      <strong>${pool.remaining}<small> / ${pool.budget}</small></strong><span>${html(pool.name)} available</span>
    </div>`).join('');
    for (const [index, tree] of model.trees.entries()) {
      const panel = panelMap.get(tree.id);
      const treeCount = panel.querySelector('[data-tree-points]');
      if (treeCount && treePoints[index] !== undefined) {
        treeCount.textContent = `${treePoints[index]} ${treePoints[index] === 1 ? 'point' : 'points'}`;
        treeCount.hidden = false;
      }
      const primary = panel.querySelector('[data-primary-tree]');
      if (primary && model.primaryRequired) {
        primary.hidden = false;
        primary.textContent = state.primary === index ? 'Primary specialization' : 'Choose as primary';
        primary.disabled = state.primary === index || spent > 0;
      }
      for (const node of tree.nodes) {
        const button = buttons.get(String(node.id));
        const rank = model.rank(state, node);
        const selectedEntry = model.entry?.(state, node);
        const displayed = node.entries?.[selectedEntry] ?? node;
        const locked = Boolean(model.reason(state, node, 1, selectedEntry));
        button.dataset.selected = String(rank > 0);
        button.dataset.locked = String(locked);
        button.dataset.inspected = String(inspected === node);
        button.setAttribute('aria-pressed', String(inspected === node));
        button.dataset.apex = String(Boolean(node.apex));
        const description = rank ? `Rank ${rank} of ${node.maxRank}` : locked ? 'Locked' : 'Available';
        button.setAttribute('aria-label', `${displayed.name ?? node.name}, ${description}`);
        button.title = `${displayed.name ?? node.name} · ${description}`;
        button.querySelector('.talent-node-name').textContent = displayed.name ?? node.name;
        button.querySelector('.talent-rank').textContent = `${rank}/${node.maxRank}`;
        setIcon(button.querySelector('.talent-icon'), displayed.icon ?? node.icon, displayed.name ?? node.name);
      }
    }
    inspect(state, inspected, entry);
    for (const paint of painters) paint();
  }

  function inspect(state, node, entry) {
    get('[data-inspector-empty]').hidden = Boolean(node);
    get('[data-inspector-main]').hidden = !node;
    if (!node) return;
    const rank = model.rank(state, node);
    const display = node.entries?.[entry] ?? node;
    const choiceLabel = get('[data-choice-label]');
    choiceLabel.hidden = !(node.entries?.length > 1);
    if (!choiceLabel.hidden) {
      get('[data-choice]').innerHTML = node.entries.map((item, index) => `<option value="${index}">${html(item.name)}</option>`).join('');
      get('[data-choice]').value = String(entry ?? 0);
    }
    get('[data-detail-name]').textContent = display.name ?? node.name;
    get('[data-detail-rank]').textContent = `Rank ${rank} of ${node.maxRank}`;
    const detailCopy = get('[data-detail-copy]');
    const rankCopy = display.descriptionByRank ?? node.descriptionByRank;
    detailCopy.textContent = rankCopy?.[Math.max(0, rank - 1)] ?? display.description ?? node.description ?? node.use ?? '';
    detailCopy.hidden = !detailCopy.textContent;
    setIcon(get('.talent-inspector-heading .talent-icon'), display.icon ?? node.icon, display.name ?? node.name);
    const addReason = model.reason(state, node, 1, entry);
    const removeReason = model.reason(state, node, -1, entry);
    const reason = get('[data-detail-reason]');
    reason.textContent = addReason ?? model.warning?.(state, node) ?? '';
    reason.hidden = !reason.textContent;
    const requirements = (node.dependencies ?? []).map(item => {
      const key = typeof item === 'object' ? item.id : item;
      return nodes.get(String(key))?.name;
    }).filter(Boolean);
    const requires = get('[data-detail-requires]');
    requires.textContent = requirements.length ? `Connected to ${requirements.join(', ')}` : '';
    requires.hidden = !requirements.length;
    const add = get('[data-adjust="1"]');
    add.disabled = Boolean(addReason);
    const changingChoice = rank > 0 && model.entry && model.entry(state, node) !== entry;
    add.textContent = changingChoice ? 'Switch choice' : node.type === 'hero-choice' ? 'Choose Hero tree'
      : rule === 'tier' ? 'Select talent' : 'Add point';
    const remove = get('[data-adjust="-1"]');
    remove.disabled = Boolean(removeReason);
    remove.textContent = rule === 'tier' ? 'Clear talent' : 'Remove point';
    if (removeReason) remove.title = removeReason;
    else remove.removeAttribute('title');
  }

  function search(value) {
    const term = value.trim().toLocaleLowerCase();
    const matches = [];
    for (const tree of model.trees) {
      for (const node of tree.nodes) {
        const names = [node.name, ...node.entries?.map(item => item.name) ?? []];
        const match = names.find(name => name?.toLocaleLowerCase().includes(term));
        buttons.get(String(node.id)).dataset.searchMatch = String(!term || Boolean(match));
        if (term && match) matches.push({ id: node.id, name: match, treeId: tree.id, treeName: tree.name });
      }
    }
    const results = get('[data-find-results]');
    results.hidden = !term;
    results.innerHTML = !term ? '' : matches.length
      ? matches.slice(0, 8).map(match => `<li><button type="button" data-find-node="${html(match.id)}"
        data-find-tree="${html(match.treeId)}">${html(match.name)} <small>${html(match.treeName)}</small></button></li>`).join('')
      : '<li>No matching talents.</li>';
  }

  showTree(defaultTree);
  return { get, nodes, refresh, inspect, showTree, search };
}
