const controls = document.querySelector('[data-guide-search]');
if (controls) {
  const query = document.querySelector('#guide-query');
  const filter = document.querySelector('#guide-filter');
  const status = document.querySelector('[data-guide-status]');
  const empty = document.querySelector('[data-guide-empty]');
  const groups = [...document.querySelectorAll('[data-guide-edition]')].map(group => ({
    group,
    topics: [...group.querySelectorAll('[data-guide-topic]')].map(topic => ({
      topic,
      text: `${topic.textContent} ${topic.dataset.keywords}`.toLowerCase(),
    })),
  }));

  function update() {
    const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const edition = filter?.value;
    let matches = 0;
    for (const { group, topics } of groups) {
      const editionMatches = !edition || group.dataset.guideEdition === edition;
      let groupMatches = 0;
      for (const { topic, text } of topics) {
        const visible = editionMatches && terms.every(term => text.includes(term));
        topic.hidden = !visible;
        if (visible) groupMatches++;
      }
      group.hidden = groupMatches === 0;
      matches += groupMatches;
    }
    empty.hidden = matches > 0;
    status.hidden = !terms.length && !edition;
    status.textContent = matches === 1 ? '1 guide found' : `${matches} guides found`;
  }

  query.addEventListener('input', update);
  filter?.addEventListener('change', update);
  empty.querySelector('[data-guide-reset]').addEventListener('click', () => {
    query.value = '';
    if (filter) filter.value = '';
    update();
    query.focus();
  });
  controls.hidden = false;
  update();
}
