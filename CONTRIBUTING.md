# Contributing to WoWCosmos

Check the [open issues](https://github.com/AdamJSturrock/wowcosmos/issues) or start a new one. For a missing location or lore correction, include the location’s name, era, and the quest, book, chart, or other source that supports it. For a visual or interaction bug, include the atlas URL, what you expected, what you saw, and a screenshot if relevant.

## Make a change

1. Fork the repo, clone your fork, and use Node.js 20.9 or newer.
2. Run `npm ci` and `npm start`, then open [localhost:4173](http://127.0.0.1:4173).
3. Update the relevant catalog or chart under `src/`. Record source links in the relevant data or [research notes](RESEARCH.md). Distinguish statements from the source from illustrative placements or artwork.
4. Run `npm test` and `npm run build`. For map or UI changes, check the affected view in your browser.
5. Open a pull request with the change, its sources, and screenshots for visual changes.

Include only artwork you have permission to share. The [license](LICENSE) applies to atlas source code, with separate rights for imagery and marks.
