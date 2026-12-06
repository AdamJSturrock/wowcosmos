# WoWCosmos add-on publishing checklist

Download the v1.0.0 ZIPs from [GitHub Releases](https://github.com/AdamJSturrock/wowcosmos/releases/tag/addon-v1.0.0) or use the local copies in `addon-dist/`. Sign in to each creator portal with `adam@sturrock.co` and use `wowcosmos` as the creator name where available. Complete any account verification in the browser.

## Ready-to-Upload Files

Built locally in `addon-dist/` AND live on GitHub Releases (`https://github.com/AdamJSturrock/wowcosmos/releases/tag/addon-v1.0.0`):
- `WoWCosmos-1.0.0.zip` (~0.67 MB — Core Addon)
- `WoWCosmos_Audio_Chronicles-1.0.0.zip` (93 MB, optional Chronicles audio pack)
- `WoWCosmos_Audio_Raids-1.0.0.zip` (156 MB, optional Raid Lore audio pack)

Artwork in `addon/listing/`:
- Core Icon: `addon/listing/icon-400x400.png`
- Chronicles Pack Icon: `addon/listing/icon-chronicles-400x400.png`
- Raids Pack Icon: `addon/listing/icon-raids-400x400.png`
- Hero Banner: `addon/listing/banner-1200x400.png`
- Feature previews: `screenshot-01-audio-tours.png`, `screenshot-02-world-map-lore.png`, `screenshot-03-raid-chronicles.png`, `screenshot-04-cosmos-companion.png`. These are rendered illustrations. Use an in-game capture if a portal requires a screenshot captured from the client.

---

## 1. CurseForge (Recommended Primary Directory)

1. Open the [CurseForge project creator](https://authors.curseforge.com/#/projects/create/choose-game) and sign in.
2. Choose **World of Warcraft** and select the closest available categories for the core and audio packs.
3. Create **3 projects** (same modular structure as *VoiceOver*):
   - **Project 1:** `WoWCosmos` (slug: `wowcosmos`)
     - Upload icon: `addon/listing/icon-400x400.png`
     - Paste description from: `addon/listing/CURSEFORGE_DESCRIPTION.md`
     - Add the banner and feature previews if the portal accepts illustrations.
     - Upload `addon-dist/WoWCosmos-1.0.0.zip` as a release. Select the game versions declared in the TOCs and available in the portal.
   - **Project 2:** `WoWCosmos Audio Pack: Chronicles & Sagas` (slug: `wowcosmos-audio-chronicles`)
     - Upload icon: `addon/listing/icon-chronicles-400x400.png`
     - Required Dependency: link to `WoWCosmos`
     - Upload file: `addon-dist/WoWCosmos_Audio_Chronicles-1.0.0.zip`
   - **Project 3:** `WoWCosmos Audio Pack: Raid Lore Tours` (slug: `wowcosmos-audio-raids`)
     - Upload icon: `addon/listing/icon-raids-400x400.png`
     - Required Dependency: link to `WoWCosmos`
     - Upload file: `addon-dist/WoWCosmos_Audio_Raids-1.0.0.zip`
4. Record the project ID of each approved listing for release automation.

## 2. Wago Addons

1. Open [Wago Addons developer sign-in](https://addons.wago.io/auth/login).
2. Create `WoWCosmos`, `WoWCosmos Audio Pack: Chronicles`, and `WoWCosmos Audio Pack: Raids`.
3. Use `addon/listing/WAGO_DESCRIPTION.md` for the core and the companion-pack descriptions at the end of `CURSEFORGE_DESCRIPTION.md` for each pack. Upload the matching icon and ZIP to each project.
4. Record the Wago project IDs from the developer dashboard.

## 3. WoWInterface

1. Register or sign in at [WoWInterface](https://www.wowinterface.com/).
2. Submit `WoWCosmos-1.0.0.zip` with `WOWINTERFACE_DESCRIPTION.bbcode`. The description can point users to the optional packs at [wowcosmos.com/addon](https://wowcosmos.com/addon/).
3. Record the numeric listing ID from the published add-on URL.

## Future releases

Add each approved listing's ID to the corresponding base `.toc`, using `X-Curse-Project-ID` and `X-Wago-ID` for each project and `X-WoWI-ID` for the core. Store publisher credentials directly in [GitHub Actions secrets](https://github.com/AdamJSturrock/wowcosmos/settings/secrets/actions) as `CF_API_KEY`, `WAGO_API_TOKEN`, and `WOWI_API_TOKEN`. Keep the version in the TOCs, exporter, and download page aligned before tagging the next `addon-v*` release. The workflow publishes to each listing that has both a project ID and a token.
