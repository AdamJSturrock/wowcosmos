export const GITHUB_NEW_ISSUE_URL = 'https://github.com/AdamJSturrock/wowcosmos/issues/new';

export const FACT_CHECKS = [
  '“Isn’t Falstad dead? No, he survived, and in fact he was the leader of Aerie Peak in World of Warcraft through Vanilla, TBC, and Wrath…”',
  '“Well, ackchually, Chronicle Vol. 3 retconned that flight path three patches ago. I brought color-coded sticky notes.”',
  '“Excuse me, the Exodar crashed on Azuremyst Isle, not Bloodmyst Isle. Please check page 142 of the atlas.”',
  '“Ackchually, Dalaran was in Hillsbrad Foothills before Wrath, Crystalsong Forest in Wrath, and the Broken Isles in Legion. Keep up!”',
  '“Wait a second. Why is Mankrik’s wife still missing from this coordinate? Opening a priority GitHub ticket immediately.”',
  '“Um, ackchually, Sargeras shattered Mardum BEFORE forming the Burning Legion. Don’t make me tap the Chronicle.”',
  '“Technically, the Twisting Nether transcends all realities, so a broken link is canonically a feature… still filing a bug though.”',
  '“Hold on, shouldn’t Teldrassil be slightly more… on fire in this era? Checking my BlizzCon lanyard notes.”',
  '“Ackchually, it’s pronounced ‘Kael’thas Sunstrider’ and that raid entrance pin is two yards east of the summoning stone.”',
  '“My brass scribe just flagged a missing tooltip. Have you tried turning the Azeroth globe off and on again?”',
];

const reportIntro = 'Spotted a lore retcon, misplaced raid pin, broken portal, or missing 3D shoulder pad? Step up to the mic and file an issue on GitHub so we can fix it.';
const correctionIntro = 'Copy the page, record, and game edition for a correction.';
const correctionContexts = new WeakMap();
const contextValue = /^[a-z0-9][a-z0-9_-]{0,79}$/i;
const locationKeys = ['edition', 'boss', 'floor', 'quest', 'difficulty'];

export function formatCorrectionDetails(href, { entity, edition } = {}) {
  if (!contextValue.test(entity || '')) return '';
  const current = new URL(href);
  if (!['https:', 'http:'].includes(current.protocol)) return '';
  const page = new URL(current.origin);
  page.pathname = current.pathname;
  for (const key of locationKeys) {
    const value = current.searchParams.get(key);
    if (contextValue.test(value || '')) page.searchParams.set(key, value);
  }
  if (contextValue.test(current.hash.slice(1))) page.hash = current.hash;
  return [
    `Page: ${page.href}`,
    `Record: ${entity}`,
    contextValue.test(edition || '') && `Edition: ${edition}`,
    '',
    'What should change?',
  ].filter(line => line !== false).join('\n');
}

let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (typeof window === 'undefined' || !window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return typeof window !== 'undefined' && Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

const pendingCloses = new WeakMap();

async function closeDialog(dialog) {
  if (!dialog.open || dialog.hasAttribute('data-closing')) return;
  if (!supportsTopLayerExit()) {
    const closing = Symbol();
    pendingCloses.set(dialog, closing);
    dialog.setAttribute('data-closing', '');
    const animations = typeof dialog.getAnimations === 'function'
      ? dialog.getAnimations({ subtree: true })
      : [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 400)),
      ]);
    }
    if (pendingCloses.get(dialog) !== closing) return;
    pendingCloses.delete(dialog);
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

let stylesheetPromise;
function ensureStylesheet() {
  if (typeof document === 'undefined') return Promise.resolve();
  const existing = document.querySelector(
    'link[href*="/src/report-issue.css"], link[href*="/src/atlas-bundle.css"]',
  );
  if (stylesheetPromise) return stylesheetPromise;
  if (existing) return Promise.resolve();

  stylesheetPromise = new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/report-issue.css';
    link.onload = () => resolve();
    link.onerror = () => {
      link.remove();
      stylesheetPromise = undefined;
      resolve();
    };
    document.head.append(link);
  });
  return stylesheetPromise;
}

export function createReportIssueDialog(doc = document) {
  const existing = doc.getElementById('report-issue-dialog');
  if (existing) return existing;

  const dialog = doc.createElement('dialog');
  dialog.id = 'report-issue-dialog';
  dialog.className = 'report-issue-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'report-issue-title');
  dialog.innerHTML = `
    <div class="ri-shell">
      <form class="ri-close-form" method="dialog">
        <button class="ri-close-btn" type="submit" aria-label="Close Report an Issue">×</button>
      </form>

      <figure class="ri-art-col">
        <span class="ri-meme-badge" aria-hidden="true">Well, Ackchyually…</span>
        <button
          type="button"
          class="ri-art-trigger"
          data-ri-poke
          aria-label="Poke the Red Shirt Guy Fact Checker for another Warcraft lore correction"
        >
          <img
            src="/src/report-issue-fact-checker.webp"
            alt="A passionate Wildhammer dwarf wearing a bright red collared shirt, round spectacles with a comedic lens glint, and a convention lanyard badge, raising one index finger at a BlizzCon-style microphone while clutching an overstuffed Warcraft lore tome beside a tiny panicked brass clockwork scribe."
            width="1200"
            height="896"
            loading="lazy"
            decoding="async"
          >
        </button>
        <figcaption class="ri-art-caption">Tip: click the Fact Checker to hear another pedantic lore note.</figcaption>
      </figure>

      <div class="ri-copy-col">
        <p class="ri-kicker"><span class="ri-kicker-dot" aria-hidden="true"></span>Wildhammer Fact-Check Desk</p>
        <h2 id="report-issue-title">Channel Your Inner Red Shirt Guy</h2>
        <p class="ri-lead" data-ri-intro>${reportIntro}</p>

        <div class="ri-quote-box" role="status" aria-live="polite">
          <span class="ri-quote-meta" data-ri-quote-meta>Fact-Checker’s Note #1</span>
          <p class="ri-quote-text" data-ri-quote-text>${FACT_CHECKS[0]}</p>
        </div>

        <div class="ri-status" data-ri-achievement-status role="status"></div>
        <div class="ri-achievement" data-ri-achievement hidden>
          <img src="/src/ach-icon-scroll.webp" alt="" width="38" height="38" loading="lazy" decoding="async">
          <div>
            <span class="ri-achievement-eyebrow">Achievement Earned · 10 pts</span>
            <strong class="ri-achievement-title">Wildhammer Fact Checker</strong>
            <span class="ri-achievement-desc">Corrected the atlas cartographers with a red shirt and an alarming stack of sticky notes.</span>
          </div>
        </div>

        <div class="ri-actions">
          <a
            class="ri-primary-btn"
            data-ri-public-issue
            href="${GITHUB_NEW_ISSUE_URL}"
            target="_blank"
            rel="noopener noreferrer"
            autofocus
          >
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38l-.01-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/>
            </svg>
            <span>Report Issue on GitHub</span>
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6.5 3.5h6v6M12.5 3.5l-7 7"/>
            </svg>
          </a>
          <button type="button" class="ri-ghost-btn" data-ri-next-quote>
            <span aria-hidden="true">☝️</span>
            <span>Another “Ackchyually”</span>
          </button>
        </div>

        <div class="ri-coord-bar" data-ri-coord-bar>
          <span class="ri-coord-meta">
            <span>Coordinate:</span>
            <code data-ri-coord>/</code>
          </span>
          <button type="button" class="ri-copy-btn" data-ri-copy>Copy link</button>
        </div>
        <textarea class="ri-link-fallback" readonly aria-label="Text to copy" data-ri-link-fallback hidden></textarea>
        <div class="ri-status" data-ri-copy-status role="status"></div>
      </div>
    </div>
  `;

  let quoteIndex = 0;
  let pokeCount = 0;

  const pokeBtn = dialog.querySelector('[data-ri-poke]');
  const nextQuoteBtn = dialog.querySelector('[data-ri-next-quote]');
  const quoteMeta = dialog.querySelector('[data-ri-quote-meta]');
  const quoteText = dialog.querySelector('[data-ri-quote-text]');
  const achievement = dialog.querySelector('[data-ri-achievement]');
  const achievementStatus = dialog.querySelector('[data-ri-achievement-status]');
  const copyBtn = dialog.querySelector('[data-ri-copy]');
  const copyStatus = dialog.querySelector('[data-ri-copy-status]');
  const fallbackLink = dialog.querySelector('[data-ri-link-fallback]');

  const cycleQuote = (wiggle = true) => {
    quoteIndex = (quoteIndex + 1) % FACT_CHECKS.length;
    pokeCount += 1;
    if (quoteMeta) quoteMeta.textContent = `Fact-Checker’s Note #${pokeCount + 1}`;
    if (quoteText) quoteText.textContent = FACT_CHECKS[quoteIndex];
    if (achievement && pokeCount === 3) {
      achievement.hidden = false;
      achievementStatus.textContent = 'Achievement earned. Wildhammer Fact Checker.';
    }
    if (wiggle && pokeBtn) {
      pokeBtn.dataset.poked = 'false';
      void pokeBtn.offsetWidth;
      pokeBtn.dataset.poked = 'true';
    }
  };

  pokeBtn?.addEventListener('click', () => cycleQuote(true));
  nextQuoteBtn?.addEventListener('click', () => cycleQuote(true));

  const copyTextFallback = (text) => {
    if (typeof document === 'undefined' || !document.body) return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    // Everything outside showModal() is inert, including form controls.
    dialog.append(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    let ok = false;
    try {
      ok = Boolean(document.execCommand?.('copy'));
    } catch {
      ok = false;
    } finally {
      textarea.remove();
      copyBtn.focus({ preventScroll: true });
    }
    return ok;
  };

  let copyResetTimer;
  copyBtn?.addEventListener('click', async () => {
    const context = correctionContexts.get(dialog);
    const text = context || (typeof window !== 'undefined' ? window.location.href : '');
    if (!text) return;
    copyStatus.textContent = '';
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        copied = true;
      } else {
        copied = copyTextFallback(text);
      }
    } catch {
      copied = copyTextFallback(text);
    }
    if (!dialog.open || correctionContexts.get(dialog) !== context) return;
    copyBtn.textContent = copied ? 'Copied!' : 'Copy failed';
    fallbackLink.hidden = copied;
    if (!copied) {
      fallbackLink.value = text;
      fallbackLink.focus();
      fallbackLink.select();
    }
    copyStatus.textContent = copied ? (context ? 'Correction details copied.' : 'Link copied.')
      : (context ? 'Copy failed. You can copy the details from the text field.'
        : 'Copy failed. You can copy the link from the text field.');
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      if (correctionContexts.get(dialog) === context) {
        copyBtn.textContent = context ? 'Copy correction details' : 'Copy link';
      }
    }, 1800);
  });

  // Route native cancel (Esc / closedby light dismiss) through smooth exit fallback when needed.
  dialog.addEventListener('cancel', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeDialog(dialog);
    }
  });

  dialog.querySelector('form[method="dialog"]')?.addEventListener('submit', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeDialog(dialog);
    }
  });

  // Reset returnValue on close so stale values never leak across openings.
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
    pendingCloses.delete(dialog);
    dialog.removeAttribute('data-closing');
    if (fallbackLink) fallbackLink.hidden = true;
  });

  // Safari fallback for closedby="any": require both pointerdown & pointerup outside the dialog box.
  if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let press;
    dialog.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      press = outside(e) ? { id: e.pointerId, x: e.clientX, y: e.clientY } : undefined;
    });
    dialog.addEventListener('pointerup', (e) => {
      if (!press || !e.isPrimary || e.pointerId !== press.id || e.button !== 0) return;
      const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8;
      press = undefined;
      if (!moved && outside(e)) closeDialog(dialog);
    });
    dialog.addEventListener('pointercancel', (e) => {
      if (press?.id === e.pointerId) press = undefined;
    });
  }

  doc.body.append(dialog);
  return dialog;
}

export async function openReportIssueModal(context) {
  if (typeof document === 'undefined' || !document.body) return null;

  await ensureStylesheet();
  // Close any open non-report dialog (e.g. About dialog) before opening so modals never stack.
  for (const openDialog of document.querySelectorAll('dialog[open]')) {
    if (openDialog.id !== 'report-issue-dialog') {
      try { openDialog.close(); } catch {}
    }
  }

  const dialog = createReportIssueDialog(document);
  const details = context && typeof window !== 'undefined' ? formatCorrectionDetails(window.location.href, context) : '';
  if (details) correctionContexts.set(dialog, details);
  else correctionContexts.delete(dialog);
  const publicIssue = dialog.querySelector('[data-ri-public-issue]');
  if (publicIssue) publicIssue.hidden = Boolean(details);
  const intro = dialog.querySelector('[data-ri-intro]');
  if (intro) intro.textContent = details ? correctionIntro : reportIntro;
  const copy = dialog.querySelector('[data-ri-copy]');
  if (copy) copy.textContent = details ? 'Copy correction details' : 'Copy link';
  const status = dialog.querySelector('[data-ri-copy-status]');
  if (status) status.textContent = '';
  const fallback = dialog.querySelector('[data-ri-link-fallback]');
  if (fallback) fallback.hidden = true;
  const coordEl = dialog.querySelector('[data-ri-coord]');
  if (coordEl && typeof window !== 'undefined') {
    const loc = `${window.location.pathname}${window.location.search}${window.location.hash}` || '/';
    coordEl.textContent = loc;
    coordEl.title = window.location.href;
  }

  pendingCloses.delete(dialog);
  dialog.removeAttribute('data-closing');
  if (!dialog.open) dialog.showModal();
  return dialog;
}

let initialized = false;
export function initReportIssueModal() {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  // The report buttons' aria-controls must resolve before anyone opens the dialog.
  if (document.body) createReportIssueDialog(document);
  else document.addEventListener('DOMContentLoaded', () => createReportIssueDialog(document), { once: true });

  document.addEventListener('click', (event) => {
    const trigger = event.target?.closest?.('[data-open-report-issue]');
    if (!trigger) return;
    event.preventDefault();
    // If triggered inside an open popover (like #atlas-overflow), hide that popover cleanly.
    const parentPopover = trigger.closest('[popover]');
    if (parentPopover) {
      try { parentPopover.hidePopover?.(); } catch {}
    }
    openReportIssueModal({
      entity: trigger.dataset?.correctionEntity,
      edition: trigger.dataset?.correctionEdition,
    });
  });

  if (typeof window !== 'undefined') {
    window.openReportIssueModal = openReportIssueModal;
  }
}

if (typeof document !== 'undefined') {
  initReportIssueModal();
}
