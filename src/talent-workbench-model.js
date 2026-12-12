const integer = (value, fallback, min, max) => {
  const parsed = /^\d+$/.test(value ?? '') ? Number(value) : fallback;
  return Math.max(min, Math.min(max, parsed));
};

export async function createTalentModel(rule, { edition, character }) {
  if (rule === 'point') return createPointModel(edition, character);
  if (rule === 'retail') return createRetailModel(edition, character);
  if (rule === 'tier') return createTierModel(edition, character);
  throw new Error('Unknown talent rules');
}

async function createPointModel(edition, character) {
  const { createPointTalentEngine } = await import('./point-talent-rules.js');
  const engine = createPointTalentEngine(edition, character);
  const trees = character.trees.map((tree, index) => ({
    id: String(index),
    name: tree.name,
    nodes: tree.talents.map(talent => ({
      ...talent, id: String(talent.id), x: talent.col, y: talent.row,
      dependencies: talent.requires === undefined ? [] : [String(talent.requires)],
    })),
  }));
  return {
    trees,
    minLevel: character.minLevel ?? edition.minLevel,
    maxLevel: edition.maxLevel,
    primaryRequired: edition.primaryMinimum > 0,
    legacyMaximum: edition.legacyTalentRanks,
    legacy: engine.setLegacy,
    restore: params => engine.restore(Object.fromEntries(params)),
    params: state => engine.serialize(state),
    selectTree: (state, id) => engine.setPrimary(state, Number(id)),
    level: engine.setLevel,
    reset: engine.reset,
    rank: (state, node) => state.ranks[node.id] ?? 0,
    reason: (state, node, delta) => engine.reason(state, node.id, delta),
    adjust: (state, node, delta) => engine.adjust(state, node.id, delta),
    summary(state) {
      const { budget, spent, remaining, treePoints } = engine.summary(state);
      return { spent, remaining, pools: [{ name: 'Talent points', remaining, budget }], treePoints };
    },
  };
}

function createTierModel(edition, character) {
  const rows = character.tiers;
  const minLevel = character.startLevel ?? edition.minLevel;
  const maxLevel = edition.maxLevel;
  const trees = [{
    id: 'tiers',
    name: 'Talent tiers',
    nodes: rows.flatMap(({ level, talents }, y) => talents.map((talent, x) => ({
      ...talent, id: `${level}.${talent.id}`, x, y, level, maxRank: 1, dependencies: [],
    }))),
    rows,
  }];
  const nodes = new Map(trees[0].nodes.map(node => [node.id, node]));
  return {
    trees, minLevel, maxLevel,
    restore(params) {
      const level = integer(params.get('level'), maxLevel, minLevel, maxLevel);
      const ranks = {};
      const chosenRows = new Set();
      for (const key of (params.get('build') ?? '').slice(0, 600).split(',')) {
        const node = nodes.get(key);
        if (node && node.level <= level && !chosenRows.has(node.level)) {
          ranks[key] = 1;
          chosenRows.add(node.level);
        }
      }
      return { level, ranks };
    },
    params(state) {
      return { level: state.level === maxLevel ? '' : String(state.level), build: Object.keys(state.ranks).join(',') };
    },
    level(state, value) {
      return {
        level: value,
        ranks: Object.fromEntries(Object.entries(state.ranks).filter(([id]) => nodes.get(id).level <= value)),
      };
    },
    reset(state) { return { level: state.level, ranks: {} }; },
    rank: (state, node) => state.ranks[node.id] ?? 0,
    reason(state, node, delta) {
      if (node.level > state.level) return `Unlocks at level ${node.level}.`;
      if (delta > 0 && state.ranks[node.id]) return 'Already selected.';
      if (delta < 0 && !state.ranks[node.id]) return 'Select this talent first.';
      return null;
    },
    adjust(state, node, delta) {
      if (this.reason(state, node, delta)) return state;
      const ranks = Object.fromEntries(Object.entries(state.ranks).filter(([id]) => nodes.get(id).level !== node.level));
      if (delta > 0) ranks[node.id] = 1;
      return { level: state.level, ranks };
    },
    summary(state) {
      const budget = rows.filter(row => row.level <= state.level).length;
      const spent = Object.keys(state.ranks).length;
      const remaining = budget - spent;
      return { spent, remaining, pools: [{ name: 'Talent choices', remaining, budget }], treePoints: [] };
    },
  };
}

function heroPositions(nodes, character) {
  const heroes = character.heroTrees ?? [];
  if (heroes.length !== 2) return nodes;
  const pos = new Map();
  for (const [index, hero] of heroes.entries()) {
    const group = nodes.filter(node => node.subtreeId === hero.id);
    if (!group.length) continue;
    const lowX = Math.min(...group.map(node => node.x));
    const highX = Math.max(...group.map(node => node.x));
    const lowY = Math.min(...group.map(node => node.y));
    for (const node of group) {
      const x = highX === lowX ? 24 : Math.round(48 * (node.x - lowX) / (highX - lowX));
      pos.set(node.id, { x: index * 72 + x, y: node.y - lowY + 300 });
    }
  }
  return nodes.map(node => ({
    ...node,
    ...(node.type === 'hero-choice' ? { x: 60, y: 0 } : pos.get(node.id)),
  }));
}

async function createRetailModel(edition, character) {
  const engine = await import('./retail-talent-rules.js');
  character.maxLevel ??= edition.maxLevel;
  const poolNames = { class: 'Class', spec: 'Specialization', hero: 'Hero' };
  const trees = Object.entries(poolNames).map(([id, name]) => {
    let nodes = character.nodes.filter(node => node.pool === id).map(node => ({
      ...node,
      name: node.name ?? node.entries[0]?.name,
      icon: node.icon ?? node.entries[0]?.icon,
      dependencies: node.requires ?? [],
    }));
    if (id === 'hero') nodes = heroPositions(nodes, character);
    return { id, name: id === 'spec' ? character.name : name, nodes };
  }).filter(tree => tree.nodes.length);
  const minLevel = edition.minLevel ?? 1;
  const maxLevel = edition.maxLevel;
  const cache = new WeakMap();
  function inspect(state) {
    if (!cache.has(state)) cache.set(state, engine.inspectRetailBuild(character, state));
    return cache.get(state);
  }
  function changeFor(state, node, delta, entry) {
    const info = inspect(state).nodes.get(node.id);
    const current = state.ranks[node.id]?.[0] ?? 0;
    const switching = delta > 0 && current && info.canChoose && info.entry !== entry;
    return { rank: switching ? current : current + delta, entry: entry ?? info.entry };
  }
  const supportsGameCode = edition.id === 'midnight';
  return {
    trees, minLevel, maxLevel,
    heroOptions: character.heroTrees,
    activeHero: state => inspect(state).heroSubtreeId,
    restore(params) {
      const level = integer(params.get('level'), maxLevel, minLevel, maxLevel);
      const encoded = params.get('build');
      if (encoded) {
        try { return engine.decodeRetailLoadout(character, encoded, level); } catch {}
      }
      return engine.createRetailBuild(character, level);
    },
    params(state) {
      const build = Object.keys(state.ranks).length ? engine.encodeRetailLoadout(character, state) : '';
      return { level: state.level === maxLevel ? '' : String(state.level), build };
    },
    level: (state, level) => engine.setRetailLevel(character, state, level).build,
    reset: state => engine.createRetailBuild(character, state.level),
    rank: (state, node) => inspect(state).nodes.get(node.id).rank,
    entry: (state, node) => inspect(state).nodes.get(node.id).entry,
    warning: (state, node) => inspect(state).nodes.get(node.id).warning,
    reason(state, node, delta, entry) {
      const info = inspect(state).nodes.get(node.id);
      if (delta < 0) {
        if (!info.canRemove) return info.granted ? 'This talent is granted automatically.' : 'No points to remove.';
        const result = engine.changeRetailTalent(character, state, node.id, changeFor(state, node, delta, entry));
        return result.ok ? null : result.reason;
      }
      if (info.canChoose && info.rank && entry !== undefined && info.entry !== entry) return null;
      return info.reason || null;
    },
    adjust(state, node, delta, entry) {
      return engine.changeRetailTalent(character, state, node.id, changeFor(state, node, delta, entry)).build;
    },
    summary(state) {
      const { budget, spent, remaining } = inspect(state);
      const pools = trees.map(({ id }) => ({
        name: poolNames[id], remaining: remaining[id], budget: budget[id],
      }));
      return {
        spent: Object.values(spent).reduce((total, value) => total + value, 0)
          + (inspect(state).heroSubtreeId ? 1 : 0),
        remaining: pools.reduce((total, pool) => total + pool.remaining, 0),
        pools,
        treePoints: [],
      };
    },
    ...(supportsGameCode ? {
      importBuild: (text, level) => engine.decodeRetailLoadout(character, text, level),
      exportBuild: state => engine.encodeRetailLoadout(character, state),
    } : {}),
  };
}
