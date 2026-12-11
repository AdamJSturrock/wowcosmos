// Only for browsers without native popovers. Menus keep their normal CSS,
// trigger semantics and toggle listeners without depending on a CDN script.
const menus = new WeakMap();

export function installPopoverFallback(trigger, popover) {
  if (!trigger || !popover) return;
  let triggers = menus.get(popover);
  if (!triggers) {
    if (typeof popover.showPopover === 'function') return;
    triggers = new Set();
    menus.set(popover, triggers);
    let opener;
    const open = () => popover.classList.contains(':popover-open');
    const change = (next, source) => {
      if (open() === next) return;
      if (next) opener = source;
      popover.classList.toggle(':popover-open', next);
      for (const button of triggers) button.setAttribute('aria-expanded', String(next));
      const event = new Event('toggle');
      event.newState = next ? 'open' : 'closed';
      popover.dispatchEvent(event);
    };
    popover.showPopover = options => change(true, options?.source);
    popover.hidePopover = () => change(false);
    popover.togglePopover = force => {
      change(typeof force === 'boolean' ? force : !open());
      return open();
    };
    document.addEventListener('click', event => {
      if (!open() || popover.contains(event.target)) return;
      for (const button of triggers) if (button.contains(event.target)) return;
      change(false);
    }, true);
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || !open()) return;
      const inside = popover.contains(document.activeElement);
      event.preventDefault();
      change(false);
      if (inside) opener?.focus({ preventScroll: true });
    });
  }
  if (triggers.has(trigger)) return;
  triggers.add(trigger);
  trigger.addEventListener('click', event => {
    if (event.defaultPrevented || !popover.hasAttribute('popover')) return;
    event.preventDefault();
    if (popover.classList.contains(':popover-open')) popover.hidePopover();
    else popover.showPopover({ source: trigger });
  });
}
