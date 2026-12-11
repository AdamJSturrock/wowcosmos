# Contributing to WoWCosmos

## Map alignment

Submit map alignment corrections as pull requests with the fix. Include before-and-after screenshots of the same view at the same era, location, projection, and zoom. Identify the landmarks that moved and link to the chart or source you used when available.

## Other reports

Check the [open issues](https://github.com/AdamJSturrock/wowcosmos/issues) for missing locations, lore errors, broken links, and app bugs. For locations or lore, give the name, era, and relevant quest, book, or chart. For bugs, give the atlas URL, steps to reproduce, and a screenshot if it helps show the problem.

## Where to help

Open issues labelled [`help wanted`](https://github.com/AdamJSturrock/wowcosmos/labels/help%20wanted) include a spec and a ready-to-use prompt for an AI coding agent. You are welcome to work with an agent, but you are responsible for the result: run the tests, check the change in a real browser, and describe what you verified.

Rendering work (satellite basemap, ocean, 3D models) needs a real GPU. Follow [docs/GPU-VERIFICATION.md](docs/GPU-VERIFICATION.md) and attach the screenshots to your pull request.

## Large assets and Cloudflare R2

Elevation data, minimaps, 3D models and audio live in Cloudflare R2 (`models.wowcosmos.com`), not in git. Contributors cannot write to R2 and should never need credentials, so never put tokens in a pull request or issue.

1. Generate your files locally (for example with `scripts/extract-minimap-tiles.mjs`) into an untracked `out/` directory. Do not commit game files or Blizzard client data.
2. Open a pull request with the code and manifest changes, and share the generated assets by attaching a zip, or a link to a temporary download, to the pull request.
3. A maintainer reviews the assets and uploads them with `wrangler r2 object put`. Version file names (`-v3.webp`) instead of overwriting, so older deploys keep working.
4. The manifest change merges only after the assets are live.

WoW does not need to be installed on your machine: the extraction scripts can read from Blizzard's CDN, and heavy extraction can run on a separate worker machine.

## Make a change

1. Fork the repo, clone your fork, and use Node.js 20.9 or newer.
2. Run `npm ci` and `npm start`, then open [localhost:4173](http://127.0.0.1:4173).
3. Update the relevant catalog or chart under `src/`. Record source links in the relevant data or [research notes](RESEARCH.md). Distinguish statements from the source from illustrative placements or artwork.
4. Run `npm test` and `npm run build`. For map or UI changes, check the affected view in your browser.
5. Open a pull request with the change, its sources, and screenshots for visual changes.

### Interactive browser checks

With `npm start` running, use a second terminal for the optional Playwright checks.

```sh
npm install --no-save playwright
npx playwright install chromium firefox webkit
node scripts/browser-smoke.mjs
node scripts/browser-round2-achievements.mjs
node scripts/browser-round2-catalogue.mjs
```

Pass an engine name to run one browser, for example `node scripts/browser-smoke.mjs webkit`. Set `ATLAS_URL` to test another local port. The checks cover navigation, small screens, search, a stalled preview, and fallback controls without WebGL. Use the separate real-GPU checks for the accelerated map.

Include only artwork you have permission to share. The [license](LICENSE) applies to atlas source code, with separate rights for imagery and marks.
