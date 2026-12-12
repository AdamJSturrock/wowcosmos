const maximumBytes = 1024 * 1024;
const maximumRows = 5000;
const previewRows = 100;
const day = 86_400_000;
const integerFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 });
const decimalPattern = /^(?:\d+(?:\.\d*)?|\.\d+)$/u;

export function encodeCsv(columns, rows) {
  const format = value => {
    if (value == null) return '""';
    const text = String(value);
    // Spreadsheets may ignore whitespace or controls before a formula.
    const risky = /^[\t\r\n]|^[\s\u0000-\u001f\u007f]*[=+\-@＝＋－＠]/u.test(text);
    const safeText = typeof value === 'string' && risky ? "'" + text : text;
    return '"' + safeText.replaceAll('"', '""') + '"';
  };
  return '\ufeff' + [columns, ...rows].map(row => row.map(format).join(',')).join('\r\n') + '\r\n';
}

export function downloadCsv(filename, columns, rows) {
  const target = URL.createObjectURL(new Blob([encodeCsv(columns, rows)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = target;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(target), 1000);
}

function parseCsv(input) {
  if (input.length > maximumBytes) throw new Error('Choose a CSV file smaller than 1 MiB.');
  const text = input.replace(/^\ufeff/u, '');
  const rows = [];
  let row = [];
  let value = '';
  let line = 1;
  let startingLine = 1;
  let state = 'start';

  function nextCell() {
    if (row.length >= 12) throw new Error(`Too many columns on line ${startingLine}.`);
    if (value.length > 240) throw new Error(`Keep values on line ${startingLine} under 240 characters.`);
    row.push(value.trim());
    value = '';
    state = 'start';
  }

  function nextRow() {
    nextCell();
    if (row.some(Boolean)) {
      rows.push({ line: startingLine, cells: row });
      if (rows.length > maximumRows + 1) throw new Error('Use a file with 5,000 data rows or fewer.');
    }
    row = [];
    startingLine = line + 1;
  }

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const newLine = character === '\r' || character === '\n';
    if (newLine && character === '\r' && text[index + 1] === '\n') index += 1;
    if (state === 'quoted') {
      if (character === '"' && text[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        state = 'closed';
      } else {
        value += newLine ? '\n' : character;
      }
    } else if (newLine) {
      nextRow();
    } else if (character === ',') {
      nextCell();
    } else if (character === '"' && state === 'start') {
      state = 'quoted';
    } else if (character === '"' || (state === 'closed' && !/\s/u.test(character))) {
      throw new Error(`Check the quotation marks on line ${line}.`);
    } else if (state !== 'closed') {
      state = 'plain';
      value += character;
    }
    if (newLine) line += 1;
  }
  if (state === 'quoted') throw new Error(`Close the quoted value on line ${startingLine}.`);
  nextRow();
  return rows;
}

function getText(row, key) {
  if (!row[key]) throw new Error(`Enter a value for ${key} on line ${row.line}.`);
  return row[key];
}

function getNumber(row, key, minimum, maximum, integer = false) {
  const raw = getText(row, key);
  const value = Number(raw);
  if (!decimalPattern.test(raw) || !Number.isFinite(value) || value < minimum || value > maximum
    || (integer && !Number.isInteger(value))) {
    throw new Error(`Enter ${integer ? 'a whole number' : 'a number'} from ${minimum} to ${maximum} for ${key} on line ${row.line}.`);
  }
  return value;
}

function getDate(row, key) {
  const text = getText(row, key);
  const time = Date.parse(`${text}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(text) || !Number.isFinite(time)
    || new Date(time).toISOString().slice(0, 10) !== text) {
    throw new Error(`Use a valid YYYY-MM-DD date for ${key} on line ${row.line}.`);
  }
  return { text, time };
}

function quantile(sorted, share) {
  const position = (sorted.length - 1) * share;
  const first = Math.floor(position);
  const fraction = position - first;
  return sorted[first] + fraction * ((sorted[first + 1] ?? sorted[first]) - sorted[first]);
}

function unitGold(value) {
  if (!Number.isFinite(value) || value > 1e15) {
    throw new Error('A total exceeds the supported gold range. Check your quantities and prices.');
  }
  return Number(value.toFixed(4));
}

function summarizeMarket(rows) {
  const goods = new Map();
  const snapshots = new Map();
  for (const row of rows) {
    const { text: date } = getDate(row, 'date');
    const market = getText(row, 'market');
    const item = getText(row, 'item');
    const units = getNumber(row, 'basket_units', .0001, 1e6);
    const price = getNumber(row, 'unit_gold', 0, 1e12);
    if (goods.has(item) && goods.get(item) !== units) {
      throw new Error(`Use the same basket_units for each item throughout the file (line ${row.line}).`);
    }
    goods.set(item, units);
    const key = JSON.stringify([date, market]);
    if (!snapshots.has(key)) snapshots.set(key, { date, market, prices: new Map() });
    const prices = snapshots.get(key).prices;
    if (!prices.has(item)) prices.set(item, []);
    prices.get(item).push(price);
  }

  let skipped = 0;
  const result = [];
  for (const { date, market, prices } of snapshots.values()) {
    if (prices.size !== goods.size) {
      skipped += 1;
      continue;
    }
    let total = 0;
    for (const [item, values] of prices) {
      values.sort((a, b) => a - b);
      total += goods.get(item) * quantile(values, .5);
    }
    result.push([date, market, unitGold(total), goods.size]);
  }
  result.sort((first, second) => first[0].localeCompare(second[0]) || first[1].localeCompare(second[1]));
  const absent = skipped ? ` ${skipped} incomplete market and date groups omitted.` : '';
  return { rows: result, note: `Totals use median listed unit prices and fixed basket quantities.${absent}` };
}

function summarizeCrafting(rows) {
  const recipes = new Map();
  const materialPrices = new Map();
  for (const row of rows) {
    const recipe = getText(row, 'recipe');
    const ingredient = getText(row, 'ingredient');
    const quantity = getNumber(row, 'quantity', .0001, 1e6);
    const price = row.unit_gold === '' ? null : getNumber(row, 'unit_gold', 0, 1e12);
    if (!recipes.has(recipe)) recipes.set(recipe, []);
    recipes.get(recipe).push({ ingredient, quantity, price, line: row.line });
    if (price != null) {
      if (materialPrices.has(ingredient) && materialPrices.get(ingredient) !== price) {
        throw new Error(`Use one unit_gold for each purchased ingredient throughout the file (line ${row.line}).`);
      }
      materialPrices.set(ingredient, price);
    }
  }
  if (recipes.size > 250 || materialPrices.size > 250) {
    throw new Error('Use 250 distinct recipes and 250 priced ingredients or fewer.');
  }

  const ancestry = new Set();
  const ingredientsByRecipe = new Map();
  function expand(recipe) {
    if (ingredientsByRecipe.has(recipe)) return ingredientsByRecipe.get(recipe);
    if (ancestry.has(recipe)) throw new Error('A recipe depends on itself. Check ingredient references for a loop.');
    if (ancestry.size >= 64) throw new Error('Recipes can be nested up to 64 levels deep.');

    ancestry.add(recipe);
    const materials = new Map();
    for (const { ingredient, quantity, price, line } of recipes.get(recipe)) {
      if (price != null) {
        materials.set(ingredient, (materials.get(ingredient) ?? 0) + quantity);
      } else {
        if (!recipes.has(ingredient)) throw new Error(`Enter unit_gold or add a recipe for the ingredient on line ${line}.`);
        for (const [material, subQuantity] of expand(ingredient)) {
          const total = (materials.get(material) ?? 0) + quantity * subQuantity;
          if (!Number.isFinite(total) || total > 1e15) {
            throw new Error('An ingredient quantity exceeds the supported range. Check your recipe quantities.');
          }
          materials.set(material, total);
        }
      }
    }
    ancestry.delete(recipe);
    ingredientsByRecipe.set(recipe, materials);
    return materials;
  }

  const result = [];
  for (const recipe of recipes.keys()) {
    const materials = expand(recipe);
    const contributions = [...materials].map(([material, quantity]) => [material, quantity * materialPrices.get(material)]);
    contributions.sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
    const total = contributions.reduce((sum, [, cost]) => sum + cost, 0);
    const [principal, cost] = contributions[0];
    result.push([recipe, unitGold(total), materials.size, principal, unitGold(cost)]);
  }
  result.sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0]));
  return { rows: result, note: 'Estimated from your ingredient quantities and unit prices. Each recipe makes one unit. Fees and procs are excluded.' };
}

function summarizeProgression(rows) {
  const bosses = new Map();
  for (const row of rows) {
    const raid = getText(row, 'raid');
    const difficulty = getText(row, 'difficulty');
    const boss = getText(row, 'boss');
    const guild = getText(row, 'guild');
    const start = getDate(row, 'tier_start_date');
    const kill = getDate(row, 'first_kill_date');
    const elapsed = (kill.time - start.time) / day;
    if (elapsed < 0) throw new Error(`The first kill comes before the tier start on line ${row.line}.`);
    const key = JSON.stringify([raid, difficulty, boss, start.text]);
    if (!bosses.has(key)) bosses.set(key, { raid, difficulty, boss, start: start.text, guilds: new Map() });
    const guilds = bosses.get(key).guilds;
    guilds.set(guild, Math.min(guilds.get(guild) ?? Infinity, elapsed));
  }

  const result = [...bosses.values()].map(({ raid, difficulty, boss, start, guilds }) => {
    const times = [...guilds.values()].sort((a, b) => a - b);
    return [raid, difficulty, boss, start, guilds.size, quantile(times, .25), quantile(times, .5), quantile(times, .75)];
  });
  result.sort((first, second) => second[3].localeCompare(first[3]) || second[4] - first[4]);
  return { rows: result, note: 'Days since tier start, using each guild’s earliest clear in your cohort. The quartiles describe guilds with a recorded clear.' };
}

function summarizeActivity(rows) {
  const places = new Map();
  let earliest = '';
  let latest = '';
  for (const row of rows) {
    const { text: date } = getDate(row, 'date');
    const edition = getText(row, 'edition');
    const place = getText(row, 'place');
    const opens = getNumber(row, 'opens', 0, 1e9, true);
    if (!earliest || date < earliest) earliest = date;
    if (!latest || date > latest) latest = date;
    const key = JSON.stringify([date, edition, place]);
    if (places.has(key)) throw new Error(`Use one aggregated row per date, edition, and place (line ${row.line}).`);
    places.set(key, { date, edition, place, opens });
  }

  const totals = new Map();
  for (const { date, edition, place, opens } of places.values()) {
    const key = JSON.stringify([edition, place]);
    if (!totals.has(key)) totals.set(key, { edition, place, opens: 0, days: 0, peakDate: date, peak: -1 });
    const total = totals.get(key);
    total.opens += opens;
    total.days += 1;
    if (opens > total.peak || (opens === total.peak && date < total.peakDate)) {
      total.peakDate = date;
      total.peak = opens;
    }
  }
  const result = [...totals.values()].map(row => [row.edition, row.place, row.opens, row.days, row.peakDate, row.peak]);
  result.sort((first, second) => second[2] - first[2] || first[1].localeCompare(second[1]));
  const span = earliest === latest ? earliest : `${earliest} to ${latest}`;
  return { rows: result, note: `Atlas opens in the imported activity from ${span}. Repeat opens count, and days without observations stay uncounted.` };
}

const signalReports = {
  market: {
    title: 'Auction market basket',
    description: 'Compare the gold cost of a fixed basket by date and market. Every market and date group needs a price for each item in the basket.',
    input: ['date', 'market', 'item', 'unit_gold', 'basket_units'],
    output: ['Date', 'Market', 'Basket cost (gold)', 'Goods'],
    run: summarizeMarket,
  },
  crafting: {
    title: 'Recipe cost',
    description: 'Use one row per ingredient for one unit of output. Enter a gold price for purchased materials. Leave price blank for an ingredient that has its own recipe in the file.',
    input: ['recipe', 'ingredient', 'quantity', 'unit_gold'],
    output: ['Recipe', 'Estimated cost (gold)', 'Priced ingredients', 'Largest cost', 'Contribution (gold)'],
    run: summarizeCrafting,
  },
  progression: {
    title: 'Raid progression',
    description: 'Import first kills for your guild cohort. Include the tier start and first kill date for each encounter. Use a unique guild label within each cohort.',
    input: ['guild', 'raid', 'difficulty', 'boss', 'first_kill_date', 'tier_start_date'],
    output: ['Raid', 'Difficulty', 'Boss', 'Tier start', 'Guilds', '25th percentile (days)', 'Median (days)', '75th percentile (days)'],
    run: summarizeProgression,
  },
  activity: {
    title: 'Atlas activity',
    description: 'Compare location opens within an aggregated record of atlas visits. Use one row for each date, edition, and place.',
    input: ['date', 'edition', 'place', 'opens'],
    output: ['Edition', 'Place', 'Opens', 'Days observed', 'Peak day', 'Peak opens'],
    run: summarizeActivity,
  },
};

export function analyzeSignals(key, input) {
  const report = Object.hasOwn(signalReports, key) ? signalReports[key] : null;
  if (!report) throw new Error('Choose a report.');
  const [header, ...records] = parseCsv(input);
  if (!header) throw new Error('The CSV is empty.');
  const headerKeys = header.cells.map(cell => cell.toLowerCase());
  const accepted = headerKeys.length === report.input.length
    && report.input.every(column => headerKeys.includes(column));
  if (!accepted) throw new Error(`Use the CSV columns ${report.input.join(', ')}.`);
  if (!records.length) throw new Error('Add at least one data row to the CSV.');

  const rows = records.map(({ line, cells }) => {
    if (cells.length !== headerKeys.length) throw new Error(`Check the number of CSV columns on line ${line}.`);
    return { line, ...Object.fromEntries(headerKeys.map((column, index) => [column, cells[index]])) };
  });
  return { ...report.run(rows), columns: report.output };
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function renderSignalTable({ rows, columns }, title) {
  const wrapping = element('div', 'atlas-data-lab-output');
  wrapping.tabIndex = 0;
  wrapping.setAttribute('role', 'region');
  wrapping.setAttribute('aria-label', title);
  const table = element('table');
  const head = table.createTHead().insertRow();
  for (const label of columns) {
    const heading = element('th', '', label);
    heading.scope = 'col';
    head.append(heading);
  }
  const body = table.createTBody();
  for (const record of rows.slice(0, previewRows)) {
    const row = body.insertRow();
    for (const value of record) {
      const text = typeof value === 'number'
        ? (Number.isInteger(value) ? integerFormat : decimalFormat).format(value)
        : value;
      row.append(element('td', '', text));
    }
  }
  wrapping.append(table);
  return wrapping;
}

export function enhanceSignals(host) {
  const lab = element('div', 'atlas-data-lab');
  const controls = element('div', 'atlas-data-lab-controls');
  const pickerLabel = element('label', '', 'Report');
  const picker = element('select');
  for (const [key, report] of Object.entries(signalReports)) {
    const option = element('option', '', report.title);
    option.value = key;
    picker.append(option);
  }
  pickerLabel.append(picker);

  const fileLabel = element('label', '', 'CSV file');
  const fileInput = element('input');
  fileInput.type = 'file';
  fileInput.accept = '.csv,text/csv';
  fileLabel.append(fileInput);
  controls.append(pickerLabel, fileLabel);
  const help = element('p', 'atlas-data-lab-meta');
  const actions = element('div', 'atlas-data-lab-actions');
  const template = element('button', '', 'Download CSV template');
  template.type = 'button';
  const exportButton = element('button', '', 'Download results');
  exportButton.type = 'button';
  exportButton.hidden = true;
  actions.append(template, exportButton);

  const note = element('p', 'atlas-data-lab-meta');
  note.setAttribute('role', 'status');
  const output = element('div');
  lab.append(controls, help, actions, note, output);
  host.append(lab);
  let result;
  let revision = 0;

  function refreshHelp() {
    const report = signalReports[picker.value];
    help.textContent = `${report.description} Your file is processed in this browser.`;
  }

  function reset() {
    result = undefined;
    exportButton.hidden = true;
    output.replaceChildren();
    revision += 1;
    return revision;
  }

  picker.addEventListener('change', () => {
    reset();
    fileInput.value = '';
    note.textContent = 'Choose a CSV to calculate this report.';
    refreshHelp();
  });
  template.addEventListener('click', () => {
    downloadCsv(`wowcosmos-${picker.value}-template.csv`, signalReports[picker.value].input, []);
  });
  exportButton.addEventListener('click', () => {
    if (!result) return;
    downloadCsv(
      `wowcosmos-${picker.value}-results.csv`,
      [...result.columns, 'Coverage and method'],
      result.rows.map(row => [...row, result.note]),
    );
  });
  fileInput.addEventListener('change', async () => {
    const attempt = reset();
    const file = fileInput.files[0];
    if (!file) {
      note.textContent = 'Choose a CSV to calculate this report.';
      return;
    }
    if (file.size > maximumBytes) {
      note.textContent = 'Choose a CSV file smaller than 1 MiB.';
      return;
    }
    try {
      const content = await file.text();
      if (attempt !== revision) return;
      result = analyzeSignals(picker.value, content);
      if (!result.rows.length) {
        note.textContent = `No complete comparisons. ${result.note}`;
        return;
      }
      const count = result.rows.length;
      const preview = count > previewRows ? `Showing ${previewRows} of ${count} results. The download includes every result. ` : '';
      note.textContent = preview + result.note;
      output.append(renderSignalTable(result, signalReports[picker.value].title));
      exportButton.hidden = false;
    } catch (error) {
      if (attempt === revision) note.textContent = error instanceof Error ? error.message : 'This CSV could not be read.';
    }
  });
  refreshHelp();
}
