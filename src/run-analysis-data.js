const header = ['run_id', 'key_level', 'role', 'spec', 'timed'];
const roles = new Map([
  ['tank', 'Tank'],
  ['healer', 'Healer'],
  ['damage', 'Damage'],
  ['dps', 'Damage'],
]);

export const runCsvLimit = 2_000_000;

function csvFields(line, number) {
  const fields = [];
  let field = '';
  let state = 'unquoted';
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (state === 'quoted') {
      if (char !== '"') field += char;
      else if (line[index + 1] === '"') {
        field += '"';
        index++;
      } else state = 'closed';
      continue;
    }
    if (char === ',') {
      fields.push(field.trim());
      field = '';
      state = 'unquoted';
    } else if (char === '"' && state === 'unquoted' && field.trim() === '') {
      field = '';
      state = 'quoted';
    } else if (char === '"' || (state === 'closed' && !/\s/.test(char))) {
      throw new Error(`Line ${number}: check the quotation marks around the fields.`);
    } else {
      field += char;
    }
  }
  if (state === 'quoted') throw new Error(`Line ${number}: close the quoted field on the same line.`);
  fields.push(field.trim());
  return fields;
}

export function parseRunCsv(csv) {
  if (csv.length > runCsvLimit) throw new Error('Use a CSV smaller than 2 million characters.');
  const lines = csv.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
  const first = lines.findIndex(line => line.trim());
  if (first === -1) throw new Error('Paste a CSV with at least one player slot.');
  const columns = csvFields(lines[first], first + 1).map(value => value.toLowerCase());
  if (columns.length !== header.length || !header.every((name, index) => name === columns[index])) {
    throw new Error('Use the header run_id,key_level,role,spec,timed in that order.');
  }

  const rows = [];
  const runs = new Map();
  for (let index = first + 1; index < lines.length; index++) {
    const line = lines[index];
    if (line.trim() === '') continue;
    const number = index + 1;
    const fields = csvFields(line, number);
    if (fields.length !== 5 || fields.some(field => field === '')) {
      throw new Error(`Line ${number}: enter all five fields.`);
    }
    const [runId, key, rawRole, rawSpec, rawTimed] = fields;
    const keyLevel = Number(key);
    const role = roles.get(rawRole.toLowerCase());
    const spec = rawSpec.replace(/\s+/g, ' ');
    const timed = rawTimed.toLowerCase();
    if (!/^\+?[1-9]\d*$/.test(key) || !Number.isSafeInteger(keyLevel)) {
      throw new Error(`Line ${number}: use a positive whole number for key_level.`);
    }
    if (!role) throw new Error(`Line ${number}: use Tank, Healer or Damage for role.`);
    if (!['true', 'false', '1', '0'].includes(timed)) {
      throw new Error(`Line ${number}: use true, false, 1 or 0 for timed.`);
    }
    if (/\p{Cc}/u.test(runId + spec)) {
      throw new Error(`Line ${number}: remove control characters from the run ID and spec name.`);
    }
    const row = { runId, keyLevel, role, spec, timed: timed === 'true' || timed === '1' };
    const previous = runs.get(runId);
    if (previous && (previous.keyLevel !== row.keyLevel || previous.timed !== row.timed)) {
      throw new Error(`Line ${number}: rows for the same run must agree on key_level and timed.`);
    }
    if (!previous) runs.set(runId, row);
    rows.push(row);
  }

  if (!rows.length) throw new Error('Add at least one player slot below the header.');
  return rows;
}

export function summarizeRunUsage(rows, { role = '', minKey = 1 } = {}) {
  let slotCount = 0;
  const runIds = new Set();
  const groups = new Map();
  for (const row of rows) {
    if (!row.timed || row.keyLevel < minKey || (role && row.role !== role)) continue;
    slotCount++;
    runIds.add(row.runId);
    const key = `${row.role}:${row.spec.toLowerCase()}`;
    if (!groups.has(key)) groups.set(key, { spec: row.spec, role: row.role, slots: 0, runs: new Set() });
    const sample = groups.get(key);
    sample.slots++;
    sample.runs.add(row.runId);
  }
  const specs = [...groups.values()].map(({ spec, role: specRole, slots, runs }) => ({
    spec,
    role: specRole,
    slots,
    share: slots / slotCount,
    runs: runs.size,
  }));
  specs.sort((a, b) => b.slots - a.slots || a.spec.localeCompare(b.spec) || a.role.localeCompare(b.role));
  return { slotCount, runCount: runIds.size, specs };
}
