> **Historical checkpoint.** This is the preserved 1.4.0 review, not the current implementation status. See [the current review](REDESIGN_REVIEW.md).

# Eclipse of the Veil — redesign review

**Playable checkpoint 1.4.0 · 2026-12-09**
Branch: `arena/c515d3e1-inotia5` · baseline: `c2f7a7f3eb2af8726b7f417ed1be7f3d92aa2a77`

## Delivery boundary

**Chapters I–II have been rewritten and visually revised; Chapter III is implemented and tested. This is not the completed seven-chapter game.** Chapters IV–VII, the three full-campaign endings, and some of the requested high-end animation/art work remain outstanding. The title, Chronicle, Journal, chapter conclusion and README state that boundary.

The current campaign contains **21 main quests, 7 side quests, 11 maps, six classes, 36 skills and 19 enemy types**. It includes three three-phase bosses plus the Archive Husk. The customized courier remains the protagonist; their sibling, past commissions and growing willingness to question orders drive the story. Kiyan/Eara references remain explicitly hypothetical leads, not confirmed franchise history or playable replacements for the hero.

The default story is an **unofficial imagined continuation**. `VITE_STORY_EDITION=original` builds the original-world alternative. Neither mode uses extracted franchise assets or copied dialogue. See [provenance](../public/licenses/art-provenance.md), [CC0 credits](../public/licenses/open-pixel-art.md), and the pinned-reference record in [the audit](REDESIGN_AUDIT.md).

![Actual title screen, default unofficial edition](review/after/title-1280.webp)

## Phase status

| Increment | Delivered / evidence | Remaining boundary |
| --- | --- | --- |
| Audit and baseline | Required references read; pinned candidate import; 35 baseline unit tests and ten original browser scenarios passed; 34 before captures | Standard Chromium download was blocked; alternate runtime documented below |
| Chapters I–II narrative | All 22 original main/side quest texts, prologue/recap, records and embedded conversations revised; IDs, objectives, rewards, routes and recruitment retained | Future legacy-character resolutions are still only plans |
| Asset integration | Typed manifest, lazy appearances, canonical NPC aliases, ID-based icons, local effect strips, bounded UI cache, procedural fallbacks and regional texture cleanup | Structural coverage is not professional art approval |
| World/UI pass | All original regions use the integrated art path; practical metal/cloth panels, paper-doll inventory, rank markers, spoiler-gated Threads, keyboard focus and touch layouts | Rig variety, bespoke animation and some environmental detail still need an art pass |
| Regression gate before expansion | 56 unit tests and 27 browser scenarios passed before Chapter III was added | No claim of physical-device performance certification |
| Chapter III | Three new maps, five main quests, one side quest, witness investigation, explicit choices, Hadrik fight, gear, illustration, music and save restoration | No Chapter III quick start; enter after the Chapter II decision |
| Final checkpoint validation | **68 unit/contract tests; 37 production browser scenarios in each story edition; both production builds passed** | No Vercel deployment, complete human playthrough or physical-phone test |
| Chapters IV–VII / campaign endings | Roadmap and honest availability labels only | **Not implemented or playable** |

## Narrative and consequential choices

### Existing chapters

- The hero is an adult former courier/apprentice with a missing sibling, not an interchangeable chosen one. The commission, second cup and childhood nickname connect the tutorial to their investigation.
- Tarek admits his role in the erasures; accountability is not replaced by a sacrificial death. Lyra investigates independently. Veyra's guarded assistance and Seris's withheld risks are reflected in conversation.
- The Chapter I shard decision and both Archive approaches remain intact. Chapter II's public-evidence/protected-witness decision still grants the original alternative rewards. Malrec's grief explains his motive without excusing the harm.
- Chronicle records and Threads unlock from actual quest/discovery flags rather than announcing unreached revelations. The new player's chosen name is used when they speak.

### Chapter III — The Ashen Covenant

![The northern refuge, running in Phaser](review/after/covenant.webp)

| Quest | Playable action and narrative purpose |
| --- | --- |
| `q17` — The Letter That Wasn't Sent | Follow the northern road from Vesperhold; speak to retired courier Oren about the obsolete cipher and the sibling's route |
| `q18` — The Hand Beneath the Seal | Compare the training register with Veyra's uncompleted termination order; explicitly retain trust or set a boundary |
| `q19` — What Snow Remembers | Examine the calendar and silt; decide whether to correct the witness account or use the shrine's more convenient memory |
| `q20` — A Commission in Ash | Open the physical oath gate, defeat Hadrik, unseal the sibling's independent request at the brazier |
| `q21` — The Witness, Not the Memory | Carry voluntary, correctable testimony or impose a binding writ; receive a local outcome and a clearly labelled future lead |
| `side-hearth` — A Door with Two Hinges | Reopen a two-sided latch; give the refuge's residents a practical freedom, not another historical lecture |

Consequences are not merely different button text:

- `covenant-trust=trust` opens Veyra's private stair. `distance` retains the public route and does not force forgiveness. The scene also accounts for an unrecruited Veyra.
- `covenant-proof=borrowed` awakens an extra ashbound sentry. `verified` records the physical contradiction without pretending it establishes the visitor's identity.
- A voluntary witness actually signs only when the evidence is verified **and** either trust was retained or the refuge side quest was completed. Freedom alone is not treated as proof or automatic consent.
- A sealed writ can compel a hearing but cannot guarantee truth. It grants `sealed-writ`; a voluntary account grants `free-witness`. The unsigned voluntary outcome remains distinct in Threads.
- Dismissing a choice does not select a default. Reload does not fabricate trust, proof or testimony. Rewards cannot be claimed again by reopening the conversation.
- The sibling's letter says they agreed to help, not to be kept. Their later fate remains open; the hero does not resolve the family arc by acquiring an object.

[Portrait choice](review/after/north-order-390.webp) · [Landscape choice](review/after/north-order-844.webp) · [Sibling's letter](review/after/north-sibling-letter.webp) · [Voluntary conclusion](review/after/north-ending-free.webp) · [Binding conclusion](review/after/north-ending-sealed.webp)

These are **Chapter III outcomes**, not the proposed Dawn of Names, Last Watch or Silent Crown campaign endings.

## Art inventory and decisions

The supplied inventory was 539 candidate PNGs. **538 non-UI assets were explicitly refined/exported**, while the optional UI atlas was retained rather than forced into the interface. Chapter III adds 24 native assets. The current manifest describes **563 PNGs**:

| Group | Count | Integration notes |
| --- | ---: | --- |
| Human appearances | 303 | 288 custom appearances + 15 named NPCs; 60×54 cells, nine poses, four directions, foot pad 3 |
| Enemies | 19 | Native per-creature dimensions; nine poses and two facing rows; stronger original monster bases retained |
| Terrain | 11 | 16×16 tiles, 13 ground rows, five variants; authored transitions and licensed ground retained |
| Props | 78 | 26 kinds × three variants; regional fallbacks where necessary, not a single world illustration |
| Features | 60 | Twenty kinds × three states/variants; physical books, wheels, shrines and gates |
| Items / skills | 41 / 36 | Exact-ID 24px art, separate rarity treatment |
| Effects | 14 | Eight 64px cosmetic frames per strip, 36 ability mappings; no changed hit geometry |
| UI atlas | 1 | Available but not used to override clearer controls |

Additional procedural assets include twelve status badges. New illustrations are Oren's portrait and the northern chapter plate; both are **AI-generated project illustrations**, not hand-painted work. The native sprites are **programmatically drawn pixel art**.

The candidate Warden/Hollow/Husk replacements were rejected because they flattened the stronger existing silhouettes. Existing cover, portraits, foliage, cottages, wardhall and CC0 terrain were retained where stronger. This is a selective refinement, not a claim that every illustration has been redrawn.

Northern assets include Oren, Covenant Scout, Ashbound Frame, Hadrik, oath halls, wrapped bells, practice racks, braziers, three terrain sheets and five items. Final new enemy cells are **72×58**, **64×66** and **92×88** respectively. Tests examine all four transparent margins of every new actor cell, not just atlas dimensions.

`public/art/redesign/manifest.json` is the exact shipping inventory. Raw illustration drafts and authoring PNG captures remain ignored; only the installed assets and compressed review evidence are included in the change set. **Do not blanket-regenerate the library:** the authoring script supports `--only` / `--group` and requires explicit `--apply`.

## Actual before/after evidence

**92 preserved WebP screenshots:** 34 baseline, 55 current default-edition, three selected original-edition captures. [Evidence metadata and hashes](review/evidence.json) records viewport, edition, build fingerprint and file hash. These are production screenshots with WebP conversion only—no generated mockups or composited gameplay.

Region/layout fixtures prepare valid saves and enter via production Continue or Import/Load. Gameplay tests then use real controls, dialogue, combat and storage. Screenshots are sampled states, not proof of a continuous human playthrough or pixel-perfect aesthetic approval. Live movement can change the exact pose/position between comparable captures.

### All regions

| Region | Before | Current |
| --- | --- | --- |
| Lumenford Village | [Baseline](review/before/village.webp) | [Revised](review/after/village.webp) |
| Whisperpine Road | [Baseline](review/before/road.webp) | [Revised](review/after/road.webp) |
| Hollowwood Forest | [Baseline](review/before/forest.webp) | [Revised](review/after/forest.webp) |
| Fallen Spire | [Baseline](review/before/spire.webp) | [Revised](review/after/spire.webp) |
| Ashen Pass | [Baseline](review/before/pass.webp) | [Revised](review/after/pass.webp) |
| Vesperhold | [Baseline](review/before/capital.webp) | [Revised](review/after/capital.webp) |
| Drowned Archive | [Baseline](review/before/archive.webp) | [Revised](review/after/archive.webp) / [opened puzzle gate](review/after/archive-open.webp) |
| Vault of the Last Bell | [Baseline](review/before/bellvault.webp) | [Revised](review/after/bellvault.webp) |
| Covenant Outpost | New | [Refuge](review/after/covenant.webp) |
| Quiet Curriculum | New | [Training chambers](review/after/training.webp) |
| Shrine of the Unwritten | New | [Shrine arena](review/after/witness.webp) |

### Screens and four target viewports

| View | Before | Current |
| --- | --- | --- |
| Title, 1280×720 | [Before](review/before/title-1280.webp) | [After](review/after/title-1280.webp) |
| Creation, 1920×1080 | [Before](review/before/creation-1920.webp) | [After](review/after/creation-1920.webp) |
| Inventory | [Before](review/before/inventory.webp) | [After](review/after/inventory.webp) |
| Character | [Before](review/before/character.webp) | [After](review/after/character.webp) |
| Skillbook | [Before](review/before/skillbook.webp) | [After](review/after/skillbook.webp) |
| Party | [Before](review/before/party.webp) | [After](review/after/party.webp) |
| Journal | [Before](review/before/journal.webp) | [After](review/after/journal.webp) |
| World map | [Before](review/before/map.webp) | [After](review/after/map.webp) |
| Landscape HUD, 844×390 | [Before](review/before/hud-844.webp) | [After](review/after/hud-844.webp) |
| Portrait HUD, 390×844 | [Before](review/before/hud-390.webp) | [After](review/after/hud-390.webp) |
| Landscape opening, 844×390 | [Before](review/before/prologue-844.webp) | [After](review/after/prologue-844.webp) |
| Portrait inventory, 390×844 | [Before](review/before/inventory-390.webp) | [After](review/after/inventory-390.webp) |

The folders also contain title, creation, prologue, HUD and inventory at **all four sizes**. Portrait creation/inventory scroll vertically; the short landscape opening has a focusable scrolling reading area while its navigation stays on screen. The screenshot is not meant to fit all scrollable content into a single viewport.

Additional current dialogue: [watchbook](review/after/watchbook.webp), [Veyra](review/after/veyra.webp), [Chapter II recap](review/after/ashen-recap.webp), [Oren](review/after/north-oren-dialogue.webp).

### Combat and edition evidence

![Hadrik's real cleave windup, not an illustration](review/after/north-executioner.webp)

- **Gloomroot:** [phase-II combat](review/after/gloomroot-combat.webp); [baseline arena](review/before/spire.webp).
- **Caldus:** [phase-II safe/unsafe ring](review/after/last-bell-combat.webp); [baseline arena](review/before/bellvault.webp).
- **Hadrik:** [phase I](review/after/north-executioner.webp), [phase II with reinforcement](review/after/north-executioner-phase-two.webp), [phase III](review/after/north-executioner-phase-three.webp). The fight is completed through production controls before the sibling's letter is opened.
- **Persistent completion:** [voluntary](review/after/north-complete-free.webp) / [binding](review/after/north-complete-sealed.webp) trackers after an offline reload.
- **Editions:** [unofficial witness account](review/after/north-edition-unofficial.webp) / [original-world account](review/original/north-edition-original.webp); [original-world title](review/original/title-1280.webp) and [prologue](review/original/prologue-1280.webp).

### Issues caught and corrected during review

- Landscape recap navigation extended below a 390px-tall screen: constrained the reader, not the text size or available buttons.
- New actor windups touched their cell borders: widened the northern canvases and added transparent-margin tests.
- The hero's pixel bust and painted portraits stretched through long dialogue choices: bounded them independently of panel height, including a touch aspect-ratio assertion.
- Oren and Veyra's nearby labels overlapped: spaced the new northern NPC placement without touching legacy maps.
- The shrine minimap used the wrong gate flag: separated witness/Archive/Spire gate display and corrected double-digit map indices.
- Chapter III completion showed the old Chapter II tracker: added the correct chapter and outcome summary, verified after both offline reloads.
- Hadrik reused bell/heart wording: added executioner-specific warning text and a readable “Guard open” state.
- A regression test still expected Chapter II completion *instead of* the new q17 objective: it now checks the completion notice, q17 tracker and both saved quest states.

## Compatibility and implementation review

- **No engine rewrite.** Fixed-step simulation, authoritative telegraphs, A* routing, six classes, 36 skill mechanics, companion AI, inventory/economy and original progression remain intact.
- The **four baseline mechanics snapshots were not regenerated**. Tests project the legacy quest/item/map subset explicitly. Original eight-map collision/prop/spawn data remain unchanged; the documented extension is the appended `to-covenant` exit. New-map layout is additive.
- Save schema remains **version 1**, with v0 import; database `veilbound-chronicles`, store `slots`, local keys `veilbound-save-*`, settings key and exported `veilbound-slot-${slot}.json` filenames remain unchanged.
- q10→q11 and q16→q17 restoration are idempotent. Completed quests derive necessary access flags, but missing optional moral decisions are not invented. Existing active side-quest tracking is not overwritten by the northern restoration.
- The original 36 item stats, class/skill rules and economy are unchanged; five northern items are additive. q21 grants its outcome-specific item once.
- Phaser loads current appearances and relevant regional assets with nearest-neighbor sampling; a 40-entry UI image cache avoids keeping every appearance alive. Failed optional images fall back once rather than retrying every frame. Scene textures are released at safe rebuild points.
- Decorative VFX, canopy fading, lights, weather and animation poses do not determine damage. Hit tests still use `patterns.ts`.
- Static Vite/Vercel output and offline service-worker generation remain; no backend or remote asset dependency was introduced. Development and preview servers accept the Arena proxy host and bind to `0.0.0.0`.

### Changed-file guide

The full path-level inventory is in [changed-files.txt](review/changed-files.txt). Review the functional groups separately:

| Area | Principal files |
| --- | --- |
| Narrative/continuity | `src/data/continuity.ts`, `opening.ts`, `quests.ts`, `chapterTwo.ts`, `chapterThree.ts`, `chronicle.ts` |
| Additive content | `src/data/maps.ts`, `npcs.ts`, `enemies.ts`, `items.ts`; `src/game/model.ts`, `save.ts`, `types.ts`, `patterns.ts` |
| Asset system | `src/game/assetRegistry.ts`, `assetImages.ts`, `SceneAssets.ts`; `public/art/redesign/manifest.json` and its local PNGs |
| Art/render/audio | `peopleArt.ts`, `pixels.ts`, `sceneryArt.ts`, `covenantArt.ts`, `creatureDetails.ts`, `itemArt.ts`, `effectArt.ts`, `statusArt.ts`, `WorldScene.ts`, `audio.ts` |
| UI | `src/app/{App,GameScreen}.tsx`, `src/ui/{Title,Creation,Opening,Chronicle,Panels,Map,ui}.tsx`, `refinement.css`, `public/art/ui/cloth.svg` |
| Verification | `tests/{contracts,assets,narrative,chapter-three}.test.ts`, `tests/{browser,redesign,chapter-three,visual-review}.spec.ts`, fixtures and original snapshots |
| Authoring/docs | `scripts/refine-atlases.mjs`, README, audit/review, pinned input references, provenance, compressed screenshot evidence |
| Configuration | Version bump to 1.4.0, JSON module support, ignored authoring output; dependency ranges unchanged |

No commit, push, PR or deployment was performed for this checkpoint.

## Verification record

All results below were actually run. The default build was restored after the original-edition check.

| Check | Result |
| --- | --- |
| Baseline clean install | `npm ci --no-audit --no-fund` passed before implementation |
| Final unit/contract suite | **68/68 passed**: campaign 29, systems 6, assets 9, narrative 9, northern 11, contracts 4 |
| Default production build | Passed strict TypeScript, Vite and **632** local precache entries; `veilbound-22151a88e058df` |
| Default production browser suite | **37/37 passed**, approximately 3.8 minutes |
| Original-world production build | Passed, **632** precache entries; `veilbound-677118f7f7e677` |
| Original-world browser suite | **37/37 passed**, approximately 3.8 minutes |
| Browser/runtime | Chromium **158.0.8127.0**, Playwright, software Canvas; one worker; emulated touch |
| Development smoke check | New Game → prologue → world passed in a fresh browser, with no browser console/page errors |
| Final live preview | Production port 5173 reached Offline ready; disconnected title reload passed with no page errors |
| Whitespace validation | `git diff --check` passed |

Vite's **development server log** still warns about importing the authoritative JSON metadata from `public/`. The smoke check confirms that the current Vite version serves it and reaches gameplay, but this advisory should be removed in a later authoring-tool pass (for example, a generated/virtual manifest module). Production builds and the final live preview do not emit this warning. The final Arena preview serves the tested **production** build on port 5173, not the authoring server.

Coverage includes all six classes through I–II, six complete class/decision routes through III, real physical gates, committed cleave hit/sidestep behavior, all three Hadrik phases, optional witness support, deliberate/reopened choices, reloads and nonduplicated rewards. The browser suite covers the real renderer and UI, old save import, export, chapter restoration, Archive wheels, boss completion, two northern outcomes offline, appearance/dye updates, missing-art fallback, spoiler gating, four viewports and ≥44px touch targets for the audited controls.

The standard `npx playwright install chromium` was attempted and failed on repeated TLS connections to the download CDN. The working alternative was npm-distributed Chromium plus its local NSS/NSPR runtime libraries; it is **not** a committed game dependency. Workspace command:

```sh
npm test
npm run build
LD_LIBRARY_PATH="$PWD/.cache/chromium-runtime/lib" \
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/tmp/chromium \
VEILBOUND_SOFTWARE_CANVAS=1 \
ECLIPSE_CAPTURE_DIR=art-drafts/review/after npm run test:e2e
```

For the alternate story, prefix both build and browser run with `VITE_STORY_EDITION=original`. On an unrestricted machine, the normal Playwright Chromium installation can be used instead of these workspace-specific paths.

### Performance/offline observations, not certification

- Current `dist/` is approximately **13.7 MB uncompressed** including local assets. The main JS chunk is about 624 KB raw / 199 KB gzip; the deferred Phaser chunk is about 1.19 MB raw / 318 KB gzip.
- The creation/browser test observes fewer than 30 custom-human requests during its appearance changes, rather than preloading all 288 combinations. Missing-image tests permit at most two requests per tested URL and verify continued navigation.
- Offline checks wait for a service-worker controller, disconnect and reload into Continue, then verify saved outcomes and unique rewards.
- No FPS, thermal, battery, long-session memory or real-device WebGL measurement was made. A passing software-Canvas run is not a low-end-phone performance guarantee. Music composition is implemented, but a full human audio-listening pass has not been established.

## Remaining work / next increment

1. **Chapter IV — The Channel's Testament:** the pilgrim city, crystal sanctuary, abandoned laboratory, Eara's independent messages, Lyra's refusal and Radiant Inquisitor are still plans. Build them as a new tested increment, consuming the northern witness/evidence state without retroactively fabricating it.
2. **Chapters V–VII and full endings:** war/testimony, memory-world investigation, the autonomous sibling encounter, meaningful later legacy-character roles and the Sovereign confrontation remain unimplemented. Earlier flags must materially affect later options rather than be replaced by one opaque final choice.
3. **Art/animation polish:** human rigs still share construction; some attack/cast recoveries and boss phase silhouettes are modest. Equipment is represented in the functional paper doll, not by complete equipment-dependent world overlays. Fourteen effect families map all skills, but are not 36 wholly bespoke animations.
4. **Environment finish:** repeated dungeon masonry, angular void boundaries, snow/tree variety, cramped actor groups and some occlusion/camera composition need further art direction. The preserved stronger scenes do not make every tile or prop commercially approved.
5. **Human acceptance:** complete continuous playthroughs, keyboard/accessibility review, audio listening, real iOS/Android/WebGL performance and long-session memory testing remain necessary.
6. **Release:** no remote deployment/promotion or rights clearance was performed. Validate the selected edition and offline lifecycle on the intended HTTPS preview before any intentional production release.

The next phase must retain this passing three-chapter checkpoint. Do not rename unfinished content “playable,” regenerate the original mechanics snapshots to hide a regression, or replace the refined library with the initial candidates.
