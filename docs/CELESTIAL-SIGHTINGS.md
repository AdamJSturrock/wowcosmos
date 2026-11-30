# Celestial sightings

## Experience

- Assign eight Hearthstone starships to different celestial bodies once per browser. The ships hover above the worlds’ detailed maps. Their assignments persist across visits, restarts, and eras. Each ship is reachable in eras that show its world.
- Enable the hunt from The Burning Crusade onward. Keep Uluu as the only collectible on the galaxy chart and the Vindicaar above Argus. The first arrival at a populated world opens the book and records the sighting, including on deep links. After the first find, select each hovering ship to record it.
- Display recovered ships beside the Retail Azeroth globe, where selecting a ship opens its entry in the book.
- Open the collection on the first discovery. Show ten silhouettes, reveal each in colour with a short lore entry, and retain the discoveries across visits. The Collections button opens the book from any era. Continue the hunt returns to the current Retail galaxy map. Choose a silhouette for a lore clue and open Hunt rules for era coverage. Restart hunt clears recorded sightings for the browser, with an undo available until the next discovery.
- Give discovery a short original sound and visual reveal. Celebrate all ten with a distinct WoWCosmos achievement, let visitors dismiss it, and unlock the Hearthstone Starships reference after completion.
- Keep discovery and progress available with keyboard and touch. Follow reduced-motion preferences and provide a sound control.

## Build and verification

1. Register the eight ship assets and lore, and use existing art for Uluu and the Vindicaar.
2. Store the randomized assignments and discovered IDs on the device. Render the nested ships against the detail view projection and connect the two existing discoveries.
3. Build the collection and its reveal with native dialog controls and responsive artwork.
4. Check placement on desktop and mobile, keyboard and focus behavior, sound and reduced motion, first and final discoveries, reload, and separate browser profiles.
5. Run the repository checks and static build before integrating with main.

## Art credits

The eight starship images are isolated from the original Hearthstone card artwork. Card art and World of Warcraft artwork are by Blizzard Entertainment and the credited artists.

| Collectible | Credit |
| --- | --- |
| The Exile’s Hope | [BOSi Studio](https://hearthstone.blizzard.com/en-us/cards/110094/) |
| The Astral Compass | [BOSi Studio](https://hearthstone.blizzard.com/en-us/cards/113709/) |
| The Celestial Archive | [Tanamaes Leejierasaes](https://hearthstone.blizzard.com/en-us/cards/113708/) |
| The Legion’s Bane | [Guillaume Beauchêne](https://hearthstone.blizzard.com/en-us/cards/113707/) |
| The Nether’s Eye | [Vlad Botos](https://hearthstone.blizzard.com/en-us/cards/113711/) |
| The Scavenger’s Will | [Ivo Campelo da Silva](https://hearthstone.blizzard.com/en-us/cards/113710/) |
| The Spirits’ Passage | [Alex Stone](https://hearthstone.blizzard.com/en-us/cards/113706/) |
| Battlecruiser | [BOSi Studio](https://hearthstone.blizzard.com/en-us/cards/114363/) |
| Uluu, the Everdrifter | [Nicola Saviori](https://hearthstone.blizzard.com/en-us/cards/110940/) |
| The Vindicaar | [Blizzard Entertainment](https://worldofwarcraft.blizzard.com/en-us/news/20947822/) |

The collection’s astrolabe illustration was generated for WoWCosmos. The discovery and completion cues are original compositions.

## Journal art prompt

Built-in ImageGen was used for [the journal header](../src/collection-astrolabe.webp).

> Use case: stylized-concept. Asset type: atmospheric header illustration for the WoWCosmos celestial sightings collection book. Create original widescreen fantasy observatory artwork. A fractured silver astrolabe made of three elliptical orbital rings, subtly oxidized hammered silver, fine engraved astronomical graduations and a hand-faceted amethyst crystal suspended at its center, floating on the right side at x=74% and y=49%. A very fine violet comet trace sweeps from lower left towards the orbit. Mostly near-black ink background #100c1a fading to restrained cool purple starlight, sparse small sky points, a faint nebula. Immersive old-world painted fantasy craftsmanship with no videogame brand likeness. Composition must hold up when cropped to a very wide 3.6:1 header from the vertical center. Leave the left 54% almost entirely dark and quiet for legible white UI copy and avoid glow at the left edge. Keep the rightmost 10% dark and the main rings mostly in frame. Retina clean edges, subtle realistic metal, medium contrast, no spacecraft, no planets, no frames, no written type, no logos. A finished warm silver and deep violet atmospheric journal cover for a live atlas UI.
