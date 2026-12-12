export const CHANNEL_HANDLE = '@wowcosmosatlas';
export const CHANNEL_URL = `https://www.youtube.com/${CHANNEL_HANDLE}`;

export function externalLinkAttributes(href) {
  const origin = 'https://wowcosmos.com';
  if (!URL.canParse(href, origin)) return '';
  const { protocol, hostname } = new URL(href, origin);
  if (protocol !== 'http:' && protocol !== 'https:') return '';
  if (hostname === 'wowcosmos.com' || hostname === 'www.wowcosmos.com') return '';
  return ' target="_blank" rel="noopener noreferrer"';
}
