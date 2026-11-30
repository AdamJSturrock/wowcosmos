<h1 align="center"><img src="src/brand-lockup.webp" alt="WoWCosmos" width="480"></h1>

<p align="center"><strong>An interactive atlas of the Warcraft universe</strong></p>
<p align="center"><a href="https://wowcosmos.com/">wowcosmos.com</a></p>

WoWCosmos is an interactive fan atlas of the known World of Warcraft universe. It began as a globe for World of Warcraft: Forever and grew into a cosmological map spanning Azeroth, other planets, and the realms beyond.

The atlas combines in-game cartography with locations named or depicted across Warcraft lore. Where an official map or image is unavailable, some worlds and landmarks are illustrated from in-game and lore descriptions. Bodies, realm layouts, distances, and transitions between source maps are sometimes approximate. The goal is to give every known place a way to be found and explored.

[![The Great Dark Beyond on desktop, with Azeroth, the elemental planes, the Twisting Nether, and distant worlds](docs/screenshots/great-dark-beyond.webp)](https://wowcosmos.com/share/retail--worlds/)

*The Great Dark Beyond in Retail. Select the screenshot to open the interactive map.*

## Explore

| Azeroth in Forever | K’aresh in Retail |
| --- | --- |
| ![The rotating Azeroth globe showing Kalimdor, the Eastern Kingdoms, and the Maelstrom](docs/screenshots/azeroth-globe.webp) | ![The shattered chart of K’aresh and Tazavesh against its violet sky](docs/screenshots/karesh.webp) |

- **Start on Azeroth.** Choose an era from the timeline, rotate the globe, and zoom from continents into zones, cities, and landmarks. Use **Lore & places** to find the local story, portals, and connected destinations.
- **Open Worlds.** Explore the Great Dark Beyond, Azeroth’s moons, Outland, Draenor, Argus, the elemental planes, the Shadowlands, and distant worlds known from lore. Visit **Ulduar Observatory** to see the bodies depicted by the Titans.
- **Follow the routes.** Compare the Retail globe’s cartographic and lore layouts or use the travel overlays in the eras that support them. Use **Cinematic** for a full-window tour with slow camera movement and crossfades between stops.
- **Find a destination.** Open **Finder**, or press **/**, to search across maps, worlds, sky records, and travel routes.
- **Share a destination.** Open **Lore & places** and choose **Share** near the source links.
- **Browse the books.** Open the [Warcraft Lore Library](https://wowcosmos.com/library/) from the atlas toolbar or next to Share in a Lore panel. Follow book references from the map to the matching book page and explore related places from there.
- **Read the lore.** Open **Lore & places** for credited artwork and further reading. [See the Eversong Woods lore panel](docs/screenshots/eversong-lore.webp). **Custom map** opens a local image in your browser.

<details>
<summary>Mobile Browse view</summary>

Open Finder or expand a realm group on your phone. Tap <strong>Map</strong> to switch to the spatial view.

<img src="docs/screenshots/worlds-browse.webp" alt="Great Dark Beyond on mobile with Browse selected and destinations grouped by realm" width="280">
</details>

## Contribute

**Map alignment corrections go through pull requests.** Include the fix and before-and-after screenshots of the same view. Match the era, location, and zoom so reviewers can see what moved. Add the source you used when one is available.

For a missing place, broken link, lore error, or app bug, [open an issue](https://github.com/AdamJSturrock/wowcosmos/issues/new). The [contributing guide](CONTRIBUTING.md) covers local setup and map review.

## Run locally

Use Node.js 20.9 or newer.

```sh
npm ci
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). Run `npm test` to check map data and navigation. Run `npm run build` to generate the static site in `dist/`.

## Monetization

The Warcraft Lore Library and [Merchandise](https://wowcosmos.com/merchandise/) link to books, collectibles, games, and accessories on Amazon UK. The links are currently ordinary retailer links, and WoWCosmos earns no commission from them.

If WoWCosmos joins Amazon Associates, update the retail disclosure when the affiliate URLs are activated. Use clearly labelled affiliate links and Amazon’s required statement, “As an Amazon Associate I earn from qualifying purchases.” The catalogue chooses products for their relevance to Warcraft.

## Library catalogue

The catalogue and place-to-book references live in `src/library/` as static JSON. The site builds a page per book and supports browsing by category, series, author, publication year, and documented Warcraft story connections. Edition dates, page counts, ISBNs and publisher list prices refer to the displayed print edition. Publisher list prices are supplied where documented. Retailers set their own prices. Cover images link back to their sources. Publisher-downloadable covers ship as responsive WebP assets. Covers supplied as hosted previews retain their source URLs. The bookshelf reserves each cover’s aspect ratio and lazy-loads shelf images. Book samples use official embeds when available. Library and book pages have dedicated sharing images and structured metadata. Book share cards use the front cover when a publisher provides a downloadable promotional image.

The catalogue covers prose, graphic editions, world guides, histories and tabletop material. Film and tabletop titles are shelved separately. Digital-only stories, periodical issues and duplicate reprints are generally outside the catalogue, although a collected print edition can include them.

Reader ratings are snapshots of ISBN-matched records. When multiple sources are available, the score is weighted by each source’s rating count. The counts can include the same reader on multiple services. Book pages link to the individual sources, and books without a source score are left unrated.

## Deploy

Cloudflare Workers serves the generated site from `dist/` and handles `/published-map`. After `npm ci`, run `npm run build` and `npx wrangler@4.169.1 deploy` from the Cloudflare account that hosts WoWCosmos.

## Social previews

The static build includes a crawlable HTML page for each shareable map view and its Open Graph and X preview metadata. The card templates pull names, captions, and available artwork from the atlas catalog. The homepage uses the full Retail Great Dark Beyond view. Each edition and expansion has its own galaxy overview from the in-app map, and every expansion landing has a destination preview. The Azeroth previews highlight the detailed expansion map where it has a region on Azeroth. Destination cards use the atlas’s own chart, cached published map, or rendered world surface. Era overviews and maps unique to one era use matching timeline logos. Unchanged maps reuse one preview with the release expansion logo where the chart has a clear expansion association. Illustrated distant worlds and moons reuse their previews across eras.

[See the repository’s social preview image](docs/screenshots/github-social-preview.jpg).

The canonical origin defaults to `https://wowcosmos.com`. Set `SITE_ORIGIN` when building for a different public origin. The local server renders the same metadata and preview images on demand.

The static build and local server publish `/sitemap.xml`, `/robots.txt` and `/llms.txt`. The sitemap lists the homepage, canonical share pages and the library, and `llms.txt` describes the atlas, key destinations and source material. Their site URLs use the same origin as the canonical page metadata.

## Map coverage

The charts use Blizzard game artwork. The edition catalogs link to their original public art sources, and the Retail globe uses the supplied *The War Within* world chart. Retail’s regional catalog includes newer art such as Midnight’s Quel’Thalas. Forever and Classic zone selection follows the printed art. Retail uses zone markers where a verified outline is unavailable. Scale and the shapes between destinations are approximate. The Worlds view uses illustrative positions, with no inferred planetary orbits beyond the depiction of Azeroth’s moons.

[Map and travel research](RESEARCH.md) includes the Forever zone and travel sources and the background for the Worlds view. See the [license](LICENSE) for the atlas source code. World of Warcraft, its expansion logos, and Blizzard game artwork belong to Blizzard Entertainment. Third-party maps, project logos, and photographs are excluded from the source code license.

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
