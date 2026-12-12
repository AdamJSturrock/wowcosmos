import { createTalentModel } from './talent-workbench-model.js';
import { createWorkbenchView } from './talent-workbench-view.js';

const buildKeys = ['level', 'primary', 'legacy', 'build'];
const workbench = document.querySelector('[data-talent-workbench]');
if (workbench) setupWorkbench(workbench).catch(error => {
  const status = workbench.querySelector('[data-status], [role="status"]');
  if (status) status.textContent = 'The talent tree could not load. Refresh to try again.';
  console.error('Talent calculator could not load', error);
});

async function setupWorkbench(root) {
  const rule = root.dataset.rule;
  const response = await fetch(root.dataset.workbenchSrc, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Talent tree request failed');
  const model = await createTalentModel(rule, await response.json());
  const view = createWorkbenchView(root, model, rule);
  let state = readLocation();
  let inspected;
  let entry = 0;
  const undo = [];
  const selectedButton = () => [...root.querySelectorAll('[data-node]')].find(button => button.dataset.node === String(inspected?.id));

  function readLocation() {
    return model.restore(new URLSearchParams(window.location.search));
  }

  function urlForBuild() {
    const next = new URL(window.location.href);
    const params = model.params(state);
    for (const key of buildKeys) {
      if (params[key]) next.searchParams.set(key, params[key]);
      else next.searchParams.delete(key);
    }
    return next;
  }

  function refresh() {
    view.refresh(state, inspected, entry, undo.length);
  }

  function announce(message) {
    view.get('[data-status]').textContent = message;
  }

  function save(message) {
    history.replaceState(history.state, '', urlForBuild());
    refresh();
    if (message) announce(message);
  }

  function apply(next, message) {
    if (!next || next === state) return false;
    undo.push(state);
    if (undo.length > 100) undo.shift();
    state = next;
    save(message);
    return true;
  }

  function showDetails(node, keyboard = false) {
    inspected = node;
    entry = model.entry?.(state, node) ?? 0;
    root.dataset.inspecting = 'true';
    refresh();
    if (keyboard || matchMedia('(max-width: 880px)').matches) view.get('[data-detail-name]').focus({ preventScroll: true });
  }

  function closeDetails() {
    if (!inspected) return;
    selectedButton()?.focus();
    inspected = undefined;
    delete root.dataset.inspecting;
    refresh();
  }

  function adjust(delta) {
    if (!inspected) return;
    const reason = model.reason(state, inspected, delta, entry);
    if (reason) {
      announce(reason);
      return;
    }
    const next = model.adjust(state, inspected, delta, entry);
    if (next === state) return;
    const name = inspected.entries?.[entry]?.name ?? inspected.name;
    const rank = model.rank(next, inspected);
    apply(next, rank ? `${name}: rank ${rank} of ${inspected.maxRank}.` : `${name} cleared.`);
  }

  async function copy(value, message) {
    const label = view.get('[data-copy-fallback]');
    label.hidden = true;
    try {
      await navigator.clipboard.writeText(value);
      announce(message);
    } catch {
      const field = label.querySelector('input');
      field.value = value;
      label.hidden = false;
      field.select();
      field.focus();
      announce('Text ready to copy.');
    }
  }

  root.addEventListener('input', event => {
    if (event.target.matches('[data-find]')) view.search(event.target.value);
  });
  root.addEventListener('change', event => {
    const input = event.target;
    if (input.matches('[data-level]')) {
      const next = model.level(state, Number(input.value));
      const removed = model.summary(next).spent < model.summary(state).spent;
      apply(next, removed ? 'Talents above the new level were removed. Undo restores them.' : '');
    } else if (input.matches('[data-legacy]')) {
      apply(model.legacy(state, Number(input.value)));
    } else if (input.matches('[data-choice]')) {
      entry = Number(input.value);
      view.inspect(state, inspected, entry);
    }
  });
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.matches('[data-node]')) showDetails(view.nodes.get(button.dataset.node), event.detail === 0);
    else if (button.matches('[data-find-node]')) {
      view.showTree(button.dataset.findTree);
      view.get('[data-find]').value = '';
      view.search('');
      const node = view.nodes.get(button.dataset.findNode);
      const tile = [...root.querySelectorAll('[data-node]')].find(item => item.dataset.node === String(node.id));
      tile?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      showDetails(node);
      if (!matchMedia('(max-width: 880px)').matches) tile?.focus({ preventScroll: true });
    } else if (button.matches('[data-adjust]')) adjust(Number(button.dataset.adjust));
    else if (button.matches('[data-show-tree]')) {
      if (root.dataset.inspecting) closeDetails();
      view.showTree(button.dataset.showTree);
      button.focus();
    } else if (button.matches('[data-primary-tree]')) {
      apply(model.selectTree(state, button.dataset.primaryTree), 'Primary specialization selected.');
    } else if (button.matches('[data-close-inspector]')) closeDetails();
    else if (button.matches('[data-toggle-view]')) {
      const showList = root.dataset.view === 'tree';
      root.dataset.view = showList ? 'list' : 'tree';
      button.textContent = showList ? 'Tree view' : 'List view';
      button.setAttribute('aria-pressed', String(showList));
    } else if (button.matches('[data-undo]') && undo.length) {
      state = undo.pop();
      if (inspected) entry = model.entry?.(state, inspected) ?? 0;
      save('Last change undone.');
    } else if (button.matches('[data-reset]')) {
      apply(model.reset(state), 'Build reset. Undo restores your choices.');
    } else if (button.matches('[data-share]')) copy(urlForBuild().href, 'Build link copied.');
    else if (button.matches('[data-export]')) {
      try { copy(model.exportBuild(state), 'Loadout code copied.'); } catch { announce('This build cannot be exported.'); }
    }
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDetails();
    const button = event.target.closest('[data-node]');
    if (button && (event.key === '+' || event.key === '-')) {
      event.preventDefault();
      showDetails(view.nodes.get(button.dataset.node));
      adjust(event.key === '+' ? 1 : -1);
    }
  });
  root.addEventListener('submit', event => {
    if (!event.target.matches('[data-code-form]')) return;
    event.preventDefault();
    try {
      const imported = model.importBuild(view.get('[data-code]').value.trim(), state.level);
      if (!imported) throw new Error('Invalid loadout');
      apply(imported, 'Loadout imported.');
    } catch {
      announce('This loadout code does not match this specialization or patch.');
    }
  });
  window.addEventListener('popstate', () => {
    state = readLocation();
    undo.length = 0;
    closeDetails();
    refresh();
  });

  refresh();
}
