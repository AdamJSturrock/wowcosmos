import { syncCatalogueFilters } from './catalogue-filters.js';

const nav = document.querySelector('.atlas-news-jumps');
if (nav) {
  const entries = [...nav.querySelectorAll('a[href^="#"]')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  })).filter(({ section }) => section);
  let scheduled = false;
  let current;

  function update() {
    scheduled = false;
    const padding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;
    let active = entries[0]?.link;
    for (const { link, section } of entries) {
      const margin = Number.parseFloat(getComputedStyle(section).scrollMarginBlockStart) || 0;
      if (section.getBoundingClientRect().top <= padding + margin + 2) active = link;
    }
    if (current === active) return;
    current?.removeAttribute('aria-current');
    active?.setAttribute('aria-current', 'location');
    current = active;
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }

  nav.dataset.scrollspy = '';
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('hashchange', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  new ResizeObserver(schedule).observe(nav.closest('article'));
  schedule();
}

for (const copyButton of document.querySelectorAll('[data-news-copy]')) {
  const group = copyButton.closest('[data-news-copy-group]');
  const waypoint = group?.querySelector('code');
  const status = group?.querySelector('[role="status"]');
  if (!waypoint || !status || !navigator.clipboard?.writeText) continue;
  let latestAttempt = 0;
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const attempt = ++latestAttempt;
    status.textContent = '';
    let message;
    try {
      await navigator.clipboard.writeText(waypoint.textContent.trim());
      message = 'Waypoint copied.';
    } catch {
      message = 'Select and copy the waypoint by hand.';
    }
    if (attempt === latestAttempt) status.textContent = message;
  });
}


const filters = document.querySelector('[data-news-filters]');
if (filters) {
  const cards = [...document.querySelectorAll('[data-news-edition]')];
  const status = document.querySelector('[data-news-status]');
  const shortcuts = document.querySelector('.atlas-news-shortcuts');
  const edition = filters.elements.namedItem('edition');
  const task = filters.elements.namedItem('task');
  const restore = () => {
    const params = new URLSearchParams(location.search);
    edition.value = params.get('edition') || '';
    task.value = params.get('task') || '';
  };
  const update = () => {
    let count = 0;
    for (const card of cards) {
      card.hidden = Boolean((edition.value && card.dataset.newsEdition !== edition.value)
        || (task.value && !card.dataset.newsTasks.split(' ').includes(task.value)));
      if (!card.hidden) count += 1;
    }
    if (shortcuts) shortcuts.hidden = (edition.value && edition.value !== 'forever') || task.value === 'rewards';
    status.textContent = count ? `${count} ${count === 1 ? 'story' : 'stories'}` : 'No stories match these filters.';
  };
  filters.addEventListener('change', () => {
    update();
    syncCatalogueFilters({ edition: edition.value, task: task.value });
  });
  window.addEventListener('popstate', () => {
    restore();
    update();
  });
  restore();
  filters.hidden = false;
  status.hidden = false;
  update();
}
