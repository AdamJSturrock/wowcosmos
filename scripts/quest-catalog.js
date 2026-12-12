import { readFileSync } from 'node:fs';
import { shardForState } from '../src/gathering.js';
import { localizePath } from '../src/i18n.js';
import { socialEntries, socialDestinationForPath, socialPath } from '../src/social-catalog.js';

const editions = [
  { id: 'retail', title: 'Retail' },
  { id: 'classic', title: 'Classic Era' },
  { id: 'tbc-wrath', title: 'Burning Crusade & Wrath' },
  { id: 'forever', title: 'WoW: Forever' },
];
const catalogPath = id => `/quest-catalog/${id}.json`;
export const questCatalogPaths = editions.map(({ id }) => catalogPath(id));

const catalogs = new Map();
let shards;

function atlasZones() {
  const candidates = new Map();
  for (const entry of socialEntries()) {
    if (!['zone', 'city', 'region'].includes(entry.placeKind)) continue;
    const shard = shardForState(entry.edition, entry.expansion).id;
    const key = `${shard}/${entry.placeId}`;
    const path = socialPath(entry);
    const canonical = socialDestinationForPath(path);
    const isCanonical = canonical?.hash === entry.hash;
    const previous = candidates.get(key);
    if (!previous || isCanonical || previous.hash && entry.expansion === 'midnight') {
      candidates.set(key, {
        title: entry.title,
        path,
        hash: isCanonical ? '' : entry.hash,
      });
    }
  }
  return candidates;
}

function buildCatalogs() {
  if (catalogs.size === editions.length) return;
  const routes = atlasZones();
  for (const { id } of editions) {
    const url = new URL(`../src/gathering/quests-${id}.json`, import.meta.url);
    const { quests } = JSON.parse(readFileSync(url, 'utf8'));
    const zones = [];
    const zoneIndices = new Map();
    const zoneIndex = zoneId => {
      if (!zoneIndices.has(zoneId)) {
        const route = routes.get(`${id}/${zoneId}`);
        if (!route) return undefined;
        zoneIndices.set(zoneId, zones.length);
        zones.push([zoneId, route.title, route.path, route.hash]);
      }
      return zoneIndices.get(zoneId);
    };
    const names = [];
    const nameIndices = new Map();
    const npcIndex = (name = '') => {
      if (!nameIndices.has(name)) {
        nameIndices.set(name, names.length);
        names.push(name);
      }
      return nameIndices.get(name);
    };
    const rows = Object.entries(quests).map(([questId, quest]) => {
      const primaryZone = zoneIndex(quest.z);
      if (primaryZone === undefined) throw new Error(`No ${id} atlas route for quest ${questId} in ${quest.z}`);
      const giverZone = quest.s?.[1] && quest.s[1] !== quest.z ? zoneIndex(quest.s[1]) : undefined;
      const objectives = new Set();
      for (const { k, n, src } of quest.o || []) {
        if (typeof src === 'string' && src) objectives.add(src);
        if ((k === 'kill' || k === 'obj') && n) objectives.add(n);
      }
      return [
        Number(questId), quest.n, primaryZone,
        npcIndex(quest.s?.[0]), npcIndex(quest.e?.[0]), quest.r || 0,
        ...(objectives.size || giverZone !== undefined ? [[...objectives].map(npcIndex)] : []),
        ...(giverZone !== undefined ? [giverZone] : []),
      ];
    });
    catalogs.set(id, { zones, names, rows });
  }
}

export function questCatalogConfig() {
  buildCatalogs();
  return editions.map(edition => ({ ...edition, count: catalogs.get(edition.id).rows.length }));
}

export function questCatalogEntry(edition, questId, locale = 'en') {
  buildCatalogs();
  const catalog = catalogs.get(edition);
  const row = catalog?.rows.find(([id]) => id === Number(questId));
  if (!row) return null;
  const [id, name, zoneIndex, start, , level, , giverZone = zoneIndex] = row;
  const [zoneId, zone] = catalog.zones[zoneIndex];
  const [, giverLocation, path, hash] = catalog.zones[giverZone];
  return {
    id, name, edition, zone, zoneId, giverLocation, npc: catalog.names[start], level,
    href: `${localizePath(path, locale)}?quest=${id}${hash}`,
  };
}

export function questCatalogShards() {
  if (!shards) {
    buildCatalogs();
    shards = new Map([...catalogs].map(([id, catalog]) => [catalogPath(id), JSON.stringify(catalog)]));
  }
  return shards;
}
