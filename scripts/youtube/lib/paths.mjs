import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = path.resolve(__dirname, '../../..');
export const DATA_DIR = path.join(REPO_ROOT, 'data');
export const QUIZ_AUDIO_DIR = path.join(DATA_DIR, 'quiz-audio');
export const CATALOG_SHARDS_DIR = path.join(DATA_DIR, 'catalog-shards');
export const THEMES_DIR = path.join(REPO_ROOT, 'src', 'audio-tours', 'themes');

export const EXPORT_ROOT = path.join(DATA_DIR, 'video-exports', 'youtube');
export const SHORTS_DIR = path.join(EXPORT_ROOT, 'shorts');
export const VIDEOS_DIR = path.join(EXPORT_ROOT, 'videos');
export const THUMBS_DIR = path.join(EXPORT_ROOT, 'thumbnails');
export const WORK_DIR = path.join(EXPORT_ROOT, '.work');
export const QUEUE_PATH = path.join(EXPORT_ROOT, 'queue.json');

export const AUTH_DIR = path.join(DATA_DIR, 'youtube-auth');
export const CLIENT_SECRET_PATH = path.join(AUTH_DIR, 'client_secret.json');
export const TOKENS_PATH = path.join(AUTH_DIR, 'tokens.json');

export const PRODUCTION_ORIGIN = 'https://wowcosmos.com';
export const GAME_URL = `${PRODUCTION_ORIGIN}/boss-quiz/`;
export const CHANNEL_HANDLE = '@wowcosmosatlas';
export const CHANNEL_URL = `https://www.youtube.com/${CHANNEL_HANDLE}`;
export const EXPECTED_CHANNEL_ID = 'UCuiRtE7aN3oeKORoZPe_l6w';

export const CHROME_EXECUTABLE_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

export function findChromeExecutable() {
  for (const candidate of CHROME_EXECUTABLE_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

export async function loadPlaywright() {
  const candidates = [
    path.join(REPO_ROOT, 'node_modules/playwright-core/index.mjs'),
    path.join(REPO_ROOT, 'node_modules/playwright/index.mjs'),
    path.resolve(REPO_ROOT, '../retailerboost-crm/node_modules/playwright-core/index.mjs'),
    path.resolve(REPO_ROOT, '../retailerboost-crm/node_modules/playwright/index.mjs'),
  ];
  for (const modPath of candidates) {
    if (fs.existsSync(modPath)) {
      return import(pathToFileURL(modPath).href);
    }
  }
  try {
    return await import('playwright-core');
  } catch {
    return import('playwright');
  }
}

export function ensureFactoryDirs() {
  for (const dir of [EXPORT_ROOT, SHORTS_DIR, VIDEOS_DIR, THUMBS_DIR, WORK_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function loadQueue() {
  if (!fs.existsSync(QUEUE_PATH)) return null;
  return JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
}

export function saveQueue(queue) {
  ensureFactoryDirs();
  queue.updatedAt = new Date().toISOString();
  const tmp = `${QUEUE_PATH}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(queue, null, 2)}\n`);
  fs.renameSync(tmp, QUEUE_PATH);
}
