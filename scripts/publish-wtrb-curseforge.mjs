import { openAsBlob } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

const { CF_API_KEY, RELEASE_ARCHIVE, RELEASE_URL } = process.env;
if (!CF_API_KEY) throw new Error('Set the CF_API_KEY GitHub Actions secret to a CurseForge author API token.');
if (!RELEASE_ARCHIVE || !RELEASE_URL) throw new Error('A release archive and GitHub release URL are required.');

const addonDir = new URL('../addon/WhosThatRaidBoss/', import.meta.url);
const toc = await readFile(new URL('WhosThatRaidBoss.toc', addonDir), 'utf8');
const projectId = toc.match(/^## X-Curse-Project-ID:\s*(\d+)$/m)?.[1];
const version = toc.match(/^## Version:\s*(\S+)$/m)?.[1];
if (!projectId || !version) throw new Error('The addon TOC must provide its CurseForge project ID and version.');

const endpoint = 'https://wow.curseforge.com';
const headers = { 'X-Api-Token': CF_API_KEY };
const versionsResponse = await fetch(`${endpoint}/api/game/wow/versions`, { headers });
if (!versionsResponse.ok) throw new Error(`CurseForge version lookup failed (HTTP ${versionsResponse.status}).`);
const availableVersions = await versionsResponse.json();

// CurseForge can reuse a patch number across flavors, so match both fields.
const flavors = [
  { toc: 'Mainline', type: 517 },
  { toc: 'Classic', type: 67408, foreverType: 88568 },
  { toc: 'TBC', type: 73246 },
  { toc: 'Mists', type: 79434 },
];
const gameVersions = [];
for (const flavor of flavors) {
  const flavorToc = await readFile(new URL(`WhosThatRaidBoss_${flavor.toc}.toc`, addonDir), 'utf8');
  const interfaces = flavorToc.match(/^## Interface:[ \t]*([\d, \t]+)$/m)?.[1].match(/\d+/g);
  if (!interfaces?.length) throw new Error(`No interfaces declared for ${flavor.toc}.`);

  for (const interfaceNumber of interfaces.map(Number)) {
    const major = Math.floor(interfaceNumber / 10000);
    const minor = Math.floor(interfaceNumber / 100) % 100;
    const patch = interfaceNumber % 100;
    const name = `${major}.${minor}.${patch}`;
    const type = flavor.foreverType && minor >= 16 ? flavor.foreverType : flavor.type;
    const match = availableVersions.find(entry => entry.name === name && entry.gameVersionTypeID === type);
    if (!match) throw new Error(`CurseForge has no ${flavor.toc} game version for ${name} (type ${type}).`);
    gameVersions.push(match.id);
  }
}

const body = new FormData();
body.set('metadata', JSON.stringify({
  displayName: `WhosThatRaidBoss v${version}`,
  releaseType: 'release',
  gameVersions: [...new Set(gameVersions)],
  changelogType: 'markdown',
  changelog: `[Release notes on GitHub](${RELEASE_URL})`,
}));
body.set('file', await openAsBlob(RELEASE_ARCHIVE, { type: 'application/zip' }), basename(RELEASE_ARCHIVE));

const upload = await fetch(`${endpoint}/api/projects/${projectId}/upload-file`, {
  method: 'POST',
  headers,
  body,
});
const result = await upload.json().catch(() => null);
if (!upload.ok || !result?.id) {
  throw new Error(`CurseForge upload failed (HTTP ${upload.status}): ${result?.errorMessage ?? 'no file ID returned'}`);
}
console.log(`CurseForge accepted file ${result.id} for project ${projectId}.`);
