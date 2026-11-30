import sharp from 'sharp';

// These publisher catalogues supply downloadable cover art for book promotion.
const publisherCoverHosts = new Set(['images.penguinrandomhouse.com', 'd28hgpri8am2if.cloudfront.net']);

export function downloadableCover(book) {
  if (!book?.cover || book.cover.kind === 'product-photo') return undefined;
  const url = new URL(book.cover.url);
  if (url.protocol === 'https:' && publisherCoverHosts.has(url.hostname)) return url.href;
}

async function downloadCover(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok || Number(response.headers.get('content-length')) > 10_000_000) return;
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > 10_000_000 || bytes.length === 13721) return;

  const { data, info } = await sharp(bytes, { limitInputPixels: 20_000_000 })
    .rotate()
    .resize(700, 850, { fit: 'inside' })
    .jpeg({ quality: 87 })
    .toBuffer({ resolveWithObject: true });
  if (info.width < 44 || info.height < 70) return;
  return { data, ...info };
}

export async function libraryCoverLayer(book, covers) {
  const url = downloadableCover(book);
  if (!url) return '';
  if (!covers.has(url)) {
    covers.set(url, downloadCover(url).catch(() => undefined).then(cover => {
      if (!cover) covers.delete(url);
      return cover;
    }));
  }
  const cover = await covers.get(url);
  if (!cover) return '';

  const scale = Math.min(322 / cover.width, 391 / cover.height);
  const width = Math.round(cover.width * scale);
  const height = Math.round(cover.height * scale);
  const x = Math.round(955 - (width + 27) / 2);
  const y = Math.round(299 - (height - width * .104) / 2);
  const bottom = Math.round(y + height - width * .054);
  const glowY = bottom + 24;
  const glowRadius = Math.max(125, Math.round(width * .62));
  const left = 955 - glowRadius;
  const right = 955 + glowRadius;

  return `
    <defs>
      <linearGradient id="page-edges" x2="1" y2="0">
        <stop stop-color="#8e755c"/><stop offset=".2" stop-color="#f4ddae"/><stop offset=".72" stop-color="#c3aa7f"/><stop offset="1" stop-color="#6d4d42"/>
      </linearGradient>
      <linearGradient id="binding-edge" x2="1" y2="0">
        <stop stop-color="#0f0818" stop-opacity=".65"/><stop offset=".026" stop-color="#1b101c" stop-opacity=".15"/>
        <stop offset=".066" stop-color="#f7daac" stop-opacity=".13"/><stop offset=".105" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <filter id="book-shadow" x="-.3" y="-.3" width="1.65" height="1.7">
        <feDropShadow dx="7" dy="15" stdDeviation="17" flood-color="#110a16" flood-opacity=".83"/>
      </filter>
      <filter id="levitation-bloom" x="-.5" y="-1" width="2" height="3">
        <feGaussianBlur stdDeviation="8"/>
      </filter>
    </defs>
    <ellipse cx="958" cy="${glowY + 17}" rx="${Math.round(width * .48)}" ry="15" fill="#110a16" fill-opacity=".84" filter="url(#levitation-bloom)"/>
    <ellipse cx="955" cy="${glowY}" rx="${glowRadius}" ry="27" transform="rotate(-9 955 ${glowY})"
      fill="none" stroke="#b78bff" stroke-width="4" stroke-opacity=".64" filter="url(#levitation-bloom)"/>
    <path d="M${left} ${glowY + 15}Q${left + 45} ${glowY - 25} 955 ${glowY - 23}T${right} ${glowY - 19}"
      fill="none" stroke="#caa6ff" stroke-width="1.15" stroke-opacity=".72"/>
    <g transform="matrix(1 -.104 0 1 ${x} ${y})" filter="url(#book-shadow)">
      <path d="M${width - 2} -1l26 16v${height - 1}l-26 -15Z" fill="url(#page-edges)" stroke="#492e32" stroke-width="2"/>
      <path d="M${width + 22} 15v${height - 4}l5 1v-${height - 4}Z" fill="#3e2a36"/>
      <path d="M${width + 7} 4v${height - 3}m5 -${height - 8}v${height - 3}m5 -${height - 7}v${height - 3}"
        fill="none" stroke="#725b4c" stroke-opacity=".6"/>
      <path d="M1 ${height - 2}l23 17h${width + 2}l-26 -17Z" fill="#5e4240"/>
      <image href="data:image/jpeg;base64,${cover.data.toString('base64')}" width="${width}" height="${height}" />
      <rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="1" fill="url(#binding-edge)" stroke="#f7debb" stroke-opacity=".28"/>
    </g>
    <path d="M${left + 14} ${glowY + 17}Q${left + 78} ${glowY + 48} 955 ${glowY + 29}T${right - 4} ${glowY - 17}"
      fill="none" stroke="#a977ff" stroke-width="4" stroke-opacity=".66" filter="url(#levitation-bloom)"/>
    <path d="M${left + 14} ${glowY + 17}Q${left + 78} ${glowY + 48} 955 ${glowY + 29}T${right - 4} ${glowY - 17}"
      fill="none" stroke="#e5c9ff" stroke-width="1.5" stroke-opacity=".88"/>
    <g fill="#e9d6ff">
      <circle cx="${left + 13}" cy="${glowY - 2}" r="1.65"/>
      <circle cx="${left + 3}" cy="${glowY + 22}" r="1.2"/>
      <circle cx="${right - 15}" cy="${glowY - 35}" r="1.7"/>
      <circle cx="${right + 6}" cy="${glowY - 20}" r="1.15"/>
      <circle cx="${right - 35}" cy="${glowY + 6}" r="1.45"/>
      <path d="M${left + 31} ${glowY - 28}l1.4 4.2 4.2 1.4-4.2 1.4-1.4 4.2-1.4-4.2-4.2-1.4 4.2-1.4Z"/>
    </g>`;
}
