# Azeroth Atlas

An independent fan atlas with a rotatable 3D globe and 2D detail maps for the launch world of **World of Warcraft: Forever**. Explore Azeroth, Kalimdor, the Eastern Kingdoms, Zephras Isle, 44 open-world zones and six faction capitals.

- Drag to rotate the globe and click or zoom towards a continent to open its map alongside the globe. The globe turns toward the selected continent or zone and the Maelstrom animates with reduced-motion support. Click or zoom towards a zone to see the next level. Drag to pan the 2D maps, scroll or pinch to zoom, and use the breadcrumbs to go back. The map also supports arrow keys and +/−.
- Search for a zone or capital. **Game art** shows the painted globe and the in-game map for each continent, zone, and capital. **Atlas overlays** shows the schematic geography with faction, place, and travel layers.
- Open **Travel** to find a ship, zeppelin, skycutter or Deeprun Tram connection. Arrowheads mark the direction of the three Auberdine loop legs.
- **Published map** opens the original map viewer. **Custom map** lets you open a local image you have permission to use. Added images stay in your browser.

## Run locally

Use Node.js 20 or newer. The app has no package dependencies or build step.

```sh
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). To check atlas data and rendering contracts, run `npm test`. A static server can also serve `index.html` and `src/` directly.

## Map coverage

The 3D game-art globe projects the painted continents, islands and Maelstrom over a continuous ocean. The original map images are loaded from their public sources in the browser. In Atlas overlays, coastlines, zone boundaries and marker positions are approximate. Ship lines follow authored ocean passages between published ports and are checked against the atlas coastline. Quest hubs and landmarks are selected, and some positions and inherited hubs still need in-game corroboration. Faction colors represent zone classifications and do not track live control. Zephras Isle is accessible as an inset because the cited client map catalog gives it no published placement relative to the continents.

[Map and travel research](RESEARCH.md) includes a catalog of external Blizzard game-art viewers for the world, both continents, all 44 zones and all six capital cities. World of Warcraft and Azeroth are Blizzard Entertainment properties.
