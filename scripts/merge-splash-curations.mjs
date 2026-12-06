#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { SPLASH_THEMES, SPLASH_FONTS } from '../src/splash-themes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SCRATCH = '/Users/adamsturrock/.gemini/antigravity/brain/17bc92aa-2e16-4aa6-8056-b2024c6e1bb7/scratch';

const VALID_FOCUS = new Set(['hero-upper', 'portrait', 'full-action', 'colossal', 'wide-profile']);
const VALID_SIDE = new Set(['left', 'right']);

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function sanitizeEntry(raw, manifestEntry = {}) {
  const out = {};
  const anims = Array.isArray(manifestEntry.animations) ? manifestEntry.animations : [];
  if (raw.clip && (!anims.length || anims.some(a => a.toLowerCase() === String(raw.clip).toLowerCase()))) {
    const exact = anims.find(a => a.toLowerCase() === String(raw.clip).toLowerCase());
    out.clip = exact || raw.clip;
  }
  if (typeof raw.time === 'number' && Number.isFinite(raw.time)) {
    out.time = Number(Math.max(0, Math.min(8, raw.time)).toFixed(3));
  }
  if (typeof raw.yaw === 'number' && Number.isFinite(raw.yaw)) {
    out.yaw = Math.round(Math.max(-180, Math.min(180, raw.yaw)));
  }
  if (typeof raw.pitch === 'number' && Number.isFinite(raw.pitch)) {
    out.pitch = Math.round(Math.max(-35, Math.min(35, raw.pitch)));
  }
  if (VALID_FOCUS.has(raw.focus)) out.focus = raw.focus;
  if (VALID_SIDE.has(raw.side)) out.side = raw.side;
  if (typeof raw.zoom === 'number' && Number.isFinite(raw.zoom)) {
    out.zoom = Number(Math.max(0.7, Math.min(1.48, raw.zoom)).toFixed(2));
  }
  if (typeof raw.yBias === 'number' && Number.isFinite(raw.yBias) && Math.abs(raw.yBias) >= 0.005) {
    out.yBias = Number(Math.max(-0.25, Math.min(0.25, raw.yBias)).toFixed(2));
  }
  if (typeof raw.roll === 'number' && Number.isFinite(raw.roll)) {
    out.roll = Number(Math.max(-3.8, Math.min(3.8, raw.roll)).toFixed(1));
  }
  if (raw.theme && SPLASH_THEMES[raw.theme]) out.theme = raw.theme;
  if (raw.font && SPLASH_FONTS[raw.font]) out.font = raw.font;
  if (raw.titleOverride && typeof raw.titleOverride === 'string') {
    out.titleOverride = raw.titleOverride.replace(/—/g, '-').trim();
  }
  if (raw.tagline && typeof raw.tagline === 'string') {
    out.tagline = raw.tagline.replace(/—/g, '-').trim();
  }
  if (raw.kickerOverride && typeof raw.kickerOverride === 'string') {
    out.kickerOverride = raw.kickerOverride.replace(/—/g, '-').trim();
  }
  return out;
}

const s1 = readJsonIfExists(path.join(SCRATCH, 'curation-showcase-1.json')) || {};
const s2 = readJsonIfExists(path.join(SCRATCH, 'curation-showcase-2.json')) || {};
const s3 = readJsonIfExists(path.join(SCRATCH, 'curation-showcase-3.json')) || {};
const iconicBosses = readJsonIfExists(path.join(SCRATCH, 'curation-iconic-bosses.json')) || {};
const outlierBosses = readJsonIfExists(path.join(SCRATCH, 'curation-outlier-bosses.json')) || {};
const fullBossAudit = readJsonIfExists(path.join(SCRATCH, 'bosses-full-audit.json')) || [];

const showcaseCurated = {};
for (const slug of Object.keys(showcase3DManifest).sort()) {
  const raw = s3[slug] || s2[slug] || s1[slug];
  if (raw) {
    showcaseCurated[slug] = sanitizeEntry(raw, showcase3DManifest[slug]);
  }
}

const bossCurated = {};
// 1. Seed from full 1,095-boss geometric audit (empirical zero-clip best clip/time/yaw/pitch/focus)
if (Array.isArray(fullBossAudit)) {
  for (const row of fullBossAudit) {
    if (!row || !row.best || !row.id) continue;
    const m = /^boss-(\d+)$/.exec(row.id);
    if (!m) continue;
    const bossId = m[1];
    const manifestEntry = boss3DManifest[bossId];
    if (!manifestEntry) continue;
    const b = row.best;
    const rep = b.report || {};
    let adjZoom = b.zoom;
    if (rep.maxX > 0.99 || rep.minX < 0.01) {
      adjZoom = Math.max(0.84, Number(((b.zoom || 1) * 0.90).toFixed(2)));
    }
    bossCurated[bossId] = sanitizeEntry({
      clip: b.clip,
      time: b.time,
      yaw: b.yaw,
      pitch: b.pitch,
      focus: b.focus,
      side: b.side,
      zoom: adjZoom,
      yBias: b.yBias,
      roll: b.roll,
    }, manifestEntry);
  }
}

// 2. Overlay visually audited outlier bosses
for (const [bossId, raw] of Object.entries(outlierBosses)) {
  if (!boss3DManifest[bossId]) continue;
  bossCurated[bossId] = {
    ...(bossCurated[bossId] || {}),
    ...sanitizeEntry(raw, boss3DManifest[bossId]),
  };
}

// 3. Overlay visually directed 58 Iconic Raid Bosses (highest priority!)
for (const [bossId, raw] of Object.entries(iconicBosses)) {
  if (!boss3DManifest[bossId]) continue;
  bossCurated[bossId] = sanitizeEntry(raw, boss3DManifest[bossId]);
}

// Sort bossCurated numerically
const sortedBossEntries = Object.entries(bossCurated).sort((a, b) => Number(a[0]) - Number(b[0]));

const lines = [
  '// Curated Borderlands-style 3D Splash Pose, Camera Framing, Typography, Theme & Tagline Registry.',
  '// Visually curated across all 138 Showcase Heroes, Artifacts, Mounts, Starships & Monuments,',
  '// all 58 Iconic Raid Bosses, plus empirically verified geometric framing across all 1,095 Bosses.',
  '// Kept separate from auto-generated R2 manifests so remote manifest refreshes never clobber curation.',
  '',
  'export const SHOWCASE_SPLASH_CURATED = {',
];

for (const [slug, val] of Object.entries(showcaseCurated)) {
  lines.push(`  ${JSON.stringify(slug)}: ${JSON.stringify(val)},`);
}
lines.push('};', '', 'export const BOSS_SPLASH_CURATED = {');

for (const [bossId, val] of sortedBossEntries) {
  lines.push(`  ${JSON.stringify(bossId)}: ${JSON.stringify(val)},`);
}
lines.push('};', '');
lines.push(`export function getCuratedSplash(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const canonical = entry.canonicalSlug ? String(entry.canonicalSlug).trim().toLowerCase() : '';
  if (canonical && SHOWCASE_SPLASH_CURATED[canonical]) {
    return SHOWCASE_SPLASH_CURATED[canonical];
  }
  const slug = entry.slug ? String(entry.slug).trim().toLowerCase() : '';
  if (slug && SHOWCASE_SPLASH_CURATED[slug]) {
    return SHOWCASE_SPLASH_CURATED[slug];
  }
  const bossId = entry.bossId != null ? String(entry.bossId) : (entry.id != null ? String(entry.id) : '');
  if (bossId && BOSS_SPLASH_CURATED[bossId]) {
    return BOSS_SPLASH_CURATED[bossId];
  }
  return null;
}
`);

const outPath = path.join(ROOT, 'src', 'splash-curated.js');
fs.writeFileSync(outPath, lines.join('\n'));
console.log(`Wrote ${outPath}: ${Object.keys(showcaseCurated).length} showcase + ${sortedBossEntries.length} bosses.`);
