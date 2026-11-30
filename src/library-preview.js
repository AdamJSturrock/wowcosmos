const link = document.querySelector('.library-preview-open');
const dialog = document.querySelector('dialog.library-preview');

if (link && dialog?.showModal) {
  const viewer = dialog.querySelector('.library-preview-viewer');
  const status = dialog.querySelector('.library-preview-status');
  let dispose;

  link.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const google = link.dataset.previewProvider === 'google';
    const source = new URL(link.href);
    if (google) {
      const id = source.searchParams.get('id');
      if (!id) return;
      source.search = new URLSearchParams({ id, lpg: 'PP1', pg: 'PP1', output: 'embed' });
    }

    event.preventDefault();
    if (dialog.open) return;
    dispose?.();
    dialog.showModal();
    viewer.hidden = false;
    viewer.setAttribute('aria-busy', 'true');
    status.textContent = 'Loading preview…';

    const frame = document.createElement('iframe');
    frame.className = 'library-preview-content';
    frame.title = google ? 'Google Books preview' : 'Publisher’s book preview';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const timer = setTimeout(unavailable, 14000);

    function complete(message = '') {
      clearTimeout(timer);
      viewer.removeAttribute('aria-busy');
      status.textContent = message;
      viewer.hidden = Boolean(message);
      if (message) frame.remove();
    }

    function unavailable() {
      complete('Preview unavailable here. Open it at the source.');
    }

    frame.addEventListener('load', () => complete(), { once: true });
    frame.addEventListener('error', unavailable, { once: true });
    frame.src = source.href;
    viewer.replaceChildren(frame);
    dispose = () => {
      clearTimeout(timer);
      frame.remove();
    };
  });

  dialog.addEventListener('close', () => {
    if (!dialog.open) dispose?.();
  });
}
