import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function attributes(html, tag) {
  const openingTag = new RegExp('<' + tag + '\\b[^>]*>', 'gi');
  return Array.from(html.matchAll(openingTag), ([value]) => Object.fromEntries(
    Array.from(value.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
      ([, name, double, single]) => [name.toLowerCase(), (double ?? single).replaceAll('&amp;', '&')]),
  ));
}

function hasLink(html, path) {
  return attributes(html, 'a').some(link => link.href === path);
}

function graph(html) {
  return [...html.matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(([, text]) => {
      const data = JSON.parse(text);
      return data['@graph'] ?? [data];
    });
}

const questChain = '/quests/chains/defias-brotherhood/classic/';
const westfall = '/classic/eastern-kingdoms/westfall/';
const item = '/items/id/221095/';
const stonevault = '/atlas/retail/the-stonevault/';
const stonevaultBoss = 2582;
const stonevaultEncounter = `${stonevault}?boss=${stonevaultBoss}`;
const stormwind = '/midnight/eastern-kingdoms/elwynn-forest/stormwind-city/';
const silvermoon = '/midnight/quelthalas/eversong-woods/silvermoon-city/';
const achievement = '/wow-achievements/whelp-im-lost/';
const raid = '/atlas/retail/amirdrassil-the-dreams-hope/';
const anthology = '/fr/archives/the-burdens-of-shaohao/';
const chapters = ['-D--GWwca0g', 'afpRzcAAZVM', 'gMEHZPZTAVc', 'lom_plwy9iA', 'BSWYMQEQhEo', 'EREaWhXj4_Q']
  .map(id => '/fr/videos/' + id + '/');

const journeys = [
  ['Classic Defias quest → walkthrough → Atlas', async ({ page, redirect, asset, socialImage }) => {
    const hub = await page('/quests/');
    requireThat(hasLink(hub, questChain), 'Quests hub does not link to the Classic Defias walkthrough');
    await redirect('/quest-chains/', '/quests/');
    await redirect('/quest-chains/defias-brotherhood/classic/', questChain);

    const data = JSON.parse(await asset('/quest-catalog/classic.json', /^application\/json\b/i));
    const escort = data.rows?.find(([id]) => id === 155);
    requireThat(escort?.[1] === 'The Defias Brotherhood' && data.zones?.[escort[2]]?.[2] === westfall,
      'Classic quest 155 is absent or resolves to the wrong map');

    const permalink = await page('/quests/155/?edition=classic', '/quests/155/');
    requireThat(attributes(permalink, 'a').some(link =>
      link.href === '/quests/155/?edition=classic' && link['aria-current'] === 'page')
      && hasLink(permalink, westfall + '?quest=155'), 'Quest permalink does not preserve Classic Atlas context');

    const chain = await page(questChain);
    requireThat(/id="step-6"[\s\S]*?Escort the Defias Traitor/.test(chain), 'Defias escort step is missing');
    requireThat(/data-waypoints\b/.test(chain) && /\/way #1436 56\.3 47\.5\b/.test(chain), 'Defias waypoint list is missing');
    requireThat(hasLink(chain, westfall + '?quest=155'), 'Defias escort does not link to the Classic Atlas quest');
    await page(westfall + '?quest=155', westfall);
    await socialImage(chain);
  }],
  ['Retail item → exact encounter → comparison', async ({ page, asset, socialImage }) => {
    const itemPage = await page(item);
    requireThat(/Shadowed Orator(?:’|'|&#39;|&apos;)s Tunic/.test(itemPage), 'Item 221095 has the wrong name');
    requireThat(hasLink(itemPage, stonevaultEncounter), 'Item 221095 lacks its exact Stonevault encounter link');
    requireThat(hasLink(itemPage, '/items/compare/?a=221095'), 'Item 221095 lacks its comparison link');

    const data = JSON.parse(await asset('/src/item-loot/7.json', /^application\/json\b/i));
    const [, encounters, gear] = data.items?.[221095] ?? [];
    requireThat(encounters?.some(index => {
      const encounter = data.encounters?.[index];
      return encounter?.[3] === stonevault && encounter[6] === stonevaultBoss;
    }) && gear,
      'Loot data is missing the Stonevault relationship or base stats');
    await page(stonevaultEncounter, stonevault);

    const compare = await page('/items/compare/?a=221176&b=221095', '/items/compare/');
    requireThat(attributes(compare, 'meta').some(({ name, content }) =>
      name === 'robots' && content?.split(/[,\s]+/).includes('noindex')), 'Parameterized comparison must stay noindex');
    await socialImage(compare);
  }],
  ['Stormwind portal → era-matched Silvermoon', async ({ page, asset }) => {
    const capital = await page(stormwind);
    requireThat(/portal room/i.test(capital), 'Stormwind page is missing portal-room context');
    const portals = (await asset('/src/world-portals.js', /javascript/i)).toString();
    const alliance = portals.match(/'stormwind-city':\s*\[([\s\S]*?)\],/)?.[1];
    requireThat(/destination:\s*'silvermoon-city',\s*minYear:\s*2026\b/.test(alliance ?? ''),
      'Stormwind portal data lacks the Midnight Silvermoon destination');
    await page(silvermoon);
  }],
  ['Whelp, I’m Lost → walkthrough → Tindral’s raid map', async ({ page, socialImage }) => {
    const index = await page('/wow-achievements/');
    requireThat(hasLink(index, achievement), 'Achievements index does not link to Whelp, I’m Lost');

    const detail = await page(achievement);
    requireThat(/id="guide-before-takeoff"[^>]*>[\s\S]*?Assign six rescuers/.test(detail) && /Normal or higher/.test(detail),
      'Whelp guide lacks its preparation or difficulty requirement');
    requireThat(hasLink(detail, raid + '#instance-encounter-2565'), 'Whelp guide lacks its exact Tindral encounter link');
    const article = graph(detail).find(node => node['@type'] === 'Article');
    requireThat(article?.about?.identifier === '19393', 'Whelp achievement ID is missing from structured data');
    await page(raid);
    await socialImage(detail);
  }],
  ['French Shaohao anthology → episode → return to series', async ({ page, socialImage, canonical }) => {
    const series = await page(anthology);
    const chapterLinks = attributes(series, 'a').filter(link => link.class?.split(/\s+/).includes('archive-chapter')).map(link => link.href);
    requireThat(chapterLinks.join('|') === chapters.join('|'), 'French Shaohao anthology has missing or reordered episodes');
    const seriesNode = graph(series).find(node => node['@type'] === 'CreativeWorkSeries');
    requireThat(seriesNode?.hasPart?.map(part => part['@id']).join('|') === chapters.map(path => canonical(path) + '#video').join('|'),
      'Shaohao episode links disagree with the series graph');

    const watch = await page(chapters[3]);
    requireThat(hasLink(watch, anthology + '#watch'), 'Localized episode lacks its return link');
    const video = graph(watch).find(node => node['@type'] === 'VideoObject');
    requireThat(video?.isPartOf?.['@id'] === canonical(anthology) + '#work', 'Localized episode lacks its series identity');
    await socialImage(series);
  }],
];

const { values } = parseArgs({ options: {
  origin: { type: 'string', default: 'https://wowcosmos.com' },
  'canonical-origin': { type: 'string' },
  revision: { type: 'string' },
  dist: { type: 'string' },
  json: { type: 'boolean' },
  help: { type: 'boolean' },
} });

if (values.help) {
  console.log('Usage: npm run verify:journeys -- [--origin URL] [--canonical-origin URL] [--revision SHA] [--dist DIRECTORY] [--json]');
  process.exit(0);
}

function readOrigin(raw) {
  const url = new URL(raw);
  requireThat(/^https?:$/.test(url.protocol) && url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password,
    'Origins must be HTTP(S) roots without credentials, query parameters or fragments');
  return url.origin;
}

const origin = readOrigin(values.origin);
const canonicalOrigin = readOrigin(values['canonical-origin'] ?? origin);
requireThat(!values.revision || /^[0-9a-f]{7,64}$/i.test(values.revision), '--revision must be a Git commit hash');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const canonical = path => new URL(path, canonicalOrigin).href;

async function verify(name, journey) {
  const requests = [];
  async function request(path, { status = 200, mime, compare = false } = {}) {
    const url = new URL(path, origin);
    requireThat(url.origin === origin, 'Unexpected external URL in journey: ' + path);
    const proof = { path, status: null };
    const started = performance.now();
    requests.push(proof);
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
    Object.assign(proof, {
      status: response.status,
      contentType: response.headers.get('content-type'),
      etag: response.headers.get('etag'),
      location: response.headers.get('location'),
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    proof.durationMs = Math.round(performance.now() - started);
    proof.sha256 = digest(bytes);
    requireThat(response.status === status, path + ' returned HTTP ' + response.status + ', expected ' + status);
    requireThat(!mime || mime.test(proof.contentType ?? ''), path + ' returned ' + (proof.contentType ?? 'no content type'));
    if (compare && values.dist) {
      const local = await readFile(join(values.dist, url.pathname.slice(1)));
      proof.buildSha256 = digest(local);
      proof.distMatch = proof.buildSha256 === proof.sha256;
      requireThat(proof.distMatch, path + ' differs from the supplied build');
    }
    return { bytes, proof };
  }

  async function page(path, canonicalPath = path) {
    const { bytes, proof } = await request(path, { mime: /^text\/html\b/i });
    const html = bytes.toString();
    const urls = attributes(html, 'link').filter(link => link.rel === 'canonical');
    proof.canonical = urls[0]?.href ?? null;
    requireThat(urls.length === 1 && proof.canonical === canonical(canonicalPath), path + ' has a missing or incorrect canonical');
    return html;
  }

  async function redirect(from, to) {
    const { proof } = await request(from, { status: 301 });
    requireThat(proof.location && new URL(proof.location, origin).href === new URL(to, origin).href,
      from + ' did not redirect to ' + to);
  }

  async function asset(path, mime) {
    return (await request(path, { mime, compare: true })).bytes;
  }

  async function socialImage(html) {
    const image = attributes(html, 'meta').find(tag => tag.property === 'og:image')?.content;
    const url = image && new URL(image, canonicalOrigin);
    requireThat(url?.origin === canonicalOrigin && /^\/social\/[a-z0-9-]+\.png$/.test(url.pathname),
      'Page does not advertise a local PNG social image');
    const bytes = await asset(url.pathname, /^image\/png\b/i);
    requireThat(bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', url.pathname + ' is not a valid PNG response');
  }

  try {
    await journey({ page, redirect, asset, socialImage, canonical });
    return { name, passed: true, requests };
  } catch (error) {
    return { name, passed: false, error: error.message, requests };
  }
}

const results = await Promise.all(journeys.map(([name, journey]) => verify(name, journey)));
if (values.json) {
  console.log(JSON.stringify({ origin, canonicalOrigin, revision: values.revision ?? null, checkedAt: new Date().toISOString(), results }, null, 2));
} else {
  console.log('Checking ' + origin + (values.revision ? ' (build ' + values.revision + ')' : ''));
  for (const result of results) {
    console.log((result.passed ? 'PASS ' : 'FAIL ') + result.name + ' (' + result.requests.length + ' requests)');
    if (!result.passed) console.log('  ' + result.error);
  }
}
if (results.some(result => !result.passed)) process.exitCode = 1;
