const defaultLevel = 90;

function initPlanner(planner) {
  const levelKey = planner.dataset.levelParam;
  const talentsKey = planner.dataset.selectionParam;
  const levelInput = planner.querySelector('[data-talent-level]');
  const status = planner.querySelector('[data-talent-status]');
  const fallback = planner.querySelector('[data-talent-share-fallback]');
  const shareInput = planner.querySelector('[data-talent-share-url]');
  const tiers = [...planner.querySelectorAll('[data-talent-tier]')].map(row => ({
    row,
    minimum: Number(row.dataset.talentTier),
    choices: [...row.querySelectorAll('input[type="radio"]')],
    clear: row.querySelector('[data-talent-clear]'),
    note: row.querySelector('[data-talent-tier-note]'),
  }));

  function buildSummary() {
    const unlocked = tiers.filter(({ row }) => !row.disabled);
    const selected = unlocked.filter(({ choices }) => choices.some(choice => choice.checked));
    const saved = tiers.filter(({ row, choices }) => row.disabled && choices.some(choice => choice.checked)).length;
    const selection = `${selected.length} of ${unlocked.length} available choices selected.`;
    if (saved) return `${selection} ${saved} saved for higher levels.`;
    return unlocked.length ? selection : `The first talent opens at level ${tiers[0].minimum}.`;
  }

  function refreshTiers() {
    const level = Number(levelInput.value);
    for (const tier of tiers) {
      const picked = tier.choices.find(choice => choice.checked);
      tier.row.disabled = level < tier.minimum;
      tier.clear.disabled = !picked || tier.row.disabled;
      if (tier.row.disabled) {
        tier.note.textContent = picked ? 'Locked · Choice saved' : `Unlocks at level ${tier.minimum}`;
      } else {
        tier.note.textContent = picked ? 'Selected' : 'Choose one';
      }
    }
  }

  function restoreFromLocation() {
    const params = new URLSearchParams(window.location.search);
    const level = params.get(levelKey);
    levelInput.value = [...levelInput.options].some(option => option.value === level) ? level : String(defaultLevel);
    const rawChoices = params.get(talentsKey) ?? '';
    const ids = new Set(rawChoices.length <= 180 ? rawChoices.split(',') : []);
    for (const tier of tiers) {
      const picked = tier.choices.find(choice => ids.has(choice.value));
      for (const choice of tier.choices) choice.checked = choice === picked;
    }
    fallback.hidden = true;
    refreshTiers();
    status.textContent = buildSummary();
  }

  function buildUrl() {
    const url = new URL(window.location.href);
    const picks = tiers.flatMap(({ choices }) => choices.filter(choice => choice.checked).map(choice => choice.value));
    if (Number(levelInput.value) === defaultLevel) url.searchParams.delete(levelKey);
    else url.searchParams.set(levelKey, levelInput.value);
    if (picks.length) url.searchParams.set(talentsKey, picks.join(','));
    else url.searchParams.delete(talentsKey);
    return url;
  }

  function updateBuild() {
    fallback.hidden = true;
    refreshTiers();
    status.textContent = buildSummary();
    window.history.replaceState(window.history.state, '', buildUrl());
  }

  planner.addEventListener('change', updateBuild);
  window.addEventListener('popstate', restoreFromLocation);

  for (const tier of tiers) {
    tier.clear.addEventListener('click', () => {
      const picked = tier.choices.find(choice => choice.checked);
      if (picked) {
        picked.checked = false;
        picked.focus();
        updateBuild();
      }
    });
  }

  planner.querySelector('[data-talent-reset]').addEventListener('click', () => {
    levelInput.value = String(defaultLevel);
    for (const { choices } of tiers) {
      for (const choice of choices) choice.checked = false;
    }
    updateBuild();
    status.textContent = 'Planner reset. Choose a character level and start a new build.';
  });

  planner.querySelector('[data-talent-share]').addEventListener('click', async () => {
    const url = buildUrl().href;
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Build link copied.';
    } catch {
      shareInput.value = url;
      fallback.hidden = false;
      shareInput.focus();
      shareInput.select();
      status.textContent = 'Build link ready to copy.';
    }
  });

  restoreFromLocation();
  for (const control of planner.querySelectorAll('[data-talent-interactive]')) control.hidden = false;
}

const planner = document.querySelector('[data-talent-planner]');
if (planner) initPlanner(planner);
