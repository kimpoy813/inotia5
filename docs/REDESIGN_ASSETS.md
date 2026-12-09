# Eclipse of the Veil — candidate pixel-art integration pack

Repository inspected: https://github.com/kimpoy813/inotia5 (main, tree c2f7a7f3eb2af8726b7f417ed1be7f3d92aa2a77 at inspection).

This package contains original **programmatically drawn candidate PNG artwork** designed to fit the present renderer. It is not hand-painted premium art and has not been integrated into or tested against a running copy of the game. It is intended as a starting library; keep the existing illustrated portraits and scenic art if stronger, and refine the candidate art in Arena. In particular, many animation states and humanoid enemy silhouettes share construction and require additional individual artistry. No franchise assets were extracted. No GitHub files were modified.

## Installation

1. Extract the ZIP into a local checkout (the archive's top level contains `public/` and documents). Merge the `public/art/redesign` directory into your checkout, not the existing `public/art` root itself.
2. If Arena cannot accept ZIPs, commit the unpacked `public/art/redesign` folder and `ARENA_AI_PROMPT.md` to a separate GitHub branch via Git or the GitHub web interface, and open that branch in Arena. You can also generate the PNGs locally using `python -m pip install Pillow` and `python generate_sprites.py`. The generator writes `public/art/redesign` next to itself.
3. Give Arena `ARENA_AI_PROMPT.md` and ask it to apply the redesign using the manifest. Existing game logic and paths stay intact until integrated. No runtime source was changed by this pack.
4. Run the repo's tests and build, then compare actual screenshots with the design goals.

## Inventory

- 288 custom hero sheets (6 classes × 6 dyes × 4 skin colors × 2 styles), 14 named NPC sheets; 4 directions × 9 frames each, 60×54 cell.
- 16 monster sheets, 2 directions × 9 frames, original per-enemy cell size.
- 8 region terrain sheets, 13 ground types × 5 variants each, 16×16 cell.
- 66 prop PNGs (22 kinds × 3 variants).
- 60 feature PNGs (20 kinds × 3 variants).
- 36 item icons and 36 ability icons, 24×24.
- 14 cosmetic effects, 8 frames each, 64×64.
- 1 UI slot atlas, 12 cells.

Total: 539 PNGs. `manifest.json` contains exact paths, dimensions, and animation metadata. `validate_assets.py` verifies the manifest dimensions, required PNGs, and nonempty animation cells. This is structural validation only. Not included: newly painted title art, full-size portraits, standalone paper-doll equipment overlays, complete bespoke VFX for every skill, and region-specific transition/autotile masks. Existing art can supply the former; Arena's prompt calls for the missing polish and assets where needed.
