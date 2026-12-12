export const art = file => `/src/${file}.webp`;
export const tourArt = file => art(`audio-tours/art/${file}`);
export const link = (label, url) => ({ label, url });
export const objective = (text, achievementId) => ({ text, achievementId });
