// Several encounter IDs can share one catalog row. Keep all IDs addressable,
// and use the same row identity in the initial page and in the live filters.
export function bossRowKey(entry, id) {
  const name = String(entry.name || '').trim().toLowerCase();
  if (!name) return String(id);
  const cm = value => Math.round((Number(value) || 0) * 100);
  return [name, entry.instanceId || '', cm(entry.height), cm(entry.radius)].join('|');
}

export function showcaseRowKey(entry) {
  if (entry.itemId) return `item|${entry.itemId}`;
  return [entry.category || 'hero', String(entry.name || '').trim().toLowerCase()].join('|');
}

export function visibleShardCount(shard) {
  return Number(shard?.catalogCount ?? shard?.count) || 0;
}
