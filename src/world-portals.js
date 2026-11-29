import { midnightPortalLinks } from './midnight-offworld.js';

export const ancientBough = {
  id: 'ancient-bough-entrance',
  name: 'Ancient Bough · Emerald Dream',
  destination: 'emerald-dream',
  zone: 'ohnahran-plains',
  anchor: [.1864, .5184],
};

export const worldPortalLinks = {
  ...midnightPortalLinks,
  'dragon-isles': [ancientBough],
  'ohnahran-plains': [ancientBough],
};
