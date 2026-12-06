// WoWCosmos Observatory Brand Icon Registry
// Unified SVG icon system matching docs/BRAND.md:
// obsidian/silver/violet astrolabe observatory aesthetic, 1.6px stroke weight,
// currentColor inheritance, forced-colors safe, and accessible by default.

function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export const BRAND_ICONS = {
  pegman:
    '<circle cx="12" cy="5.5" r="2.6" class="wc-icon-fill"/>' +
    '<path d="M8.5 11.2c0-1.4 1.4-2.2 3.5-2.2s3.5.8 3.5 2.2v3.3h-1.6v6h-3.8v-6H8.5z"/>' +
    '<path d="M12 14.5v6"/>',

  'pegman-grab':
    '<circle cx="12" cy="5.2" r="2.5" class="wc-icon-fill"/>' +
    '<path d="M5.5 8.8 9.2 10.6h5.6l3.7-1.8"/>' +
    '<path d="M9.6 10.6v4.6l-1.8 5.2M14.4 10.6v4.6l1.8 5.2"/>' +
    '<path d="M9.6 14.8h4.8"/>',

  'compass-needle':
    '<polygon points="12,2.2 15.4,12 12,12 8.6,12" class="wc-icon-north" stroke-width="1.2"/>' +
    '<polygon points="12,21.8 15.4,12 12,12 8.6,12" class="wc-icon-south" stroke-width="1.2"/>' +
    '<circle cx="12" cy="12" r="1.6" class="wc-icon-pivot"/>',

  'terrain-3d':
    '<path d="M2.5 16.5 8.5 7l4.2 5.4 2.8-3.4 6 7.5"/>' +
    '<path d="M2.5 16.5 12 20.5l9.5-4"/>' +
    '<path d="M6.8 14.6 12 16.8l5.2-2.2" opacity="0.7"/>',

  recenter:
    '<circle cx="12" cy="12" r="6.5"/>' +
    '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>' +
    '<path d="M12 2.2v3M12 18.8v3M2.2 12h3M18.8 12h3"/>',

  'zoom-in':
    '<path d="M12 5v14M5 12h14"/>',

  'zoom-out':
    '<path d="M5 12h14"/>',

  'streetview-eye':
    '<path d="M2.2 12s3.7-6.2 9.8-6.2S21.8 12 21.8 12s-3.7 6.2-9.8 6.2S2.2 12 2.2 12Z"/>' +
    '<circle cx="12" cy="12" r="3.2"/>' +
    '<circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',

  'chevron-walk':
    '<path d="m6.5 17 5.5-5.2L17.5 17"/>' +
    '<path d="m6.5 11.2 5.5-5.2 5.5 5.2"/>',

  gyroscope:
    '<circle cx="12" cy="12" r="8.8"/>' +
    '<ellipse cx="12" cy="12" rx="8.8" ry="3.6"/>' +
    '<ellipse cx="12" cy="12" rx="3.6" ry="8.8"/>' +
    '<circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/>',

  pin:
    '<path d="M12 21.2s6.5-5.8 6.5-11.2a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11.2 6.5 11.2Z"/>' +
    '<circle cx="12" cy="10" r="2.3"/>',

  flag:
    '<path d="M5.5 21V3.8"/>' +
    '<path d="M5.5 4.5h11.8l-2.6 4.1 2.6 4.1H5.5" class="wc-icon-fill"/>',

  bullseye:
    '<circle cx="12" cy="12" r="9"/>' +
    '<circle cx="12" cy="12" r="5"/>' +
    '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',

  timer:
    '<circle cx="12" cy="13.5" r="7.5"/>' +
    '<path d="M9.5 3h5M12 3v3M12 13.5l3.2-2.6M17.6 7.4l1.4-1.4"/>',

  trophy:
    '<path d="M7.5 4h9v5.2a4.5 4.5 0 0 1-9 0V4Z" class="wc-icon-fill"/>' +
    '<path d="M7.5 5.8H4.5a1.5 1.5 0 0 0-1.5 1.5v1a3.2 3.2 0 0 0 3.2 3.2h1.3"/>' +
    '<path d="M16.5 5.8h3a1.5 1.5 0 0 1 1.5 1.5v1a3.2 3.2 0 0 1-3.2 3.2h-1.3"/>' +
    '<path d="M12 13.7V18M8.5 20h7M9.5 18h5"/>',

  crown:
    '<path d="M3.2 17.5 5 7.5l4.4 4.1L12 5.5l2.6 6.1L19 7.5l1.8 10H3.2Z" class="wc-icon-fill"/>' +
    '<path d="M4.2 20h15.6"/>',

  globe:
    '<circle cx="12" cy="12" r="9"/>' +
    '<ellipse cx="12" cy="12" rx="4.2" ry="9"/>' +
    '<path d="M3.5 9h17M3.5 15h17"/>',

  layers:
    '<path d="M12 3.2 21 8l-9 4.8L3 8l9-4.8Z" class="wc-icon-fill"/>' +
    '<path d="m3 12.2 9 4.8 9-4.8"/>' +
    '<path d="m3 16.4 9 4.8 9-4.8"/>',

  sparkle:
    '<path d="M12 2.8 13.9 9.1 20.2 11 13.9 12.9 12 19.2 10.1 12.9 3.8 11 10.1 9.1 12 2.8Z" class="wc-icon-fill"/>' +
    '<path d="M18.6 3.5v3M17.1 5h3M5.4 16.8v2.4M4.2 18h2.4"/>',

  bolt:
    '<path d="M13.2 2.5 5.5 13h5.7l-1.2 8.5 8.5-10.8h-5.8l.5-8.2Z" class="wc-icon-fill"/>',

  camera:
    '<path d="M3.5 7.5h3l1.6-2.5h7.8l1.6 2.5h3A1.5 1.5 0 0 1 22 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5V9a1.5 1.5 0 0 1 1.5-1.5Z"/>' +
    '<circle cx="12" cy="13.5" r="3.4"/>',

  play:
    '<path d="M6.8 4.8 18.8 12 6.8 19.2V4.8Z" fill="currentColor" stroke="currentColor" stroke-width="1.2"/>',

  pause:
    '<rect x="6" y="4.8" width="4" height="14.4" rx="1" fill="currentColor" stroke="none"/>' +
    '<rect x="14" y="4.8" width="4" height="14.4" rx="1" fill="currentColor" stroke="none"/>',

  headphones:
    '<path d="M4 13a8 8 0 0 1 16 0"/>' +
    '<rect x="2.8" y="12.8" width="3.8" height="6.8" rx="1.6" class="wc-icon-fill"/>' +
    '<rect x="17.4" y="12.8" width="3.8" height="6.8" rx="1.6" class="wc-icon-fill"/>',

  palette:
    '<path d="M12 3a9 9 0 0 0 0 18h1.4a2.3 2.3 0 0 0 1.7-3.9 2.2 2.2 0 0 1 1.6-3.7H18a3 3 0 0 0 3-3A7.4 7.4 0 0 0 12 3Z"/>' +
    '<circle cx="7.6" cy="10.2" r="1" fill="currentColor" stroke="none"/>' +
    '<circle cx="10.6" cy="7.2" r="1" fill="currentColor" stroke="none"/>' +
    '<circle cx="14.8" cy="7.8" r="1" fill="currentColor" stroke="none"/>' +
    '<circle cx="7.8" cy="14.4" r="1" fill="currentColor" stroke="none"/>',

  cube:
    '<path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4L12 2.8Z"/>' +
    '<path d="M12 12v9.2M12 12l8-4.6M12 12 4 7.4"/>',

  skull:
    '<path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.7 1.4 5 3.5 6.2V19a1.5 1.5 0 0 0 1.5 1.5h5A1.5 1.5 0 0 0 16 19v-2.3c2.1-1.2 3.5-3.5 3.5-6.2A7.5 7.5 0 0 0 12 3Z"/>' +
    '<circle cx="9.2" cy="11" r="1.4" fill="currentColor" stroke="none"/>' +
    '<circle cx="14.8" cy="11" r="1.4" fill="currentColor" stroke="none"/>' +
    '<path d="M10.2 17.5v3M13.8 17.5v3"/>',

  sword:
    '<path d="M19.5 4.5 11 13l-2.5 2.5"/>' +
    '<path d="M19.5 4.5 15 5l-7 7 3 3 7-7 .5-3.5Z" class="wc-icon-fill"/>' +
    '<path d="m7.2 11.8 5 5"/>' +
    '<path d="M8.5 15.5 4.5 19.5"/>' +
    '<circle cx="4" cy="20" r="1" fill="currentColor" stroke="none"/>',

  shield:
    '<path d="M12 2.8 19.5 6v5.6c0 4.6-3.1 8.3-7.5 9.6-4.4-1.3-7.5-5-7.5-9.6V6L12 2.8Z" class="wc-icon-fill"/>' +
    '<path d="M12 3.4v17.2" opacity="0.6"/>',

  scroll:
    '<path d="M7.5 4h10.5a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2h-1.5"/>' +
    '<path d="M7.5 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9"/>' +
    '<path d="M5.5 18H4a1.8 1.8 0 0 1 0-3.6h1.5"/>' +
    '<path d="M9 9.5h5M9 13h5"/>',

  flame:
    '<path d="M12.3 2.8c1 3.4 5.2 5.4 5.2 10a5.7 5.7 0 0 1-11.4 0c0-2.6 1.5-4.7 3-6.2-.2 1.6.7 2.8 1.8 3.2-.6-2.4-.1-5 1.4-7Z" class="wc-icon-fill"/>' +
    '<path d="M12 18.5a2.4 2.4 0 0 1-2.3-2.5c0-1.4 1.1-2.3 2.3-3.5 1.2 1.2 2.3 2.1 2.3 3.5A2.4 2.4 0 0 1 12 18.5Z"/>',

  leaf:
    '<path d="M19.5 4.5C12.2 4.5 6 8.3 5 16.5c6.5.8 14.5-2.3 14.5-12Z" class="wc-icon-fill"/>' +
    '<path d="M4.5 19.5c2.8-3.8 6.4-7.2 11-9.5"/>',

  orb:
    '<circle cx="12" cy="12" r="5.4" class="wc-icon-fill"/>' +
    '<ellipse cx="12" cy="12" rx="9.5" ry="3.4" transform="rotate(-24 12 12)"/>',

  search:
    '<circle cx="10.5" cy="10.5" r="6.5"/>' +
    '<path d="m15.3 15.3 5.2 5.2"/>',

  telescope:
    '<path d="m3.5 11.4 14.2-6.2 2.6 5.2-14.2 5-2.6-4Z" class="wc-icon-fill"/>' +
    '<path d="m10.5 13.8-3.2 6.7M12.5 13.2l3.8 7.3M11.5 13.5v7"/>',

  anchor:
    '<circle cx="12" cy="5.2" r="2.2"/>' +
    '<path d="M12 7.4v13.4M8.5 10.5h7"/>' +
    '<path d="M5 13.5a7 7 0 0 0 14 0"/>' +
    '<path d="M3.8 14.8 5 13.5l1.5 1.2M20.2 14.8 19 13.5l-1.5 1.2"/>',

  star:
    '<path d="m12 3.2 2.6 5.3 5.9.9-4.3 4.1 1 5.9L12 16.6 6.8 19.4l1-5.9-4.3-4.1 5.9-.9L12 3.2Z" class="wc-icon-fill"/>',

  fish:
    '<path d="M17.5 12c-2.6-3.8-6.8-5.2-11.2-3.5-1.5.6-2.5 1.9-3.3 3.5.8 1.6 1.8 2.9 3.3 3.5 4.4 1.7 8.6.3 11.2-3.5Z" class="wc-icon-fill"/>' +
    '<path d="m17.5 12 3.7-3.4v6.8L17.5 12Z"/>' +
    '<circle cx="7.4" cy="11.4" r="0.9" fill="currentColor" stroke="none"/>',

  music:
    '<path d="M9.5 17.5V6.2l10-2v11.3"/>' +
    '<circle cx="7" cy="17.5" r="2.5" class="wc-icon-fill"/>' +
    '<circle cx="17" cy="15.5" r="2.5" class="wc-icon-fill"/>',

  scale:
    '<path d="M12 3.5v16.5M7.5 20h9M4.5 7.5h15"/>' +
    '<path d="M6 7.5 3.5 13.5h5L6 7.5Z" class="wc-icon-fill"/>' +
    '<path d="M18 7.5 15.5 13.5h5L18 7.5Z" class="wc-icon-fill"/>',

  film:
    '<rect x="3" y="4.5" width="18" height="15" rx="2"/>' +
    '<path d="M7.2 4.5v15M16.8 4.5v15M3 9.5h4.2M3 14.5h4.2M16.8 9.5H21M16.8 14.5H21"/>',

  frame:
    '<rect x="3" y="4" width="18" height="16" rx="2"/>' +
    '<path d="m3.8 16.5 4.7-4.8 3.6 3.5 2.8-2.8 5.3 4.6"/>' +
    '<circle cx="8.6" cy="8.8" r="1.4" fill="currentColor" stroke="none"/>',

  temple:
    '<path d="M3 9 12 3.5 21 9H3Z" class="wc-icon-fill"/>' +
    '<path d="M5.5 9v8.5M9.8 9v8.5M14.2 9v8.5M18.5 9v8.5"/>' +
    '<path d="M3 17.5h18M2.2 20.5h19.6"/>',

  check:
    '<path d="m4.5 12.6 4.8 4.8L19.5 7.2"/>',

  'x-mark':
    '<path d="M6 6l12 12M18 6 6 18"/>',

  share:
    '<circle cx="18" cy="5.5" r="2.5"/>' +
    '<circle cx="6" cy="12" r="2.5"/>' +
    '<circle cx="18" cy="18.5" r="2.5"/>' +
    '<path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',

  copy:
    '<rect x="9" y="9" width="11" height="11" rx="2"/>' +
    '<path d="M5 15H4.8A1.8 1.8 0 0 1 3 13.2V4.8A1.8 1.8 0 0 1 4.8 3h8.4A1.8 1.8 0 0 1 15 4.8V5"/>',

  external:
    '<path d="M14 4h6v6M20 4 10.5 13.5"/>' +
    '<path d="M18 13.5v4.8a1.7 1.7 0 0 1-1.7 1.7H5.7A1.7 1.7 0 0 1 4 18.3V7.7A1.7 1.7 0 0 1 5.7 6h4.8"/>',

  rock:
    '<path d="M4 15.5 6.8 9.2 12 6.5l5.4 3.1 2.6 5.9-3.2 3.5H7.2L4 15.5Z" class="wc-icon-fill"/>' +
    '<path d="m6.8 9.2 5.2 3.3 5.4-2.9M12 12.5V19"/>',

  fel:
    '<path d="M12 2.5 18.2 9.2 15.5 21 12 18.5 8.5 21 5.8 9.2 12 2.5Z" class="wc-icon-fill"/>' +
    '<path d="M12 2.5v16M5.8 9.2 12 12.2l6.2-3"/>',

  void:
    '<circle cx="12" cy="12" r="4.2" class="wc-icon-fill"/>' +
    '<path d="M12 3a9 9 0 0 1 8.6 6.4M21 12a9 9 0 0 1-6.4 8.6M12 21a9 9 0 0 1-8.6-6.4M3 12a9 9 0 0 1 6.4-8.6"/>',

  neutral:
    '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5" stroke-dasharray="3.2 2.4"/>' +
    '<path d="M8 8h4v4H8zM12 12h4v4h-4z" fill="currentColor" stroke="none" opacity="0.45"/>',
};

export function brandIcon(name, { size = 16, className = '', label = '' } = {}) {
  const key = Object.hasOwn(BRAND_ICONS, name) ? name : 'sparkle';
  const safeSize = Number.isFinite(Number(size)) && Number(size) > 0 ? Number(size) : 16;
  const classes = ['wc-icon', `wc-icon--${key}`, className].filter(Boolean).join(' ');
  const a11y = label
    ? ` role="img" aria-label="${escapeAttr(label)}"`
    : ' aria-hidden="true"';
  return `<svg class="${escapeAttr(classes)}" viewBox="0 0 24 24" width="${safeSize}" height="${safeSize}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" focusable="false"${a11y}>${BRAND_ICONS[key]}</svg>`;
}
