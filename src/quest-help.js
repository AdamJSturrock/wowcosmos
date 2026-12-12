function questSearchWords(text) {
  return text.toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’']/g, '')
    .match(/[\p{L}\p{N}]+/gu) || [];
}

const filters = document.querySelector('[data-quest-filters]');
if (filters) {
  const search = filters.querySelector('input');
  const edition = filters.querySelector('select');
  const empty = document.querySelector('.quest-help-empty');
  const cards = [...document.querySelectorAll('[data-quest-card]')].map(card => ({
    card,
    editions: card.dataset.questEditions.split(' '),
    words: questSearchWords(card.textContent + ' ' + card.dataset.questTerms),
  }));

  function filterQuests() {
    const query = questSearchWords(search.value);
    let hasResults = false;
    for (const { card, editions, words } of cards) {
      const matchesEdition = !edition.value || editions.includes(edition.value);
      const matchesSearch = query.every(term => words.some(word => word.startsWith(term)));
      card.hidden = !(matchesEdition && matchesSearch);
      hasResults ||= !card.hidden;
    }
    empty.textContent = hasResults ? '' : empty.dataset.noResults;
  }

  filters.hidden = false;
  search.addEventListener('input', filterQuests);
  edition.addEventListener('change', filterQuests);
  filterQuests();
}

const copyButton = document.querySelector('[data-quest-copy]');
if (copyButton && navigator.clipboard?.writeText) {
  const status = copyButton.parentElement.querySelector('[role="status"]');
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(copyButton.dataset.questCopy);
      status.textContent = copyButton.dataset.copySuccess;
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(copyButton.parentElement.querySelector('code'));
      selection.removeAllRanges();
      selection.addRange(range);
    }
  });
}
