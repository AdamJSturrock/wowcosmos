const pools = ['class', 'spec', 'hero'];
const modelCache = new WeakMap();

function getModel(spec) {
  let model = modelCache.get(spec);
  if (!model) {
    const nodes = new Map(spec.nodes.map(node => [node.id, node]));
    const heroSelector = spec.nodes.find(node => node.type === 'hero-choice');
    model = { nodes, heroSelector };
    modelCache.set(spec, model);
  }
  return model;
}

function normalizeLevel(spec, level) {
  const cap = spec.maxLevel ?? 90;
  return Number.isInteger(level) ? Math.min(cap, Math.max(1, level)) : cap;
}

export function createRetailBuild(spec, level = 90) {
  return { level: normalizeLevel(spec, level), ranks: {} };
}

function pointBudget(spec, level) {
  return Object.fromEntries(pools.map(pool => [pool, (spec.pointLevels[pool] ?? []).filter(required => level >= required).length]));
}

function selectedHero(model, ranks) {
  const selector = model.heroSelector;
  if (!selector || !ranks[selector.id]?.[0]) return null;
  return selector.entries[ranks[selector.id][1]]?.subtreeId ?? null;
}

function boughtRank(ranks, node) {
  return ranks[node.id]?.[0] ?? 0;
}

function grantedRank(node, level, heroSubtreeId) {
  if (!node.freeRank || level < (node.level ?? 10)) return 0;
  return node.subtreeId && node.subtreeId !== heroSubtreeId ? 0 : node.freeRank;
}

function rankAtLevel(node, level) {
  if (node.rankLevels?.length) {
    return node.rankLevels.reduce((rank, requirement) => level >= requirement.level ? requirement.maxRank : rank, 0);
  }
  return level >= (node.level ?? (node.pool === 'hero' ? 71 : 10)) ? node.maxRank : 0;
}

function isChoice(node) {
  return node.type === 'choice' || node.type === 'hero-choice';
}

function spend(model, ranks) {
  const spent = { class: 0, spec: 0, hero: 0 };
  for (const [id, [rank]] of Object.entries(ranks)) {
    const node = model.nodes.get(Number(id));
    if (node && node.type !== 'hero-choice') spent[node.pool] += rank;
  }
  return spent;
}

function context(spec, build) {
  const model = getModel(spec);
  return {
    model,
    level: build.level,
    ranks: build.ranks,
    budget: pointBudget(spec, build.level),
    spent: spend(model, build.ranks),
    heroSubtreeId: selectedHero(model, build.ranks),
  };
}

function rankReason(current, node) {
  const { model, ranks, level, budget, spent, heroSubtreeId } = current;
  const grant = grantedRank(node, level, heroSubtreeId);
  if (grant) return 'This talent is granted automatically.';
  const nextRank = boughtRank(ranks, node) + 1;
  if (nextRank > node.maxRank) return 'All ranks selected.';
  if (nextRank > rankAtLevel(node, level)) {
    const required = node.rankLevels?.find(step => step.maxRank >= nextRank)?.level ?? node.level ?? (node.pool === 'hero' ? 71 : 10);
    return `Requires level ${required}.`;
  }
  if (node.subtreeId && node.subtreeId !== heroSubtreeId) {
    return 'Choose this Hero talent tree to unlock its talents.';
  }

  if (node.requiredPoints) {
    let pointsAbove = 0;
    for (const [id, [rank]] of Object.entries(ranks)) {
      const other = model.nodes.get(Number(id));
      if (other?.pool === node.pool && other.type !== 'hero-choice' && (other.requiredPoints ?? 0) < node.requiredPoints) {
        pointsAbove += rank;
      }
    }
    if (pointsAbove < node.requiredPoints) {
      return `Spend ${node.requiredPoints} points above this gate.`;
    }
  }

  if (node.requires?.length && !node.requires.some(id => {
    const parent = model.nodes.get(id);
    return parent && boughtRank(ranks, parent) + grantedRank(parent, level, heroSubtreeId) >= parent.maxRank;
  })) {
    return 'Complete one of the talents connected above this talent.';
  }
  if (node.type !== 'hero-choice' && spent[node.pool] >= budget[node.pool]) {
    return 'No points available in this tree.';
  }
  return '';
}

export function inspectRetailBuild(spec, build) {
  const current = context(spec, build);
  const { model, ranks, level, budget, spent, heroSubtreeId } = current;
  const nodes = new Map();
  for (const node of model.nodes.values()) {
    const granted = grantedRank(node, level, heroSubtreeId) > 0;
    const purchased = boughtRank(ranks, node);
    const { maxRank } = node;
    const reason = rankReason(current, node);
    const related = model.nodes.get(node.requiresNode);
    const warning = related && !boughtRank(ranks, related) && !grantedRank(related, level, heroSubtreeId)
      ? `Depends on ${related.name} to function.`
      : '';
    nodes.set(node.id, {
      rank: granted ? node.freeRank : purchased,
      maxRank,
      availableRank: rankAtLevel(node, level),
      entry: ranks[node.id]?.[1] ?? 0,
      granted,
      canAdd: !reason,
      canRemove: purchased > 0,
      canChoose: isChoice(node) && (purchased > 0 || !reason),
      reason,
      warning,
    });
  }
  const remaining = Object.fromEntries(pools.map(pool => [pool, budget[pool] - spent[pool]]));
  return { budget, spent, remaining, heroSubtreeId, nodes };
}

// Replay untrusted or changed allocations one rank at a time. A valid result
// has a path through every connection and point gate, independent of input order.
function replay(spec, target) {
  const next = createRetailBuild(spec, target.level);
  const pending = new Map();
  const model = getModel(spec);
  for (const [id, value] of Object.entries(target.ranks)) {
    const node = model.nodes.get(Number(id));
    if (!node || !Array.isArray(value)) continue;
    const [rank, entry] = value;
    if (!Number.isInteger(rank) || rank < 1 || !Number.isInteger(entry) || !node.entries[entry] || (!isChoice(node) && entry !== 0)) continue;
    pending.set(node.id, { node, rank: Math.min(rank, node.maxRank), entry });
  }

  let advanced;
  do {
    advanced = false;
    for (const [id, { node, rank, entry }] of pending) {
      const current = context(spec, next);
      if (rankReason(current, node)) continue;
      const amount = boughtRank(next.ranks, node) + 1;
      next.ranks[id] = [amount, entry];
      if (amount === rank) pending.delete(id);
      advanced = true;
    }
  } while (advanced && pending.size);
  return next;
}

function changedRanks(before, after) {
  return Object.keys(before.ranks).map(Number).filter(id => (after.ranks[id]?.[0] ?? 0) < before.ranks[id][0]);
}

function failure(build, reason) {
  return { ok: false, build, reason };
}

export function changeRetailTalent(spec, build, id, change = {}) {
  const current = context(spec, build);
  const node = current.model.nodes.get(Number(id));
  if (!node) return failure(build, 'This talent is unavailable for the selected specialization.');
  const oldRank = boughtRank(build.ranks, node);
  const rank = change.rank ?? oldRank + 1;
  const entry = change.entry ?? build.ranks[node.id]?.[1] ?? 0;

  if (!Number.isInteger(rank) || rank < 0 || rank > node.maxRank || Math.abs(rank - oldRank) > 1 ||
      !Number.isInteger(entry) || !node.entries[entry] || (!isChoice(node) && entry !== 0)) {
    return failure(build, 'Choose an available rank and option.');
  }
  if (rank > oldRank) {
    const reason = rankReason(current, node);
    if (reason) return failure(build, reason);
  }

  const ranks = { ...build.ranks };
  if (rank) ranks[node.id] = [rank, entry];
  else delete ranks[node.id];
  if (node.type === 'hero-choice') {
    const nextHero = selectedHero(current.model, ranks);
    if (current.heroSubtreeId !== nextHero) {
      for (const other of current.model.nodes.values()) {
        if (other.subtreeId && other.subtreeId !== nextHero) delete ranks[other.id];
      }
    }
  } else if (rank < oldRank) {
    const trial = replay(spec, { level: build.level, ranks });
    if (changedRanks({ ranks }, trial).length) {
      return failure(build, 'Refund the talents that depend on this rank first.');
    }
  }

  const next = { level: build.level, ranks };
  return { ok: true, build: next, removed: changedRanks(build, next) };
}

export function setRetailLevel(spec, build, level) {
  const nextLevel = normalizeLevel(spec, level);
  const next = nextLevel >= build.level ? { ...build, level: nextLevel } : replay(spec, { ...build, level: nextLevel });
  return { ok: true, build: next, removed: changedRanks(build, next) };
}

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const formatVersion = 2;
const headerSize = 152;
const zeroHash = '0'.repeat(32);

function makeWriter() {
  let encoded = '';
  let character = 0;
  let used = 0;
  return {
    write(width, value) {
      for (let bit = 0; bit < width; bit += 1) {
        character |= ((value >> bit) & 1) << used;
        used += 1;
        if (used === 6) {
          encoded += alphabet[character];
          character = 0;
          used = 0;
        }
      }
    },
    finish() {
      return used ? encoded + alphabet[character] : encoded;
    },
  };
}

function makeReader(code) {
  const text = typeof code === 'string' ? code.trim() : '';
  if (text.length < Math.ceil(headerSize / 6) || text.length > 1500 || !/^[A-Za-z0-9+/]+$/.test(text)) {
    throw new Error('Enter a valid WoW talent loadout code.');
  }
  const length = text.length * 6;
  let offset = 0;
  return {
    read(width) {
      if (offset + width > length) throw new Error('This loadout code is incomplete.');
      let value = 0;
      for (let bit = 0; bit < width; bit += 1) {
        const character = alphabet.indexOf(text[Math.floor(offset / 6)]);
        value |= ((character >> (offset % 6)) & 1) << bit;
        offset += 1;
      }
      return value;
    },
    verifyPadding() {
      const remaining = length - offset;
      if (remaining > 5 || (remaining && this.read(remaining))) {
        throw new Error('This loadout code contains unexpected extra data.');
      }
    },
  };
}

function readHeader(reader) {
  const version = reader.read(8);
  const specId = reader.read(16);
  let treeHash = '';
  for (let byte = 0; byte < 16; byte += 1) {
    treeHash += reader.read(8).toString(16).padStart(2, '0');
  }
  if (version !== formatVersion) throw new Error('This WoW loadout uses a different code format.');
  return { version, specId, treeHash };
}

export function readRetailLoadoutHeader(code) {
  return readHeader(makeReader(code));
}

export function encodeRetailLoadout(spec, build, { treeHash = zeroHash } = {}) {
  if (!/^[0-9a-f]{32}$/i.test(treeHash)) throw new Error('This talent tree hash is invalid.');
  const { model, level, ranks, heroSubtreeId } = context(spec, build);
  const writer = makeWriter();
  writer.write(8, formatVersion);
  writer.write(16, spec.specId);
  for (let offset = 0; offset < treeHash.length; offset += 2) writer.write(8, Number.parseInt(treeHash.slice(offset, offset + 2), 16));

  for (const id of spec.fullNodeOrder) {
    const node = model.nodes.get(id);
    const rank = node ? boughtRank(ranks, node) : 0;
    const granted = node ? grantedRank(node, level, heroSubtreeId) : 0;
    writer.write(1, rank || granted ? 1 : 0);
    if (!rank && !granted) continue;
    writer.write(1, rank ? 1 : 0);
    if (!rank) continue;
    const partial = rank < node.maxRank;
    writer.write(1, partial ? 1 : 0);
    if (partial) writer.write(6, rank);
    const choice = isChoice(node);
    writer.write(1, choice ? 1 : 0);
    if (choice) writer.write(2, ranks[id][1]);
  }
  return writer.finish();
}

export function decodeRetailLoadout(spec, code, level = 90) {
  const reader = makeReader(code);
  const header = readHeader(reader);
  if (header.specId !== spec.specId) throw new Error('This loadout is for a different specialization.');
  if (header.treeHash !== zeroHash && spec.treeHash && header.treeHash !== spec.treeHash.toLowerCase()) {
    throw new Error('This loadout uses a different version of the talent tree.');
  }

  const build = createRetailBuild(spec, level);
  const model = getModel(spec);
  const granted = [];
  for (const id of spec.fullNodeOrder) {
    if (!reader.read(1)) continue;
    const node = model.nodes.get(id);
    if (!node) throw new Error('This loadout uses a talent unavailable in the selected patch.');
    if (!reader.read(1)) {
      granted.push(node);
      continue;
    }

    const rank = reader.read(1) ? reader.read(6) : node.maxRank;
    const choice = reader.read(1) === 1;
    const entry = choice ? reader.read(2) : 0;
    if (rank < 1 || rank > node.maxRank || choice !== isChoice(node) || !node.entries[entry]) {
      throw new Error('This loadout contains an unavailable rank or talent option.');
    }
    if (node.freeRank) {
      if (rank !== node.freeRank) throw new Error('This loadout contains an unavailable rank or talent option.');
      granted.push(node);
    } else {
      build.ranks[id] = [rank, entry];
    }
  }
  reader.verifyPadding();

  const checked = replay(spec, build);
  // Some shared build strings mark an inactive Hero keystone as granted.
  // Derived grants are recalculated for the purchased subtree on every edit.
  const badGrant = granted.some(node => !node.freeRank || build.level < (node.level ?? 10));
  if (changedRanks(build, checked).length || badGrant) {
    throw new Error('This loadout is unavailable at the selected level or is missing a required talent.');
  }
  return checked;
}
