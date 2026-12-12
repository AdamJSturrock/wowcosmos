const storageKey = 'atlas-floor-view-settings:v1';
const defaultValues = Object.freeze({
  floorsAbove: 'fade',
  contextOpacity: .55,
  bossPinSize: 30,
  showBossPins: true,
  hideDefeated: false,
  showPassages: true,
  showGrid: true,
});
const floorOptions = [['fade', 'Fade'], ['hide', 'Hide'], ['show', 'Show']];
const sliderOptions = {
  contextOpacity: { min: .1, max: 1, step: .05 },
  bossPinSize: { min: 18, max: 46, step: 2 },
};
let rememberedValues = { ...defaultValues };
let nextSettingsId = 0;

function initialValues() {
  const values = { ...rememberedValues };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || typeof saved !== 'object') return values;
    if (floorOptions.some(([value]) => value === saved.floorsAbove)) values.floorsAbove = saved.floorsAbove;
    for (const [key, { min, max, step }] of Object.entries(sliderOptions)) {
      if (!Number.isFinite(saved[key])) continue;
      const bounded = Math.max(min, Math.min(max, saved[key]));
      values[key] = Number((min + Math.round((bounded - min) / step) * step).toFixed(2));
    }
    for (const key of ['showBossPins', 'hideDefeated', 'showPassages', 'showGrid']) {
      if (typeof saved[key] === 'boolean') values[key] = saved[key];
    }
  } catch { /* Keep preferences in memory when storage is unavailable. */ }
  return values;
}

function saveValues(values) {
  rememberedValues = { ...values };
  try {
    localStorage.setItem(storageKey, JSON.stringify(values));
  } catch { /* Keep this session's preferences. */ }
}

function node(tag, className, content) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (content) result.textContent = content;
  return result;
}

export function createFloorAtlasSettings({ label = value => value, onChange } = {}) {
  const values = initialValues();
  const element = node('div', 'floor-atlas-settings');
  const trigger = node('button', 'floor-atlas-settings-trigger');
  trigger.type = 'button';
  trigger.dataset.floorSettingsOpen = '';
  trigger.title = label('View settings');
  trigger.setAttribute('aria-label', label('View settings'));
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><path d="M4 6h8m4 0h4M4 12h3m4 0h9M4 18h10m4 0h2"/><circle cx="14" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="16" cy="18" r="2"/></svg>';

  const panel = node('div', 'floor-atlas-settings-panel');
  panel.id = `floor-atlas-settings-${++nextSettingsId}`;
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  trigger.setAttribute('aria-controls', panel.id);
  const title = node('h3', '', label('View settings'));
  title.id = `${panel.id}-title`;
  panel.setAttribute('aria-labelledby', title.id);
  const reset = node('button', 'floor-atlas-settings-reset', label('Reset settings'));
  reset.type = 'button';
  reset.dataset.floorSettingsReset = '';
  const header = node('div', 'floor-atlas-settings-header');
  header.append(title, reset);
  panel.append(header);

  const floors = group('Floor appearance');
  const viewControls = node('div', 'floor-atlas-settings-view-controls');
  floors.append(viewControls);
  const floorsAbove = node('select');
  floorsAbove.dataset.floorSetting = 'floorsAbove';
  for (const [value, text] of floorOptions) {
    const option = node('option', '', label(text));
    option.value = value;
    floorsAbove.append(option);
  }
  const floorsAboveRow = row('Floors above', floorsAbove);
  floorsAboveRow.classList.add('floor-atlas-settings-above');
  floorsAbove.addEventListener('change', () => change('floorsAbove', floorsAbove.value));
  floors.append(floorsAboveRow);

  const contextOpacity = slider(floors, 'contextOpacity', 'Context opacity', value => `${Math.round(value * 100)}%`);
  const overlays = group('Map overlays');
  const bossPinSize = slider(overlays, 'bossPinSize', 'Boss pin size', value => `${value} px`);
  const showBossPins = checkbox('showBossPins', 'Boss pins');
  const hideDefeated = checkbox('hideDefeated', 'Hide defeated');
  const showPassages = checkbox('showPassages', 'Passages');
  const showGrid = checkbox('showGrid', 'Grid');

  let dismissal;
  element.append(trigger, panel);
  updateControls();

  trigger.addEventListener('click', () => {
    if (!panel.hidden) {
      close(true);
      return;
    }
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    dismissal = new AbortController();
    document.addEventListener('pointerdown', event => {
      if (!element.contains(event.target)) close();
    }, { capture: true, signal: dismissal.signal });
    panel.querySelector('select:not(:disabled), input:not(:disabled)')?.focus({ preventScroll: true });
  });

  element.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  });

  element.addEventListener('focusout', event => {
    if (event.relatedTarget && !element.contains(event.relatedTarget)) close();
  });

  reset.addEventListener('click', () => {
    Object.assign(values, defaultValues);
    updateControls();
    saveValues(values);
    onChange?.(values);
  });

  function group(text) {
    const fieldset = node('fieldset', 'floor-atlas-settings-group');
    fieldset.append(node('legend', '', label(text)));
    panel.append(fieldset);
    return fieldset;
  }

  function row(titleText, control) {
    const rowElement = node('label', 'floor-atlas-settings-row');
    rowElement.append(node('span', '', label(titleText)), control);
    return rowElement;
  }

  function slider(groupElement, key, titleText, format) {
    const control = node('input');
    control.type = 'range';
    control.dataset.floorSetting = key;
    const { min, max, step } = sliderOptions[key];
    control.min = min;
    control.max = max;
    control.step = step;
    const displayedValue = node('span', 'floor-atlas-settings-value');
    displayedValue.setAttribute('aria-hidden', 'true');
    const rowElement = row(titleText, control);
    rowElement.classList.add('floor-atlas-settings-slider');
    rowElement.append(displayedValue);
    groupElement.append(rowElement);
    control.addEventListener('input', () => {
      change(key, Number(control.value), false);
    });
    control.addEventListener('change', () => saveValues(values));
    return { control, displayedValue, format };
  }

  function checkbox(key, text) {
    const control = node('input');
    control.type = 'checkbox';
    control.dataset.floorSetting = key;
    control.addEventListener('change', () => change(key, control.checked));
    overlays.append(row(text, control));
    return control;
  }

  function updateControls() {
    floorsAbove.value = values.floorsAbove;
    for (const [key, { control, displayedValue, format }] of [
      ['contextOpacity', contextOpacity], ['bossPinSize', bossPinSize],
    ]) {
      control.value = values[key];
      const formatted = format(values[key]);
      control.setAttribute('aria-valuetext', formatted);
      displayedValue.textContent = formatted;
    }
    showBossPins.checked = values.showBossPins;
    hideDefeated.checked = values.hideDefeated;
    showPassages.checked = values.showPassages;
    showGrid.checked = values.showGrid;
  }

  function change(key, value, persist = true) {
    values[key] = value;
    updateControls();
    if (persist) saveValues(values);
    onChange?.(values, key);
  }

  function close(restoreFocus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    dismissal?.abort();
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }

  function setCompact(compact) {
    floorsAbove.disabled = !compact;
  }

  return { element, values, close, setCompact, viewControls };
}
