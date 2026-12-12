import { createHash } from 'node:crypto';

export const SLOT_MS = 3 * 60 * 60 * 1000;
export const LEAD_MS = 60 * 60 * 1000;
export const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

function rank(id) {
  return createHash('sha256').update(id).digest('hex');
}

function editorialGroup(item) {
  if (item.format === 'lore-event') return 'event';
  if (item.format === 'lore-tour' || item.format === 'lore-short') return 'lore';
  return 'quiz';
}

function subject(item) {
  return item.source?.tourId ?? item.source?.eventId ?? item.rounds[0]?.id ?? item.id;
}

function matchesShortSlot(time) {
  return Math.floor(time / SLOT_MS) % 2 === 0;
}

export function planReleaseSlots(items, { now = Date.now(), start = now + LEAD_MS, end = start + YEAR_MS, limit = Infinity } = {}) {
  const bySlot = new Map(items.filter(item => item.status === 'uploaded' && item.scheduledPublishAt)
    .map(item => [Math.round(Date.parse(item.scheduledPublishAt) / SLOT_MS) * SLOT_MS, item]));
  const bins = new Map();
  for (const item of items.filter(item => item.status === 'pending' || item.status === 'rendered')
    .sort((a, b) => rank(a.id).localeCompare(rank(b.id)))) {
    const key = `${item.meta.isShort}:${editorialGroup(item)}`;
    const bin = bins.get(key) ?? [];
    bin.push(item);
    bins.set(key, bin);
  }
  const picks = [];
  const first = Math.ceil(Math.max(start, now + LEAD_MS) / SLOT_MS) * SLOT_MS;
  let previous = bySlot.get(first - SLOT_MS);
  for (let time = first; time < end && picks.length < limit; time += SLOT_MS) {
    if (bySlot.has(time)) {
      previous = bySlot.get(time);
      continue;
    }
    const short = matchesShortSlot(time);
    const index = Math.floor((time - start) / (2 * SLOT_MS));
    const preferred = short
      ? (index % 3 === 0 ? 'lore' : 'quiz')
      : index % 39 === 0 ? 'event' : index % 14 === 1 ? 'lore' : 'quiz';
    const groups = [...new Set([preferred, 'quiz', 'lore', 'event'])];
    for (const group of groups) {
      const candidates = bins.get(`${short}:${group}`);
      const candidateIndex = candidates?.findIndex(item => subject(item) !== (previous && subject(previous))) ?? -1;
      if (candidateIndex < 0) continue;
      const [item] = candidates.splice(candidateIndex, 1);
      picks.push({ id: item.id, title: item.meta.title, status: item.status, isShort: short, publishAt: new Date(time).toISOString() });
      previous = item;
      break;
    }
  }
  return picks;
}
