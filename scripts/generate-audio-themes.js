#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const projectRoot = new URL('../', import.meta.url);
const themesDir = new URL('src/audio-tours/themes/', projectRoot);
const manifestPath = new URL('cache-manifest.json', themesDir);
const SUNO_BASE = 'https://api.sunoapi.org/api/v1';
const SUNO_MODEL = 'V5';
const TARGET_DURATION_SEC = 75;

const fallbackEnvFiles = [
  resolve('.env.local'),
  resolve('.env'),
  join(homedir(), 'Documents/GitHub/songs-of-stone/.env.local'),
  '/Users/admin/Documents/GitHub/songs-of-stone/.env.local',
];

export const tourThemePrompts = {
  'arthas-menethil': {
    title: 'Crown of Frost and Sorrow',
    style: 'Epic dark fantasy orchestral score, haunting solo cello, distant wordless northern choir, solemn brass horns, icy chime bells, tragic medieval gothic atmosphere, cinematic audiobook overture, instrumental only, no lyrics',
  },
  'bronzebeard-legacy': {
    title: 'Hammers of the Mountain Hearth',
    style: 'Warm heroic Scottish Celtic fantasy orchestral score, uilleann pipes, resonant French horns, noble brass fanfare, steady mountain anvil percussion, sweeping strings, tavern hearth warmth, cinematic audiobook theme, instrumental only, no lyrics',
  },
  'sylvanas-windrunner': {
    title: 'Lament of the Silver Wind',
    style: 'Mournful dark elven fantasy orchestral score, solo weeping violin, ethereal ghostly strings, soft wind harp, melancholic minor key, tragic cinematic atmosphere, instrumental only, no lyrics',
  },
  'thrall-son-of-frostwolf': {
    title: 'Drums of the Frostwolf',
    style: 'Noble primal fantasy orchestral score, deep resonant war drums, sweeping heroic brass horns, shamanic wooden flute, warm triumphant strings, cinematic adventure theme, instrumental only, no lyrics',
  },
  'anduin-wrynn': {
    title: 'Light of the Lion',
    style: 'Uplifting noble cathedral fantasy orchestral score, warm golden brass, soft angelic wordless choir pads, hopeful cello and harp, majestic royal atmosphere, cinematic audiobook theme, instrumental only, no lyrics',
  },
  'illidan-stormrage': {
    title: 'Shadows of the Betrayer',
    style: 'Brooding dark arcane fantasy orchestral score, tense low strings, pulsing cinematic percussion, tragic horn motif, mysterious fel energy undertones, dramatic atmosphere, instrumental only, no lyrics',
  },
  'shattered-outland': {
    title: 'Drifting Shards of Draenor',
    style: 'Otherworldly cosmic fantasy orchestral score, shimmering ethereal synth pads, melancholic solo duduk and strings, vast echoing desert space ambience, mysterious alien horizon, instrumental only, no lyrics',
  },
  'northrend-frozen-roof': {
    title: 'Glaciers of the Frozen North',
    style: 'Majestic Nordic fantasy orchestral score, icy strings, deep brass horns, solitary Scandinavian nyckelharpa, shimmering winter bells, vast snow-swept atmosphere, instrumental only, no lyrics',
  },
  'pandaria-mists': {
    title: 'Beyond the Parted Mists',
    style: 'Serene East Asian fantasy orchestral score, expressive erhu fiddle, gentle bamboo flute, delicate guzheng harp, warm pentatonic strings, misty mountain temple ambience, instrumental only, no lyrics',
  },
  'broken-isles-legion': {
    title: 'Pillars of the Ancient Isles',
    style: 'Ancient elven and heroic fantasy orchestral score, shimmering harp arpeggios, noble strings, dramatic brass swells, mysterious arcane resonance, cinematic adventure theme, instrumental only, no lyrics',
  },
  'great-sea-empires': {
    title: 'Sails and Drums of the Great Sea',
    style: 'Swashbuckling maritime fantasy orchestral score, brisk sea-fiddle and accordion, warm brass, rolling ocean swells, distant tribal jungle drums, adventurous coastal atmosphere, instrumental only, no lyrics',
  },
  'dragon-isles-awakening': {
    title: 'Wings Over the Waking Shores',
    style: 'Soaring majestic fantasy orchestral score, sweeping heroic strings, triumphant French horns, sparkling celestial chimes, sense of wonder and flight, cinematic adventure theme, instrumental only, no lyrics',
  },
  'khaz-algar-worldsoul': {
    title: 'Songs Beneath the Stone',
    style: 'Deep subterranean Celtic fantasy orchestral score, warm resonant brass, echoing crystal chimes, steady dwarven rhythm, mysterious glowing cavern strings, instrumental only, no lyrics',
  },
  'realms-of-death-and-elements': {
    title: 'Beyond the Cosmic Veil',
    style: 'Ethereal gothic fantasy orchestral score, haunting pipe organ undertones, shimmering glass harp, slow celestial strings, mysterious afterlife ambience, instrumental only, no lyrics',
  },
  'great-dark-beyond': {
    title: 'Voyage Across the Great Dark',
    style: 'Vast cosmic sci-fantasy orchestral score, shimmering astral pads, noble distant horns, crystalline chimes, awe-inspiring deep space strings, instrumental only, no lyrics',
  },
  'fall-of-lordaeron': {
    title: 'Ashes of Lordaeron',
    style: 'Solemn medieval dark fantasy orchestral score, mournful cello, distant cathedral bell, low brass and strings, tragic historical documentary tone, instrumental only, no lyrics',
  },
  'ancient-kalimdor': {
    title: 'Echoes of the Well',
    style: 'Mystical ancient forest fantasy orchestral score, gentle Celtic harp, nocturnal flute, shimmering moonlit strings, timeless mythic atmosphere, instrumental only, no lyrics',
  },
  'stormwind-first-war': {
    title: 'Banners of the First War',
    style: 'Classic heroic medieval fantasy orchestral score, noble brass fanfare, marching snare drums, sweeping strings, timeless kingdom anthem, instrumental only, no lyrics',
  },
  'expansion-classic': {
    title: 'A World Reborn in Conflict',
    style: 'Classic grand high-fantasy orchestral overture, heroic French horns, sweeping strings, warm tavern lute undertones, timeless adventure fanfare, nostalgic epic RPG score, instrumental only, no lyrics',
  },
  'expansion-burning-crusade': {
    title: 'Beyond the Dark Portal',
    style: 'Otherworldly dark cosmic fantasy orchestral score, haunting solo duduk, shimmering alien synth pads, dramatic brass swells, pulsing fel percussion, epic expansion overture, instrumental only, no lyrics',
  },
  'expansion-wrath': {
    title: 'The Frozen Throne',
    style: 'Majestic tragic Nordic gothic orchestral score, haunting solo cello, distant wordless northern choir, shimmering icy bells, solemn brass horns, snow-swept epic overture, instrumental only, no lyrics',
  },
  'expansion-cataclysm': {
    title: 'The Shattering of Azeroth',
    style: 'Thunderous apocalyptic fantasy orchestral score, booming taiko war drums, blazing brass fanfares, surging volcanic strings, elemental storm choir pads, dramatic cinematic overture, instrumental only, no lyrics',
  },
  'expansion-mists': {
    title: 'Shadows of the Empire',
    style: 'Sweeping East Asian fantasy orchestral score, expressive erhu fiddle, resonant bamboo flute, delicate guzheng harp, noble pentatonic strings, misty temple percussion, instrumental only, no lyrics',
  },
  'expansion-warlords': {
    title: 'The Iron Tide',
    style: 'Primal savage fantasy orchestral score, thunderous iron war drums, bold brass horn calls, rugged low cellos, tribal wooden flutes, relentless heroic march, instrumental only, no lyrics',
  },
  'expansion-legion': {
    title: 'Return of the Burning Shadow',
    style: 'Urgent dark heroic fantasy orchestral score, ominous brass ostinato, soaring tragic strings, shimmering arcane harp, dramatic war percussion, cosmic siege atmosphere, instrumental only, no lyrics',
  },
  'expansion-battle-for-azeroth': {
    title: 'The Fourth War',
    style: 'Maritime and tribal epic fantasy orchestral score, rousing sea-fiddle and brass fanfares, deep Zandalari war drums, rolling ocean strings, bold faction anthem, instrumental only, no lyrics',
  },
  'expansion-shadowlands': {
    title: 'Beyond the Shattered Veil',
    style: 'Ethereal gothic afterlife orchestral score, solemn pipe organ undertones, haunting glass harp, slow celestial strings, mysterious distant wordless choir, instrumental only, no lyrics',
  },
  'expansion-dragonflight': {
    title: 'Awakening of the Aspects',
    style: 'Soaring wondrous fantasy orchestral score, triumphant French horns, sweeping sunlit strings, sparkling harp and chimes, uplifting sense of flight and discovery, instrumental only, no lyrics',
  },
  'expansion-the-war-within': {
    title: 'The Radiant Song',
    style: 'Deep subterranean Celtic fantasy orchestral score, warm resonant Scottish brass, glowing crystal chimes, steady dwarven anvil pulse, mysterious cavernous strings, instrumental only, no lyrics',
  },
  'expansion-midnight': {
    title: 'Siege of the Sunwell',
    style: 'Luminous yet shadowed high-elven fantasy orchestral score, radiant solo violin, shimmering golden harp, brooding cosmic void undertones, dramatic brass swells, instrumental only, no lyrics',
  },
  "jaina-proudmoore": {
    title: "Tides of Frost and Memory",
    style: "Poignant maritime fantasy orchestral score, weeping solo sea-fiddle and cello, shimmering icy celesta chimes, rolling ocean strings, noble brass swells, melancholic yet resilient coastal atmosphere, cinematic audiobook theme, instrumental only, no lyrics",
  },
  "medivh-last-guardian": {
    title: "Spire of the Raven Prophet",
    style: "Mysterious gothic arcane fantasy orchestral score, haunting harpsichord arpeggios, brooding low cellos, echoing medieval brass horns, nocturnal flute motif, ominous dark-magic undertones resolving into solemn grandeur, cinematic audiobook theme, instrumental only, no lyrics",
  },
  "queen-azshara": {
    title: "Sovereign of the Sunken Crown",
    style: "Opulent dark aquatic fantasy orchestral score, shimmering ancient elven harp, sweeping dramatic strings, haunting abyssal brass swells, crystalline underwater glass bells, regal yet sinister ocean-palace atmosphere, cinematic audiobook theme, instrumental only, no lyrics",
  },
  "deathwing-earth-warder": {
    title: "Anvil of the Worldbreaker",
    style: "Colossal apocalyptic fantasy orchestral score, thunderous seismic war drums, blazing low brass fanfares, surging volcanic strings, metallic anvil percussion, tragic fallen-titan horn motif, fiery cataclysmic atmosphere, cinematic audiobook theme, instrumental only, no lyrics",
  },
  "kaelthas-sunstrider": {
    title: "Ashes of the Golden Spire",
    style: "Tragic regal high-elven fantasy orchestral score, soaring solo violin, shimmering golden harp, dramatic minor-key brass swells, flickering arcane chimes, proud aristocratic grandeur turning bittersweet and sorrowful, cinematic audiobook theme, instrumental only, no lyrics",
  },
  "xalatath-harbinger": {
    title: "Whispers of the Dark Heart",
    style: "Eerie cosmic void fantasy orchestral score, unsettling bowed glass harmonics, pulsing obsidian cello ostinato, whispering ethereal synth pads, distant ominous brass, enigmatic dark-star atmosphere, cinematic audiobook theme, instrumental only, no lyrics",
  },
  "sargeras-burning-crusade": {
    title: "Ashes of the Great Dark",
    style: "Apocalyptic cosmic dark fantasy orchestral score, thunderous low brass and war drums, brooding minor strings, distant ominous wordless choir, pulsing fel energy undertones, vast tragic sci-fantasy atmosphere, cinematic audiobook overture, instrumental only, no lyrics",
  },
  "titan-pantheon-facilities": {
    title: "Forges of Celestial Order",
    style: "Majestic mythic cosmic fantasy orchestral score, radiant golden French horns, shimmering celestial chimes and glass harp, sweeping noble strings, deep resonant bronze percussion, awe-inspiring ancient monument atmosphere, cinematic audiobook theme, instrumental only, no lyrics",
  },
  "elemental-lords-planes": {
    title: "Tempest of the Four Planes",
    style: "Primal elemental high-fantasy orchestral score, roaring volcanic timpani, swirling woodwind gusts, surging ocean cello swells, resonant earth brass fanfare, dramatic primordial power atmosphere, cinematic audiobook theme, instrumental only, no lyrics",
  },
  "cosmic-void": {
    title: "Whispers Beyond the Starlight",
    style: "Haunting eldritch cosmic fantasy orchestral score, shimmering ethereal astral synth pads, eerie bowed glass and crystalline bells, brooding low cellos, mysterious echoing deep space ambience, tension between light and shadow, instrumental only, no lyrics",
  },
  "old-gods-black-empire": {
    title: "Spire of the Black Empire",
    style: "Ominous Lovecraftian dark fantasy orchestral score, unsettling chromatic low strings, distant abyssal brass drones, hypnotic subterranean percussion, eerie wordless spectral choir pads, ancient eldritch dread atmosphere, instrumental only, no lyrics",
  },
  "war-of-the-three-hammers": {
    title: "Anvil of the Three Clans",
    style: "Heroic tragic Scottish Celtic fantasy orchestral score, soulful highland uilleann pipes, resonant mountain anvil percussion, noble French horns, sweeping dramatic strings, ancient dwarven chronicle atmosphere, cinematic audiobook theme, instrumental only, no lyrics",
  },
};

function loadSunoKey() {
  if (process.env.SUNO_API_KEY) return process.env.SUNO_API_KEY.trim();
  for (const envFile of fallbackEnvFiles) {
    if (!existsSync(envFile)) continue;
    const content = readFileSync(envFile, 'utf8');
    const match = content.match(/^SUNO_API_KEY\s*=\s*["']?([^\s"']+)["']?/m);
    if (match) return match[1].trim();
  }
  throw new Error('SUNO_API_KEY was not found in environment or fallback .env.local.');
}

function promptHash(spec) {
  return createHash('sha256').update(`${SUNO_MODEL}\n${spec.title}\n${spec.style}\n${TARGET_DURATION_SEC}`).digest('hex');
}

async function readManifest() {
  try {
    return JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch {
    return {};
  }
}

async function startSunoTask(apiKey, spec) {
  const res = await fetch(`${SUNO_BASE}/generate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      customMode: true,
      instrumental: true,
      model: SUNO_MODEL,
      title: spec.title,
      style: spec.style,
      callBackUrl: 'https://wowcosmos.com/api/suno-noop',
    }),
  });
  const json = await res.json();
  if (!res.ok || json.code !== 200 || !json.data?.taskId) {
    throw new Error(`Suno generate failed: HTTP ${res.status} ${JSON.stringify(json).slice(0, 240)}`);
  }
  return json.data.taskId;
}

async function pollSunoTask(apiKey, taskId) {
  for (let attempt = 0; attempt < 60; attempt++) {
    await new Promise(r => setTimeout(r, 5000));
    const res = await fetch(`${SUNO_BASE}/generate/record-info?taskId=${encodeURIComponent(taskId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const json = await res.json();
    const status = json.data?.status;
    const tracks = json.data?.response?.sunoData || [];
    const readyTrack = tracks.find(t => t.audioUrl);
    if ((status === 'SUCCESS' || status === 'FIRST_SUCCESS') && readyTrack) {
      return readyTrack;
    }
    if (status && /FAIL|ERROR/i.test(status)) {
      throw new Error(`Suno task ${taskId} failed (${status}): ${json.data?.errorMessage || ''}`);
    }
  }
  throw new Error(`Timed out waiting for Suno task ${taskId}`);
}

async function downloadAndEncodeTheme(audioUrl, targetPath) {
  const rawPath = targetPath + '.raw.mp3';
  const res = await fetch(audioUrl);
  if (!res.ok) throw new Error(`Failed downloading Suno audio: HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  await writeFile(rawPath, buffer);
  try {
    await execFileAsync('ffmpeg', [
      '-y',
      '-i', rawPath,
      '-t', String(TARGET_DURATION_SEC),
      '-af', `afade=t=in:st=0:d=1.5,afade=t=out:st=${TARGET_DURATION_SEC - 3}:d=3`,
      '-c:a', 'libmp3lame',
      '-b:a', '96k',
      '-ar', '44100',
      targetPath,
    ]);
  } finally {
    await unlink(rawPath).catch(() => {});
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const force = args.includes('--force');
  const tourArg = args.find(a => a.startsWith('--tour='));
  const tourIds = tourArg
    ? tourArg.slice('--tour='.length).split(',').map(s => s.trim()).filter(Boolean)
    : Object.keys(tourThemePrompts);

  await mkdir(themesDir, { recursive: true });
  const manifest = await readManifest();
  let apiKey;

  // Launch Suno tasks in small concurrent batches (up to 4 at once) since each takes ~45-60s.
  const toGenerate = [];
  for (const tourId of tourIds) {
    const spec = tourThemePrompts[tourId];
    if (!spec) throw new Error(`Unknown tour id "${tourId}"`);
    const fileName = `${tourId}.mp3`;
    const targetPath = resolve(new URL(fileName, themesDir).pathname);
    const hash = promptHash(spec);
    let existingSize = 0;
    try { existingSize = (await stat(targetPath)).size; } catch { existingSize = 0; }
    if (!force && existingSize > 50_000 && manifest[fileName]?.hash === hash) {
      console.log(`[cached] ${fileName} (${existingSize} bytes)`);
      continue;
    }
    if (dryRun) {
      console.log(`[dry-run] would generate ${fileName} (${spec.title})`);
      continue;
    }
    toGenerate.push({ tourId, spec, fileName, targetPath, hash });
  }

  if (dryRun || !toGenerate.length) return;

  apiKey = loadSunoKey();
  const BATCH_SIZE = 4;
  for (let i = 0; i < toGenerate.length; i += BATCH_SIZE) {
    const batch = toGenerate.slice(i, i + BATCH_SIZE);
    const submitted = await Promise.all(batch.map(async item => {
      const taskId = await startSunoTask(apiKey, item.spec);
      console.log(`[submitted] ${item.fileName} -> taskId ${taskId}`);
      return { ...item, taskId };
    }));

    await Promise.all(submitted.map(async item => {
      const track = await pollSunoTask(apiKey, item.taskId);
      await downloadAndEncodeTheme(track.audioUrl, item.targetPath);
      const size = (await stat(item.targetPath)).size;
      manifest[item.fileName] = {
        hash: item.hash,
        model: SUNO_MODEL,
        title: item.spec.title,
        style: item.spec.style,
        taskId: item.taskId,
        bytes: size,
      };
      await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
      console.log(`[generated] ${item.fileName} (${size} bytes · "${item.spec.title}")`);
    }));
  }
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
