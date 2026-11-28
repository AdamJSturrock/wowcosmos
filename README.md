# Azeroth Atlas

An independent fan atlas for **World of Warcraft Retail, Classic Era, and Forever**.

- Select an edition, then drag to rotate Azeroth. Zoom to reveal neighboring game charts at the same level. Hover or focus a zone to see its boundary, then select it to center the globe. Scroll, pinch, or use +/− to zoom. Use the breadcrumbs to return to a region or world.
- Open **Worlds** to see the Sun and Azeroth’s moons. Select either moon for lore. Retail also offers Outland, alternate-timeline Draenor, and Argus. On the Retail globe, select the Maelstrom to enter Deepholm. The **Ulduar Observatory** shows the Terrestrial Watchtower and three unidentified objects from its display.
- Toggle factions, ships, zeppelins, the Deeprun Tram, and flight paths over the painted globe in Forever and Classic Era. Use the **Travel** directory in Forever to find a connection.
- **Published map** opens the art source. **Custom map** opens a standalone viewer for a local image held in your browser.

## Run locally

Use Node.js 20 or newer. The app has no package dependencies or build step.

```sh
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). Run `npm test` to check the map and travel data.

## Map coverage

The charts use Blizzard game artwork. The edition catalogs link to their original public art sources, and the Retail globe uses the supplied *The War Within* world chart. Retail’s regional catalog includes newer art such as Midnight’s Quel’Thalas. Forever and Classic zone selection follows the printed art. Retail uses zone markers where a verified outline is unavailable. Scale and the shapes between destinations are approximate. The Worlds view uses illustrative positions, with no inferred planetary orbits beyond the depiction of Azeroth’s moons.

[Map and travel research](RESEARCH.md) includes the Forever zone and travel sources and the background for the Worlds view. World of Warcraft and Azeroth are Blizzard Entertainment properties.
