import { parseRunCsv, summarizeRunUsage } from './run-analysis-data.js';

const example = `run_id,key_level,role,spec,timed
example-a,10,Tank,Guardian Druid,true
example-a,10,Healer,Restoration Druid,true
example-a,10,Damage,Arcane Mage,true
example-a,10,Damage,Arcane Mage,true
example-a,10,Damage,Beast Mastery Hunter,true
example-b,12,Tank,Protection Paladin,true
example-b,12,Healer,Restoration Druid,true
example-b,12,Damage,Arcane Mage,true
example-b,12,Damage,Shadow Priest,true
example-b,12,Damage,Beast Mastery Hunter,true
example-c,14,Tank,Guardian Druid,false`;

const percent = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 });

function initRunAnalysis(section) {
  const form = section.querySelector('[data-run-analysis-form]');
  const csv = form.querySelector('[data-run-analysis-csv]');
  const role = form.querySelector('[data-run-analysis-role]');
  const minKey = form.querySelector('[data-run-analysis-min-key]');
  const status = form.querySelector('[data-run-analysis-status]');
  const results = section.querySelector('[data-run-analysis-results]');
  const table = results.querySelector('[data-run-analysis-table]');
  let rows;

  function showStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
    results.hidden = true;
  }

  function showResults() {
    if (!rows) return;
    const minimum = minKey.value === '' ? 1 : Number(minKey.value);
    if (!minKey.validity.valid || !Number.isSafeInteger(minimum)) {
      minKey.setAttribute('aria-invalid', 'true');
      showStatus('Enter a positive whole number for the minimum key level.', true);
      return;
    }
    minKey.removeAttribute('aria-invalid');
    const { slotCount, runCount, specs } = summarizeRunUsage(rows, { role: role.value, minKey: minimum });
    if (!slotCount) {
      showStatus('No timed player slots match these filters.');
      return;
    }

    const exampleNotice = csv.value === example ? 'Example data. ' : '';
    const runLabel = runCount === 1 ? 'run' : 'runs';
    const slotLabel = slotCount === 1 ? 'slot' : 'slots';
    showStatus(`${exampleNotice}${runCount} matching timed ${runLabel} and ${slotCount} observed player ${slotLabel}.`);
    const newRows = document.createDocumentFragment();
    for (const { spec, role: specRole, slots, share, runs } of specs) {
      const tr = document.createElement('tr');
      const name = document.createElement('th');
      name.scope = 'row';
      name.textContent = spec;
      tr.append(name);
      for (const value of [specRole, slots, percent.format(share), runs]) {
        tr.insertCell().textContent = value;
      }
      newRows.append(tr);
    }
    table.replaceChildren(newRows);
    results.hidden = false;
  }

  function analyze() {
    try {
      rows = parseRunCsv(csv.value);
    } catch (error) {
      rows = undefined;
      csv.setAttribute('aria-invalid', 'true');
      showStatus(error.message, true);
      csv.focus();
      return;
    }
    csv.removeAttribute('aria-invalid');
    showResults();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    analyze();
  });
  form.querySelector('[data-run-analysis-example]').addEventListener('click', () => {
    csv.value = example;
    analyze();
  });
  csv.addEventListener('input', () => {
    rows = undefined;
    csv.removeAttribute('aria-invalid');
    showStatus(csv.value.trim() ? 'Select Analyze runs to calculate this sample.' : '');
  });
  role.addEventListener('change', showResults);
  minKey.addEventListener('input', showResults);
  form.hidden = false;
}

const section = document.querySelector('[data-run-analysis]');
if (section) initRunAnalysis(section);
