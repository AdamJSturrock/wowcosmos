// Shared Social Platform Intent Links, Image Export, Clipboard & Native Share Helpers
// Used by Who's That Raid Boss?! (/boss-quiz/) and WoWGuesser (/wowguesser/)

function composeIntentUrl(endpoint, params) {
  const url = new URL(endpoint);
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null && String(value).trim() !== '') {
      search.set(key, String(value));
    }
  }
  url.search = search.toString();
  return url.href;
}

function stripUrlFromText(text, url) {
  if (!text) return '';
  if (!url) return String(text).trim();
  return String(text)
    .split(url)
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function clipText(text, maxChars) {
  // Preserve the existing UTF-16 length budget without cutting a surrogate pair.
  return text.slice(0, maxChars).replace(/[\uD800-\uDBFF]$/, '');
}

function clampPostText(body, url, maxChars) {
  const cleanUrl = String(url || '').trim();
  const cleanBody = stripUrlFromText(body, cleanUrl);
  if (!cleanUrl) return clipText(cleanBody, maxChars);
  const suffix = `\n\n${cleanUrl}`;
  const budget = Math.max(0, maxChars - suffix.length);
  if (cleanBody.length <= budget) {
    return cleanBody ? `${cleanBody}${suffix}` : cleanUrl;
  }
  const clipped = budget > 1 ? `${clipText(cleanBody, budget - 1).trimEnd()}…` : '';
  return clipped ? `${clipped}${suffix}` : cleanUrl;
}

/**
 * Build direct 1-click social platform share URLs + Discord Markdown + Web Share payload
 * for any game match summary. Zero DOM dependencies so it runs in browser and Node tests.
 */
export function buildSocialShareLinks({
  title = '',
  text = '',
  shortText = '',
  url = '',
  hashtags = [],
  discordText = '',
} = {}) {
  const cleanTitle = String(title || '').trim();
  const cleanUrl = String(url || '').trim();
  const cleanTags = (Array.isArray(hashtags) ? hashtags : [])
    .map((t) => String(t || '').replace(/^#+/, '').replace(/[^a-zA-Z0-9_]/g, ''))
    .filter(Boolean);
  const tagLine = cleanTags.map((t) => `#${t}`).join(' ');

  const textWithoutUrl = stripUrlFromText(shortText || text, cleanUrl);
  const fullWithoutUrl = stripUrlFromText(text || shortText, cleanUrl);

  // X counts any URL as 23 chars; reserve space for URL + hashtags + spacing
  const xTagBudget = cleanTags.length ? cleanTags.reduce((sum, t) => sum + t.length + 2, 1) : 0;
  const xTextBudget = Math.max(80, 280 - (cleanUrl ? 24 : 0) - xTagBudget);
  const xText = textWithoutUrl.length <= xTextBudget
    ? textWithoutUrl
    : `${clipText(textWithoutUrl, xTextBudget - 1).trimEnd()}…`;

  // Bluesky has a 300-grapheme limit; include full card + optional tags + link within budget
  const bskyBodyWithTags = tagLine && (fullWithoutUrl.length + tagLine.length + (cleanUrl ? cleanUrl.length + 4 : 2) <= 296)
    ? `${fullWithoutUrl}\n${tagLine}`
    : fullWithoutUrl;
  const blueskyPost = clampPostText(bskyBodyWithTags, cleanUrl, 298);

  const combinedText = cleanUrl
    ? (fullWithoutUrl ? `${fullWithoutUrl}\n\n${cleanUrl}` : cleanUrl)
    : fullWithoutUrl;

  const threadsPost = clampPostText(
    tagLine ? `${fullWithoutUrl}\n${tagLine}` : fullWithoutUrl,
    cleanUrl,
    495,
  );

  const discordPayload = String(discordText || '').trim()
    || (cleanTitle ? `**${cleanTitle}**\n${combinedText}` : combinedText);

  return {
    x: composeIntentUrl('https://x.com/intent/tweet', {
      text: xText,
      url: cleanUrl,
      hashtags: cleanTags.join(','),
    }),
    bluesky: composeIntentUrl('https://bsky.app/intent/compose', {
      text: blueskyPost,
    }),
    reddit: composeIntentUrl('https://www.reddit.com/submit', {
      url: cleanUrl,
      title: cleanTitle || textWithoutUrl.split('\n')[0] || 'WoWCosmos Results',
    }),
    threads: composeIntentUrl('https://www.threads.net/intent/post', {
      text: threadsPost,
    }),
    facebook: composeIntentUrl('https://www.facebook.com/sharer/sharer.php', {
      u: cleanUrl,
      quote: textWithoutUrl,
    }),
    whatsapp: composeIntentUrl('https://wa.me/', {
      text: combinedText,
    }),
    telegram: composeIntentUrl('https://t.me/share/url', {
      url: cleanUrl,
      text: fullWithoutUrl,
    }),
    discord: discordPayload,
    native: {
      title: cleanTitle,
      text: fullWithoutUrl,
      url: cleanUrl,
    },
  };
}

/**
 * Returns true if the current browser supports writing PNG images to the clipboard.
 */
export function supportsClipboardImageCopy() {
  return Boolean(
    typeof globalThis.ClipboardItem === 'function'
    && typeof globalThis.navigator?.clipboard?.write === 'function',
  );
}

/**
 * Copies a PNG Blob (or Promise<Blob> / lazy () => Promise<Blob>) to the clipboard
 * using the Async Clipboard API. Passing a Promise<Blob> or factory calls
 * `navigator.clipboard.write([new ClipboardItem({ [mimeType]: promise })])`
 * synchronously inside the user gesture so Safari does not throw NotAllowedError.
 * Returns true on success, false otherwise.
 */
export async function copyImageBlobToClipboard(blobOrPromise, mimeType = 'image/png') {
  if (!blobOrPromise || !supportsClipboardImageCopy()) return false;
  try {
    const resolvedInput = typeof blobOrPromise === 'function' ? blobOrPromise() : blobOrPromise;
    if (!resolvedInput) return false;
    const isPromiseLike = typeof resolvedInput.then === 'function';
    const type = (!isPromiseLike && resolvedInput.type) || mimeType || 'image/png';
    const itemValue = isPromiseLike
      ? Promise.resolve(resolvedInput).then((blob) => {
          if (!blob) throw new Error('No image blob available');
          return blob;
        })
      : resolvedInput;
    await globalThis.navigator.clipboard.write([
      new globalThis.ClipboardItem({ [type]: itemValue }),
    ]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Triggers a client-side file download for a Blob.
 */
export function downloadBlobAsFile(blob, filename = 'wowcosmos-results.png') {
  if (!blob || typeof document === 'undefined' || typeof URL === 'undefined') return false;
  const objectUrl = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
}

/**
 * Returns true if Web Share API Level 2 supports sharing a PNG file on this device.
 */
export function supportsNativeFileShare(mimeType = 'image/png') {
  const nav = globalThis.navigator;
  if (!nav || typeof nav.share !== 'function' || typeof nav.canShare !== 'function' || typeof File !== 'function') {
    return false;
  }
  try {
    const probe = new File([new Uint8Array([137, 80, 78, 71])], 'scorecard.png', { type: mimeType });
    return Boolean(nav.canShare({ files: [probe] }));
  } catch {
    return false;
  }
}

/**
 * Shares an image File via the OS native share sheet (`navigator.share({ files })`).
 * Returns `'shared' | 'cancelled' | 'unsupported' | 'failed'`.
 */
export async function shareImageFileNatively({ file, title = '', text = '', url = '' } = {}) {
  const nav = globalThis.navigator;
  if (!file || !nav || typeof nav.share !== 'function') return 'unsupported';
  const payload = { files: [file] };
  if (title) payload.title = title;
  if (text) payload.text = text;
  if (url) payload.url = url;
  if (typeof nav.canShare === 'function') {
    try {
      if (!nav.canShare(payload)) {
        delete payload.url;
        if (!nav.canShare(payload)) return 'unsupported';
      }
    } catch {
      return 'unsupported';
    }
  }
  try {
    await nav.share(payload);
    return 'shared';
  } catch (err) {
    if (err?.name === 'AbortError') return 'cancelled';
    return 'failed';
  }
}

/**
 * Creates a live-region status announcer that deduplicates repeat strings with a
 * non-breaking space (\u00A0) so VoiceOver announces consecutive clicks reliably,
 * and clears stale text after `durationMs` without disabling trigger buttons.
 */
export function createStatusReporter(statusEl, durationMs = 3200) {
  let timerId = 0;
  let lastMessage = '';
  let revision = 0;
  return function report(rawMessage) {
    if (!statusEl) return;
    clearTimeout(timerId);
    const current = ++revision;
    let message = String(rawMessage || '').trim();
    if (!message) {
      statusEl.textContent = '';
      return;
    }
    if (message === lastMessage) {
      message += '\u00A0';
    }
    lastMessage = message;
    statusEl.textContent = '';
    const apply = () => {
      if (current === revision) statusEl.textContent = message;
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(apply);
    } else {
      apply();
    }
    timerId = setTimeout(() => {
      if (current === revision) {
        revision += 1;
        statusEl.textContent = '';
      }
    }, durationMs);
  };
}
