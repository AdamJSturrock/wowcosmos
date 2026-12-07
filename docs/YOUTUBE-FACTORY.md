# WoWCosmos YouTube Shorts & Video Factory (`@wowcosmosatlas`)

Automated pipeline for producing and publishing **hundreds** of Pokémon × Borderlands style YouTube Shorts (`9:16`) and widescreen challenge videos (`16:9`) for **Who's That Raid Boss?!** ([wowcosmos.com/boss-quiz](https://wowcosmos.com/boss-quiz/)).

- **Target YouTube Channel:** `WoWCosmos` (`https://www.youtube.com/@wowcosmosatlas`, ID: `UCuiRtE7aN3oeKORoZPe_l6w`)
- **Note:** `@wowcosmos` on YouTube is an unrelated astronomy channel — the uploader verifies your OAuth token belongs to `UCuiRtE7aN3oeKORoZPe_l6w` (`@wowcosmosatlas`) before uploading.

---

## Video Formats Included

Every video films the **live 3D WebGL game** at `https://wowcosmos.com/boss-quiz/`, mixes broadcast `-14 LUFS` audio (Kai ElevenLabs announcer + matched Warcraft orchestral themes + Pokémon game-show SFX), **always selects the right answer** for the Borderlands comic reveal, and links straight back to both `https://wowcosmos.com/boss-quiz/` and the **exact playable challenge seed URL** (`?challenge=...`).

| Format | Aspect | Length | Description |
| :--- | :--- | :--- | :--- |
| `trailer` | `16:9` | `30s` | Official 30s channel launch trailer (`data/video-exports/boss-quiz-trailer-16x9.mp4`) |
| `short-single` | `9:16` | `13s` | Rapid-fire single-boss silhouette → Borderlands reveal → CTA across all 4 variants & Easy/Medium/Hard/Insane |
| `short-gauntlet` | `9:16` | `28s` | 3-round rapid-fire gauntlet (*"Can You Go 3/3?!"*) across Raid Bosses, World Bosses, Heroes & Battle Pets |
| `video-daily` | `16:9` | `54s` | Full 5-round Daily Challenge run + live Victory Summary + Comic Scorecard + 16:9 custom thumbnail |
| `video-ranked` | `16:9` | `92s` | Full 10-round Ranked Gauntlet + live Victory Summary + Comic Scorecard + 16:9 custom thumbnail |

---

## Quick Start

### 1. Build the 400+ Video Queue
```bash
npm run youtube:plan
# Optional: scale up to all 921 voiced characters!
node scripts/youtube/plan-queue.mjs --shorts=700 --gauntlets=120 --daily=60 --ranked=40
```

### 2. Render Videos Locally (Metal GPU WebGL)
```bash
# Render next 5 queued videos (interleaved Shorts + 16:9 challenges)
npm run youtube:render -- --count=5

# Render specific formats, variants, or difficulties
npm run youtube:render -- --count=10 --format=short-single --difficulty=insane
npm run youtube:render -- --count=5 --format=short-gauntlet --variant=hero
npm run youtube:render -- --count=2 --format=video-daily --qa
```

All rendered MP4s, thumbnails, and `.meta.json` sidecars are saved to `data/video-exports/youtube/` (gitignored).

### 3. Connect `@wowcosmosatlas` via YouTube Data API v3 (One-Time 3-Minute Setup)
1. Open [Google Cloud Console](https://console.cloud.google.com/) and create (or select) a project (e.g. `wowcosmos-youtube`).
2. Go to **APIs & Services → Library**, search for **YouTube Data API v3**, and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External** (or Internal if Workspace).
   - Fill in App Name (`WoWCosmos YouTube Factory`) and your email.
   - Add your Google account under **Test users**.
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Desktop app**.
   - Download the JSON file and save it as:
     ```
     data/youtube-auth/client_secret.json
     ```
     *(Already in `.gitignore` — never committed to git.)*
5. Authorize once from your terminal (select the **WoWCosmos / `@wowcosmosatlas`** Brand Account when Google prompts you):
   ```bash
   npm run youtube:auth
   ```

### 4. Auto-Upload & Schedule Daily Batches
```bash
# Check queue & connection status
npm run youtube:status

# Preview exact titles, descriptions, URLs & schedule without uploading
npm run youtube:upload -- --dry-run --limit=5 --schedule-hours=4

# Upload up to 5 videos, scheduled 4 hours apart, auto-added to playlists
npm run youtube:upload -- --limit=5 --schedule-hours=4 --privacy=public --playlists

# Full daily autopilot (render next 5 + upload & stagger every 4 hours)
npm run youtube:autopilot -- --daily-limit=5 --schedule-hours=4
```

---

## Important YouTube API Notes (Quotas & Visibility)

1. **Daily Free Quota (~5–6 Uploads/Day):**
   YouTube Data API v3 gives every project **10,000 units/day** for free. Each video upload (`videos.insert`) costs **1,600 units** (and custom thumbnails cost 50 units), which cleanly supports **5–6 uploads/day** — actually the ideal cadence for YouTube Shorts discovery (dumping 100 videos in one day triggers spam throttling!). Over 60–80 days on autopilot, 300–400+ videos go live automatically.
2. **Unverified OAuth App Privacy Lock (Google Policy):**
   For newly created Google Cloud projects, YouTube temporarily locks API-uploaded videos to `private` until you either:
   - Submit Google's free [YouTube API Services Audit](https://support.google.com/youtube/contact/yt_api_form) for your project (lifts the private lock for direct public/scheduled publishing), **OR**
   - Let the uploader push 5–6 videos/day as `private` with complete titles, descriptions, playable URLs, tags & thumbnails, and bulk-flip them to **Public** (or **Schedule**) in 5 seconds inside YouTube Studio.
3. **Links on YouTube Shorts:**
   YouTube disables clickable hyperlinks inside Shorts descriptions/comments, so every Short renders a bold, safe-zone **`WOWCOSMOS.COM/BOSS-QUIZ`** comic banner on screen and end card, while 16:9 videos (and your channel bio / Related Video link) carry clickable `https://wowcosmos.com/boss-quiz/` and exact `?challenge=...` seed links.
