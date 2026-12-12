const roleSearchTerms = {
  damage: 'dps damage',
  healer: 'heal healing healer',
  tank: 'tank tanking',
};

function compareCard(profile) {
  const article = document.createElement('article');
  article.className = 'guide-class-compare-card';

  const name = document.createElement('h3');
  name.textContent = profile.title;
  const traits = document.createElement('p');
  traits.className = 'guide-class-compare-traits';
  traits.textContent = `${profile.roleLabel} · ${profile.rangeLabel}`;
  const play = document.createElement('p');
  play.textContent = profile.play;
  const practice = document.createElement('p');
  practice.className = 'guide-class-practice';
  const label = document.createElement('strong');
  label.textContent = 'Try in game ';
  practice.append(label, profile.practice);
  article.append(name, traits, play, practice);
  if (profile.link) article.append(profile.link.cloneNode(true));
  return article;
}

function startComparison(chooser, profiles) {
  const panel = chooser.querySelector('[data-guide-class-compare]');
  const choices = [...panel.querySelectorAll('[data-guide-compare-select]')];
  const status = panel.querySelector('[data-guide-compare-status]');
  const result = panel.querySelector('[data-guide-compare-result]');

  function showComparison() {
    const selected = choices.map(choice => profiles.get(choice.value));
    result.replaceChildren();
    if (selected.some(profile => !profile)) {
      status.textContent = 'Choose two specializations to see them side by side.';
    } else if (selected[0] === selected[1]) {
      status.textContent = 'Choose a different second specialization.';
    } else {
      status.textContent = `Comparing ${selected[0].title} and ${selected[1].title}.`;
      result.append(...selected.map(compareCard));
    }
  }

  for (const choice of choices) choice.addEventListener('change', showComparison);
  showComparison();
  panel.hidden = false;
}

function readClassCard(element) {
  const details = element.querySelector('details');
  const name = element.querySelector('.guide-class-name').textContent;
  const specs = [...element.querySelectorAll('[data-guide-spec]')].map(row => {
    const { guideSpec: id, role, range } = row.dataset;
    const specName = row.querySelector('h4').textContent;
    const play = row.querySelector('[data-guide-spec-play]').textContent;
    const rangeLabel = row.querySelector('.guide-class-range').textContent;
    return {
      id, row, role, range, play, rangeLabel,
      title: `${specName} · ${name}`,
      roleLabel: row.querySelector('.guide-class-role').textContent,
      practice: row.querySelector('[data-guide-spec-practice]').textContent,
      link: row.querySelector('a'),
      searchText: `${name} ${specName} ${roleSearchTerms[role]} ${rangeLabel} ${play}`.toLowerCase(),
    };
  });
  return { element, details, specs, wasOpen: details.open };
}

for (const chooser of document.querySelectorAll('[data-guide-class-chooser]')) {
  const controls = chooser.querySelector('[data-guide-class-controls]');
  const search = chooser.querySelector('[data-guide-class-query]');
  const role = chooser.querySelector('[data-guide-class-filter]');
  const range = chooser.querySelector('[data-guide-class-range]');
  const status = chooser.querySelector('[data-guide-class-status]');
  const clear = chooser.querySelector('[data-guide-class-clear]');
  const cards = [...chooser.querySelectorAll('[data-guide-class-roles]')].map(readClassCard);
  let wasFiltering = false;

  function showClasses() {
    const tokens = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtering = Boolean(tokens.length || role.value || range.value);
    let visibleClasses = 0;
    let visibleSpecs = 0;

    for (const card of cards) {
      if (!wasFiltering && filtering) card.wasOpen = card.details.open;
      let numMatches = 0;
      for (const spec of card.specs) {
        const matches = (!role.value || spec.role === role.value)
          && (!range.value || spec.range === range.value)
          && tokens.every(token => spec.searchText.includes(token));
        spec.row.hidden = !matches;
        if (matches) numMatches++;
      }
      card.element.hidden = numMatches === 0;
      if (filtering) card.details.open = numMatches > 0;
      else if (wasFiltering) card.details.open = card.wasOpen;
      if (numMatches) visibleClasses++;
      visibleSpecs += numMatches;
    }

    status.textContent = visibleSpecs
      ? `${visibleClasses} ${visibleClasses === 1 ? 'class' : 'classes'} · ${visibleSpecs} ${visibleSpecs === 1 ? 'playstyle' : 'playstyles'}`
      : 'No matches. Try a class name or clear the filters.';
    clear.hidden = !filtering;
    wasFiltering = filtering;
  }

  search.addEventListener('input', showClasses);
  role.addEventListener('change', showClasses);
  range.addEventListener('change', showClasses);
  clear.addEventListener('click', () => {
    search.value = '';
    role.value = '';
    range.value = '';
    showClasses();
    search.focus();
  });

  function openLinkedClass() {
    const card = cards.find(({ element }) => element.id === location.hash.slice(1));
    if (card) card.details.open = true;
  }

  showClasses();
  openLinkedClass();
  window.addEventListener('hashchange', openLinkedClass);
  controls.hidden = false;
  status.hidden = false;
  startComparison(chooser, new Map(cards.flatMap(card => card.specs.map(spec => [spec.id, spec]))));
}
