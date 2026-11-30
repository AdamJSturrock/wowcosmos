function useOriginalCover(image) {
  const original = image.dataset.coverOriginal;
  if (!original) {
    image.remove();
    return;
  }
  delete image.dataset.coverOriginal;
  image.removeAttribute('srcset');
  image.removeAttribute('sizes');
  if (image.dataset.coverCrop) image.setAttribute('style', image.dataset.coverCrop);
  image.src = original;
}

function showCover(image) {
  if (!image.naturalWidth) {
    useOriginalCover(image);
    return;
  }
  const binding = image.closest('.book-cover');
  if (!binding.style.getPropertyValue('--cover-ratio')) {
    binding.style.setProperty('--cover-ratio', (image.naturalWidth / image.naturalHeight).toFixed(5));
  }
  binding.setAttribute('data-cover-ready', '');
}

document.addEventListener('load', event => {
  if (event.target instanceof HTMLImageElement && event.target.matches('.book-cover img')) showCover(event.target);
}, true);
document.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.matches('.book-cover img')) useOriginalCover(event.target);
}, true);

for (const image of document.querySelectorAll('.book-cover img')) {
  if (image.complete) showCover(image);
}
