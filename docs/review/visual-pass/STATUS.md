# Visual quality pass — milestone 1 evidence and honest status

**Branch:** `arena/f75a8b38-inotia5` (from `ff77675`) · **Baseline:** checkpoint 1.7.0
**Status: NOT approved. This is an unapproved mid-milestone, not a finished visual pass.**

## What this pass actually changed

Three rendering systems were replaced in the playable Phaser world. All of them are
live in the running game, verified by reading the decoded texture cache rather than
the manifest.

### 1. Ground: a high-density compositor (`src/game/highDensityGround.ts`)

The shipped ground was a 16px atlas cell drawn verbatim per tile. A 16px cell cannot
hold believable grass or stone, and drawing it unmodified is what produced the
checkerboard the brief calls out. The compositor now, per 16px cell:

- resamples the atlas variants at **2x native density** with a 4x4 ordered dither, so
  large planes carry real texture instead of flat colour;
- blends **two atlas variants per cell** so no cell repeats identically;
- separates materials by hue and value (cool turf, warm earth, blue-green water,
  neutral stone) — previously every family sat within a few points of each other and
  the map read as one mud;
- adds world-space **directional light** from upper-left, macro patches, blade/pebble/
  wave micro-detail, and a wall ambient-occlusion lip;
- replaces every straight 16px boundary with a **ragged, noise-driven intrusion** of
  the neighbouring material's own mean pigment.

Critically, some of the earlier attempts made things *worse* and are recorded here so
they are not repeated: per-tile lighting gradients and a per-tile dither index drew a
visible 16px grid across the whole map. All shading is now a function of world
position only.

### 2. Structures: three-quarter volumes (`src/game/structures.ts`)

Houses were a flat painted facade with no side wall and no roof plane; trees were flat
cut-outs. Now each is built as a real volume:

- **Cottage:** two shaded wall planes, a roof plane receding to the upper-right, tile
  courses, eaves overhang with its own shadow, lit windows with mullions and shutters,
  an arched door with a step, a stone plinth, a chimney, and a cast contact shadow.
- **Pine:** a solid cone silhouette filled by scanline, shaded by directional form and
  two-frequency needle clumping, with a jagged skirt and rim light.
- **Broadleaf:** a trunk with bark striation and root flare, six overlapping crown
  lobes with directional shading and edge-only leaf gaps.
- **Rock / fence / spire:** faceted planes rather than ellipses and flat bars.

### 3. Framing (`WorldScene.ts`)

The old renderer rasterised at viewport/2 or /3 with no camera zoom, showing ~40 tiles
across at 1280px — characters were a tenth of screen height. Camera zoom is now 1.5,
showing ~27 tiles, with the canvas at half viewport and ground textures at 2x native
density, so one texture pixel lands on one device pixel at integer scale. Non-integer
zoom was tested and rejected: it shimmers and creates seams in pixel art.

**Collision, tile data, quest IDs, saves and control logic are untouched.** The
compositor substitutes images for the same 16px cells; the world model is unchanged.

## Verification actually performed

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npm test` | **254/254**, 13 files |
| `npm run build` | clean, 1065 precache entries |
| Asset loading (`tests/visual-pass.spec.ts`) | village/road/forest/spire: ground blocks decoded, **textures opaque**, **0 fallback blocks** |

The loading test reads the live Phaser texture cache and display list: it confirms the
high-density ground blocks are decoded and on screen, samples their pixels to prove
they are not blank, and counts `-legacy-` fallback blocks (zero in all four areas).

## Evidence

`before/` and `after/` contain 1280×720, 844×390 and 390×844 captures of the same
saves, class and camera scale. `compare-*.png` are side-by-side sheets.

## What is NOT done — and why

The brief's remaining items require asset production this environment cannot perform:

1. **Character art (item 1–2 of the brief).** The hero still has a large square head
   and flat armour. The hero sprite is `src/game/peopleArt.ts`, ~400 lines of
   procedural canvas drawing at a 60×54 cell. Six classes × 4 directions × 9 frames.
   Hand-authoring six distinctive Korean-fantasy silhouettes at that scale is the
   single largest remaining task and was not attempted honestly in the time available —
   a token recolor would repeat exactly what the brief forbids.
2. **Monsters and boss (item 5).** The slime, wolf and Warden are still the shipped
   sprites. The Warden's silhouette and phase visuals are unchanged.
3. **Combat effects (item 6).** Weapon trails and spell impacts are unchanged.
4. **UI (items 9–10).** The bottom skill bar, party cards and panels are unchanged.

I am **not** claiming these are finished, and I am not asking for approval of them.

## Decision needed

Two honest paths, and I need direction before spending the next block of work:

**A. Continue the renderer path.** Push the same treatment further: per-material
lighting maps, animated foliage sway and water flow, depth-based atmospheric haze,
and a rebuilt hero sprite at higher native resolution (a large cell such as 96×88
displayed at the current footprint, which allows a properly proportioned head and
real armour plating). This is achievable here but is still procedural drawing — it
will look better, not like hand-painted professional art.

**B. Bring in authored art.** The only way to reach the reference's fidelity is
original artwork drawn by a human or a dedicated asset pipeline. If you can supply or
license a coherent pixel-art pack (characters, monsters, props), I will integrate it
through the runtime registry and replace the procedural fallbacks — which is exactly
what the brief's "appropriately licensed professional-quality assets" clause allows.
I will not import franchise assets.

Which do you want?

## Reproduce

```sh
npm ci && npm run build
SLICE_DIR=docs/review/visual-pass/after SLICE_TAG=after \
LD_LIBRARY_PATH=/tmp/al2023/lib PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/tmp/chromium \
npx playwright test --config playwright.config.ts tests/slice-evidence.spec.ts
```
