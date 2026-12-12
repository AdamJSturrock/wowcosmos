import { getLocale, tr } from './i18n.js';
import { atlasNavigationUrl, instanceBossSearch, instanceFloorSearch } from './atlas-url.js';
import { createLibraryLink } from './library-links.js';
import { socialDestination, socialPath } from './social-catalog.js';

const shareStrings = {
  fr: {
    homeCaption: 'Explorez le cosmos de Warcraft dans WoWCosmos.',
    placeCaption: name => `Explorez ${name} dans WoWCosmos.`,
    eventCaption: (patch, name) => `Revivez le patch ${patch} : ${name} dans WoWCosmos.`,
    'Text selected. Use your device’s copy command.': 'Texte sélectionné. Utilisez la commande de copie de votre appareil.',
    'Couldn’t open device sharing. Try Copy link.': 'Impossible d’ouvrir le partage de l’appareil. Essayez Copier le lien.',
  },
  es: {
    homeCaption: 'Explora el cosmos de Warcraft en WoWCosmos.',
    placeCaption: name => `Explora ${name} en WoWCosmos.`,
    eventCaption: (patch, name) => `Revive el parche ${patch}: ${name} en WoWCosmos.`,
    'Text selected. Use your device’s copy command.': 'Texto seleccionado. Usa el comando de copia de tu dispositivo.',
    'Couldn’t open device sharing. Try Copy link.': 'No se pudo abrir el menú de compartir. Prueba Copiar enlace.',
  },
  de: {
    homeCaption: 'Entdecke den Warcraft-Kosmos auf WoWCosmos.',
    placeCaption: name => `Entdecke ${name} auf WoWCosmos.`,
    eventCaption: (patch, name) => `Erlebe Patch ${patch}: ${name} erneut auf WoWCosmos.`,
    'Text selected. Use your device’s copy command.': 'Text markiert. Verwende den Kopierbefehl deines Geräts.',
    'Couldn’t open device sharing. Try Copy link.': 'Teilen konnte nicht geöffnet werden. Versuche Link kopieren.',
  },
  it: {
    homeCaption: 'Esplora il cosmo di Warcraft su WoWCosmos.',
    placeCaption: name => `Esplora ${name} su WoWCosmos.`,
    eventCaption: (patch, name) => `Rivivi la patch ${patch}: ${name} su WoWCosmos.`,
    'Text selected. Use your device’s copy command.': 'Testo selezionato. Usa il comando di copia del tuo dispositivo.',
    'Couldn’t open device sharing. Try Copy link.': 'Impossibile aprire la condivisione. Prova Copia link.',
  },
};

function shareUi(text, secondary, locale = getLocale()) {
  if (!locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  if (secondary) {
    const alt = tr(secondary, locale);
    if (alt !== secondary) return alt;
  }
  return shareStrings[locale]?.[text] || text;
}

function composeUrl(endpoint, parameters) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(parameters);
  return url.href;
}

export function sharePayload(entry, origin, locale = getLocale(), { floor, bossId } = {}) {
  const basePath = socialPath(entry);
  const search = instanceBossSearch(instanceFloorSearch('', floor), bossId);
  const path = atlasNavigationUrl(entry.hash, search, locale);
  const url = new URL(path, origin).href;
  const isHome = basePath === '/atlas/' || basePath === '/';
  const entryTitle = tr(entry.title, locale);
  const title = isHome
    ? 'WoWCosmos'
    : entry.launchEventId
      ? `${tr('Patch', locale)} ${entry.patch}: ${entryTitle} · WoWCosmos`
      : `${entryTitle} · WoWCosmos`;
  let caption;
  if (!locale || locale === 'en') {
    caption = isHome
      ? 'Explore the Warcraft cosmos in WoWCosmos.'
      : entry.launchEventId
        ? `Relive Patch ${entry.patch}: ${entry.title} in WoWCosmos.`
        : `Explore ${entry.title} in WoWCosmos.`;
  } else {
    const localized = shareStrings[locale];
    caption = isHome
      ? (tr('Explore the Warcraft cosmos in WoWCosmos.', locale) !== 'Explore the Warcraft cosmos in WoWCosmos.'
        ? tr('Explore the Warcraft cosmos in WoWCosmos.', locale) : localized?.homeCaption || 'Explore the Warcraft cosmos in WoWCosmos.')
      : entry.launchEventId
        ? (localized?.eventCaption(entry.patch, entryTitle) || `Relive Patch ${entry.patch}: ${entryTitle} in WoWCosmos.`)
        : (localized?.placeCaption(entryTitle) || `Explore ${entryTitle} in WoWCosmos.`);
  }
  const tags = entry.hashtags.map(tag => `#${tag}`).join(' ');
  const post = [caption, url, tags].join('\n');
  return {
    url, title, post, tags, nativeText: [caption, tags].join('\n'),
    x: composeUrl('https://twitter.com/intent/tweet', { text: caption, url, hashtags: entry.hashtags.join(',') }),
    bluesky: composeUrl('https://bsky.app/intent/compose', { text: post }),
    reddit: composeUrl('https://www.reddit.com/submit', { url, title }),
  };
}

export function createAtlasShare(root, getHash, getFloor = () => null, getBoss = () => null) {
  const toggle = root.querySelector('.atlas-share-toggle');
  const panel = root.querySelector('.atlas-share-panel');
  const tags = root.querySelector('.atlas-share-tags');
  const status = root.querySelector('.atlas-share-status');
  const selection = root.querySelector('.atlas-share-selection');
  const native = root.querySelector('[data-share="native"]');
  const links = Array.from(root.querySelectorAll('a[data-share]'));
  let current;

  root.querySelector('.lore-reading-actions').append(createLibraryLink());
  native.hidden = typeof navigator.share !== 'function';

  function resetFeedback() {
    status.textContent = '';
    selection.hidden = true;
    selection.value = '';
  }

  function refresh() {
    if (panel.hidden) return;
    const entry = socialDestination(getHash());
    const payload = sharePayload(entry, location.origin, getLocale(), { floor: getFloor(), bossId: getBoss() });
    if (payload.url === current?.url) return;
    current = payload;
    tags.textContent = payload.tags;
    for (const link of links) link.href = payload[link.dataset.share];
    resetFeedback();
  }

  function close(restoreFocus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    current = undefined;
    if (restoreFocus) toggle.focus();
    resetFeedback();
  }

  function mount(container) {
    if (root.parentElement === container) return;
    close();
    container.append(root);
  }

  toggle.addEventListener('click', () => {
    if (!panel.hidden) {
      close();
      return;
    }
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    refresh();
    panel.scrollIntoView({ block: 'nearest' });
  });

  async function copy(key, message, fallbackKey) {
    const payload = current;
    const value = payload[key];
    try {
      await navigator.clipboard.writeText(value);
      if (current !== payload) return;
      resetFeedback();
      status.textContent = shareUi(message, fallbackKey);
    } catch {
      if (current !== payload) return;
      selection.value = value;
      selection.hidden = false;
      selection.focus();
      selection.select();
      status.textContent = shareUi('Text selected. Use your device’s copy command.');
    }
  }

  root.querySelector('[data-share="link"]').addEventListener('click', () => copy('url', 'Link copied.', 'Link copied'));
  root.querySelector('[data-share="post"]').addEventListener('click', () => copy('post', 'Post copied.', 'Post copied'));
  native.addEventListener('click', async () => {
    const payload = current;
    try {
      await navigator.share({ title: payload.title, text: payload.nativeText, url: payload.url });
      if (current === payload) close(true);
    } catch (error) {
      if (current === payload && error.name !== 'AbortError') {
        status.textContent = shareUi('Couldn’t open device sharing. Try Copy link.');
      }
    }
  });

  document.addEventListener('pointerdown', event => {
    if (!root.contains(event.target)) close();
  });
  root.addEventListener('focusout', event => {
    if (event.relatedTarget && !root.contains(event.relatedTarget)) close();
  });
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  });

  return { close, mount, refresh };
}
