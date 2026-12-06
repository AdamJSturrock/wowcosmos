# WoWCosmos Addon Publishing Checklist (CurseForge, Wago & WoWInterface)

Everything is built, packaged, tested, and published to GitHub Releases (`addon-v1.0.0`).
Because CurseForge, Wago Addons, and WoWInterface require interactive OAuth/Google login & CAPTCHA verification to create your creator accounts, follow this quick checklist (~5 minutes total) using **`adam@sturrock.co`** and username **`wowcosmos`**:

## Ready-to-Upload Files

Built locally in `addon-dist/` AND live on GitHub Releases (`https://github.com/AdamJSturrock/wowcosmos/releases/tag/addon-v1.0.0`):
- `WoWCosmos-1.0.0.zip` (~0.67 MB — Core Addon)
- `WoWCosmos_Audio_Chronicles-1.0.0.zip` (~89 MB — Optional Chronicles Audio Pack)
- `WoWCosmos_Audio_Raids-1.0.0.zip` (~149 MB — Optional Raid Lore Audio Pack)

Artwork in `addon/listing/`:
- Core Icon: `addon/listing/icon-400x400.png`
- Chronicles Pack Icon: `addon/listing/icon-chronicles-400x400.png`
- Raids Pack Icon: `addon/listing/icon-raids-400x400.png`
- Hero Banner: `addon/listing/banner-1200x400.png`
- Screenshots: `screenshot-01-audio-tours.png`, `screenshot-02-world-map-lore.png`, `screenshot-03-raid-chronicles.png`, `screenshot-04-cosmos-companion.png`

---

## 1. CurseForge (Recommended Primary Directory)

1. Go to **https://authors.curseforge.com/** and click **Sign in with Google** using **`adam@sturrock.co`** (set display username to **`wowcosmos`**).
2. Click **Start Project** → Game: **World of Warcraft** → Category: **Lore** (secondary: **Map & Minimap**, **Audio & Video**).
3. Create **3 projects** (same modular structure as *VoiceOver*):
   - **Project 1:** `WoWCosmos` (slug: `wowcosmos`)
     - Upload icon: `addon/listing/icon-400x400.png`
     - Paste description from: `addon/listing/CURSEFORGE_DESCRIPTION.md`
     - Upload screenshots: all 4 `addon/listing/screenshot-0*.png` + `banner-1200x400.png`
     - Upload file: `addon-dist/WoWCosmos-1.0.0.zip` (tag supported game versions: Retail 12.0.x / 11.x, Classic Era, TBC, Mists Classic)
   - **Project 2:** `WoWCosmos Audio Pack: Chronicles & Sagas` (slug: `wowcosmos-audio-chronicles`)
     - Upload icon: `addon/listing/icon-chronicles-400x400.png`
     - Required Dependency: link to `WoWCosmos`
     - Upload file: `addon-dist/WoWCosmos_Audio_Chronicles-1.0.0.zip`
   - **Project 3:** `WoWCosmos Audio Pack: Raid Lore Tours` (slug: `wowcosmos-audio-raids`)
     - Upload icon: `addon/listing/icon-raids-400x400.png`
     - Required Dependency: link to `WoWCosmos`
     - Upload file: `addon-dist/WoWCosmos_Audio_Raids-1.0.0.zip`
4. Under CurseForge API Tokens, create a token and save it as GitHub Repo Secret `CF_API_KEY` (and paste the 3 CurseForge Project IDs into the `.toc` `## X-Curse-Project-ID:` lines) so future `addon-v*` tags auto-publish via GitHub Actions!

## 2. Wago Addons

1. Go to **https://addons.wago.io/** → Sign in with Google (`adam@sturrock.co`), set username **`wowcosmos`**.
2. Create `WoWCosmos`, `WoWCosmos Audio Pack: Chronicles`, and `WoWCosmos Audio Pack: Raids`.
3. Paste `addon/listing/WAGO_DESCRIPTION.md`, upload icons + screenshots, and upload the 3 `.zip` files.
4. Optionally add `WAGO_API_TOKEN` to GitHub Secrets + `## X-Wago-ID:` to `.toc` for automated releases.

## 3. WoWInterface

1. Go to **https://www.wowinterface.com/** → Register with `adam@sturrock.co` / username **`wowcosmos`**.
2. Submit the core addon (`WoWCosmos-1.0.0.zip`), paste `addon/listing/WOWINTERFACE_DESCRIPTION.bbcode`, and attach the 4 PNG screenshots.
3. Optionally add `WOWI_API_TOKEN` to GitHub Secrets + `## X-WoWI-ID:` to `.toc`.
