#!/usr/bin/env node
/**
 * Renders high-resolution CurseForge, Wago Addons, and WoWInterface listing assets
 * (icons, hero banner, and 4 feature showcase screenshots) into:
 *   - addon/listing/*.png  (ready to upload to CurseForge / Wago / WoWInterface)
 *   - src/addon/*.webp     (optimized web assets for https://wowcosmos.com/addon/)
 */

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const LISTING_DIR = join(ROOT, 'addon', 'listing');
const WEB_DIR = join(ROOT, 'src', 'addon');

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function renderIcon({ outName, badgeText, accentHex, glowHex }) {
  const baseIcon = await sharp(join(ROOT, 'brand', 'icon-512.png'))
    .resize(316, 316, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <defs>
      <radialGradient id="bg" cx="50%" cy="42%" r="68%">
        <stop offset="0%" stop-color="${glowHex}" stop-opacity="0.45"/>
        <stop offset="55%" stop-color="#0b1222" stop-opacity="0.98"/>
        <stop offset="100%" stop-color="#050811" stop-opacity="1"/>
      </radialGradient>
      <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${accentHex}"/>
        <stop offset="100%" stop-color="#926b20"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" rx="44" fill="url(#bg)"/>
    <rect x="10" y="10" width="380" height="380" rx="36" fill="none" stroke="url(#rim)" stroke-width="5" stroke-opacity="0.88"/>
    <rect x="20" y="20" width="360" height="360" rx="28" fill="none" stroke="${accentHex}" stroke-width="1.5" stroke-opacity="0.32"/>
    ${badgeText ? `
      <rect x="52" y="324" width="296" height="44" rx="22" fill="#070b15" fill-opacity="0.92" stroke="${accentHex}" stroke-width="2.5"/>
      <text x="200" y="353" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="20" font-weight="700" letter-spacing="1.8" fill="${accentHex}">${esc(badgeText)}</text>
    ` : ''}
  </svg>`);

  const composed = await sharp(svg)
    .composite([{ input: baseIcon, left: 42, top: badgeText ? 18 : 42 }])
    .png()
    .toBuffer();

  await sharp(composed).png({ compressionLevel: 9 }).toFile(join(LISTING_DIR, `${outName}.png`));
  await sharp(composed).webp({ quality: 90 }).toFile(join(WEB_DIR, `${outName}.webp`));
}

async function renderBanner() {
  const bg = await sharp(join(ROOT, 'docs', 'screenshots', 'great-dark-beyond.webp'))
    .resize(1200, 400, { fit: 'cover', position: 'center' })
    .modulate({ brightness: 0.58, saturation: 1.08 })
    .png()
    .toBuffer();

  const icon = await sharp(join(ROOT, 'brand', 'icon-512.png'))
    .resize(210, 210, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
    <defs>
      <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#050811" stop-opacity="0.92"/>
        <stop offset="58%" stop-color="#080e1d" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="#050811" stop-opacity="0.35"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="400" fill="url(#fade)"/>
    <rect x="14" y="14" width="1172" height="372" rx="18" fill="none" stroke="#d4af37" stroke-opacity="0.55" stroke-width="2"/>
    <text x="312" y="114" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="4" fill="#d4af37">WORLD OF WARCRAFT ADDON · RETAIL · CLASSIC · FOREVER</text>
    <text x="310" y="182" font-family="Georgia, 'Times New Roman', serif" font-size="68" font-weight="700" fill="#fff7e2">WoWCosmos</text>
    <text x="312" y="232" font-family="system-ui, -apple-system, sans-serif" font-size="27" font-weight="500" fill="#dce6f5">Interactive Atlas, Lore Codex &amp; 106 Narrated Audio Tours</text>
    <g transform="translate(312, 266)">
      <rect width="188" height="44" rx="22" fill="#131c31" stroke="#d4af37" stroke-width="1.5"/>
      <text x="94" y="28" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#fde68a">608 Voice Chapters</text>
      <rect x="204" width="188" height="44" rx="22" fill="#131c31" stroke="#7dd3fc" stroke-width="1.5"/>
      <text x="298" y="28" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#bae6fd">540 Lore Dossiers</text>
      <rect x="408" width="212" height="44" rx="22" fill="#131c31" stroke="#86efac" stroke-width="1.5"/>
      <text x="514" y="28" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#bbf7d0">World Map Side Drawer</text>
    </g>
    <text x="312" y="352" font-family="system-ui, -apple-system, sans-serif" font-size="17" fill="#94a3b8">100% Free Companion Addon · wowcosmos.com/addon · CurseForge · Wago · WoWInterface</text>
  </svg>`);

  const out = await sharp(bg)
    .composite([
      { input: overlay, left: 0, top: 0 },
      { input: icon, left: 66, top: 95 },
    ])
    .png()
    .toBuffer();

  await sharp(out).png({ compressionLevel: 9 }).toFile(join(LISTING_DIR, 'banner-1200x400.png'));
  await sharp(out).webp({ quality: 88 }).toFile(join(WEB_DIR, 'banner-1200x400.webp'));
}

async function renderShowcase({ bgFile, outName, kicker, heading, subheading, mockupSvg }) {
  const bg = await sharp(join(ROOT, bgFile))
    .resize(1600, 900, { fit: 'cover', position: 'center' })
    .modulate({ brightness: 0.48, saturation: 1.05 })
    .blur(1.5)
    .png()
    .toBuffer();

  const frameSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
    <defs>
      <linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#050811" stop-opacity="0.90"/>
        <stop offset="28%" stop-color="#080e1d" stop-opacity="0.58"/>
        <stop offset="100%" stop-color="#050811" stop-opacity="0.92"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#scrim)"/>
    <text x="72" y="70" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="3.5" fill="#d4af37">${esc(kicker)}</text>
    <text x="72" y="122" font-family="Georgia, 'Times New Roman', serif" font-size="48" font-weight="700" fill="#fff7e2">${esc(heading)}</text>
    <text x="72" y="160" font-family="system-ui, -apple-system, sans-serif" font-size="22" fill="#cbd5e1">${esc(subheading)}</text>
    ${mockupSvg}
    <text x="72" y="864" font-family="system-ui, -apple-system, sans-serif" font-size="17" fill="#94a3b8">WoWCosmos Addon v1.0.0 · Type /wc in-game · wowcosmos.com/addon</text>
  </svg>`);

  const out = await sharp(bg)
    .composite([{ input: frameSvg, left: 0, top: 0 }])
    .png()
    .toBuffer();

  await sharp(out).png({ compressionLevel: 9 }).toFile(join(LISTING_DIR, `${outName}.png`));
  await sharp(out).webp({ quality: 86 }).toFile(join(WEB_DIR, `${outName}.webp`));
}

async function main() {
  await mkdir(LISTING_DIR, { recursive: true });
  await mkdir(WEB_DIR, { recursive: true });

  console.log('[addon-assets] Rendering CurseForge / Wago / WoWInterface icons & banner...');
  await renderIcon({ outName: 'icon-400x400', badgeText: 'WOW ADDON', accentHex: '#eab308', glowHex: '#1d4ed8' });
  await renderIcon({ outName: 'icon-chronicles-400x400', badgeText: 'CHRONICLES AUDIO', accentHex: '#38bdf8', glowHex: '#0369a1' });
  await renderIcon({ outName: 'icon-raids-400x400', badgeText: 'RAID LORE AUDIO', accentHex: '#f97316', glowHex: '#9a3412' });
  await renderBanner();

  console.log('[addon-assets] Rendering 4 showcase screenshots (1600x900)...');
  await renderShowcase({
    bgFile: 'docs/screenshots/great-dark-beyond.webp',
    outName: 'screenshot-01-audio-tours',
    kicker: 'IN-GAME AUDIO TOUR PLAYER · /WC TOURS',
    heading: '106 Narrated Warcraft Audio Tours Inside WoW',
    subheading: 'Stream-free local MP3 voice playback with live synced subtitles, chapter queue, and Dialog volume control.',
    mockupSvg: `
      <g transform="translate(72, 200)">
        <rect width="1456" height="624" rx="16" fill="#090d18" fill-opacity="0.95" stroke="#d4af37" stroke-width="2.5"/>
        <rect x="0" y="0" width="1456" height="58" rx="16" fill="#101729"/>
        <text x="28" y="37" font-family="Georgia, serif" font-size="24" font-weight="700" fill="#eab308">WoWCosmos</text>
        <text x="212" y="37" font-family="system-ui, sans-serif" font-size="18" fill="#94a3b8">·  Interactive Atlas, Lore Codex &amp; Audio Tours</text>
        <g transform="translate(28, 76)">
          <rect width="150" height="36" rx="8" fill="#3a2f12" stroke="#d4af37"/>
          <text x="75" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#fef08a">Audio Tours</text>
          <rect x="162" width="145" height="36" rx="8" fill="#131c31" stroke="#334155"/>
          <text x="234" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#cbd5e1">Lore Codex</text>
          <rect x="319" width="145" height="36" rx="8" fill="#131c31" stroke="#334155"/>
          <text x="391" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#cbd5e1">Here &amp; Now</text>
          <rect x="476" width="175" height="36" rx="8" fill="#131c31" stroke="#334155"/>
          <text x="563" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#cbd5e1">Settings &amp; Packs</text>
        </g>
        <!-- Left Tour List -->
        <rect x="28" y="132" width="420" height="466" rx="10" fill="#0d1323" stroke="#334155"/>
        <g transform="translate(42, 148)">
          <rect width="392" height="62" rx="8" fill="#3a2f12" stroke="#d4af37"/>
          <text x="14" y="26" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#fde68a">Arthas Menethil: The Fall of a Prince</text>
          <text x="14" y="48" font-family="system-ui, sans-serif" font-size="14" fill="#cbd5e1">~7.5 min · 10 chapters · Character Saga</text>
          <rect y="74" width="392" height="62" rx="8" fill="#141d31"/>
          <text x="14" y="100" font-family="system-ui, sans-serif" font-size="17" fill="#e2e8f0">Sylvanas Windrunner: Ranger to Banshee</text>
          <text x="14" y="122" font-family="system-ui, sans-serif" font-size="14" fill="#94a3b8">~6.5 min · 8 chapters · Character Saga</text>
          <rect y="148" width="392" height="62" rx="8" fill="#141d31"/>
          <text x="14" y="174" font-family="system-ui, sans-serif" font-size="17" fill="#e2e8f0">Ulduar: Prison of Yogg-Saron</text>
          <text x="14" y="196" font-family="system-ui, sans-serif" font-size="14" fill="#94a3b8">~8.0 min · 7 chapters · Raid Lore Tour</text>
          <rect y="222" width="392" height="62" rx="8" fill="#141d31"/>
          <text x="14" y="248" font-family="system-ui, sans-serif" font-size="17" fill="#e2e8f0">Titan Pantheon &amp; Ancient Facilities</text>
          <text x="14" y="270" font-family="system-ui, sans-serif" font-size="14" fill="#94a3b8">~6.0 min · 8 chapters · World Chronicle</text>
          <rect y="296" width="392" height="62" rx="8" fill="#141d31"/>
          <text x="14" y="322" font-family="system-ui, sans-serif" font-size="17" fill="#e2e8f0">Xal’atath: Harbinger of the Void</text>
          <text x="14" y="344" font-family="system-ui, sans-serif" font-size="14" fill="#94a3b8">~5.5 min · 6 chapters · Character Saga</text>
          <rect y="370" width="392" height="62" rx="8" fill="#141d31"/>
          <text x="14" y="396" font-family="system-ui, sans-serif" font-size="17" fill="#e2e8f0">Molten Core: Heart of the Firelord</text>
          <text x="14" y="418" font-family="system-ui, sans-serif" font-size="14" fill="#94a3b8">~5.5 min · 6 chapters · Raid Lore Tour</text>
        </g>
        <!-- Right Player Panel -->
        <rect x="468" y="132" width="960" height="466" rx="10" fill="#0d1323" stroke="#334155"/>
        <text x="496" y="174" font-family="Georgia, serif" font-size="28" font-weight="700" fill="#fde68a">Arthas Menethil: The Fall of a Prince</text>
        <text x="496" y="204" font-family="system-ui, sans-serif" font-size="16" fill="#94a3b8">Eastern Kingdoms · Northrend · Shadowlands  ·  Chapter 1/10 — Tirisfal Glades</text>
        <g transform="translate(496, 224)">
          <rect width="134" height="36" rx="8" fill="#854d0e" stroke="#eab308"/>
          <text x="67" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#fff">Stop Audio</text>
          <rect x="146" width="90" height="36" rx="8" fill="#1e293b" stroke="#475569"/>
          <text x="191" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#e2e8f0">Prev</text>
          <rect x="248" width="90" height="36" rx="8" fill="#1e293b" stroke="#475569"/>
          <text x="293" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#e2e8f0">Next</text>
          <rect x="742" width="162" height="36" rx="8" fill="#1e293b" stroke="#38bdf8"/>
          <text x="823" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" fill="#bae6fd">3D Web Tour URL</text>
        </g>
        <!-- Progress bar -->
        <rect x="496" y="276" width="904" height="22" rx="11" fill="#172035"/>
        <rect x="496" y="276" width="520" height="22" rx="11" fill="#d4af37"/>
        <text x="948" y="292" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#ffffff">0:29 / 0:51</text>
        <!-- Live Subtitle Box -->
        <rect x="496" y="314" width="904" height="92" rx="10" fill="#131c31" stroke="#d4af37" stroke-opacity="0.7"/>
        <text x="518" y="346" font-family="system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="2" fill="#d4af37">LIVE SYNCED SUBTITLE</text>
        <text x="518" y="376" font-family="Georgia, serif" font-size="20" fill="#fef3c7">“Along its quiet lanes rode young Prince Arthas Menethil: headstrong, fiercely loyal,</text>
        <text x="518" y="398" font-family="Georgia, serif" font-size="20" fill="#fef3c7">and desperate to prove himself worthy of King Terenas’s throne.”</text>
        <!-- Chapter list preview -->
        <text x="496" y="440" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#d4af37">Tour Chapters</text>
        <g transform="translate(496, 454)">
          <rect width="904" height="34" rx="6" fill="#3a2f12"/>
          <text x="14" y="22" font-family="system-ui, sans-serif" font-size="15" fill="#fde68a">1. The Golden Heir of Lordaeron  (Tirisfal Glades) — Playing</text>
          <rect y="40" width="904" height="34" rx="6" fill="#141d31"/>
          <text x="14" y="62" font-family="system-ui, sans-serif" font-size="15" fill="#cbd5e1">2. Shadows Over the Granaries  (Western Plaguelands)</text>
          <rect y="80" width="904" height="34" rx="6" fill="#141d31"/>
          <text x="14" y="102" font-family="system-ui, sans-serif" font-size="15" fill="#cbd5e1">3. The Culling of Stratholme  (Eastern Plaguelands)</text>
        </g>
      </g>
    `,
  });

  await renderShowcase({
    bgFile: 'docs/screenshots/eversong-lore.webp',
    outName: 'screenshot-02-world-map-lore',
    kicker: 'NATIVE WORLD MAP INTEGRATION · ZERO TAINT',
    heading: 'Lore Dossiers & Audio Tours Right Beside Your World Map',
    subheading: 'Click any continent or zone on Blizzard’s World Map to read origins, era changes, book citations, and launch matching tours.',
    mockupSvg: `
      <g transform="translate(72, 200)">
        <rect width="940" height="624" rx="14" fill="#0d1323" fill-opacity="0.82" stroke="#475569" stroke-width="2"/>
        <text x="30" y="42" font-family="Georgia, serif" font-size="24" font-weight="700" fill="#e2e8f0">Blizzard World Map — Eversong Woods</text>
        <rect x="752" y="16" width="164" height="34" rx="8" fill="#3a2f12" stroke="#eab308" stroke-width="2"/>
        <text x="834" y="38" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#fde68a">WoWCosmos</text>
        <text x="470" y="328" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#cbd5e1" fill-opacity="0.88">Seamless Side-Drawer Syncs Automatically</text>
        <text x="470" y="366" text-anchor="middle" font-family="system-ui, sans-serif" font-size="19" fill="#94a3b8">Hooks WorldMapFrame:OnMapChanged cleanly across Retail &amp; Classic</text>
        <!-- Attached WoWCosmos Side Drawer -->
        <g transform="translate(956, 0)">
          <rect width="500" height="624" rx="14" fill="#090d18" fill-opacity="0.97" stroke="#d4af37" stroke-width="2.5"/>
          <text x="24" y="40" font-family="Georgia, serif" font-size="20" font-weight="700" fill="#eab308">WoWCosmos Lore</text>
          <text x="24" y="84" font-family="Georgia, serif" font-size="30" font-weight="700" fill="#fff7e2">Eversong Woods</text>
          <text x="24" y="112" font-family="system-ui, sans-serif" font-size="15" fill="#7dd3fc">3 Audio Tour(s) · 4 Book Reference(s)</text>
          <rect x="24" y="132" width="452" height="40" rx="8" fill="#854d0e" stroke="#eab308"/>
          <text x="250" y="158" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#fff">Play: Kael’thas &amp; Quel’Thalas Saga</text>
          <text x="24" y="206" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#d4af37">Origins &amp; History</text>
          <text x="24" y="234" font-family="system-ui, sans-serif" font-size="15" fill="#e2e8f0">Golden autumn forests sustained by the Sunwell’s</text>
          <text x="24" y="256" font-family="system-ui, sans-serif" font-size="15" fill="#e2e8f0">eternal magic since Dath’Remar Sunstrider’s exiles</text>
          <text x="24" y="278" font-family="system-ui, sans-serif" font-size="15" fill="#e2e8f0">founded the kingdom of Quel’Thalas.</text>
          <text x="24" y="322" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#d4af37">Role Across the Eras</text>
          <text x="24" y="350" font-family="system-ui, sans-serif" font-size="15" fill="#e2e8f0">Scarred by Arthas’s Dead Scar in the Third War,</text>
          <text x="24" y="372" font-family="system-ui, sans-serif" font-size="15" fill="#e2e8f0">reclaimed in Burning Crusade, and united against</text>
          <text x="24" y="394" font-family="system-ui, sans-serif" font-size="15" fill="#e2e8f0">Xal’atath’s Voidstorm in Midnight.</text>
          <text x="24" y="440" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#7dd3fc">Warcraft Lore Library</text>
          <text x="24" y="468" font-family="system-ui, sans-serif" font-size="15" fill="#cbd5e1">• Sylvanas (Christie Golden)</text>
          <text x="24" y="492" font-family="system-ui, sans-serif" font-size="15" fill="#cbd5e1">• Arthas: Rise of the Lich King</text>
          <text x="24" y="516" font-family="system-ui, sans-serif" font-size="15" fill="#cbd5e1">• World of Warcraft: Chronicle Vol. III</text>
          <rect x="24" y="562" width="218" height="38" rx="8" fill="#1e293b" stroke="#475569"/>
          <text x="133" y="586" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" fill="#f8fafc">Open Full Atlas</text>
          <rect x="258" y="562" width="218" height="38" rx="8" fill="#1e293b" stroke="#38bdf8"/>
          <text x="367" y="586" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" fill="#bae6fd">Copy 3D Globe URL</text>
        </g>
      </g>
    `,
  });

  await renderShowcase({
    bgFile: 'docs/screenshots/karesh.webp',
    outName: 'screenshot-03-raid-chronicles',
    kicker: 'LOCATION-AWARE TOASTS · ALL 64 RAIDS COVERED',
    heading: 'Auto-Triggered Raid & Zone Audio Tours As You Explore',
    subheading: 'Step into Molten Core, Ulduar, Icecrown Citadel, or Nerub-ar Palace and hear boss-by-boss lore narration.',
    mockupSvg: `
      <g transform="translate(260, 236)">
        <!-- Unobtrusive Top Toast Preview -->
        <rect width="1080" height="218" rx="16" fill="#090d18" fill-opacity="0.96" stroke="#eab308" stroke-width="3"/>
        <rect x="28" y="34" width="96" height="96" rx="18" fill="#131c31" stroke="#d4af37" stroke-width="2"/>
        <text x="76" y="92" text-anchor="middle" font-family="Georgia, serif" font-size="36" font-weight="700" fill="#eab308">WC</text>
        <text x="150" y="60" font-family="system-ui, sans-serif" font-size="16" font-weight="700" letter-spacing="2.8" fill="#eab308">RAID AUDIO TOUR AVAILABLE</text>
        <text x="150" y="102" font-family="Georgia, serif" font-size="34" font-weight="700" fill="#fff7e2">Icecrown Citadel: Throne of the Damned</text>
        <text x="150" y="136" font-family="system-ui, sans-serif" font-size="20" fill="#cbd5e1">Chapter 1 · Entering the Lower Spire — Lord Marrowgar &amp; Lady Deathwhisper</text>
        <g transform="translate(150, 158)">
          <rect width="210" height="40" rx="8" fill="#854d0e" stroke="#eab308"/>
          <text x="105" y="26" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#fff">Play Audio Tour</text>
          <rect x="226" width="160" height="40" rx="8" fill="#1e293b" stroke="#475569"/>
          <text x="306" y="26" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#e2e8f0">Read Lore</text>
          <rect x="402" width="140" height="40" rx="8" fill="#1e293b" stroke="#475569"/>
          <text x="472" y="26" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" fill="#94a3b8">Dismiss</text>
        </g>
        <!-- Feature pills below -->
        <g transform="translate(0, 268)">
          <rect width="340" height="170" rx="14" fill="#0d1323" fill-opacity="0.92" stroke="#334155"/>
          <text x="24" y="44" font-family="Georgia, serif" font-size="24" font-weight="700" fill="#fde68a">Combat-Safe UX</text>
          <text x="24" y="82" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">Automatically hides during</text>
          <text x="24" y="108" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">InCombatLockdown() so it</text>
          <text x="24" y="134" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">never interrupts pulls.</text>

          <rect x="370" width="340" height="170" rx="14" fill="#0d1323" fill-opacity="0.92" stroke="#334155"/>
          <text x="394" y="44" font-family="Georgia, serif" font-size="24" font-weight="700" fill="#7dd3fc">64 Raid Tours</text>
          <text x="394" y="82" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">100% raid coverage from</text>
          <text x="394" y="108" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">Molten Core &amp; Black Temple</text>
          <text x="394" y="134" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">through Midnight raids.</text>

          <rect x="740" width="340" height="170" rx="14" fill="#0d1323" fill-opacity="0.92" stroke="#334155"/>
          <text x="764" y="44" font-family="Georgia, serif" font-size="24" font-weight="700" fill="#86efac">Modular Packs</text>
          <text x="764" y="82" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">0.7 MB core addon plus two</text>
          <text x="764" y="108" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">optional voice packs —</text>
          <text x="764" y="134" font-family="system-ui, sans-serif" font-size="17" fill="#cbd5e1">fast updates forever.</text>
        </g>
      </g>
    `,
  });

  await renderShowcase({
    bgFile: 'docs/screenshots/azeroth-globe.webp',
    outName: 'screenshot-04-cosmos-companion',
    kicker: 'MULTI-FLAVOR SUPPORT · RETAIL · CLASSIC · FOREVER',
    heading: 'One Addon Across Every Era + Full 3D Web Companion',
    subheading: 'Track discovered zones across characters, browse 540 Lore Codex dossiers, or copy any link straight to the 3D globe.',
    mockupSvg: `
      <g transform="translate(72, 224)">
        <rect width="460" height="560" rx="16" fill="#090d18" fill-opacity="0.94" stroke="#eab308" stroke-width="2"/>
        <text x="32" y="54" font-family="Georgia, serif" font-size="28" font-weight="700" fill="#fde68a">WoWCosmos (Core)</text>
        <text x="32" y="88" font-family="system-ui, sans-serif" font-size="18" fill="#86efac">~0.7 MB · Required</text>
        <text x="32" y="142" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Complete 540-place Lore Codex</text>
        <text x="32" y="180" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• World Map Lore Side Drawer</text>
        <text x="32" y="218" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• 106 Tour Scripts &amp; Chapter Player</text>
        <text x="32" y="256" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Zone &amp; Raid Discovery Tracker</text>
        <text x="32" y="294" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Draggable Minimap Button + /wc</text>
        <text x="32" y="332" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Retail 12.x, TWW, Classic &amp; Forever</text>
        <rect x="32" y="484" width="396" height="44" rx="10" fill="#3a2f12" stroke="#eab308"/>
        <text x="230" y="512" text-anchor="middle" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#fef08a">Works Standalone in Transcript Mode</text>

        <rect x="498" width="460" height="560" rx="16" fill="#090d18" fill-opacity="0.94" stroke="#38bdf8" stroke-width="2"/>
        <text x="530" y="54" font-family="Georgia, serif" font-size="28" font-weight="700" fill="#bae6fd">Audio: Chronicles</text>
        <text x="530" y="88" font-family="system-ui, sans-serif" font-size="18" fill="#7dd3fc">~89 MB · Optional Pack</text>
        <text x="530" y="142" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• 42 Guided Lore Audio Tours</text>
        <text x="530" y="180" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Expansion Stories (Classic–Midnight)</text>
        <text x="530" y="218" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Character Sagas (Arthas, Thrall, etc.)</text>
        <text x="530" y="256" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• World Chronicles &amp; Cosmic Realms</text>
        <text x="530" y="294" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Optional Atmospheric Theme Music</text>
        <text x="530" y="332" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Native MP3 playback via Dialog channel</text>
        <rect x="530" y="484" width="396" height="44" rx="10" fill="#0c2d48" stroke="#38bdf8"/>
        <text x="728" y="512" text-anchor="middle" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#e0f2fe">WoWCosmos_Audio_Chronicles</text>

        <rect x="996" width="460" height="560" rx="16" fill="#090d18" fill-opacity="0.94" stroke="#f97316" stroke-width="2"/>
        <text x="1028" y="54" font-family="Georgia, serif" font-size="28" font-weight="700" fill="#fed7aa">Audio: Raid Tours</text>
        <text x="1028" y="88" font-family="system-ui, sans-serif" font-size="18" fill="#fb923c">~149 MB · Optional Pack</text>
        <text x="1028" y="142" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• All 64 World of Warcraft Raids</text>
        <text x="1028" y="180" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Boss-by-Boss Narrated Chapters</text>
        <text x="1028" y="218" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Classic, TBC, Wrath, Cata &amp; MoP</text>
        <text x="1028" y="256" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• WoD, Legion, BfA &amp; Shadowlands</text>
        <text x="1028" y="294" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Dragonflight, War Within &amp; Midnight</text>
        <text x="1028" y="332" font-family="system-ui, sans-serif" font-size="18" fill="#e2e8f0">• Auto-triggers when entering raids</text>
        <rect x="1028" y="484" width="396" height="44" rx="10" fill="#431407" stroke="#f97316"/>
        <text x="1226" y="512" text-anchor="middle" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#ffedd5">WoWCosmos_Audio_Raids</text>
      </g>
    `,
  });

  console.log('[addon-assets] Done! Files written to addon/listing/ and src/addon/.');
}

main().catch(err => {
  console.error('[addon-assets] Failed:', err);
  process.exitCode = 1;
});
