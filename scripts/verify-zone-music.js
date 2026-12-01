import { zoneMusic } from '../src/zone-music.js';

const entries = Object.entries(zoneMusic);
console.log(`Verifying ${entries.length} zone music entries against YouTube oEmbed...`);

const CONCURRENCY = 8;
let index = 0;
let passed = 0;
const failures = [];

async function worker() {
  while (index < entries.length) {
    const i = index++;
    const [zoneId, track] = entries[i];
    const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${track.videoId}`)}&format=json`;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        failures.push({ zoneId, videoId: track.videoId, status: res.status, title: track.title });
      } else {
        const data = await res.json();
        passed++;
        if (process.argv.includes('--verbose')) {
          console.log(`OK  ${zoneId.padEnd(28)} ${track.videoId} | ${data.title} (${data.author_name})`);
        }
      }
    } catch (err) {
      failures.push({ zoneId, videoId: track.videoId, status: err.message, title: track.title });
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));

console.log(`\nVerified: ${passed}/${entries.length} passed, ${failures.length} failed.`);
if (failures.length) {
  console.error('\nFailed entries:');
  for (const f of failures) {
    console.error(`  FAIL ${f.zoneId} (${f.videoId}): HTTP ${f.status} — ${f.title}`);
  }
  process.exit(1);
}
