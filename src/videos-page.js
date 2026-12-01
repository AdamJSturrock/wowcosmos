import { isSupportedLocale, loadLocale, localeFromPath, setLocale, t, tr } from './i18n.js';
import { videoCollections, videoCreators } from './lore-videos.js';
import { activateVideoFacade } from './videos-embed.js';

const pathLocale = localeFromPath(location.pathname);
const docLocale = document.documentElement.lang;
const locale = pathLocale !== 'en' ? pathLocale : (isSupportedLocale(docLocale) ? docLocale : 'en');
setLocale(locale);
if (locale !== 'en') await loadLocale(locale, ['core', 'videos']);

function formatTpl(key, fallback, vars) {
  const result = locale !== 'en' ? t(key, vars, locale) : key;
  if (result !== key) return result;
  if (!vars) return fallback;
  return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

const main = document.querySelector('main');
const controls = document.querySelector('.videos-controls');

// Click-to-load YouTube embeds everywhere on /videos/ (spotlight + grid cards)
main?.addEventListener('click', event => {
  const button = event.target.closest('.yt-play-button');
  if (button) activateVideoFacade(button);
});

if (controls) {
  const search = controls.querySelector('#videos-search');
  const groupSelect = controls.querySelector('#videos-group');
  const status = controls.querySelector('.videos-status');
  const creatorButtons = [...controls.querySelectorAll('[data-creator-filter]')];
  const topicButtons = [...controls.querySelectorAll('[data-topic-filter]')];
  const shelvesContainer = document.querySelector('.videos-shelves');
  const empty = document.querySelector('.videos-empty');

  const cards = [...shelvesContainer.querySelectorAll('[data-video-card]')].map(node => ({
    node,
    creator: node.dataset.creator,
    collection: node.dataset.collection,
    topics: JSON.parse(node.dataset.topics || '[]'),
    search: (node.dataset.search || '').toLowerCase(),
  }));

  const collectionMeta = new Map(videoCollections.map(c => [c.id, c]));
  const creatorMeta = new Map(videoCreators.map(c => [c.id, c]));

  let activeCreator = 'all';
  let activeTopic = 'all';

  function syncUrl() {
    const url = new URL(location.href);
    const params = {
      creator: activeCreator === 'all' ? '' : activeCreator,
      topic: activeTopic === 'all' ? '' : activeTopic,
      group: groupSelect.value === 'collection' ? '' : groupSelect.value,
      q: search.value.trim(),
    };
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function render() {
    const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = cards.filter(card =>
      (activeCreator === 'all' || card.creator === activeCreator) &&
      (activeTopic === 'all' || card.topics.includes(activeTopic)) &&
      terms.every(term => card.search.includes(term)),
    );

    const mode = groupSelect.value;
    const order = mode === 'creator'
      ? videoCreators.map(c => c.id)
      : videoCollections.map(c => c.id);

    const grouped = new Map();
    for (const key of order) grouped.set(key, []);
    for (const card of matches) {
      const key = mode === 'creator' ? card.creator : card.collection;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(card);
    }

    const fragment = document.createDocumentFragment();
    for (const [key, items] of grouped) {
      if (!items.length) continue;
      const meta = mode === 'creator' ? creatorMeta.get(key) : collectionMeta.get(key);
      const section = document.createElement('section');
      section.id = key;
      section.className = 'videos-section';
      section.setAttribute('aria-labelledby', `${key}-title`);

      const head = document.createElement('div');
      head.className = 'videos-section-head';
      const h2 = document.createElement('h2');
      h2.id = `${key}-title`;
      h2.textContent = tr(meta?.title || meta?.name || key, locale);
      const desc = document.createElement('p');
      desc.textContent = tr(meta?.description || meta?.tagline || '', locale);
      head.append(h2, desc);

      const ul = document.createElement('ul');
      ul.className = 'videos-grid';
      ul.append(...items.map(item => item.node));
      section.append(head, ul);
      fragment.append(section);
    }

    shelvesContainer.replaceChildren(fragment);
    status.textContent = matches.length === 1
      ? formatTpl('videos.countOne', '1 video', { count: 1 })
      : formatTpl('videos.count', '{count} videos', { count: matches.length });
    empty.hidden = matches.length > 0;

    for (const btn of creatorButtons) btn.setAttribute('aria-pressed', String(btn.dataset.creatorFilter === activeCreator));
    for (const btn of topicButtons) btn.setAttribute('aria-pressed', String(btn.dataset.topicFilter === activeTopic));
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const creator = params.get('creator');
    const topic = params.get('topic');
    const group = params.get('group');
    activeCreator = creatorButtons.some(b => b.dataset.creatorFilter === creator) ? creator : 'all';
    activeTopic = topicButtons.some(b => b.dataset.topicFilter === topic) ? topic : 'all';
    groupSelect.value = group === 'creator' ? 'creator' : 'collection';
    search.value = params.get('q') || '';
    render();
  }

  function apply() {
    render();
    syncUrl();
  }

  for (const btn of creatorButtons) {
    btn.addEventListener('click', () => {
      activeCreator = btn.dataset.creatorFilter;
      apply();
    });
  }
  for (const btn of topicButtons) {
    btn.addEventListener('click', () => {
      activeTopic = btn.dataset.topicFilter;
      apply();
    });
  }
  groupSelect.addEventListener('change', apply);
  search.addEventListener('input', apply);
  window.addEventListener('popstate', readUrl);
  readUrl();
}
