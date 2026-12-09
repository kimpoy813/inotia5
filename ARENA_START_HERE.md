# Arena AI handoff

Use branch `redesign/premium-rpg`. Read `ARENA_AI_PROMPT.md` and `docs/REDESIGN_ASSETS.md`. If `public/art/redesign/manifest.json` is absent, run `python -m pip install -r requirements-redesign.txt`, `python generate_sprites.py`, then `python validate_assets.py` from the repository root. These produce all 539 candidate PNGs and the manifest. Commit the resulting PNGs before integrating. Do not rerun the generator after hand-refining assets unless you intentionally want to replace them. Review and improve the candidate art, preserve existing gameplay and use the original renderer as a fallback. See the master prompt for the full redesign. The GitHub Actions workflow is scoped to this redesign branch and generates/commits candidate assets on generator or validator changes; disable it before manually refining those files if needed.

## Required narrative overhaul

Read `docs/STORY_BIBLE.md` before changing story content. Implement the proposed unofficial fan-continuity narrative in both existing chapters, preserving quest IDs, mechanics, flags, save compatibility and the visual-redesign requirements. The story bible explicitly permits rewriting dialogue and lore (superseding any previous visual-only constraint). Chapters III–VII are a proposed expansion roadmap, not currently playable. Keep invented continuity clearly unofficial; for an independent release use the original-only equivalent names. Validate the existing campaign before expanding it. Do not claim the story or art is implemented until verified.

## Seven-chapter expansion
Read `docs/campaign/README.md`, `docs/campaign/index.json`, and `docs/campaign/chapter-3.json` through `chapter-7.json`. Integrate these proposed datasets after the original two chapters are refined. Preserve identifiers, saves, gate ordering, and test every new chapter. Do not label them playable until implemented.

## Expansion sprite assets
Run `python validate_expansion_content.py`, then `python -m pip install -r requirements-redesign.txt` and `python generate_expansion_sprites.py` if `public/art/expansion/manifest.json` is missing. A separate GitHub Actions workflow generates and validates candidate expansion sprites on this branch. These are procedural candidates using the original drawing functions, not bespoke production art; review them, create unique improved art, and keep the old pack intact. Do not rerun the generator over manually refined files. Use the manifest for all new enemy, NPC, item, terrain and prop paths. Treat final ending option IDs public/protected/silent as Dawn of Names/Last Watch/Silent Crown respectively (or explicitly migrate to semantic IDs).

## Classic mobile controls
Read `docs/MOBILE_CONTROLS.md`. A first implementation is committed; refine and test the Inotia-style mobile HUD, keeping desktop controls intact. This mobile layout supersedes conflicting earlier mobile HUD placement instructions.
