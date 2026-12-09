# ARENA AI MASTER PROMPT — Eclipse of the Veil: Complete Seven-Chapter RPG

You are the senior game director, narrative designer, level designer, combat designer, pixel artist, Phaser engineer, QA engineer and UX designer responsible for upgrading the existing repository https://github.com/kimpoy813/inotia5. Work in the existing codebase, not a new project. The product is Eclipse of the Veil, an original unofficial spiritual successor to classic Korean mobile action RPGs such as Inotia 4. Do not use extracted or copied franchise assets, logos, dialogue, music, or branding that implies an official sequel.

**Working branch:** `redesign/premium-rpg` (do not overwrite main). This is the single consolidated implementation prompt; it supersedes previous Arena prompts and conflicting earlier requirements. Work directly in the repository. Do not merely return a plan or a mockup.

## 0. Required resources and current status

Read all of these before implementation:

- `ARENA_START_HERE.md` and `docs/REDESIGN_ASSETS.md`
- `docs/STORY_BIBLE.md` — narrative direction and unofficial continuity
- `docs/campaign/README.md` and `docs/campaign/index.json` — integration contract and inventory
- `docs/campaign/chapter-3.json` through `chapter-7.json` — proposed maps, quest objectives, dialogue, NPCs, enemies, bosses, items, decisions and recipes
- `docs/MOBILE_CONTROLS.md` — authoritative mobile control direction
- `public/art/redesign/manifest.json` and `public/art/expansion/manifest.json`
- `generate_sprites.py`, `validate_assets.py`, `generate_expansion_sprites.py`, `validate_expansion_content.py`
- Existing README, source, tests, and deployment configuration.

Two chapters are the existing playable baseline. Five expansion chapters are specified as structured data but must be integrated into the real runtime. 539 original candidate PNGs and 325 expansion candidate PNGs (864 total) are committed; verify against manifests and current tree. These are structurally validated procedural candidates, not final production art. Initial classic mobile HUD source is committed; it needs runtime testing, visual refinement and configurable shortcuts. Do not call an unimplemented feature finished.

## 1. Goal and constraints

Deliver a polished, playable dark-fantasy party-based action RPG. Redesign every screen and the world renderer, not only the title screen. Aim for hand-crafted, richly shaded, readable 32-bit pixel artwork, a three-quarter top-down perspective, layered forests and architecture, weighty weapon animation, and a compact premium fantasy RPG interface. The attached art pack is a candidate base and integration contract, not a final quality ceiling. Review it at native size; enhance or replace weaker silhouettes and repeated assets with original higher-quality pixel art. Never substitute circles, emoji, colored squares, generic Lucide symbols, stick figures, or gradients for game-world assets. Keep existing illustrated art where it is stronger. Do not replace the world with a single background illustration. No unlicensed Inotia graphics.

Do not rewrite the engine or modify game rules, movement speed, tile collision, skill cooldowns, hitboxes, save schema, quest IDs, map IDs, progression, companion behaviors, or balance merely to fit art. Preserve both playable chapters, every quest and boss phase, controls and accessibility, inventory and crafting, save import/export, offline PWA and Vercel deployment. Read README.md and all relevant source before touching code. Use a separate branch and reviewable commits. Never delete older saves or force-push main.

## 2. Existing architecture to preserve

Phaser 3.90 world, React 19 interface, TypeScript, Vite. `src/game/WorldScene.ts` renders actors, props, terrain chunks and telegraphs; `src/game/model.ts` is simulation; `src/game/patterns.ts` defines authoritative telegraphs; `src/game/navigation.ts` handles routing; `src/game/save.ts` validates save records. `src/game/peopleArt.ts`, `src/game/pixels.ts`, `src/game/sceneryArt.ts`, `src/game/iconArt.ts` are procedural art or current art routing. `src/data/` is the authority for IDs and mechanics. `src/ui/` and `src/app/GameScreen.tsx` render title, creation, opening, HUD, panels and map. Keep `scripts/service-worker.mjs` and `vercel.json` deployment working. Node 22.12+; use npm ci.

## 3. Install supplied candidate asset library

Use the committed `public/art/redesign/` and `public/art/expansion/` directories in the checkout; no external ZIP upload is required. Read both manifests. If missing, run the corresponding generator and validator, but never regenerate over hand-refined assets without a deliberate backup. Read `public/art/redesign/manifest.json` first; it is the authoritative file inventory, URLs, cell sizes, frame counts, and direction rows for this pack. No hotlinked assets. Asset paths are case sensitive. Validate files before use. Keep current `public/art/` portraits, classes, opening illustrations and existing hand-painted props. Preserve attribution in `public/licenses/`. The supplied pack is original programmatic artwork; use no claims that it is hand-painted. Do not create an asset path that does not exist.

Human sheets: 540×216 PNG, 60×54 cells, 9 columns x 4 rows, foot pad 3, row order south/west/east/north. Frames: 0 idle, 1–4 walk, 5 slash, 6 cast or windup, 7 hurt/death, 8 dodge/dash. Texture numeric frame = row*9 + col. Match `DIRECTIONS`, `SPRITE_FRAMES`, `FOOT_PAD` in the engine. Custom lookup key `${classId}-${dye}-${skin}-${style}` (6 classes, 6 dyes, 4 skins, 2 styles). Named NPCs have sheets for existing looks; apply named assets only to matching current appearance. For altered looks use the custom key. Resolve persona aliases (e.g. veyra-city, seris-archive) to canonical names. Retain `humanAtlas` fallback and customization previews. Don't mirror a front-facing sprite in place of a profile. Improve attack anticipation, recovery, cloak movement, hair and gait; refine back/profile views and avoid clipped hood/weapon edges. Keep the current foot anchor and simulation timing. If adding frames, use an explicit animation-state lookup without changing authoritative hit timing.

Enemy sheets: 9 columns × 2 rows, native facing and mirrored; actual sizes are in manifest, do not assume one size. IDs: omen, slime, goblin, bat, bandit, wolf, spider, wisp, skeleton, guardian, siltmaw, bellwing, bailiff, archiveHusk, hollow, warden. Frame indexing is identical to existing engine. Maintain readable windups, shape differentiation, boss phase states and flying altitude. Add original phase-specific overlays and animation polish as needed, not gameplay changes. Never resize all mobs to the same height. Differentiate wolf and siltmaw body/legs, bat and bellwing wings, skeleton and bandit, guardian and bailiff, hollow and warden. Warden should be an asymmetrical rooted ancient creature, Hollow Knight a distinct towering ruined armored sentinel, Archive Husk an eerie scythe-bearing keeper.

Terrain sheets: 80×208 PNG per region; 13 rows by ground name in manifest, 5 variants per row, 16×16 per tile. Keep TILE=16, stable seeded variation, terrain chunk caching, blocked tile map, water/bridge semantics, and path connectivity. Adapt `groundTexture`/`paintTerrain` to lookup row by ground and column by seeded tile hash. Add original edge/transition masks, water banks, path-to-grass borders, cliff edges, snow edges, shoreline and wet stone accents. Don't paint collision into the art or put visible solid architecture in traversable cells. Keep existing superior scenery if candidate prop art is weaker.

Props: per-kind PNG at original `PROP_SIZE` dimensions, variants 0–2. Resolve exact variant or fallback using modulo 3 after validating semantics. Preserve origin (.5,1), Y depth, render offset, collision footprint and intended imported display size. Feature textures: 32×34, variants 0–2. Map exact feature name and state including shrine, exit (locked/unlocked), rune, chest, wheel (puzzle state), plaque, altar, loot and drops. Upgrade generic marker candidates to physical in-world objects; maintain functional distinction of states. Keep `featureTexture` fallback. Never draw marker geometry as a substitute for an actual interaction when better art exists.

Icons: 24×24 PNG per actual item ID (36) and actual skill ID (36). Route inventory, equipment, shop, craft, tooltip and skillbook to IDs, not only shared glyph IDs. Maintain `iconTexture` for unknown glyphs, status symbols and older data. Add unique glyphs for all 12 statuses and companion tactics. Show rarity borders separately from item art. Never tint icons to illegibility. VFX: 64×64 8-frame strips (14 types), FPS metadata is cosmetic. Map skill animation and event kind to appropriate visual (slash, shadow, fire, holy, poison, arrow, shock, heal, shield, impact, blood, ice, teleport, roots). Use exact simulation hit and telegraph geometry; decorative rings do not determine range. Distinguish visual direction and impact point. UI slot atlas 32px cells, 6×2; use CSS/9-slice only if it improves layout.

## 4. Art loading and performance

Create typed `src/game/assetRegistry.ts` or equivalent. Import or fetch manifest locally; validate schema and URL prefix. Prefer Vite bundling or a generated TS lookup with static paths, don't rely on unknown remote endpoints. Load active character, active companions, present NPCs, current-region terrain, props, current-region enemies and likely transition assets. Do not preload all 288 character combinations into GPU memory. Keep legacy renderer available until async load finishes, gracefully replace visuals with identical anchors, and do not switch texture every render tick. For Phaser spritesheets, add frames with correct original frame index. Use `NEAREST`, `pixelArt:true`, `roundPixels:true`; no bilinear sampling or fractional pixel motion where avoidable. Cache textures by ID and release unused ones at safe transitions, not during combat. Keep scene rebuild cleanup, texture reuse and bounded particles. Use CSS `image-rendering:pixelated` for native icons; portraits and painted art may be sampled smoothly. No per-frame image fetches or base64 payloads in UI. Verify service worker precaches the shipped art and offline reload works. Handle 404 fallback without flooding logs. Budget sprites and effect atlases; test low-end mobile emulation and note that physical-device performance is unverified.

## 5. World direction for all 8 maps

Lumenford Village (village): warm moss greens, slate/terracotta roofs, old timber, warm window lights, footpaths, hand-painted signs, layered canopy. Keep routes from spawn and landmarks to quest NPCs.
Whisperpine Road (road): worn dirt trails, dense pine edges, creek/bridge transitions, abandoned cart and ruins, occasional amber flowers; clear enemy areas.
Hollowwood Forest (forest): deep teal foliage, uneven roots, silver mushrooms, fog between layers, sparse fireflies, distinct silhouettes against the darker ground.
Fallen Spire (spire): aged slate masonry, fractured pillars, lavender crystal veins, overgrown stone arches and ancient inscriptions. Give boss arena a clear center and strong approach.
Ashen Pass (pass): cold blue-gray snow and jagged ridges, frosted pine, windswept banners, distinct bridge and path edges, visible Veyra overlook.
Vesperhold (capital): rainlit lantern district, blue slate roofs, warm window light, balcony silhouettes, gutters and reflective paving; important NPCs readable.
Drowned Archive (archive): submerged shelves, moss-covered piers, bronze gears, water reflections, two readable wheel states and gate/grating changes. Do not obscure puzzle cues.
Vault of the Last Bell (bellvault): immense bronze bell and broken cathedral, restrained violet/amber highlights, ring patterns integrated into floor while preserving real safe zones. Hollow Knight boss art remains clear during all three phases.

Environment production standard: consistent three-quarter projection; dark colored outlines rather than uniform black; 4–6 purposeful shades per material; light from upper-left; overlapping foliage clusters rather than noise; enough ground texture to feel natural, not so much that actors disappear. Use foreground occlusion sparingly and fade canopy/architecture near the active party. All world overlays decorative. Keep interaction labels and telegraph visibility, including reduced-motion mode.

## 6. Character art, classes and combat

Retain original identities and class skills: Black Knight (obsidian steel, violet inlay, broad greatsword); Assassin (wine-red sash, leather, dual blades); Warlock (smoky violet cloth, ember staff); Priest (ivory vestments, antique gold, sun scepter); Ranger (moss cloak, yew bow, quiver); Warrior (blue steel, bronze trim, sword and shield). The character shape should read at 1×. Design class-dependent stances, casting poses and hit reactions; no reused stock body silhouette for all six. Keep portraits and class splash art consistent; create original replacements only if demonstrably stronger. Add equipment paper-doll overlays anchored to hand/head/body when practical; maintain save-equipment IDs and cosmetic/logic separation. Provide silhouettes for helmet, chest, gloves, boots, weapon and offhand, including weapon shape per class. Do not make accessories visually identical. Tarek, Lyra, Veyra, Seris, Iona, Malrec, Bess and other NPCs need recognizable identity; retain existing illustrations. Match their story, skin and attire. Preserve companion switching and tactics. For boss phases: stronger distinct body shapes, anticipation poses, impact/recoil, recoveries, actual safe/unsafe telegraphs. Keep hitstop visual-only or strictly bounded; don't alter simulation time or attack scheduling.

## 7. Full interface redesign

Design tokens: obsidian #171923, panel #222632, forest #364D49, veil #625C79, antique gold #B79057, crimson #963D49, ivory #E6D9B8. Prefer textured leather/metal framing, subtle engraved borders and compact readable spacing. Use current licensed fonts (Cinzel display, Crimson Pro body, DM Sans compact accessible UI), with legible sizes. Avoid modern SaaS cards, pill button overuse, glassmorphism, oversized gradients and excessive shadows. UI is ornamental only around edges; content is practical. Keep labels accessible and controls keyboard reachable.

Title: preserve Eclipse of the Veil logo/name and story cover, full dark fantasy illustrated composition, restrained title, New Game/Continue/Load Game/Chronicle/Settings, slot status, actual active buttons. No fake animated teaser. Character creation: class art, actual customizable pixel preview, attributes and playstyle, dye/skin/style, class-specific weapon silhouette. Opening and recap: rewrite original dialogue and scene context according to the story bible, retaining working scene IDs, skip/back, save-entry behavior and superior art; create original cinematic artwork where needed. Chronicle: parchment journal, people, bestiary, memories, chapter recap, old save support.

Desktop HUD only: top-left portrait, compact HP/MP/XP, companion bars and switch indicator; minimap top-right with readable region and quest markers; unobtrusive quest tracker; bottom skill bar with 1–6, cooldown sweep, disabled/locked and rank states, auto-attack and potions; world interaction prompt. Mobile HUD follows section 12 and docs/MOBILE_CONTROLS.md instead: no desktop-style horizontal skill bar in touch mode. Keep DOM overlays from intercepting world pointer unintentionally.

Inventory: 36 actual bag slots, paper-doll 10 equipment slots, item icon, stack, rarity, enhancement and comparison; accessible tooltips. Character: portrait, actual STR/DEX/INT/VIT/SPI, spent/available points and derived stats. Skillbook: class-specific grid/tree, all 6 abilities, 3 ranks, actual unlocks and cooldown/cost. Party: active roster, switch, modes and recruitment; journal: main/side quest progress with tracking and destination; map: actual region data, visited state, exits and objectives; shop/crafting: price, materials, affordability, quantity and upgrade feedback; dialogue: speaker portrait, name, text, choices, quest feedback; pause/settings: controls, audio, accessibility, save export/import and resume. Redesign death/defeat, victory, quest complete, chapter completion, confirmation, error and empty states too. Preserve working behavior.

## 8. Implement in stages — baseline Chapters I–II first

A. Baseline audit: run current build, tests and capture title, creation, each region, combat, panels and touch layouts; inventory every actual asset and source function. Record any existing test failures. B. Asset registry and validation; integrate one hero + one enemy + village terrain first, verify directional/frame anchors, visual comparison, collision, touch and save. C. Roll out remaining custom variants, companions, NPCs, all enemies, props, features, all regions and VFX. Refine candidate art by comparison with existing visuals; don't regress quality merely to use supplied assets. D. Apply coherent UI redesign on every screen and responsive mode. E. Polish animations, particles, sound feedback (retain original audio), transitions, equipment overlays and readability. F. Complete regression tests, offline cache, performance and documentation. Once baseline passes, implement Chapters III–VII sequentially as required in sections 10–13. Do not stop at the end of Chapter II.

## 9. Baseline acceptance gates (not optional)

- `npm ci`, `npm test`, `npm run build`, `npx playwright install chromium`, `npm run test:e2e`; report real output, do not claim passed if not run. Existing tests must pass; add tests for manifest schema, file presence, dimensions, frame index, asset fallbacks, locked/unlocked states, and dynamic appearance changes.
- All 6 classes create and play; all 36 abilities render correct icons and effects; all 16 enemies are individually recognizable; all 8 regions use coherent art; all 22 quests, companions, both archive routes and boss phases still work.
- Test 1280×720 desktop, 1920×1080 desktop, 844×390 landscape touch and 390×844 portrait touch. No clipped menus, unreadable font, overlapping combat controls, canvas stretching, broken image or unnecessary horizontal scroll. Verify reduced motion and keyboard controls.
- New game, Continue, save slot confirmation, import/export, old schema v1 save, chapter quick start and offline reload work. No changed collision or deterministic simulation rules. Build static dist deployable on existing Vercel project.
- Provide actual screenshots before/after (title, creation, at least one scene per region, each boss, inventory, skillbook, dialogue, portrait and landscape touch). Include changed file list, asset inventory, any remaining weaker art, test results and known limitations. Do not produce only a design explanation; make working source changes and verify them. Do not present the pack as final AAA art; upgrade it to the project's best achievable quality.

## 10. Narrative overhaul and seven-chapter campaign

The story bible is authoritative for narrative; it supersedes earlier visual-only restrictions against changing dialogue. Preserve stable quest IDs, flags, rewards, save mechanics and existing gameplay while revising narrative prose. Set the unofficial imagined continuation seven years after Inotia 4, using the unresolved Light/Darkness conflict, Kiyan, Eara, Berkel and the Shadow Tribe as optional fan-continuity references. These are not claims of official canon. Keep the new customizable Veilbound hero central: their missing sibling surrendered their identity to save them. Tarek confronts complicity, Lyra defends consent, Veyra rejects her former orders, Seris faces her past, Iona safeguards witnesses, and Malrec faces the consequences of the Veil. The Nameless Sovereign is an original antagonist. Kiyan and Eara may appear later as independent allies, never as replacements for the player. Use original writing, music and visuals; retain an original-only naming/lore alternative for independent distribution.

Campaign scope (baseline plus proposed expansion):

| Chapter | Regions | Main quests | Side quests | Boss |
| --- | --- | --- | --- | --- |
| I — The Broken Seal | village, road, forest, spire | q1–q10 | 4 | Gloomroot Warden |
| II — The Bell Below | pass, capital, archive, bellvault | q11–q16 | 2 | Hollow Knight |
| III — The Ashen Covenant | covenant-road, covenant-fort, oath-chamber | q17–q22 | 2 | Covenant Executioner |
| IV — The Channel's Testament | pilgrim-city, crystal-sanctum, synod-lab | q23–q28 | 2 | Radiant Inquisitor |
| V — The War of the Two Oaths | refugee-road, siege-citadel, crown-prison | q29–q34 | 2 | Crown Marshal |
| VI — Beyond the Memory | echo-frontier, mirror-archive, inverted-cathedral | q35–q40 | 2 | Memory Guardian |
| VII — Eclipse of the Veil | eclipse-capital, eclipse-citadel, veil-heart | q41–q46 | 2 | Nameless Sovereign |

Target: seven playable chapters, 23 regions, 46 main and 16 side quests, 41 enemy types including seven chapter bosses, 86 item definitions, six classes, 36 existing skills, three recruitable companions, ten additional recipes, three major campaign endings. Treat totals as baseline scope, not evidence of completion. Make original additional content where the design needs it, with tests and coherent IDs.

Rewrite `src/data/opening.ts`, `quests.ts`, `chapterTwo.ts`, `chronicle.ts`, and embedded story lines in `src/game/model.ts` consistently. Implement all quest-specific dialogue, chapter opening/ending scenes, distinct NPC voices, side-quest context, meaningful companion interactions, foreshadowing, evidence, and optional lore. Use restrained portrait-based scenes and original illustrated plates with skip/back and Chronicle replay. Do not use a generic quest template verbatim for every region; expand the supplied lines into polished original scenes.

Implement Dawn of Names, The Last Watch and The Silent Crown according to the story bible and campaign integration guide. Preserve q16's local choice separately. Persist decisions before the associated final quest completes; map final option IDs public/protected/silent to the three named endings or migrate explicitly. Show why an ending is available and its consequences, respect the sibling's consent, add credits and post-campaign free roam. Do not use a forced restart. Keep the original-only narrative mode coherent and avoid official franchise branding or extracted assets.

## 11. Expansion integration, balance and assets

Use docs/campaign/README.md as the technical contract. Convert all five JSON datasets into typed runtime registries, not a separate mock engine. Extend RegionId, Quest.chapter, enemy/item identifiers, map registry, chapter registry, Chronicle, bestiary, world map, UI labels, boss patterns, quest tracking, and save validation. Preserve existing IDs and version-1 migration behavior, q10/q11 restoration and explicit Chapter II quick start. Do not mark later quests complete during quick start.

Add a verified reciprocal exit from Vesperhold to the Chapter III approach gated by q16. Validate the return endpoint; the capital coordinate in the graybox data is provisional. Automatically activate q17/q23/q29/q35/q41 after previous chapter completion and activate visit quests before reaching their remote givers. q18/24/30/36/42 unlock the second map; q20/26/32/38/44 unlock the boss map. Translate proposed exit needs into actual engine gate semantics. Prevent circular unlocks and ensure return routes remain accessible. Keep boss altar gated by boss/relic progress. Guarantee quest materials, prevent sale/consumption of mandatory relics and handle full bags. Test side-quest pickup accounting and backtracking.

The 15 expansion maps contain explicit tile arrays, blocking, spawn points, exits, features and prop placements with static reachability checks. They are grayboxes, not unique final levels. Individually redesign their layouts, landmarks and terrain while preserving navigation and quest logic. Use each chapter's art direction, original environment assets, secrets, shrines, transitions and region atmosphere. For missing visuals use a safe existing fallback until original replacement art is available.

The 325 expansion PNGs cover 15 NPC sheets, 25 enemies, 15 terrain sheets, 180 regional props, 50 item icons, 15 portraits, 10 landscape studies and 15 boss-effect strips. Inspect manifest metadata; respect native frame sizes, directions, anchors and transparency. Improve reused silhouettes and palette-only variations into distinctive creatures, humanoids, boss forms and environmental artwork. Create original portraits/cutscenes for important new story characters (including optional legacy appearances), separate equipment overlays and bespoke combat effects where needed. Do not present candidate landscapes as finished cinematic illustrations or screenshots.

Implement the five new bosses with recognizable attack anticipation, phase thresholds, recoveries and synchronized shared telegraph/damage geometry. Use proposed charge/fan/ring specs as starting points and create boss-specific mechanics without unavoidable damage. All phase changes must respect safe recovery windows, resets and existing combat semantics. Balance with all six classes, active companions and difficulties. Integrate 50 new items, ten recipes, progression and rewards; tune estimates using xpRequired(), measured party DPS and playthroughs. Proposed chapter ranges 9–13, 13–17, 17–21, 21–25 and 25–29 are provisional. No mandatory grinding. Preserve level cap and early campaign balance. Produce original/licensed music, regional ambience, combat SFX and boss scores; no extracted audio. Include actual audio assets, offline cache and credits, not only descriptions.

## 12. Inotia 4-inspired mobile controls (mandatory)

Read docs/MOBILE_CONTROLS.md. Inspect the initial implementation in src/app/GameScreen.tsx, src/ui/classic-touch.css, src/main.tsx and tests/browser.spec.ts. Refine it; do not replace it with the old desktop bar. Use original antique-metal frames and pixel icons, not copied interface textures.

- Bottom-left: fixed circular directional pad with eight-direction movement, smooth input, consistent deadzone, pointer capture and visible thumb feedback.
- Bottom-right: large circular contextual action button. While a valid target/auto combat exists, attack; otherwise interact with a nearby NPC, chest, loot, shrine or exit; otherwise basic attack selects an available enemy. Match actual action labels and engine behavior; avoid accidental interaction during combat.
- Surround action button with six small circular quickslots. Initial page 1: skills 1–4, MP, HP; page 2: skills 5–6, 1–2, MP, HP. Add configurable per-character shortcut assignment and page persistence with validated preferences or safe save migration. Always allow access to all learned skills and emergency potions.
- Separate small target-cycle, dodge and quickslot-page buttons. Cooldowns, ranks, locked/disabled states and potion counts must reflect real state.
- Upper-right: compact vertical party portrait stack with HP, MP and level indicators, controlled-member highlight and direct tap-to-switch. Keep companion tactics available.
- Upper-left: minimap, menu and compact quest tracking. Keep inventory, character, skillbook, quest journal and party menus accessible without covering the central battlefield.
- Landscape priority; portrait functional. Use at least 44 CSS-pixel touch targets where feasible, safe areas, adaptive spacing and no overlapping controls or browser scrolling.
- Support simultaneous movement plus a skill/attack with independent pointers. Reset input on release, cancel, lost capture, blur, visibility change, modal, death and party switch. Avoid duplicate events or holding a skill to spam activation. Test that moving does not permanently suppress attack order; preserve authoritative simulation.
- Auto uses coarse pointer, Always forces touch HUD, Never preserves desktop layout. Keep mouse, keyboard and desktop shortcuts unchanged. Respect reduced-motion and accessible labels. Do not force landscape or fullscreen in a way that blocks the player.

Verify actual browser screenshots and touch input at 844×390, 667×375, 390×844, 320×568 and wider devices. Check all circular buttons are reachable, shortcut pages work, party switching clears stale input, and no quest/menu/portrait overlaps obscure combat. Test simultaneous touch with real pointer events or CDP multi-touch. Do not claim physical Android testing unless performed.

## 13. End-to-end execution and release gates

1. Audit branch and run baseline build/tests; identify pre-existing failures. Verify both asset manifests and static expansion data.
2. Integrate and artistically refine baseline sprites/animations, terrain, effects, UI and mobile controls. Rewrite Chapters I–II and pass baseline regression gates.
3. Integrate Chapter III fully: actual quests, dialogue, maps, enemies, items, boss, decisions and assets. Test from q16 and an old save.
4. Repeat for Chapters IV, V and VI, with working transitions and unique visual identity.
5. Implement Chapter VII, final boss, all three endings, credits and free roam.
6. Balance progression and economy; polish equipment appearance, art, music, controls and offline cache.
7. Run complete regression suite and capture real gameplay evidence; commit in reviewable increments. Never force-push main.

Commands:
```sh
python -m pip install -r requirements-redesign.txt
python validate_assets.py
python validate_expansion_content.py
# If expansion assets are absent: python generate_expansion_sprites.py
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Check expansion manifest entries and dimensions without overwriting refined artwork. Add deterministic runtime and browser tests covering q1–q46, all six classes, all 23 regions, 16 side quests, all bosses and phases, three endings, choice persistence, existing saves and new saves, gates/backtracking, full inventory, offline reload, missing assets, mobile multipointer controls, desktop keyboard/mouse, and every menu. Use actual test outputs. Document measured performance and limitations; do not promise 60 FPS without measurement.

Final deliverables: working source, integrated original assets and attribution, completed quests and scenes, playable seven-chapter campaign, polished UI and mobile layout, manifest validation, updated README, real screenshots of every region and boss plus menus and both touch orientations, tests, commits and explicit remaining limitations. If a phase cannot be completed, leave the project buildable and report exactly what is missing. Never substitute a concept image for real gameplay evidence.

**Begin implementation now. Do not stop after the title screen, the first two chapters, a visual mockup, or a plan.**

## 14. Production asset release gate
Read `docs/PRODUCTION_ART.md` and `docs/production-assets.json`. This additional gate enumerates missing and existing visual requirements by ID. The two new static south idle frames in `public/art/production/legacy/` are reference frames only, not complete animations. All catalog entries are unapproved until actual art, integration, and human visual/runtime checks are completed. Do not count placeholders or raw file totals as finished production assets. Implement distinct motion, equipment layers, 36 skill effects, status icons, boss phase sheets, transition tiles, portraits, cinematic plates and original audio as specified. Preserve main and original assets. Report actual completed/remaining requirements.
