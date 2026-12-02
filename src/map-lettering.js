// Generated repair pixels are registered to the original map and limited to the title glyphs.
const repairs = {
  kalimdor: new URL('./kalimdor-title-repair.webp', import.meta.url).href,
  'eastern-kingdoms': new URL('./kingdoms-title-repair.webp', import.meta.url).href,
};

// The localized Eastern Kingdoms charts expose the inlet covered by the English title.
// https://wow.zamimg.com/images/wow/maps/zhcn/original/-3.jpg
const retailRepairs = {
  'eastern-kingdoms': new URL('./retail-kingdoms-title-repair.webp', import.meta.url).href,
  kalimdor: new URL('./retail-kalimdor-title-repair.webp', import.meta.url).href,
};

const tbcRepairs = {
  'eastern-kingdoms': new URL('./tbc-kingdoms-title-repair.webp', import.meta.url).href,
  kalimdor: new URL('./tbc-kalimdor-title-repair.webp', import.meta.url).href,
};

export function continentTitleRepair(edition, region, profile) {
  if (profile === 'tbc') return tbcRepairs[region];
  // Post-Cataclysm retail Kalimdor & Eastern Kingdoms use textless AdventureMap artwork.
  if (edition === 'retail') return undefined;
  return edition === 'forever' || edition === 'classic' ? repairs[region] : undefined;
}

export function applyContinentTitleRepair(canvas, repair) {
  const context = canvas.getContext('2d');
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.drawImage(repair, 0, 0, canvas.width, canvas.height);
  context.restore();
}
