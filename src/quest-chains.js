const chain = document.querySelector('[data-quest-chain]');

if (chain) {
  const checks = [...chain.querySelectorAll('[data-chain-check]')];
  const progress = chain.querySelector('[data-chain-progress]');
  const pins = [...chain.querySelectorAll('[data-pin-steps]')];
  const title = chain.querySelector('[data-chain-next-title]');
  const resume = chain.querySelector('[data-chain-resume]');
  const resumeMap = chain.querySelector('[data-chain-resume-map]');
  const copyStep = chain.querySelector('[data-copy-step-waypoints]');
  const stepText = chain.querySelector('[data-step-waypoint-copy]');
  const stepStatus = chain.querySelector('[data-copy-step-status]');
  let stepToCopy;
  const storageKey = `wowcosmos-defias-${chain.dataset.questChain}-v1`;
  let saved = [];
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored)) saved = stored;
  } catch {
    // Progress can still be tracked until the page is closed.
  }

  function showActiveStep() {
    const step = window.location.hash.match(/^#step-(\d+)$/)?.[1];
    for (const pin of pins) {
      const active = pin.dataset.pinSteps.split(' ').includes(step);
      pin.classList.toggle('is-active', active);
    }
  }

  function updateProgress(save = false) {
    const completed = checks.filter(check => check.checked).map(check => check.dataset.chainCheck);
    progress.textContent = `${completed.length} of ${checks.length} complete`;
    const nextCheck = checks.find(check => !check.checked);
    const next = nextCheck?.closest('[data-chain-step]');
    if (stepToCopy !== next) {
      stepToCopy = next;
      stepText.hidden = true;
      stepStatus.textContent = '';
    }
    if (next) {
      const number = next.dataset.chainStep;
      title.textContent = `Step ${number} · ${next.querySelector('h3').textContent}`;
      resume.textContent = completed.length ? `Continue step ${number}` : 'Start step 1';
      resume.href = `#step-${number}`;
      const map = next.querySelector('[data-chain-stop]');
      resumeMap.href = map?.href || '';
      resumeMap.hidden = !map;
      copyStep.hidden = !next.dataset.stepWaypoints;
    } else {
      title.textContent = 'Quest chain complete';
      resume.textContent = 'Review all steps';
      resume.href = '#qc-steps-title';
      resumeMap.hidden = true;
      copyStep.hidden = true;
    }
    if (save) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(completed));
      } catch {
        // Storage is optional.
      }
    }
  }

  for (const check of checks) {
    check.checked = saved.includes(check.dataset.chainCheck);
    check.closest('label').hidden = false;
    check.addEventListener('change', () => updateProgress(true));
  }
  copyStep.addEventListener('click', async () => {
    const step = stepToCopy;
    const waypoints = step?.dataset.stepWaypoints;
    if (!waypoints) return;
    try {
      await navigator.clipboard.writeText(waypoints);
      if (stepToCopy === step) stepStatus.textContent = 'Step waypoints copied.';
    } catch {
      if (stepToCopy !== step) return;
      stepText.value = waypoints;
      stepText.hidden = false;
      stepText.focus();
      stepText.select();
      stepStatus.textContent = 'Step waypoints selected. Use your device’s Copy command.';
    }
  });
  progress.hidden = false;
  updateProgress();
  showActiveStep();
  window.addEventListener('hashchange', showActiveStep);

  const copy = chain.querySelector('[data-copy-waypoints]');
  const textarea = chain.querySelector('[data-waypoints]');
  const status = chain.querySelector('[data-copy-status]');
  let resetCopy;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    clearTimeout(resetCopy);
    try {
      await navigator.clipboard.writeText(textarea.value);
      copy.textContent = 'Copied';
      status.textContent = 'Waypoint list copied.';
      resetCopy = setTimeout(() => { copy.textContent = 'Copy /way list'; }, 2200);
    } catch {
      chain.querySelector('[data-waypoint-panel]').open = true;
      textarea.focus();
      textarea.select();
      status.textContent = 'The waypoint list is selected. Use your device’s Copy command.';
    }
  });
}
