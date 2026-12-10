# Eclipse of the Veil — project art and story provenance

Checkpoint: 1.5.1, 2026-12-09. This record supplements, rather than replaces, the third-party licences and `open-pixel-art.md` in this directory.

## Imported candidate library

The candidate PNG pack and its integration documents came from the same repository, `kimpoy813/inotia5`, revision **017026cfb4ab7fe3a4618c3e13515777cce31e53**. Its supplied description identifies it as **original programmatically drawn candidate artwork**, not hand-painted or extracted franchise art. The original inventory contained 539 PNGs.

The candidate pack was not accepted wholesale as a quality upgrade. The 538 non-UI assets were explicitly re-authored/refined through this project's browser Canvas renderer; the one UI atlas remains available but is not used to replace clearer CSS controls. Richer existing enemy silhouettes, licensed scenery and physical interaction objects were retained and incorporated where stronger. Imported reference documents remain an account of the *input* library, not an up-to-date asset count.

## Current local pixel library

`public/art/redesign/manifest.json` describes **619 PNGs**:

| Category | PNGs |
| --- | ---: |
| Custom human appearances | 288 |
| Named humans, including Oren and Naima | 16 |
| Enemy atlases, including two extra Inquisitor phase sheets | 24 |
| Regional terrain sheets | 14 |
| Props, three variants per kind | 90 |
| Features, including two bespoke III–IV workstations | 74 |
| Item icons, including ten regional III–IV items | 58 |
| Skill icons | 36 |
| Cosmetic effect strips | 14 |
| Optional UI atlas | 1 |
| **Total** | **619** |

The 24 Chapter III additions comprise Oren, three enemies, three terrain sheets, twelve prop variants and five item icons. The 38 Chapter IV additions comprise Naima, five enemy atlases (three creature types plus two Inquisitor phase sheets), three terrain sheets, twelve prop variants, twelve feature variants and five item icons. The library and procedural fallbacks are authored in `src/game/peopleArt.ts`, `pixels.ts`, `covenantArt.ts`, `testamentArt.ts`, `creatureDetails.ts`, `itemArt.ts`, `effectArt.ts` and related modules. `scripts/refine-atlases.mjs` is an explicit authoring/export tool, not a build step. These are programmatically drawn pixel assets; neither structural validation nor refinement makes them hand-painted or certifies commercial art quality.

The current optional-content increment adds ten selectively authored 24×24 item icons (`c3-froststeel`, `c3-coat`, `c3-cowl`, `c3-boots`, `c3-gloves`, `c4-suncrystal`, `c4-coat`, `c4-cowl`, `c4-boots`, `c4-ring`), four native creature atlases (`frostHound`, `iceWraith`, `radiantHusk`, `prismGuard`) and two 48×48/56×48 workstation features (`payCounter`, `rakingBench`). Their source is `supportArt.ts`, `supportFeatures.ts` and the existing item drawing code. They were inspected at native size and exported explicitly, not generated at build time or counted as human-approved production mappings. The earlier 1.5.1 reconciliation adds only two selectively authored 24×24 icons: `recall-docket` (redacted charcoal dispatch/carbon with a copper counterseal) and `handover-book` (stitched shift ledger, correction slip and spare pencil). Their source is `itemArt.ts`; both were inspected at native size and exported explicitly, not generated at build time or counted as human-approved production mappings. The existing 601 library files were not regenerated.

Some exported scenery/terrain incorporates the locally bundled CC0 adaptations listed in **[open-pixel-art.md](open-pixel-art.md)**. Those upstream sources and attributions still apply. The optional UI atlas, project-specific additions and generated illustrations are not being assigned the CC0 licence of those third-party packs by this notice.

## Illustrations

The existing crimson-eclipse cover, class/character illustrations and selected scenery were retained from the baseline repository, whose credits identify them as generated for this project. They were not downloaded from Inotia or Com2uS. The opening landscape and watchbook adaptations have separate CC0 source records in `open-pixel-art.md`.

Added during the redesign:

- `art/portraits/oren.webp`: AI-generated illustration of the original retired courier Oren; converted locally to WebP.
- `art/chapters/covenant.webp`: AI-generated northern refuge/chapter illustration; converted locally to WebP.
- `art/portraits/naima.webp`: AI-generated illustration of the original hospitaller Naima; converted locally to WebP.
- `art/chapters/testament.webp`: AI-generated sanctuary/research chapter illustration; converted locally to WebP.
- `art/ui/cloth.svg`: original lightweight procedural texture.

These are project illustrations, not screenshots, hand-painted commissions, official character designs, or evidence of franchise authorization. Gameplay screenshots in `docs/review/` were captured from the running application, not image-generated.

## Production references and mobile UI

The expanded work order and its unchanged supporting resources were read at **183792c5c260f206ac60a91481da54e8d0c2220e**, followed by the production-art gate at **cebb58ac5231921af2e7979a5a00602106045480**. The 325 files in `art/expansion/` remain **unapproved candidate artwork**, not wholesale replacements for the refined library or proof that Chapters V–VII are playable. The two indexed 60×54 Kiyan/Eara south-idle PNGs in `art/production/legacy/` are original generated references supplied with that work order, not extracted franchise sprites or complete directional animations. Their source descriptions are upstream project provenance, not a new third-party licence grant.

The eighteen textures in `art/production/ui/` are **original programmatically drawn pixel UI**, authored explicitly by `scripts/author-mobile-ui.py`: stepped antique-metal rings, leather interiors, directional/utility marks and transparent panel/resource borders. They are not copied Inotia interface textures. They are integrated into the classic touch HUD, with active-state browser checks and native 1× / nearest-neighbour 2× inspection sheets. They have **runtime verification but no human visual approval**. The separate production manifest records source, rights basis, exact hashes, tests and evidence; `docs/production-status.json` still reports zero fully accepted production requirements.

All native sprite/refinement and UI authoring scripts are opt-in tools, not build-time generators. The generator's presence does not mean that its output is professionally approved, hand-painted or a substitute for human review. Full equipment layers, bespoke action animation and the final production library remain unfinished.

## Narrative, music and continuity

Rewritten dialogue, quests, letters, companion conflicts and Chapters III–IV plots are original writing for this imagined continuation. The game's Web Audio score and effects are original synthesized compositions; no soundtrack recording was imported. The proposed future survival/reunion of franchise characters has **not** been implemented or declared official canon.

The default build explicitly labels its hypothetical relationship to *Inotia 4* and its seven-year interval as unofficial fan inventions. It is not affiliated with or endorsed by Com2uS. No extracted franchise sprites, portraits, logos, scripts, code or music were added.

`VITE_STORY_EDITION=original` switches displayed continuity references to original-world equivalents. It shares mechanics and saves, but must be built separately. This option does not represent legal clearance for distribution. No new third-party licence grant is asserted here for project-specific or generated work; retain the existing dependency licences and seek any rights review required for the intended release.
