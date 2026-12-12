import { iterateIFFChunks } from './casc-terrain-parser.mjs';

const mapId = 229;
const wdtFileId = 780175;
const width = 1002;
const height = 668;

const floorNames = new Map([
  [250, "Tazz'Alor"],
  [251, 'Skitterweb Tunnels'],
  [252, 'Hordemar City'],
  [253, 'Hall of Blackhand'],
  [254, "Halycon's Lair"],
  [255, 'Chamber of Battle'],
]);

function numericRows(csv, fields) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const columns = header.split(',');
  const indexes = fields.map(field => columns.indexOf(field));
  if (indexes.includes(-1)) throw new Error(`Missing a Blizzard DB2 field in ${header}`);
  return lines.map(line => {
    const cells = line.split(',');
    return indexes.map(index => Number(cells[index]));
  });
}

function chunks(bytes) {
  return new Map([...iterateIFFChunks(bytes)].map(chunk => [
    chunk.tag, bytes.subarray(chunk.dataOffset, chunk.nextOffset),
  ]));
}

async function readRoot(readCasc) {
  const placement = chunks(await readCasc(wdtFileId)).get('MODF');
  if (placement?.length !== 64 || placement.subarray(8, 32).some(byte => byte !== 0)) {
    throw new Error('Expected the unrotated Blackrock Spire global WMO at the world origin');
  }
  const root = chunks(await readCasc(placement.readUInt32LE(0)));
  const header = root.get('MOHD');
  const boundsTable = root.get('MOGI');
  const fileIds = root.get('GFID');
  const count = header?.length >= 36 ? header.readUInt32LE(4) : 0;
  if (!count || boundsTable?.length !== count * 32 || !fileIds || fileIds.length < count * 4) {
    throw new Error('Incomplete Blackrock Spire WMO group table');
  }

  return {
    wmoId: header.readUInt32LE(32),
    groups: Array.from({ length: count }, (_, index) => ({
      fileId: fileIds.readUInt32LE(index * 4),
      bounds: Array.from({ length: 6 }, (_, axis) => boundsTable.readFloatLE(index * 32 + 4 + axis * 4)),
    })),
  };
}

function tilePlacement(fileId, blockX, blockY, bytes, bounds, frame) {
  if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'BLP2') throw new Error(`Invalid minimap tile ${fileId}`);
  const [south, east, north, west] = frame;
  const [localX, localY, elevation] = bounds;
  const sourceWidth = bytes.readUInt32LE(12);
  const sourceHeight = bytes.readUInt32LE(16);
  if (!sourceWidth || !sourceHeight || north <= south || west <= east) throw new Error(`Invalid chart frame for minimap tile ${fileId}`);
  const xScale = width / (west - east);
  const yScale = height / (north - south);
  // A north-up map composed from the unrotated global WMO uses source X down
  // and source Y in reverse across. WMO minimaps are sampled at two pixels per yard.
  const x = (west + localY + blockY * 128) * xScale;
  const y = (north + localX + blockX * 128) * yScale;
  return [fileId, x, y, sourceHeight / 2 * xScale, sourceWidth / 2 * yScale, 0, 1, 1, 1, 0, 0, 1, 0, elevation];
}

/**
 * Derive native minimap placement from locally supplied Blizzard data.
 * The floor assignment CSV must be from MoP Classic where the legacy six floors
 * exist. A Forever source may be substituted after verifying that room indices
 * and bounds match. `readClassic` and `readTiles` return Node buffers by FileDataID.
 */
export async function lowerSpireMinimapFloors({
  uiMapAssignmentCsv, wmoMinimapTextureCsv, readClassic, readTiles = readClassic,
}) {
  const classic = await readRoot(readClassic);
  const native = readTiles === readClassic ? classic : await readRoot(readTiles);
  if (classic.groups.length !== native.groups.length || classic.groups.some(({ bounds }, index) =>
    bounds.some((edge, axis) => Math.abs(edge - native.groups[index].bounds[axis]) > .05))) {
    throw new Error('Blackrock Spire floor groups differ between the supplied clients');
  }

  const assignments = numericRows(uiMapAssignmentCsv, [
    'MapID', 'UiMapID', 'WMOGroupID', 'Region_0', 'Region_1', 'Region_3', 'Region_4',
  ]).filter(([sourceMap, uiMap, group]) => sourceMap === mapId && floorNames.has(uiMap) && group > 0);
  if (new Set(assignments.map(([, uiMap]) => uiMap)).size !== floorNames.size) {
    throw new Error('The Blizzard UiMapAssignment table does not contain the six Lower Blackrock Spire floors');
  }

  const pendingGroups = new Set(assignments.map(([, , group]) => group));
  const groupNumbersById = new Map();
  for (const [index, { fileId }] of classic.groups.entries()) {
    const group = chunks(await readClassic(fileId)).get('MOGP');
    if (!group || group.length < 60) throw new Error(`Invalid WMO group ${fileId}`);
    const id = group.readUInt32LE(56);
    if (!pendingGroups.delete(id)) continue;
    groupNumbersById.set(id, index);
    if (!pendingGroups.size) break;
  }
  if (pendingGroups.size) throw new Error(`Missing Blackrock Spire WMO groups ${[...pendingGroups].join(', ')}`);

  const tileRows = numericRows(wmoMinimapTextureCsv, ['WMOID', 'GroupNum', 'FileDataID', 'BlockX', 'BlockY'])
    .filter(([wmo]) => wmo === native.wmoId);
  const tilesByGroup = new Map();
  for (const row of tileRows) {
    const [, groupNumber] = row;
    if (!tilesByGroup.has(groupNumber)) tilesByGroup.set(groupNumber, []);
    tilesByGroup.get(groupNumber).push(row);
  }

  const tiles = new Map();
  const floors = [];
  for (const [uiMapId, name] of floorNames) {
    const placements = [];
    const groupsUsed = new Set();
    for (const [, assignedFloor, groupId, ...frame] of assignments) {
      if (assignedFloor !== uiMapId || groupsUsed.has(groupId)) continue;
      groupsUsed.add(groupId);
      const groupNumber = groupNumbersById.get(groupId);
      const { bounds } = native.groups[groupNumber];
      for (const [, , fileId, blockX, blockY] of tilesByGroup.get(groupNumber) ?? []) {
        if (!tiles.has(fileId)) tiles.set(fileId, await readTiles(fileId));
        placements.push(tilePlacement(fileId, blockX, blockY, tiles.get(fileId), bounds, frame));
      }
    }
    if (!placements.length) throw new Error(`No native minimap tiles for Lower Blackrock Spire floor ${uiMapId}`);
    floors.push({ uiMapId, name, width, height, placements });
  }
  return floors;
}
