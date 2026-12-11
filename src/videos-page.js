import { isSupportedLocale, loadLocale, localeFromPath, setLocale, t, tr } from './i18n.js';
import { catalogueSearchText, syncCatalogueFilters } from './catalogue-filters.js';
import { videoCollections, videoCreators } from './lore-videos.js';
import { activateVideoFacade } from './videos-embed.js';

const pathLocale = localeFromPath(location.pathname);
const docLocale = document.documentElement.lang;
const locale = pathLocale !== 'en' ? pathLocale : (isSupportedLocale(docLocale) ? docLocale : 'en');
setLocale(locale);
const localeReady = locale === 'en' ? Promise.resolve() : loadLocale(locale, ['core', 'videos']);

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

// Keep the original play button and series badge when closing a player.
let player;
function stopVideo(restoreFocus = false) {
  if (!player) return;
  const { frame, preview, closeButton, button } = player;
  frame.replaceChildren(...preview);
  delete frame.dataset.loaded;
  closeButton.remove();
  player = undefined;
  if (restoreFocus) button.focus({ preventScroll: true });
}

main?.addEventListener('click', event => {
  const button = event.target.closest('.yt-play-button');
  if (!button) return;
  stopVideo();
  const frame = button.closest('.yt-facade');
  const preview = [...frame.children];
  if (!activateVideoFacade(button)) return;
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'videos-close-player';
  closeButton.textContent = controls?.dataset.closePlayer || 'Close video player';
  closeButton.addEventListener('click', () => stopVideo(true));
  frame.before(closeButton);
  player = { frame, preview, closeButton, button };
  closeButton.focus({ preventScroll: true });
});

if (controls) {
  const search = controls.querySelector('#videos-search');
  const groupSelect = controls.querySelector('#videos-group');
  const status = controls.querySelector('.videos-status');
  const creatorButtons = [...controls.querySelectorAll('[data-creator-filter]')];
  const topicButtons = [...controls.querySelectorAll('[data-topic-filter]')];
  const shelvesContainer = document.querySelector('.videos-shelves');
  const jumps = document.querySelector('.videos-hero nav');
  const empty = document.querySelector('.videos-empty');

  const cards = [...shelvesContainer.querySelectorAll('[data-video-card]')].map(node => ({
    node,
    creator: node.dataset.creator,
    collection: node.dataset.collection,
    topics: JSON.parse(node.dataset.topics || '[]'),
    search: catalogueSearchText(node.dataset.search),
  }));

  let activeCreator = 'all';
  let activeTopic = 'all';
  let renderedGroup = 'collection';

  function syncUrl() {
    const section = location.hash && document.getElementById(location.hash.slice(1));
    const invalidGroupHash = location.hash && !section
      && [...videoCreators, ...videoCollections].some(group => `#${group.id}` === location.hash);
    syncCatalogueFilters({
      creator: activeCreator === 'all' ? '' : activeCreator,
      topic: activeTopic === 'all' ? '' : activeTopic,
      group: groupSelect.value === 'collection' ? '' : groupSelect.value,
      q: search.value.trim(),
    }, { hash: invalidGroupHash || section?.hidden ? '' : undefined });
  }

  function regroup(mode) {
    if (player && shelvesContainer.contains(player.frame)) stopVideo();
    const groups = mode === 'creator' ? videoCreators : videoCollections;
    const fragment = document.createDocumentFragment();
    const links = [];
    for (const meta of groups) {
      const key = meta.id;
      const items = cards.filter(card => card[mode] === key);
      if (!items.length) continue;
      const section = document.createElement('section');
      section.id = key;
      section.className = 'videos-section';
      section.setAttribute('aria-labelledby', `${key}-title`);

      const head = document.createElement('div');
      head.className = 'videos-section-head';
      const h2 = document.createElement('h2');
      h2.id = `${key}-title`;
      h2.textContent = tr(meta.title || meta.name, locale);
      const desc = document.createElement('p');
      desc.textContent = tr(meta.description || meta.tagline, locale);
      head.append(h2, desc);

      const ul = document.createElement('ul');
      ul.className = 'videos-grid';
      ul.append(...items.map(item => item.node));
      section.append(head, ul);
      fragment.append(section);

      const link = document.createElement('a');
      link.href = `#${key}`;
      link.textContent = h2.textContent;
      links.push(link);
    }

    shelvesContainer.replaceChildren(fragment);
    jumps.replaceChildren(...links);
    jumps.setAttribute('aria-label', tr(mode === 'creator' ? 'Creator' : 'Video collections', locale));
    renderedGroup = mode;
  }

  function render() {
    // Reparenting a live iframe resets it. Keep matching cards in place while typing.
    if (renderedGroup !== groupSelect.value) regroup(groupSelect.value);
    const terms = catalogueSearchText(search.value).split(/\s+/).filter(Boolean);
    const visibleGroups = new Set();
    let count = 0;
    for (const card of cards) {
      const show = (activeCreator === 'all' || card.creator === activeCreator) &&
        (activeTopic === 'all' || card.topics.includes(activeTopic)) &&
        terms.every(term => card.search.includes(term));
      if (!show && player && card.node.contains(player.frame)) stopVideo();
      card.node.hidden = !show;
      if (show) {
        visibleGroups.add(card[renderedGroup]);
        count++;
      }
    }
    for (const section of shelvesContainer.children) section.hidden = !visibleGroups.has(section.id);
    for (const link of jumps.children) link.hidden = !visibleGroups.has(link.hash.slice(1));
    jumps.hidden = count === 0;
    status.textContent = count === 1
      ? formatTpl('videos.countOne', '1 video', { count: 1 })
      : formatTpl('videos.count', '{count} videos', { count });
    empty.hidden = count > 0;

    for (const btn of creatorButtons) btn.setAttribute('aria-pressed', String(btn.dataset.creatorFilter === activeCreator));
    for (const btn of topicButtons) btn.setAttribute('aria-pressed', String(btn.dataset.topicFilter === activeTopic));
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const creator = params.get('creator');
    const topic = params.get('topic');
    const group = params.get('group');
    const fragment = location.hash.slice(1);
    activeCreator = creatorButtons.some(b => b.dataset.creatorFilter === creator) ? creator : 'all';
    activeTopic = topicButtons.some(b => b.dataset.topicFilter === topic) ? topic : 'all';
    groupSelect.value = group === 'creator' || (!group && videoCreators.some(entry => entry.id === fragment)) ? 'creator' : 'collection';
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
  localeReady.then(() => render());
  // A creator group is built asynchronously. The browser may have already
  // attempted the initial fragment jump before the section existed.
  if (location.hash && groupSelect.value === 'creator') {
    requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' }));
  }
}
