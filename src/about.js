const dialog = document.querySelector('#about-dialog');
let opener;

for (const button of document.querySelectorAll('.about-open')) {
  button.addEventListener('click', () => {
    opener = button;
    dialog.showModal();
  });
}

dialog.addEventListener('close', () => opener?.focus());

dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
