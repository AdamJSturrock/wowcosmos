const link = document.querySelector('[data-item-model-link]');

link?.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || typeof HTMLDialogElement === 'undefined') return;

  const dialog = document.createElement('dialog');
  dialog.className = 'item-model-dialog';
  dialog.setAttribute('aria-labelledby', 'item-model-dialog-title');

  const header = document.createElement('header');
  const title = document.createElement('h2');
  title.id = 'item-model-dialog-title';
  title.textContent = link.dataset.itemModelName;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.className = 'item-secondary-button';
  close.addEventListener('click', () => dialog.close());
  header.append(title, close);

  const frame = document.createElement('iframe');
  frame.title = `${link.dataset.itemModelName} in 3D`;
  frame.src = link.dataset.itemModelSrc;
  frame.allowFullscreen = true;

  const fullViewer = document.createElement('a');
  fullViewer.href = link.href;
  fullViewer.textContent = 'Open full Model Viewer';
  dialog.append(header, frame, fullViewer);
  document.body.append(dialog);

  try {
    dialog.showModal();
  } catch {
    dialog.remove();
    return;
  }
  event.preventDefault();
  dialog.addEventListener('close', () => {
    dialog.remove();
    link.focus();
  }, { once: true });
});
