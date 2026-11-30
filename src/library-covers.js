function showCover(image) {
  if (!image.naturalWidth) {
    image.remove();
    return;
  }
  const binding = image.closest('.book-cover');
  binding.style.setProperty('--cover-ratio', (image.naturalWidth / image.naturalHeight).toFixed(4));
  binding.setAttribute('data-cover-ready', '');
}

for (const image of document.querySelectorAll('.book-cover img')) {
  if (image.complete) showCover(image);
}

// Capture events for lazy-loaded covers and tiles copied into additional shelves.
document.addEventListener('load', event => {
  if (event.target instanceof HTMLImageElement && event.target.matches('.book-cover img')) showCover(event.target);
}, true);
document.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.matches('.book-cover img')) event.target.remove();
}, true);
