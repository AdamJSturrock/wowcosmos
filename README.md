# WoWCosmos

An independent fan atlas for **World of Warcraft Retail, Classic Era, and Forever**.

- Choose an era from the timeline, then drag to rotate Azeroth. Zoom to reveal neighboring game charts at the same level. Hover or focus a zone to see its boundary, then select it to center the globe. Scroll, pinch, or use +/− to zoom. Use the breadcrumbs to return to a region or world.
- Open **Worlds** to see the Sun and Azeroth’s moons. Select either moon to rotate and zoom into it. Retail also offers Outland, alternate-timeline Draenor, and Argus. On the Retail globe, open the Maelstrom chart to explore Kezan, the Lost Isles, and Deepholm. The **Ulduar Observatory** shows the Terrestrial Watchtower and three unidentified objects from its display.
- Toggle factions, ships, zeppelins, the Deeprun Tram, and flight paths over the painted globe in Forever and Classic Era. Use the **Travel** directory in Forever to find a connection.
- **Share** opens a link to the selected destination, with a copyable caption and contextual hashtags. It also opens the device share sheet where supported and offers shortcuts for X, Bluesky, and Reddit.
- **Published map** opens the art source. **Custom map** opens a standalone viewer for a local image held in your browser.

On the Retail globe, switch between **Cartographic** and **Lore** layouts. Use the pencil to move or resize continents, then copy the placement coordinates. Each layout keeps its own edits. Lore placement references [The Sundered World](https://warcraft.wiki.gg/wiki/File:Chronicle_-_Map_of_Azeroth.jpg) and [the northern view from the Vindicaar](https://warcraft.wiki.gg/wiki/File:Northrend_Broken_Isles_and_Maelstrom_from_the_Vindicaar.jpg).

Open **Lore & places** on a map for its story, landmarks, portals, and connected destinations. Search accepts a place name and Enter opens the closest match.

Select **Cinematic** beside the timeline for a full-window tour with slow camera movement and crossfades between stops. Pause, skip between stops, or choose **Explore this stop** to return to the map at the current destination. **Change era** switches itineraries. Press Escape to return to where you started.

## Run locally

Use Node.js 20.9 or newer.

```sh
npm ci
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). Run `npm test` to check the map and travel data.

## Social previews

Run `npm run build` to generate the static site in `dist/`. It includes a crawlable HTML page for each shareable map view and its Open Graph and X preview metadata. The card templates pull names, captions, and available artwork from the atlas catalog. Equivalent views share image files, and each link keeps the edition or era that a reader shared.

The canonical origin defaults to `https://wowcosmos.com`. Set `SITE_ORIGIN` when building for a different public origin. The local server renders the same metadata and preview images on demand.

## Map coverage

The charts use Blizzard game artwork. The edition catalogs link to their original public art sources, and the Retail globe uses the supplied *The War Within* world chart. Retail’s regional catalog includes newer art such as Midnight’s Quel’Thalas. Forever and Classic zone selection follows the printed art. Retail uses zone markers where a verified outline is unavailable. Scale and the shapes between destinations are approximate. The Worlds view uses illustrative positions, with no inferred planetary orbits beyond the depiction of Azeroth’s moons.

[Map and travel research](RESEARCH.md) includes the Forever zone and travel sources and the background for the Worlds view. World of Warcraft and Azeroth are Blizzard Entertainment properties.

## Expansion logos

World of Warcraft and its expansion logos are trademarks of Blizzard Entertainment. Each timeline image retains the published artwork and its original proportions.

- `classic.webp` — [source page](https://warcraft.wiki.gg/wiki/File:WoWlogo.png), [original image](https://warcraft.wiki.gg/images/WoWlogo.png)
- `wrath.webp` — [source page](https://warcraft.wiki.gg/wiki/File:WrathLogo.png), [original image](https://warcraft.wiki.gg/images/WrathLogo.png)
- `cataclysm.webp` — [source page](https://warcraft.wiki.gg/wiki/File:Cataclysmlogo.png), [original image](https://warcraft.wiki.gg/images/Cataclysmlogo.png)
- `mists.webp` — [source page](https://warcraft.wiki.gg/wiki/File:MoPlogo.png), [original image](https://warcraft.wiki.gg/images/MoPlogo.png)
- `warlords.webp` — [source page](https://warcraft.wiki.gg/wiki/File:WoDLogo.png), [original image](https://warcraft.wiki.gg/images/WoDLogo.png)
- `legion.webp` — [source page](https://warcraft.wiki.gg/wiki/File:Legionlogo.png), [original image](https://warcraft.wiki.gg/images/Legionlogo.png)
- `burning-crusade.webp` — [source page](https://warcraft.wiki.gg/wiki/File:TBCLogo.png), [original image](https://warcraft.wiki.gg/images/TBCLogo.png)
- `battle-for-azeroth.webp` — [source page](https://warcraft.wiki.gg/wiki/File:Battle_for_Azeroth_logo.png), [original image](https://warcraft.wiki.gg/images/Battle_for_Azeroth_logo.png)
- `forever.webp` — [source page](https://news.blizzard.com/en-gb/article/24301453/everything-announced-at-blizzcon-2026-opening-ceremony), [original image](https://bnetcmsus-a.akamaihd.net/cms/gallery/j3/J3RLTCKOODJ51789169243964.png)

- [Shadowlands](https://blizzard.gamespress.com/World-of-Warcraft-Shadowlands-Launch)
- [Dragonflight](https://blizzard.gamespress.com/en/World-of-Warcraft-Dragonflight-Launch)
- [The War Within](https://blizzard.gamespress.com/en/World-of-Warcraft-The-War-Within-76896)
- [Midnight](https://blizzard.gamespress.com/midnightPEU)
