import { readFileSync } from 'node:fs';
import { shardForState } from '../src/gathering.js';
import { compareQuestAvailability, questAvailabilityFor } from '../src/quest-availability.js';
import { localizePath } from '../src/i18n.js';
import { socialEntries, socialDestinationForPath, socialPath } from '../src/social-catalog.js';

import {
  compareQuestNames, mergeQuestEditions, questEditionLabels, questPageSize, questRecordBucketCount, questRecordDataPath,
} from '../src/quest-record-links.js';

const editions = [...questEditionLabels].map(([id, title]) => ({ id, title }));
const catalogPath = id => `/quest-catalog/${id}.json`;
export const questCatalogPaths = editions.map(({ id }) => catalogPath(id));

const catalogs = new Map();
let shards;
let questRecords;
let recordFiles;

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
  const records = new Map();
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
      const route = routes.get(`${id}/${quest.z}`);
      const atlasRoute = routes.get(`${id}/${quest.s?.[1]}`) ?? route;
      const atlasLink = place => `${place.path}?quest=${questId}${place.hash}`;
      const related = ids => [ids].flat().filter(other => quests[other])
        .map(other => [other, quests[other].n]);
      const stop = tuple => {
        if (!tuple?.[0]) return undefined;
        const place = routes.get(`${id}/${tuple[1]}`);
        return [tuple[0], place?.title ?? route.title, tuple[2], tuple[3], place && atlasLink(place)];
      };
      const record = {
        name: quest.n,
        zone: route.title,
        atlas: atlasLink(atlasRoute),
        level: quest.l || undefined,
        requiredLevel: quest.r || undefined,
        faction: quest.f || undefined,
        description: quest.d || undefined,
        start: stop(quest.s),
        end: stop(quest.e),
        objectives: quest.o?.map(objective => [objective.n, objective.k]).filter(([name]) => name),
        previous: related(quest.prev),
        next: related(quest.next),
      };
      const key = Number(questId);
      const variants = records.get(key) ?? {};
      variants[id] = record;
      records.set(key, variants);
      const objectives = new Set();
      for (const { k, n, src } of quest.o || []) {
        if (typeof src === 'string' && src) objectives.add(src);
        if ((k === 'kill' || k === 'obj') && n) objectives.add(n);
      }
      return [
        Number(questId), quest.n, primaryZone,
        npcIndex(quest.s?.[0]), npcIndex(quest.e?.[0]), quest.r || 0,
        [...objectives].map(npcIndex), giverZone ?? primaryZone, quest.f === 'A' || quest.f === 'H' ? quest.f : '',
      ];
    });
    catalogs.set(id, { zones, names, rows });
  }
  questRecords = records;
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
  const [id, name, zoneIndex, start, end, level, , giverZone = zoneIndex, faction] = row;
  const [zoneId, zone] = catalog.zones[zoneIndex];
  const [, giverLocation, path, hash] = catalog.zones[giverZone];
  return {
    id, name, edition, zone, zoneId, giverLocation, npc: catalog.names[start], turnIn: catalog.names[end], level, faction,
    availability: questAvailabilityFor(edition, id),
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

export function questFirstPage(locale) {
  buildCatalogs();
  const { compare } = new Intl.Collator(locale, { sensitivity: 'base' });
  const entries = [...catalogs].flatMap(([edition, { rows, zones, names }]) =>
    rows.map(([id, name, zone, start, end, level, , giverZone = zone, faction]) => {
      const [, location, path, hash] = zones[giverZone];
      return { edition, quest: { id, name, zone: location, npc: names[start], turnIn: names[end], level, faction,
        availability: questAvailabilityFor(edition, id),
        atlas: `${localizePath(path, locale)}?quest=${id}${hash}` } };
    }));
  entries.sort((a, b) => compareQuestNames(a.quest, b.quest, compare)
    || compareQuestAvailability(a.quest.availability, b.quest.availability));
  return mergeQuestEditions(entries).slice(0, questPageSize);
}

export function questRecordIds() {
  buildCatalogs();
  return [...questRecords.keys()].sort((a, b) => a - b);
}

export function questRecordDataPaths() {
  return Array.from({ length: questRecordBucketCount }, (_, i) => questRecordDataPath(i));
}

export function questRecordFiles() {
  buildCatalogs();
  if (!recordFiles) {
    const buckets = new Map(questRecordDataPaths().map(path => [path, {}]));
    for (const [id, variants] of questRecords) buckets.get(questRecordDataPath(id))[id] = variants;
    recordFiles = new Map([...buckets].map(([path, bucket]) => [path, JSON.stringify(bucket)]));
  }
  return recordFiles;
}
