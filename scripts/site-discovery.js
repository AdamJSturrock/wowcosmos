import { libraryPaths } from './library-catalog.js';
import { policyPages } from './policy-pages.js';
import { libraryPath, merchandisePath, videosPath } from '../src/library-paths.js';
import { canonicalSocialEntries, socialDestination, socialPath } from '../src/social-catalog.js';

function renderSitemap(origin) {
  const urls = [...canonicalSocialEntries().map(socialPath), ...libraryPaths, videosPath, merchandisePath, ...policyPages.keys()].map(path => {
    const url = new URL(path, origin).href.replaceAll('&', '&amp;');
    return `  <url><loc>${url}</loc></url>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

function renderLlmsTxt(origin) {
  const page = hash => new URL(socialPath(socialDestination(hash)), origin).href;
  const sitemap = new URL('/sitemap.xml', origin).href;
  return `# WoWCosmos

> WoWCosmos is an interactive fan atlas of the World of Warcraft universe. Explore Azeroth as a globe, zoom into continents, zones and cities, or open Worlds to browse the Great Dark Beyond and other realms.

Use the timeline to switch between Classic, Retail expansion eras, and World of Warcraft: Forever. An era controls which destinations are available. Use the directory to search for a place, or select a place on the map and open Lore & places for its background, portals and connected destinations. On mobile, Browse groups destinations by realm and Map opens the spatial view.

Retail offers cartographic and lore layouts for Azeroth. Supported eras have travel overlays, and Cinematic mode tours selected locations. Where available, Published map opens the source chart and Custom map lets you view an image from your device. In Lore & places, use Share to copy a link that preserves the destination and its edition or era.

The atlas combines Blizzard's in-game cartography with destinations documented in Warcraft lore. Some worlds and landmarks are illustrated from descriptions. Positions, scale, distances and connections can be approximate. Check a destination's published chart or the map research for source details. WoWCosmos is a fan project. World of Warcraft, its expansion logos and Blizzard game artwork belong to Blizzard Entertainment.

## Start exploring

- [WoWCosmos atlas](${page('')}): Open the Great Dark Beyond in the current Retail era.
- [Azeroth in Retail](${page('#retail/world')}): Rotate the globe and explore continents, zones and cities.
- [Azeroth in Classic](${page('#classic/world')}): View the world with the Classic map catalog.
- [Azeroth in Forever](${page('#world')}): Explore the Forever map catalog.
- [Worlds in Legion](${page('#retail/era/legion/worlds')}): See which destinations and realms are available in the Legion era.

## Featured destinations

- [Outland](${page('#retail/outland')}): Explore the shattered world linked to Azeroth through the Dark Portal.
- [Draenor](${page('#retail/draenor')}): Explore Draenor as depicted in Warlords of Draenor.
- [Argus](${page('#retail/argus')}): Find Krokuun, Eredath and the Antoran Wastes.
- [K’aresh](${page('#retail/karesh')}): Explore the shattered world and Tazavesh.
- [Shadowlands](${page('#retail/shadowlands')}): Browse the realms of the afterlife.
- [White Lady](${page('#retail/worlds/moon/white-lady')}): Inspect the larger, pale moon of Azeroth.
- [Blue Child](${page('#retail/worlds/moon/blue-child')}): Inspect Azeroth's smaller, blue moon.

## Sources and contributions

- [Warcraft Lore Library](${new URL(libraryPath, origin).href}): Browse physical books by title, author, or category and see where they connect to the atlas.
- [Warcraft Lore Videos](${new URL(videosPath, origin).href}): Watch verified Warcraft lore videos, novel recaps, and official Blizzard animated shorts linked to Azeroth’s map and library.
- [Merchandise](${new URL(merchandisePath, origin).href}): Explore Warcraft figures, games, and accessories with links to Amazon UK.
- [Sitemap](${sitemap}): Public atlas, library, videos, and merchandise pages, including edition- and era-specific share links. The share URL works without a hash fragment.
- [Map and travel research](https://raw.githubusercontent.com/AdamJSturrock/wowcosmos/main/RESEARCH.md): Source references and notes on map coverage, travel data and the Worlds view.
- [Contributing guide](https://raw.githubusercontent.com/AdamJSturrock/wowcosmos/main/CONTRIBUTING.md): Local setup, map review and contribution guidance.
`;
}

export const siteDiscovery = new Map([
  ['/sitemap.xml', { contentType: 'application/xml; charset=utf-8', render: renderSitemap }],
  ['/robots.txt', {
    contentType: 'text/plain; charset=utf-8',
    render: origin => `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', origin).href}\n`,
  }],
  ['/llms.txt', { contentType: 'text/plain; charset=utf-8', render: renderLlmsTxt }],
]);
