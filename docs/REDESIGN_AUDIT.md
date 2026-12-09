# Redesign audit & implementation gates

Date: 2026-12-09. Baseline: `c2f7a7f`. Working branch: `arena/c515d3e1-inotia5`.

## Original audit and reference provenance

The inventory and baseline sections below describe the repository **before** runtime changes; they are retained as audit history, not current completion claims.

The five required references and candidate pack were absent from the working branch and remote `main`. They were found on the user's `redesign/premium-rpg` branch at **017026cfb4ab7fe3a4618c3e13515777cce31e53**. Only `ARENA_START_HERE.md`, `ARENA_AI_PROMPT.md`, `docs/STORY_BIBLE.md`, `docs/REDESIGN_ASSETS.md`, and `public/art/redesign/` were imported. No branch switch, workflow import, merge, or push was performed. The generator workflow was not imported, so it cannot overwrite refinements on this branch.

All five references were read before runtime implementation. The story bible explicitly supersedes the visual prompt's instruction to retain the old dialogue. Its instruction to validate Chapters I–II before expanding is the release gate.

## Baseline inventory

| Area | Working implementation | Redesign seam / constraint |
| --- | --- | --- |
| Rendering | Phaser 3.90, 16 px tiles, cached 16×16 chunks, Y sorting | `WorldScene.ts`; keep foot pad 3, directions, native enemy sizes, collision unchanged |
| Simulation | Fixed-step TypeScript model, shared telegraph geometry, A* | Do not change attack timing, balance, hitboxes, pathing, or AI to accommodate art |
| Campaign | 16 main + 6 side quests, eight maps, two chapter choices | Retain every objective, quest/map/item ID, reward, route and gate |
| Classes | Six classes, 36 skills, three ranks | ID-based icons; avoid changing mechanics |
| Party/economy | Three recruitable companions, two active; inventory, crafting, shops | Preserve equipment identifiers, tactics, switching, capacity and transactions |
| Saves | `version: 1`; v0 import; three slots | Keep `veilbound-save-*`, IndexedDB `veilbound-chronicles`, export names and q10→q11 restoration |
| Interface | React 19; desktop, landscape/portrait touch; accessible modal shells | Improve typography/44 px touch areas, keep accessible names and keyboard controls |
| Offline/deployment | Fingerprinted precache; Vite static output; Vercel SPA config | All shipping art local and precached; no backend or CDN added |
| Narrative | Standalone lost-names story, unmotivated customizable hero | Establish adult courier/sibling stakes, faction politics, companion accountability; no confirmed Kiyan/Eara fate in I–II |

### Asset review

539 candidate PNGs + manifest: 288 customizable human atlases, 14 named atlases, 16 enemies, eight terrain atlases, 66 props, 60 features, 36 item icons, 36 skill icons, 14 effects, one UI atlas. Approximately 7.1 MB on disk including filesystem allocation.

The pack is **original programmatic candidate artwork**, not hand-painted final production art. Native-size inspection found:

- Human proportions are less chibi than the old renderer; useful base, but idle/walk repetition, face/hair identity, cloak movement and attack poses need refinement.
- Warden/Hollow/Husk candidates reduce distinctive monsters to repetitive geometric humanoids. **Reject those replacements**; retain/refine the richer original monster renderer.
- Candidate terrain is flat/repetitive compared with the existing licensed CC0 ground and hand-authored transitions. Keep the stronger ground as the default; integration must support region sheets without forcing a regression.
- Existing portraits, cover, cottage, wardhall and foliage remain stronger than candidate replacements.
- Feature candidates repeat generic emblems. Keep physical shrines, wheels, books and existing stateful interactions unless a replacement is demonstrably better.
- Item/skill atlases provide a route away from shared generic glyphs. Some duplicates require bespoke refinement.

## Baseline verification (before runtime changes)

- `npm ci --no-audit --no-fund`: passed.
- `npm test`: **35 passed**, including full deterministic I/II campaigns across all six classes, branches, quick start, economy, combat and save regressions.
- `npm run build`: passed, strict TypeScript + Vite + service worker.
- `npx playwright install chromium`: **blocked** by the network policy (`cdn.playwright.dev` TLS connection failure).
- First alternate-browser launch: missing NSS/NSPR system libraries; no app assertion ran.
- Resolved using npm-distributed `@sparticuz/chromium` 158 and its bundled runtime libraries (local tooling only, not a game dependency).
- `LD_LIBRARY_PATH="$PWD/.cache/chromium-runtime/lib" PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/tmp/chromium VEILBOUND_SOFTWARE_CANVAS=1 npm run test:e2e`: **10 passed** in 1.6 minutes.
- Browser checks use software Canvas Chromium, not a physical-device performance benchmark.

## Initial implementation phases (historical)

1. **Audit and safety contracts.** Pinned references, baseline captures, objective/reward contract, asset validation and chapter availability tests.
2. **Chapters I–II narrative.** Rewrite all 22 quests, openings, field records and embedded dialogue. Add a clearly labelled unofficial continuity with an original-only build alternative. Add spoiler-aware records and test all existing decisions; do not invent decisions in legacy saves.
3. **Art integration and review.** Typed local registry, on-demand loading, failed-asset fallback, active-appearance changes, ID-based icons, stronger human poses, scenery occlusion, bounded cosmetic effects. Retain superior legacy art. No all-combination GPU preload.
4. **Interface/readability.** Obsidian, parchment, antique gold; practical journal, paper doll, skillbook, HUD and cinematic dialogue; safe touch targets and reduced motion.
5. **Release verification.** Re-run full baseline and added tests, offline checks, capture each region/boss, four target viewports, update evidence and known limitations.
6. **Chapter III, then IV–VII.** Separate increments after the first two chapters pass. Each requires real maps, encounters, quests, sprites, progression, save restoration, browser screenshots and branch tests. The three full-campaign endings remain planned until Chapter VII exists.

## Verified checkpoint — 1.4.0 (historical)

The full historical results remain in [REDESIGN_REVIEW_1.4.0.md](REDESIGN_REVIEW_1.4.0.md). The current 1.5.1 status is recorded in [REDESIGN_REVIEW.md](REDESIGN_REVIEW.md).

- **Existing content gate passed before expansion:** rewritten I–II, asset registry/fallbacks and interface pass reached 56 unit/contract tests and 27 production browser scenarios, all passing.
- **Chapter III implemented:** five main quests, one optional refuge quest, three maps, three enemies including a three-phase Executioner, Oren, new choices/rewards, illustration and synthesized regional music. The northern road is gated by q16; old completed-II saves restore q17 once.
- **Scope at 1.4.0:** three playable chapters, 21 main quests, 7 side quests, 11 maps, 19 enemy types. **IV–VII and the full-campaign endings remain planned.**
- **Final unit/contract suite:** 68/68 passed. Four original mechanical snapshots remain unchanged; the old-map projection explicitly excludes only the new `to-covenant` exit.
- **Final browser suites:** 37/37 passed in the default unofficial edition **and** 37/37 in the original-world build. Includes all original scenarios, northern touch/choice/offline/boss checks, appearance/fallback checks and four viewport sizes.
- **Final production builds:** strict TypeScript/Vite and 632 local precache entries passed. Default fingerprint `veilbound-22151a88e058df`; original-world fingerprint `veilbound-677118f7f7e677`. Default `dist/` was restored after validation.
- **Evidence:** 34 baseline + 55 revised + 3 original-edition WebPs in `docs/review/`; capture provenance, dimensions and hashes in `docs/review/evidence.json`. All are actual application captures, not image-generated mockups.
- **Asset inventory:** 563 manifest PNGs (538 original refinements, one retained UI atlas, 24 northern additions), plus the installed Oren/chapter illustrations. Full [art/story provenance](../public/licenses/art-provenance.md) preserves CC0 source attributions.
- **Late visual fixes:** compact speaker portraits, correct Chapter III completion tracker, spaced northern NPC labels, snowy refuge foliage, separated witness gate display and Hadrik-specific warnings. Added assertions and re-ran both complete browser suites after these changes.

### Gates not satisfied at 1.4.0

A partial phase is not a completed seven-chapter game. Phase E remains partial: full equipment-dependent world overlays, wholly bespoke animations for every ability, stronger phase-specific silhouettes and commercial art approval are outstanding. Phase F's automated, offline and documented checks pass, but physical-device/WebGL performance, full human audio/continuous-play review and remote deployment validation are unverified. No commit, push, PR, branch switch or deployment was made.

At that checkpoint the next narrative increment was Chapter IV. It was subsequently implemented and verified as described below.


## Governing reference update and current order

The unchanged expanded resources were read in full at **183792c5c260f206ac60a91481da54e8d0c2220e**. The superseding production-art gate and its five changed files were then read at **cebb58ac5231921af2e7979a5a00602106045480**. These include the master/start instructions, production/mobile/art/story documents, 1,262-entry inventory, complete III–VII proposed campaign datasets, both candidate manifests, two static legacy references, generators/validators and upstream UI/tests. The supplied candidate assets/data were selectively installed; upstream runtime files, generator workflows and git history were not substituted for the existing game.

The current order is **audit → production pipeline → core visual redesign → mobile controls → I–II → III–VII sequentially → progression/endings → polish → QA → release preparation**. Earlier I–IV work is preserved, not deleted to pretend this sequence occurred retroactively. Its final production-art acceptance is still outstanding. Reviewable local checkpoints distinguish implementation, inventory and verification from a finished production phase.

## Verified checkpoint — 1.5.0 (historical)

- **Playable:** Chapters I–IV, 26 main + 8 side quests, 14 maps, 22 enemy types, 46 items, six classes/36 skills and three recruitable companions. V–VII and the three campaign endings remain unfinished.
- **Chapter IV:** five main quests and patient rounds, three maps, Naima, corrected research, Lyra's refusal, deliberate relay/sever circuit, Serev's three phases, patient-controlled release, independent care/accountability and protocol-custody consequences. Mandatory relics and incomplete circuit restoration are explicitly tested.
- **Classic mobile:** circular eight-direction stick; contextual action; six circular slots across two persistent configurable pages; independent target/dodge/page controls; party stack and menus; Auto/Always/Never. Independent captured pointers, one-shot skills, keyboard activation, stale-repeat and modal click-through guards preserve underlying combat rules.
- **Verification:** clean install, **92/92 unit tests**, **15/15 Python production-gate tests**, **62/62 production browser cases in each story edition**, including thirteen mobile cases. No failures/skips/flaky retries. Four baseline mechanical snapshots remain unchanged.
- **Builds:** 1,019 local precache entries; default `veilbound-5dd3d37249e98c`, original-world `veilbound-7679f8f87e63ce`. Default build restored last.
- **Library:** 601 refined PNGs + 325 candidate PNGs passed structural validation. The supplied 15 maps/40 quests/25 enemies/50 items passed proposed-data validation; those counts are not shipped runtime totals.
- **Production audit:** 1,262 requirements, 827 target/mapped paths present, 18 runtime-verified, **0 human-approved and 0 complete**; 56 motion-blocked candidates. The ordinary audit passes; `--release` deliberately exits 1.
- **Evidence:** 200 actual gameplay WebPs (92 historical, 104 current default, four current original) plus two separate native/2× art inspection sheets. Exact build/hash/dimension/source records in `docs/review/evidence.json`; machine-readable QA in `docs/review/verification-1.5.0.json`.
- **Remaining integration conflict:** existing III `q17`–`q21` and IV `q22`–`q26` do not match the later kit's six-quest chapter ranges. Proposed content must be reconciled additively without renumbering saves, inventing decisions, counting aliases as playable quests or using repeated grayboxes as finished regions.

Full screenshots, contracts, exact remaining work and limitations are in [the current review](REDESIGN_REVIEW.md); the production acceptance schema is in [PRODUCTION_PIPELINE.md](PRODUCTION_PIPELINE.md). No physical Android/iOS, measured FPS, long-session WebGL/thermal/battery, complete human playthrough, human art/audio approval or remote deployment was performed. The active branch remains fixed; no main overwrite, branch switch, push or PR was made.


## Verified current checkpoint — 1.5.1

- **Additive main-quest reconciliation:** existing `q17`–`q26` meanings are unchanged. New `q27` belongs to III and new `q28` to IV, giving each six genuine main missions. Explicit chapter membership replaces numeric-range completion. Old IV access/tracking is preserved, new choices are never fabricated, and no `q29` is started. Full [compatibility policy](CAMPAIGN_COMPATIBILITY.md).
- **Playable:** 28 main + 10 side quests, 14 maps, 26 enemy types, 58 items and four regional recipes. The recall/wardkeeper episodes add physical inspection points, deliberate decisions, protected rewards, Echoes and persistent consequence records. Two optional III–IV testimony chains add ordered corrections, regional caches and workshops; six further recipes and V–VII remain outstanding.
- **Compatibility:** three frozen tests from `532eb08dae8005d973c7a584e848ca46ca09edb9` protect all 34 old quests, 14 maps and 46 items; four earlier snapshots are unchanged. Only four explicitly documented inspect points are added to the old maps.
- **Verification:** clean install; **108/108 TypeScript tests**, **15/15 Python audit tests**, **66/66 browser scenarios in each edition**. A first original-edition run had one travel-approach failure; the trace located the actor outside the 30px prompt radius. Correcting the test approach, without altering game geometry/range, passed three focused repeats and both full suites.
- **Builds:** 1,021 precache entries; default `veilbound-f7f0fe744812fa`, original `veilbound-d53791acfd1c8c`. Default restored last.
- **Assets:** 619 runtime-library + 325 candidate PNGs structurally valid. Twelve new images plus ten icons and two workstation features were authored and exported explicitly; old files were not regenerated. Agent inspection is not human acceptance.
- **Fresh production gate:** ordinary audit passes; release command exits 1/BLOCKED. Counts remain 1,262 requirements / 827 present / 18 runtime-verified / 0 human-approved / 56 motion-blocked / 0 complete.
- **Evidence:** 28 new actual gameplay captures (26 default, two original); cumulative 234 gameplay + two inspection sheets. All 236 hashes validated. Current [machine-readable verification](review/verification-1.5.1.json), [review](REDESIGN_REVIEW.md) and [historical 1.5.0 review](REDESIGN_REVIEW_1.5.0.md) keep the increments distinct.

The known production, physical-device, measured-performance, continuous-human-play and release limitations remain. The fixed Arena branch is retained; no push, PR or remote deployment was made.
