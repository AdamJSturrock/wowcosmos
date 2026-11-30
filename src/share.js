import { socialDestination, socialPath } from './social-catalog.js';

function composeUrl(endpoint, parameters) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(parameters);
  return url.href;
}

export function sharePayload(entry, origin) {
  const path = socialPath(entry);
  const url = new URL(path, origin).href;
  const title = path === '/' ? 'WoWCosmos' : `${entry.title} · WoWCosmos`;
  const caption = path === '/' ? 'Explore the Warcraft cosmos in WoWCosmos.' : `Explore ${entry.title} in WoWCosmos.`;
  const tags = entry.hashtags.map(tag => `#${tag}`).join(' ');
  const post = [caption, url, tags].join('\n');
  return {
    url, title, post, tags, nativeText: [caption, tags].join('\n'),
    x: composeUrl('https://twitter.com/intent/tweet', { text: caption, url, hashtags: entry.hashtags.join(',') }),
    bluesky: composeUrl('https://bsky.app/intent/compose', { text: post }),
    reddit: composeUrl('https://www.reddit.com/submit', { url, title }),
  };
}

export function createAtlasShare(index, mapShell, getHash) {
  const footer = index.querySelector('.index-footer');
  const root = index.querySelector('.atlas-share');
  const toggle = root.querySelector('.atlas-share-toggle');
  const panel = root.querySelector('.atlas-share-panel');
  const title = root.querySelector('.atlas-share-title');
  const tags = root.querySelector('.atlas-share-tags');
  const status = root.querySelector('.atlas-share-status');
  const selection = root.querySelector('.atlas-share-selection');
  const native = root.querySelector('[data-share="native"]');
  const links = Array.from(root.querySelectorAll('a[data-share]'));
  let current;

  native.hidden = typeof navigator.share !== 'function';
  root.hidden = false;

  function resetFeedback() {
    status.textContent = '';
    selection.hidden = true;
    selection.value = '';
  }

  function refresh() {
    if (panel.hidden) return;
    const entry = socialDestination(getHash());
    const payload = sharePayload(entry, location.origin);
    if (payload.url === current?.url) return;
    current = payload;
    title.textContent = entry.title;
    tags.textContent = payload.tags;
    for (const link of links) link.href = payload[link.dataset.share];
    resetFeedback();
  }

  function close(restoreFocus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    current = undefined;
    if (restoreFocus) toggle.focus({ preventScroll: true });
    resetFeedback();
  }

  function move(indexOpen) {
    if (indexOpen === (root.parentElement === index)) return;
    const hadFocus = root.contains(document.activeElement);
    close();
    if (indexOpen) footer.before(root);
    else mapShell.append(root);
    if (hadFocus) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', () => {
    if (!panel.hidden) {
      close();
      return;
    }
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    refresh();
  });

  async function copy(key, message) {
    const payload = current;
    const value = payload[key];
    try {
      await navigator.clipboard.writeText(value);
      if (current !== payload) return;
      resetFeedback();
      status.textContent = message;
    } catch {
      if (current !== payload) return;
      selection.value = value;
      selection.hidden = false;
      selection.focus();
      selection.select();
      status.textContent = 'Text selected. Use your device’s copy command.';
    }
  }

  root.querySelector('[data-share="link"]').addEventListener('click', () => copy('url', 'Link copied.'));
  root.querySelector('[data-share="post"]').addEventListener('click', () => copy('post', 'Post copied.'));
  native.addEventListener('click', async () => {
    const payload = current;
    try {
      await navigator.share({ title: payload.title, text: payload.nativeText, url: payload.url });
      if (current === payload) close(true);
    } catch (error) {
      if (current === payload && error.name !== 'AbortError') {
        status.textContent = 'Couldn’t open device sharing. Try Copy link.';
      }
    }
  });

  document.addEventListener('pointerdown', event => {
    if (!root.contains(event.target)) close();
  });
  root.addEventListener('focusout', event => {
    if (event.relatedTarget && !root.contains(event.relatedTarget)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  }, { capture: true });

  return { close, move, refresh };
}
