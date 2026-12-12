const copyButton = document.querySelector('[data-quest-copy]');
if (copyButton && navigator.clipboard?.writeText) {
  const status = copyButton.parentElement.querySelector('[role="status"]');
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(copyButton.dataset.questCopy);
      status.textContent = copyButton.dataset.copySuccess;
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(copyButton.parentElement.querySelector('code'));
      selection.removeAllRanges();
      selection.addRange(range);
    }
  });
}
