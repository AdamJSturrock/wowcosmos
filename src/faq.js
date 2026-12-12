export function faqSearchWords(text) {
  return text.toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’']/g, '')
    .match(/[\p{L}\p{N}]+/gu) || [];
}

const questionWords = new Set('a an are can could did do does for have how i in is it me my need of on should the to was were what when where which who why will with would you your'.split(' '));

export function faqQueryWords(text) {
  return faqSearchWords(text).filter(word => !questionWords.has(word));
}

const search = typeof document === 'undefined' ? null : document.querySelector('[data-faq-search]');

if (search) {
  const input = search.querySelector('input');
  const categories = document.querySelector('[data-faq-categories]');
  const categoryLinks = [...categories.querySelectorAll('[data-faq-category]')];
  const status = document.querySelector('[data-faq-status]');
  const empty = document.querySelector('[data-faq-empty]');
  const shortcuts = document.querySelector('[data-faq-shortcuts]');
  const groups = [...document.querySelectorAll('[data-faq-group]')].map(group => ({
    group,
    entries: [...group.querySelectorAll('[data-faq-answer]')].map(entry => ({
      entry,
      words: faqSearchWords([
        entry.querySelector('summary').textContent,
        entry.querySelector('[data-faq-text]').textContent,
        entry.dataset.terms,
      ].join(' ')),
    })),
  }));
  let activeCategory = '';

  function renderResults() {
    const query = faqQueryWords(input.value);
    if (shortcuts) shortcuts.hidden = query.length > 0 || Boolean(activeCategory);
    let count = 0;
    for (const { group, entries } of groups) {
      const inCategory = !activeCategory || group.id === activeCategory;
      let groupCount = 0;
      for (const { entry, words } of entries) {
        const match = inCategory && query.every(term => words.some(word => word.startsWith(term)));
        entry.hidden = !match;
        if (match) groupCount += 1;
      }
      group.hidden = groupCount === 0;
      count += groupCount;
    }

    for (const link of categoryLinks) {
      if (link.dataset.faqCategory === activeCategory) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }

    status.textContent = `${count} ${count === 1 ? 'question' : 'questions'}`;
    empty.hidden = count > 0;
  }

  function revealLinkedAnswer() {
    const answer = document.getElementById(window.location.hash.slice(1));
    if (!answer?.matches('[data-faq-answer]')) return;
    if (answer.hidden) {
      input.value = '';
      activeCategory = '';
      renderResults();
    }
    answer.open = true;
    answer.scrollIntoView({ block: 'start' });
  }

  categories.addEventListener('click', event => {
    const link = event.target.closest('[data-faq-category]');
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    activeCategory = link.dataset.faqCategory;
    renderResults();
  });
  input.addEventListener('input', renderResults);
  empty.querySelector('[data-faq-reset]').addEventListener('click', () => {
    input.value = '';
    activeCategory = '';
    renderResults();
    input.focus();
  });
  window.addEventListener('hashchange', revealLinkedAnswer);

  search.hidden = false;
  status.hidden = false;
  renderResults();
  revealLinkedAnswer();
}
