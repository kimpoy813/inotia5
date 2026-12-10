# Free pixel art used in Eclipse of the Veil

The selected and adapted images below are bundled locally, including for offline play. The source collections are released under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). Credit is voluntary and given here and in the game's Credits menu. These credits apply to the listed art, not the game's code or its original and previously generated artwork.

| Work / creator | Original source | Bundled adaptations |
| --- | --- | --- |
| **Mountain at Dusk Background** — Luis Zuno (Ansimuz) | [OpenGameArt release and license](https://opengameart.org/content/mountain-at-dusk-background); layers retrieved from the credited [ARX NOCTIS mirror](https://github.com/mortedamos/shadowkeep/tree/main/assets/env) (`dusk_sky`, `dusk_far`, `dusk_mountains`, `dusk_trees`, `dusk_fore`) | `art/opening/lumen-ridge.webp` and `art/opening/ashen-overlook.webp`: composed, cropped and color-graded layers, with original settlement, watchpost, path, and lighting accents. |
| **Ninja Adventure Asset Pack** — Pixel-Boy and AAA | [Creator's release and license](https://pixel-boy.itch.io/ninja-adventure-asset-pack); [creator's GitHub tile sheets](https://github.com/pixel-boy/NinjaAdventure/tree/main/content/map) (`tileset_floor`, `tileset_interior_floor`, `tileset_village_abandoned`) | `art/commons/terrain.png` rows 0–5 and 9–10: selected and recolored 16px grass, snow, clay, and paved tiles. `art/commons/{crown-oak,hollow-oak,fern}.png`: selected and recolored foliage. `art/opening/watchbook.webp`: original book illustration on a recolored wood swatch from the indoor tiles. |
| **16x16 DungeonTileset II v1.7** — 0x72 (Robert Norenberg) | [Creator's release and license](https://0x72.itch.io/dungeontileset-ii); `atlas_floor-16x16.png` from a [public game mirror](https://github.com/ImmaUnderWaterMan/godot-proj/tree/main/0x72_DungeonTilesetII_v1.7) | `art/commons/terrain.png` rows 6–8: selected floor/crack tiles, recolored for the Spire, Archive, and Vault. |

Paths in the third column are relative to `public/` in the repository. Only the selected art shipped by the game is bundled; the full packs are available from the creators.

## Authored pack integration (visual correction pass)

Two further CC0 1.0 collections were vendored for the visual correction pass. Both are dedicated to the public domain, so they impose no attribution or redistribution condition on this repository; they are credited here because the work deserves it and because the origin of every shipped pixel should be traceable.

| Collection | Creator | Licence | Bundled as |
| --- | --- | --- | --- |
| [game-assets](https://github.com/psy88620/game-assets) | psy88620 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/legalcode) | `art/pack/actors/*` characters and creatures; 4-direction walk and combat poses, 32×32, refined by the author to a fixed pixel grid |
| [rpg-pixel-pack](https://github.com/JaiGod/rpg-pixel-pack) | Jaineil Rana (JaKing) | [CC0 1.0](https://github.com/JaiGod/rpg-pixel-pack/blob/main/LICENSE) | `art/pack/tilesets/*`, `art/pack/structures/*`, `art/pack/flora/*`, `art/pack/props/*`, `art/pack/fx/*` |

Full licence texts: [psy88620-game-assets-CC0.txt](psy88620-game-assets-CC0.txt), [jaigod-rpg-pixel-pack-CC0.txt](jaigod-rpg-pixel-pack-CC0.txt).

**Modifications made to the upstream art.** Upstream files are not shipped unmodified, and the modifications are authoring steps recorded here so the shipped pixels can be reproduced:

- `tools/build-pack-atlas.py` fuses the pack's loose per-frame PNGs into this engine's fixed atlas contract (humans 60×54 × 4 facings × 9 frames with a 3px foot pad; enemies 2 rows × 9 frames). It trims each frame to its alpha bounds, scales by an integer factor where possible, anchors it to the foot line, and composites a soft contact shadow beneath it. No frame is redrawn.
- `art/pack/fx/*.png` are horizontal strips assembled from the pack's four-frame sequences; the frames themselves are untouched.
- `art/pack/props/{village,forest,ruins}-*.png` are the obstacle sprites baked into the pack's tilesets (row 3, columns 4–7), extracted by colour-keying the surrounding ground tile so they can be placed as standalone props.
- `art/pack/tilesets/village-lit.png` grades the pack's plain cobble variants (row 3, columns 0–3) by +38% value and a warm shift, leaving every outline, the grass row and the obstacle row exactly as authored. A sunlit village courtyard needed lighter stone than a dungeon corridor.
- `art/pack/tilesets/water.png` pairs the pack's village grass base with the secondary material of its frozen-lake tileset, re-tinted from ice-blue to pond-blue. The authored wave detail and bank contours are preserved; only hue is changed.

Neither pack is franchise art. No Inotia or Com2uS asset is present in this repository, and none was traced, extracted or redistributed.
