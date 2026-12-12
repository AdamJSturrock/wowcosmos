function integer(value) {
  if (typeof value === 'string' && /^\d{1,4}$/.test(value)) value = Number(value);
  return Number.isSafeInteger(value) ? value : null;
}

function copyRanks(ranks) {
  return Object.assign(Object.create(null), ranks);
}

export function createPointTalentEngine(edition, classData) {
  const { maxLevel, primaryMinimum = 0, legacyTalentRanks = 0 } = edition;
  const minLevel = classData.minLevel ?? edition.minLevel ?? 1;
  const pointsByLevel = classData.pointsByLevel ?? edition.pointsByLevel;
  const treeCount = classData.trees.length;

  const talents = classData.trees.flatMap(({ talents: nodes }, tree) => nodes.map(node => ({
    ...node, id: String(node.id), requires: node.requires == null ? null : String(node.requires), tree,
  })));
  const talentById = new Map(talents.map(talent => [talent.id, talent]));
  if (talentById.size !== talents.length) throw new Error(`Duplicate talent identifier for ${classData.id}`);
  for (const talent of talents) {
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(talent.id)) throw new Error(`Invalid talent identifier ${talent.id}`);
    if (talent.requires && talentById.get(talent.requires)?.tree !== talent.tree) {
      throw new Error(`Missing same-tree prerequisite ${talent.requires} for ${talent.id}`);
    }
  }

  const rowOrder = talents.slice().sort((a, b) => a.row - b.row || a.tree - b.tree || a.col - b.col);
  const maxCodeLength = talents.reduce((length, talent) => length + talent.id.length + String(talent.maxRank).length + 2, 0);

  function levelValue(value) {
    const level = integer(value);
    return level != null && level >= minLevel && level <= maxLevel ? level : null;
  }

  function primaryValue(value) {
    const index = integer(value);
    return index != null && index >= 0 && index < treeCount ? index : null;
  }

  function legacyValue(value) {
    const rank = integer(value);
    return rank != null && rank >= 0 && rank <= legacyTalentRanks ? rank : null;
  }

  function empty(level, primary, legacy) {
    return { level, primary, ...(legacyTalentRanks ? { legacy } : {}), ranks: Object.create(null) };
  }

  function summary(state) {
    const treePoints = Array(treeCount).fill(0);
    for (const [id, rank] of Object.entries(state.ranks)) treePoints[talentById.get(id).tree] += rank;
    const spent = treePoints.reduce((total, points) => total + points, 0);
    const budget = legacyTalentRanks
      ? Math.min(maxLevel - 9, Math.max(0, state.level - 9 + state.legacy))
      : pointsByLevel?.[state.level] ?? Math.max(0, state.level - 9);
    return { budget, spent, remaining: budget - spent, treePoints };
  }

  function gate(state, talent, treePoints) {
    if (primaryMinimum && talent.tree !== state.primary && treePoints[state.primary] < primaryMinimum) {
      return `Spend ${primaryMinimum} points in ${classData.trees[state.primary].name} first.`;
    }
    const earlierPoints = classData.trees[talent.tree].talents.reduce((points, other) =>
      points + (other.row < talent.row ? state.ranks[other.id] ?? 0 : 0), 0);
    const requiredPoints = talent.requiredPoints ?? talent.row * 5;
    if (earlierPoints < requiredPoints) {
      return `Spend ${requiredPoints} points in earlier rows of ${classData.trees[talent.tree].name}.`;
    }
    if (talent.requires) {
      const prerequisite = talentById.get(talent.requires);
      const requiredRank = talent.requiredRank ?? prerequisite.maxRank;
      if ((state.ranks[prerequisite.id] ?? 0) < requiredRank) {
        return `Learn rank ${requiredRank} of ${prerequisite.name} first.`;
      }
    }
    return null;
  }

  function withRank(state, talent, rank) {
    const ranks = copyRanks(state.ranks);
    if (rank) ranks[talent.id] = rank;
    else delete ranks[talent.id];
    return { ...state, ranks };
  }

  function reason(state, id, delta = 1) {
    const talent = talentById.get(String(id));
    if (!talent || (delta !== 1 && delta !== -1)) return 'Invalid talent change.';
    const rank = state.ranks[talent.id] ?? 0;
    if (delta === 1) {
      if (rank >= talent.maxRank) return 'Maximum rank reached.';
      const { remaining, treePoints } = summary(state);
      if (remaining < 1) return 'No points available at this level.';
      return gate(state, talent, treePoints);
    }

    if (!rank) return 'No points to remove.';
    const candidate = withRank(state, talent, rank - 1);
    const { treePoints } = summary(candidate);
    const dependent = rowOrder.find(node => candidate.ranks[node.id] && gate(candidate, node, treePoints));
    return dependent ? `Remove points from ${dependent.name} first.` : null;
  }

  function adjust(state, id, delta = 1) {
    if (reason(state, id, delta)) return state;
    const talent = talentById.get(String(id));
    return withRank(state, talent, (state.ranks[talent.id] ?? 0) + delta);
  }

  function fitBuild(state, wanted) {
    const order = primaryMinimum
      ? [...rowOrder.filter(talent => talent.tree === state.primary), ...rowOrder.filter(talent => talent.tree !== state.primary)]
      : rowOrder;
    // A dependency can appear later in the same row. Retry skipped nodes whenever a rank was added.
    let changed = true;
    while (changed && summary(state).remaining > 0) {
      changed = false;
      for (const talent of order) {
        while ((state.ranks[talent.id] ?? 0) < (wanted[talent.id] ?? 0)) {
          const next = adjust(state, talent.id);
          if (next === state) break;
          state = next;
          changed = true;
        }
      }
    }
    return state;
  }

  function restore({ level, primary, legacy, build } = {}) {
    const state = empty(levelValue(level) ?? maxLevel, primaryMinimum ? primaryValue(primary) ?? 0 : null, legacyValue(legacy) ?? 0);
    if (typeof build !== 'string' || !build || build.length > maxCodeLength) return state;
    const wanted = Object.create(null);
    for (const token of build.split(',')) {
      const [, id, rawRank] = /^([a-z0-9][a-z0-9_-]*):(\d{1,4})$/i.exec(token) ?? [];
      const talent = talentById.get(id);
      const rank = integer(rawRank);
      if (talent && rank > 0 && rank <= talent.maxRank && wanted[id] == null) wanted[id] = rank;
    }
    return fitBuild(state, wanted);
  }

  function fitBudget(state) {
    return summary(state).remaining >= 0 ? state : fitBuild(empty(state.level, state.primary, state.legacy), state.ranks);
  }

  function setLevel(state, value) {
    const level = levelValue(value);
    if (level == null || level === state.level) return state;
    return fitBudget({ ...state, level });
  }

  function setLegacy(state, value) {
    const legacy = legacyValue(value);
    if (!legacyTalentRanks || legacy == null || legacy === state.legacy) return state;
    return fitBudget({ ...state, legacy });
  }

  function setPrimary(state, value) {
    const primary = primaryValue(value);
    if (!primaryMinimum || primary == null || primary === state.primary) return state;
    return fitBuild(empty(state.level, primary, state.legacy), state.ranks);
  }

  function reset(state) {
    return empty(state.level, state.primary, state.legacy);
  }

  function serialize(state) {
    return {
      level: String(state.level),
      primary: state.primary == null ? '' : String(state.primary),
      ...(legacyTalentRanks ? { legacy: String(state.legacy) } : {}),
      build: talents.filter(talent => state.ranks[talent.id]).map(talent => `${talent.id}:${state.ranks[talent.id]}`).join(','),
    };
  }

  return { adjust, reason, reset, restore, serialize, setLegacy, setLevel, setPrimary, summary };
}
