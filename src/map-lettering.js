// Generated repair pixels are registered to the original map and limited to the title glyphs.
const repairs = {
  kalimdor: new URL('./kalimdor-title-repair.webp', import.meta.url).href,
  'eastern-kingdoms': new URL('./kingdoms-title-repair.webp', import.meta.url).href,
};

export function continentTitleRepair(edition, region) {
  return edition === 'forever' || edition === 'classic' ? repairs[region] : undefined;
}

export function applyContinentTitleRepair(canvas, repair) {
  const context = canvas.getContext('2d');
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.drawImage(repair, 0, 0, canvas.width, canvas.height);
  context.restore();
}
