# WoWCosmos brand guidelines

WoWCosmos is an independent atlas of the known World of Warcraft universe. The illustrated worlds and charts carry the scale and atmosphere. The interface should feel like an observatory built around them, with dark metal surfaces, fine silver edges, and restrained violet light drawn from the fractured astrolabe in the logo.

## Logo

- Use the silver and violet lockup on a dark, quiet surface. Keep the orb, lettering, and pointed ends intact with their original transparency and proportions. Leave at least 8 px clear around the compact header logo and more in promotional placements.
- Use the full supplied lockup for the directory header, site previews, and promotional art. Allow about 120–160 CSS px in compact navigation and 160–220 px in the directory where space permits. Test legibility at the actual display size.
- Use the standalone fractured astrolabe for browser, app, and touch icons. Use the full WoWCosmos wordmark inside a circle-safe square for social avatars. Keep controls and headings in live text so they remain legible apart from the logo.
- Set the brand name as **WoWCosmos** in prose and **wowcosmos.com** when presenting the address.

## Interface palette

| Role | Colour | Use |
| --- | --- | --- |
| Canvas surround | `#10101A` | Page backdrop and areas outside artwork |
| Panel | `#181524` | Directory, lore panels, and controls over art |
| Raised panel | `#232033` | Menus, hovered list rows, and overlapping surfaces |
| Silver text | `#EEE8F7` | Titles and readable interface text |
| Muted text | `#BDB2C8` | Descriptions, source attributions, and inactive labels |
| Lavender | `#DDD0FF` | Links and active control text |
| Violet fill | `#7042A0` | Selected mode with `#F6EEFF` text |
| Focus | `#C9A6FF` | Keyboard ring with a dark gap around the control |
| Control edge | `#79678F` | Borders that indicate an interactive boundary |

Silver and muted text on the panel reach 14.96:1 and 8.85:1. Selected mode text reaches 6.25:1 on violet. The control edge reaches 3.13:1 on the raised panel. Those ratios apply to solid colours. Check composited labels and controls over stars, bright skies, and pale parchment. Use dark backing wherever the artwork lowers contrast. Use the shared palette in `src/interface.css` for controls, dialogs, and panels. Retain warm cartographic lettering and the existing colour distinctions for realms, factions, routes, and map overlays.

## Type and artwork

- Keep the existing Cinzel for world names and major headings. Use 600 or 700 and sentence or title casing for long names. Use DM Sans for controls, lore, and search, with system fallbacks.
- Set controls at 13–14 px and lore at 15–16 px with roughly 1.5 line height. Set view headings around 32–50 px on desktop and 24–32 px on phones. Let long names wrap without obscuring adjacent actions or nearby bodies.
- Use a material texture, soft bevel, or faint violet highlight selectively on the edges of major panels. Keep those effects outside text and small map labels. Restrict stronger light to the logo and celestial art.
- Keep captions honest. Distinguish game charts, lore-sourced illustration, and speculative placement where those distinctions help readers interpret the atlas. Link to the original source where available.

## Components and interaction

| Component | Treatment |
| --- | --- |
| Buttons and toggles | Quiet dark surface, thin edge, consistent 6–8 px radius. Use a violet fill sparingly. Show toggled states with a fill plus an icon or text, and expose the state programmatically. |
| Dropdowns and selects | Use real controls with a visible label, chevron, distinct selected row, and accessible keyboard navigation. Preserve the same order and language on desktop and mobile. |
| Scrollbars | Use a visible thumb on a darker track inside panels. Preserve native scrolling, keyboard access, and support for high-contrast system settings. |
| Tabs and view switcher | Use short labels with distinct active styling. For Worlds, **Map** and **Browse** describe the actions clearly. Icons can reinforce the labels. |
| Dialog and lore panels | Group content under a clear heading and keep body copy on a solid dark surface. Provide a close control, Escape behavior, and return focus to the opener. |
| Icons | Use consistent line weight and familiar shapes with accessible names. Use the logo’s star and orbit shapes as decorative accents only. |

Use native elements and CSS for live controls and state changes. Generated artwork can guide texture, silhouettes, and lighting. Keep it out of labels, focus rings, and hit areas. Target at least 44 × 44 CSS px for primary touch controls, and keep visible focus on all keyboard-operable actions. Make camera motion interruptible and honor reduced-motion preferences.

## Worlds on desktop and mobile

- **Desktop** keeps the full Great Dark Beyond map as the default. Anchor the logo and controls at the edges, keep the centre clear, and preserve the camera, relative placement, and existing label hierarchy. A browse mode can offer the same catalog as an alternative entry point.
- **Mobile** keeps Search, Browse, and Map in the header, with secondary actions in More. It prioritises finding a destination without pinch zoom. Give the browse mode groups that match the atlas’s cosmic regions and distinguish named destinations from unidentified sightings. Reuse the existing names, lore, and navigation targets. Offer the full spatial map through an equally visible switch.
- Keep the selected location when switching views and preserve the last map framing within a visit. On small screens, open the destination from a named row with one tap and keep a clear way back to the same group. In map mode, provide button alternatives to map gestures.
- Check the real UI at 320, 390, 768, and 1440 CSS px. Verify legible labels, scrolling and zoom, visible focus, tap targets, long place names, open menus, and the modal. Check the default desktop framing against the current Worlds map before changing navigation placement.
