import { retailRegions, retailZones } from '../src/retail-maps.js';
import { earlierBrokenIsles } from '../src/offworld-chart.js';

const publishedTiles = new Set([...retailRegions, ...retailZones]
  .map(place => place.image).filter(url => url?.startsWith('https://gearhunter.net/assets/maps/')));
publishedTiles.add(earlierBrokenIsles);
const imageTypes = new Set(['image/webp', 'image/jpeg', 'image/png']);

export async function publishedMap(requestUrl) {
  const url = new URL(requestUrl).searchParams.get('source');
  if (!publishedTiles.has(url)) return new Response('Unknown atlas map', { status: 404 });

  try {
    const source = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(12000) });
    const type = source.headers.get('content-type')?.split(';')[0];
    if (!source.ok || !imageTypes.has(type)) throw new Error('Map host unavailable');
    return new Response(await source.arrayBuffer(), {
      headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' },
    });
  } catch {
    return new Response('Map host unavailable', { status: 502 });
  }
}
