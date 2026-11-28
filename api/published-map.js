import { retailRegions, retailZones } from '../src/retail-maps.js';
import { earlierBrokenIsles } from '../src/offworld-chart.js';

const publishedTiles = new Set([...retailRegions, ...retailZones]
  .map(place => place.image).filter(url => url?.startsWith('https://gearhunter.net/assets/maps/')));
publishedTiles.add(earlierBrokenIsles);
const imageTypes = new Set(['image/webp', 'image/jpeg', 'image/png']);

export default async function sendPublishedTile(request, response) {
  const url = new URL(request.url, 'http://localhost').searchParams.get('source');
  if (!publishedTiles.has(url)) {
    response.writeHead(404).end('Unknown atlas map');
    return;
  }

  try {
    const source = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) });
    const type = source.headers.get('content-type')?.split(';')[0];
    if (!source.ok || !imageTypes.has(type)) throw new Error('Map host unavailable');
    const artwork = Buffer.from(await source.arrayBuffer());
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' }).end(artwork);
  } catch {
    response.writeHead(502).end('Map host unavailable');
  }
}
