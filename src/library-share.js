const share = document.querySelector('.book-share');

if (share) {
  const button = share.querySelector('button');
  const status = share.querySelector('[role="status"]');
  const selection = share.querySelector('input');
  const url = document.querySelector('link[rel="canonical"]').href;
  const title = document.querySelector('main h1').textContent;
  share.hidden = false;

  button.addEventListener('click', async () => {
    status.textContent = '';
    selection.hidden = true;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copied.';
    } catch {
      selection.value = url;
      selection.hidden = false;
      selection.focus();
      selection.select();
      status.textContent = 'Link selected. Use your device’s copy command.';
    }
  });
}
