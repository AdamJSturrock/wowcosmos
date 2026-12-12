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

const copyButton = document.querySelector('[data-news-copy]');
if (copyButton && navigator.clipboard?.writeText) {
  const waypoint = document.getElementById('hyjal-waypoint');
  const status = document.getElementById('hyjal-copy-status');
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
