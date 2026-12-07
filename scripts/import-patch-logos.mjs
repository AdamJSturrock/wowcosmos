#!/usr/bin/env node
/**
 * Convert downloaded patch logos into `src/patch-logo-<patch>.webp`.
 *
 * Usage: node scripts/import-patch-logos.mjs <folder-with-downloaded-images>
 *
 * Files are matched to patches by name (see MATCHERS). Transparent margins are
 * trimmed and the logo is resized to at most 480px wide. Unmatched files are
 * listed so nothing is silently dropped.
 */
import { readdirSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'src');

// [patch, regex tested against the normalised filename]
export const MATCHERS = [
  ['1.6', /blackwing_lair/],
  ['1.7', /blood_god/],
  ['1.9', /gates_of_ahn/],
  ['2.1', /black_temple/],
  ['2.4', /sunwell/],
  ['3.1', /ulduar/],
  ['3.2', /call_of_the_crusade/],
  ['3.3', /fall_of_the_lich_king/],
  ['4.2', /firelands/],
  ['4.3', /hour_of_twilight/],
  ['5.1', /landfall/],
  ['5.2', /thunder_king/],
  ['5.3', /escalation/],
  ['5.4', /siege_of_orgrimmar/],
  ['6.2', /fury_of_hellfire/],
  ['7.1', /return_to_karazhan/],
  ['7.2', /tomb_of_sargeras_patch_7\.?2|tomb_of_sargeras$/],
  ['7.3', /shadows_of_argus/],
  ['8.1', /tides_of_vengeance/],
  ['8.2', /rise_of_azshara/],
  ['8.3', /visions_of_n.?zoth/],
  ['9.1', /chains_of_domination/],
  ['9.2', /eternity.?s_end/],
  ['10.1', /embers_of_neltharion/],
  ['10.2', /guardians_of_the_dream/],
  ['11.1', /undermine\(d\)_logo_enus$/],
  ['11.2', /ghosts_of_k_aresh_logo$/],
];

// Logopedia's Shadow of the Necropolis is patch 1.11, and Rise of the Zandalari
// is patch 4.1. Neither has a timeline stop. The 3.0 Scourge Invasion uses its era logo.

function normalise(file) {
  return decodeURIComponent(file).replace(/\.[a-z0-9]+$/i, '').replace(/[’']/g, '').replace(/[\s]+/g, '_').toLowerCase();
}

export function matchPatch(file) {
  const name = normalise(file);
  // Prefer the explicit "Patch 7.2" file for the Tomb of Sargeras.
  const hit = MATCHERS.find(([, re]) => re.test(name));
  return hit?.[0] || null;
}

async function main() {
  const dirArg = process.argv[2] || join(homedir(), 'Downloads');
  const dir = resolve(dirArg.replace(/^~/, homedir()));
  const files = readdirSync(dir).filter(f => /\.(png|jpe?g|webp)$/i.test(f) && /warcraft|^wow_the_war_within_/i.test(f));
  if (!files.length) {
    console.error(`No World_of_Warcraft_*.png files found in ${dir}`);
    process.exit(1);
  }
  mkdirSync(outDir, { recursive: true });
  const done = new Map();
  const unmatched = [];
  // Process "Patch 7.2" named files last so they win over the generic Tomb of Sargeras file.
  files.sort((a, b) => Number(/patch_7/i.test(a)) - Number(/patch_7/i.test(b)));
  for (const file of files) {
    const patch = matchPatch(file);
    if (!patch) { unmatched.push(file); continue; }
    const out = join(outDir, `patch-logo-${patch.replace('.', '-')}.webp`);
    await sharp(join(dir, file), { limitInputPixels: false })
      .trim({ threshold: 8 })
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 88, alphaQuality: 100 })
      .toFile(out);
    done.set(patch, file);
    console.log(`patch ${patch.padEnd(5)} <- ${file}`);
  }
  console.log(`\nWrote ${done.size} logos to ${outDir}`);
  if (unmatched.length) console.log(`Unmatched (${unmatched.length}):\n  ${unmatched.join('\n  ')}`);
  const missing = MATCHERS.map(([p]) => p).filter(p => !done.has(p));
  if (missing.length) console.log(`No logo yet for patches: ${missing.join(', ')}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
