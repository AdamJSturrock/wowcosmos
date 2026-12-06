# Real-GPU verification

Satellite basemap rendering (all-continent minimaps, ocean tint, polar caps, 3D model overlay) cannot be validated in headless CI: Chrome falls back to a software renderer. Verify on a machine with a real GPU.

```bash
npm ci && npm start                 # terminal 1
npm i --no-save playwright-core     # once
node scripts/gpu-smoke.mjs          # terminal 2: opens Chrome, saves out/gpu-smoke/*.png
```

The script refuses to call results valid (exit code 2) if WebGL reports SwiftShader/llvmpipe.

## Checklist (attach the matching screenshot for each)

| # | Check | Screenshot |
| - | ----- | ---------- |
| 1 | MAP on, focus any continent: **every** continent shows its minimap, not just the focused one | `02-satellite-all-continents` |
| 2 | Ocean: light shallows hugging coasts grading to deep water offshore; no hard seam where a minimap ends; parchment land without a minimap is untouched | `02`, `03` |
| 3 | Poles: no radial streaks, in 2D or tilted | `05-high-tilt-poles` |
| 4 | Placed 3D models (Silithus sword, zeppelins, etc.) are visible and anchored to the terrain when tilted | `03-satellite-tilted` |
| 5 | After rotating (`Q`/`E`, right-drag), models stay upright, shadows line up, and models vanish behind the horizon | `04-rotated` |
| 6 | Zone highlight outlines: hover 3+ zones per continent and note any drift against minimap coastlines (see issue #2) | any |
| 7 | GPUs with 8 texture units: no errors, composite and ocean tint simply stay off | note GPU model |

Post results on [the verification issue](https://github.com/AdamJSturrock/wowcosmos/issues/3) with your GPU, OS and browser.

## Known, quantified: zone outline drift

Zone outlines are authored against the painted art chart. The minimaps are true-geography images fitted into it via `CASC_REGION_ART_SUBRECTS` in `src/terrain-3d.js`. `test/minimap-calibration.test.js` shows that planar charts (Outland, Khaz Algar, K'aresh...) match the minimap aspect within 2%, while **all globe continents share the same ~-19% horizontal squeeze**. Because the squeeze is uniform, the fit is consistent; remaining drift is local (painted coastlines versus real geography) and needs per-zone data, tracked in issue #2.
