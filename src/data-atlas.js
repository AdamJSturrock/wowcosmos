import { downloadCsv, enhanceSignals } from './data-atlas-signals.js';
import { enhanceTransitPlanner, transitQueryKeys } from './data-atlas-transit.js';

const byText = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const chartNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const reportParameters = ['q', 'category', 'sort', 'direction'];

function normalize(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

function chartMark(record, fields) {
  const label = record.values[fields.label];
  const low = record.values[fields.low];
  const high = record.values[fields.high];
  const split = record.values[fields.split];
  if (!label || (fields.split >= 0 && split == null) || low == null || high == null || !Number.isFinite(Number(low)) || !Number.isFinite(Number(high))
    || Number(low) > Number(high)) return null;
  return { label, low: Number(low), high: Number(high), context: record.values[fields.context], split, href: record.href, index: record.row.dataset.atlasRow };
}

function updateChart(chart, headers, shown, rows, category, expanded) {
  if (!chart) return;

  const plot = chart.querySelector('[data-atlas-chart-list]');
  const count = chart.querySelector('[data-atlas-chart-count]');
  const scope = chart.querySelector('[data-atlas-chart-scope]');
  const minLabel = chart.querySelector('[data-atlas-chart-min]');
  const maxLabel = chart.querySelector('[data-atlas-chart-max]');
  if (!plot || !minLabel || !maxLabel) return;

  const { atlasChartLabelKey, atlasChartValueKey, atlasChartLowKey, atlasChartHighKey, atlasChartContextKey, atlasChartLimit, atlasChartSplitKey, atlasChartFixedScale } = chart.dataset;
  const range = Boolean(atlasChartLowKey && atlasChartHighKey);
  const keys = headers.map(header => header.key);
  const fields = {
    label: keys.indexOf(atlasChartLabelKey),
    low: keys.indexOf(range ? atlasChartLowKey : atlasChartValueKey),
    high: keys.indexOf(range ? atlasChartHighKey : atlasChartValueKey),
  };
  if (Object.values(fields).includes(-1)) return;

  fields.context = keys.indexOf(atlasChartContextKey);
  fields.split = keys.indexOf(atlasChartSplitKey);
  const marks = shown.map(record => chartMark(record, fields)).filter(Boolean);
  const limit = Number(atlasChartLimit) || 9;
  const visible = expanded ? marks : marks.slice(0, limit);
  const toggle = chart.querySelector('[data-atlas-chart-toggle]');
  if (toggle) {
    toggle.hidden = marks.length <= limit;
    toggle.textContent = expanded ? 'Show fewer' : `Show all ${chartNumber.format(marks.length)}`;
    toggle.setAttribute('aria-expanded', String(expanded));
  }
  chart.hidden = visible.length === 0;
  if (!visible.length) return;

  const scale = atlasChartFixedScale ? rows.map(record => chartMark(record, fields)).filter(Boolean) : marks;
  const minimum = Math.min(0, ...scale.map(mark => mark.low));
  const maximum = Math.max(0, ...scale.map(mark => mark.high));
  const distance = maximum - minimum || 1;
  const position = value => `${100 * (value - minimum) / distance}%`;
  minLabel.textContent = chartNumber.format(minimum);
  maxLabel.textContent = chartNumber.format(maximum);
  if (count) {
    count.hidden = visible.length === marks.length;
    count.textContent = `Showing ${chartNumber.format(visible.length)} of ${chartNumber.format(marks.length)}`;
  }
  if (scope) {
    scope.hidden = !category;
    scope.textContent = category;
  }

  const nextMarks = visible.map(({ label, low, high, context, split, href, index }) => {
    const item = document.createElement('li');
    item.className = 'data-atlas-mark';
    item.dataset.atlasChartRow = index;
    const name = document.createElement('span');
    name.className = 'data-atlas-mark-name';
    if (href) {
      const link = document.createElement('a');
      link.className = 'data-atlas-mark-link';
      link.href = href;
      link.textContent = label;
      name.append(link);
    } else {
      name.textContent = label;
    }
    if (context != null) {
      const detail = document.createElement('small');
      detail.className = 'data-atlas-mark-context';
      detail.textContent = context;
      name.append(detail);
    }
    const value = document.createElement('span');
    value.className = 'data-atlas-mark-value';
    value.textContent = split != null ? `${chartNumber.format(split)} + ${chartNumber.format(high - Number(split))}`
      : range && low !== high ? `${chartNumber.format(low)}–${chartNumber.format(high)}` : chartNumber.format(high);
    const track = document.createElement('span');
    track.className = 'data-atlas-track';
    track.setAttribute('aria-hidden', 'true');
    track.style.setProperty('--chart-zero', position(0));
    const bar = document.createElement('span');
    const start = range ? low : Math.min(low, 0);
    const end = range ? high : Math.max(high, 0);
    bar.style.setProperty('--chart-start', position(start));
    bar.style.setProperty('--chart-width', `${100 * (end - start) / distance}%`);
    if (split != null && high > 0) bar.style.setProperty('--chart-split', `${100 * Number(split) / high}%`);
    track.append(bar);
    item.append(name, value, track);
    return item;
  });
  plot.replaceChildren(...nextMarks);
}

function enhanceReport(report, sharedState) {
  const table = report.querySelector('[data-atlas-table]');
  const body = table?.tBodies[0];
  if (!body) return;

  const headers = Array.from(table.querySelectorAll('th[data-atlas-key]'), heading => ({
    heading,
    key: heading.dataset.atlasKey,
    label: heading.textContent.trim(),
    numeric: heading.hasAttribute('data-atlas-numeric'),
  }));
  const records = table.closest('details');
  const rows = Array.from(body.querySelectorAll('tr[data-atlas-row]'), (row, index) => ({
    row,
    index,
    values: Array.from(row.cells, cell => cell.dataset.atlasValue ?? null),
    href: row.cells[0]?.querySelector('a')?.getAttribute('href'),
    term: normalize(row.textContent),
  }));
  if (!headers.length || !rows.length) return;

  const search = report.querySelector('[data-atlas-search]');
  const filter = report.querySelector('[data-atlas-filter]');
  const defaultFilterValue = filter?.value ?? '';
  const download = report.querySelector('[data-atlas-download]');
  const share = report.querySelector('[data-atlas-share]');
  const count = report.querySelector('[data-atlas-results]');
  const recordCount = report.querySelector('[data-atlas-record-count]');
  const empty = report.querySelector('[data-atlas-empty]');
  const chart = report.querySelector('[data-atlas-chart]');
  const method = report.querySelector('.data-atlas-method > p')?.textContent.trim();
  let sortIndex = -1;
  let descending = false;
  let shown = rows;
  let ordered = rows;
  let chartExpanded = false;

  if (sharedState) {
    if (search) search.value = (sharedState.get('q') ?? '').slice(0, 120);
    const requestedFilter = sharedState.get('category');
    if (filter && Array.from(filter.options).some(option => option.value === requestedFilter)) {
      filter.value = requestedFilter;
    }
    sortIndex = headers.findIndex(header => header.key === sharedState.get('sort'));
    descending = sharedState.get('direction') === 'desc';
    if (records && reportParameters.some(key => sharedState.has(key))) records.open = true;
  }

  function compare(left, right) {
    const a = left.values[sortIndex];
    const b = right.values[sortIndex];
    if (a === b) return left.index - right.index;
    if (a == null) return 1;
    if (b == null) return -1;
    const comparison = headers[sortIndex].numeric ? Number(a) - Number(b) : byText.compare(a, b);
    return (descending ? -comparison : comparison) || left.index - right.index;
  }

  function update(reorder = false) {
    const term = normalize(search?.value ?? '');
    const category = filter?.value ?? '';
    if (reorder && sortIndex >= 0) ordered = [...rows].sort(compare);

    shown = [];
    for (const record of ordered) {
      const match = (!term || record.term.includes(term))
        && (!category || record.row.dataset.atlasFilterValue === category);
      record.row.hidden = !match;
      if (match) shown.push(record);
      if (reorder && sortIndex >= 0) body.append(record.row);
    }

    headers.forEach(({ heading }, index) => {
      if (index === sortIndex) heading.setAttribute('aria-sort', descending ? 'descending' : 'ascending');
      else heading.removeAttribute('aria-sort');
    });
    updateChart(chart, headers, shown, rows, category, chartExpanded);
    if (download) download.disabled = shown.length === 0;
    if (empty) empty.hidden = shown.length !== 0;
    if (count) count.textContent = `${shown.length.toLocaleString()} of ${rows.length.toLocaleString()} records`;
    if (recordCount) recordCount.textContent = shown.length.toLocaleString();
  }

  function revealAndUpdate() {
    if (records) records.open = true;
    update();
  }

  headers.forEach(({ heading, label, numeric }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'atlas-data-sort';
    button.textContent = label;
    button.setAttribute('aria-label', `Sort by ${label}`);
    button.addEventListener('click', () => {
      descending = sortIndex === index ? !descending : numeric;
      sortIndex = index;
      update(true);
    });
    heading.replaceChildren(button);
  });

  if (search) search.closest('[data-atlas-search-control]')?.removeAttribute('hidden');
  if (filter?.options.length > 1) filter.closest('[data-atlas-filter-control]')?.removeAttribute('hidden');
  search?.addEventListener('input', revealAndUpdate);
  filter?.addEventListener('change', revealAndUpdate);
  chart?.querySelector('[data-atlas-chart-toggle]')?.addEventListener('click', () => {
    chartExpanded = !chartExpanded;
    update();
  });

  if (download) {
    download.hidden = false;
    download.addEventListener('click', () => {
      const columns = headers.map(header => header.label);
      if (method) columns.push('Coverage and method');
      const dataset = shown.map(({ values }) => {
        const record = values.map((value, index) => (
          value != null && headers[index]?.numeric && Number.isFinite(Number(value)) ? Number(value) : value
        ));
        if (method) record.push(method);
        return record;
      });
      downloadCsv(`wowcosmos-${report.id}.csv`, columns, dataset);
    });
  }

  if (share) {
    share.hidden = false;
    share.addEventListener('click', async () => {
      const url = new URL(window.location.pathname, window.location.origin);
      if (report.id === 'transit-journeys') {
        const params = new URLSearchParams(window.location.search);
        for (const key of transitQueryKeys) if (params.has(key)) url.searchParams.set(key, params.get(key));
      }
      url.hash = report.id;
      if (search?.value.trim()) url.searchParams.set('q', search.value.trim().slice(0, 120));
      if (filter && (filter.value || defaultFilterValue)) url.searchParams.set('category', filter.value);
      if (sortIndex >= 0) {
        url.searchParams.set('sort', headers[sortIndex].key);
        url.searchParams.set('direction', descending ? 'desc' : 'asc');
      }

      try {
        await navigator.clipboard.writeText(url.href);
        if (count) count.textContent = 'Report link copied.';
      } catch {
        let field = report.querySelector('[data-atlas-share-url]');
        if (!field) {
          field = document.createElement('input');
          field.type = 'url';
          field.readOnly = true;
          field.dataset.atlasShareUrl = '';
          field.setAttribute('aria-label', 'Report link');
          share.after(field);
        }
        field.value = url.href;
        field.focus();
        field.select();
      }
    });
  }

  update(true);
}

if (typeof document !== 'undefined') {
  const current = new URL(window.location.href);
  const reportHash = current.hash.slice(1);
  const focusedPreview = document.getElementById(reportHash);
  const fullReport = focusedPreview?.querySelector('[data-atlas-full-report]');
  if (fullReport && reportParameters.some(key => current.searchParams.has(key))) {
    const target = new URL(fullReport.href);
    target.search = current.search;
    target.hash = current.hash;
    window.location.replace(target);
  }
  document.querySelectorAll('[data-atlas-report]').forEach(report => {
    const restore = report.id === reportHash || report.hasAttribute('data-atlas-report-detail');
    enhanceReport(report, restore ? current.searchParams : null);
  });
  document.querySelectorAll('[data-atlas-comparison]').forEach(comparison => {
    const controls = comparison.querySelector('[data-atlas-compare-controls]');
    const zoom = controls.querySelector('[data-atlas-compare-zoom]');
    const horizontal = controls.querySelector('[data-atlas-compare-x]');
    const vertical = controls.querySelector('[data-atlas-compare-y]');
    const update = () => {
      const scale = zoom.valueAsNumber / 100;
      horizontal.disabled = vertical.disabled = scale === 1;
      zoom.setAttribute('aria-valuetext', `${zoom.value}%`);
      comparison.style.setProperty('--compare-scale', scale);
      comparison.style.setProperty('--compare-x', `${horizontal.valueAsNumber * (scale - 1) / 2}%`);
      comparison.style.setProperty('--compare-y', `${vertical.valueAsNumber * (scale - 1) / 2}%`);
    };
    controls.addEventListener('input', update);
    controls.hidden = false;
    update();
  });
  const planner = document.querySelector('[data-transit-planner]');
  if (planner) enhanceTransitPlanner(planner);
  const signals = document.querySelector('[data-atlas-signals]');
  if (signals) enhanceSignals(signals);
}
