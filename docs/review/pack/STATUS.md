# Option B milestone — authored CC0 art, first playable pass

**Branch:** `arena/f75a8b38-inotia5` (from `ff77675`)
**Status: unapproved. Submitted for visual review, not certified.**

The procedural character and environment art is gone from the four milestone regions. The game now draws authored, professionally made CC0 pixel artwork, integrated into the real Phaser renderer rather than previewed alongside it.

## Where the art came from

Two CC0 1.0 collections, described in full in `public/licenses/open-pixel-art.md`:

| Collection | What it supplies |
| --- | --- |
| [psy88620/game-assets](https://github.com/psy88620/game-assets) | 4-direction characters and creatures with separate combat poses, 32×32 |
| [JaiGod/rpg-pixel-pack](https://github.com/JaiGod/rpg-pixel-pack) | 32px corner-matched tilesets, three-quarter buildings, biome props, 64px bosses, effect strips |

Both are public-domain dedications: no attribution obligation, no restriction on commercial use, no restriction on redistribution in a public repository. Licensed for this use and compatible with AI-assisted development. **No purchase was made and no franchise art is present.**

I did consider the pack you linked (`rafaelmatos.itch.io/epic-rpg-world-collection`). It is paid (US$59.95 on sale) and its licence is per-purchase rather than a public-domain dedication, so integrating it would have required your approval and payment first. The two CC0 packs above already cover characters, monsters, bosses, terrain, buildings, props and effects, so nothing was lost.

## What changed in the renderer

**Terrain (`src/game/terrain.ts`, new).** The pack's 32px tiles span exactly 2×2 of the engine's 16px world cells, so composition happens in authored tiles with no scaling and the pack's own corner-matched transition art is used as drawn. Materials are **region-aware**: `stone` is a warm sunlit courtyard in Lumenford and cold flagstone in the Spire, because the same map value means different surfaces in different places. A single global mapping is what previously turned the village plaza into dungeon brickwork.

**Actors (`tools/build-pack-atlas.py`, new).** The engine's atlas contract is fixed — humans 60×54 × 4 facings × 9 frames with a 3px foot pad, enemies 2×9 — and `validAsset()` plus 254 tests enforce it. Rather than loosen that contract (which would ripple into foot anchoring, depth sorting and every test), the tool adapts the pack to it: alpha-trim, integer scale, foot-line anchor, contact shadow. Six classes are six different people, not six recolours.

**Props and buildings.** Houses are the pack's dimensional timber-framed buildings sized to the footprint the old facades occupied, so nothing about reachability or depth sorting changed. Trees, bushes, fences, rocks, barrels, pillars, lamp posts and crystals are authored cut-outs with directional cast shadows from an upper-left light.

**Effects.** 18 authored four-frame strips now drive skills, impacts and projectiles. Skills no longer draw procedural arcs.

**Option A enhancements that were asked for:** per-region material lighting (the lit cobble grade and the pond water sheet), directional cast shadows on every solid prop, foliage sway phase-locked to world position, animated water highlights drawn as additive strokes so the authored tiles are never overwritten, canopy occlusion fading where trees overlap the party, and per-creature display scaling so the Warden actually towers.

## Verification actually performed

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npm test` | **254/254**, 13 files |
| `npm run build` | clean, 1245 precache entries |
| `tests/pack-evidence.spec.ts` | **5/5** — zero missing authored assets in all four regions |
| Procedural ground blocks drawn | **0** in all four regions |

`tests/pack-evidence.spec.ts` is the honest answer to "verify intended textures actually render". It reads the running Phaser scene, not the manifest: it asserts the authored ground blocks are in use (no `-legacy-` or `-hd-` fallbacks), that all seven biome tilesets decoded at their authored 256×128, that a class atlas is resident, and that the scene's own expected-vs-loaded ledger reports **nothing missing**. It caught two real bugs during development — a stale bundle and a missing `bandit` atlas — which is why it exists.

## Evidence in this directory

- `compare/compare-{1280,844,390}-{lumenford,whisperpine,hollowwood,fallen-spire}.png` — 12 before/after sheets. Top half is the previous procedural build, bottom is this pass, same save, class, location and viewport.
- `after/pack-{1280,844,390}-*` — the raw captures at all three viewports, including 390×844 portrait.
- `after/combat-*.png` — real combat, with authored slash arcs, hit sparks and damage.
- `frames/sequence-{move,attack,warden}.png` — movement, attack and boss-phase frame sequences.
- `sheets/*-{1x,2x}.png` — 1× and 2× contact sheets of actor atlases, enemy atlases, tilesets, buildings, props and effect strips.
- `after/village-river.png`, `after/village-buildings.png` — authored buildings, river and trees in play.

## What is honestly not done

1. **The four regions are the only ones converted.** Chapters III–VI still draw the previous procedural art. That is deliberate: your instruction was to complete Lumenford, Whisperpine, Hollowwood and the Fallen Spire and get approval before rolling out.
2. **UI is unchanged.** The skill bar, party cards, inventory and map still use the existing design. Items 9–10 of the original brief are not addressed here.
3. **Appearance variation is reduced, and partly restored.** The procedural system offered 6 classes x 6 dyes x 4 skins x 2 styles = 288 combinations. `tools/build-dye-variants.py` now generates **36 dyed atlases** (6 classes x 6 dyes) by rotating only the garment hue and leaving outlines, metal, weapon and hair as authored. **Skin tone and stance style are not varied:** on these sprites a light-skinned face and blonde hair occupy the same hue and saturation, so hue-based skin detection recolours the hair as well. I chose not to ship that. So dye works and matches the existing save field; skin and style do not. I also deliberately did not generate the full 288-file set, because that is exactly the "hundreds of recoloured sprites" the brief rules out — 36 is a defensible number, 288 would not have been.
4. **No owner approval exists.** I am not certifying this as approved.

## Reproduce

```sh
npx tsc --noEmit && npm test && npm run build
SLICE_DIR=docs/review/pack/after SLICE_TAG=pack LD_LIBRARY_PATH=/tmp/al2023/lib \
  PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/tmp/chromium \
  npx playwright test --config playwright.config.ts tests/slice-evidence.spec.ts
# same env:
npx playwright test --config playwright.config.ts tests/pack-evidence.spec.ts
# rebuild the atlases from the packs (expects /tmp/pack; see tools/build-pack-atlas.py)
.venv/bin/python tools/build-pack-atlas.py
```
