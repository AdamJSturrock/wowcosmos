# Contributing to WoWCosmos

## Map alignment

Submit map alignment corrections as pull requests with the fix. Include before-and-after screenshots of the same view at the same era, location, projection, and zoom. Identify the landmarks that moved and link to the chart or source you used when available.

## Other reports

Check the [open issues](https://github.com/AdamJSturrock/wowcosmos/issues) for missing locations, lore errors, broken links, and app bugs. For locations or lore, give the name, era, and relevant quest, book, or chart. For bugs, give the atlas URL, steps to reproduce, and a screenshot if it helps show the problem.

## Make a change

1. Fork the repo, clone your fork, and use Node.js 20.9 or newer.
2. Run `npm ci` and `npm start`, then open [localhost:4173](http://127.0.0.1:4173).
3. Update the relevant catalog or chart under `src/`. Record source links in the relevant data or [research notes](RESEARCH.md). Distinguish statements from the source from illustrative placements or artwork.
4. Run `npm test` and `npm run build`. For map or UI changes, check the affected view in your browser.
5. Open a pull request with the change, its sources, and screenshots for visual changes.

Include only artwork you have permission to share. The [license](LICENSE) applies to atlas source code, with separate rights for imagery and marks.
