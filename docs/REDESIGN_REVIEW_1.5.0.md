> **Historical 1.5.0 checkpoint.** The saved-ID reconciliation and current results are in [the current review](REDESIGN_REVIEW.md). Counts and capture fingerprints below deliberately describe the earlier verified build.

# Eclipse of the Veil — implementation review

**Development checkpoint 1.5.0 · 2026-12-09**
Branch: `arena/c515d3e1-inotia5` · base: `c2f7a7f3eb2af8726b7f417ed1be7f3d92aa2a77`

## Delivery boundary

**Chapters I–IV are playable; the seven-chapter request is not complete.** Current content is **26 main quests, 8 side quests, 14 maps, 22 enemy types, 46 items, six classes and 36 skills**. Four chapter bosses have three phases. Tarek, Lyra and Veyra remain recruitable; two companions may be active.

V–VII, the three final campaign endings, final credits/completed-save free roam, the missing III–IV quest reconciliation, remaining production artwork/equipment/VFX and the full recorded-audio library are unfinished. Neither a passing test suite nor a catalog count is being used to claim otherwise.

The default story is explicitly **unofficial fan continuity**, not canon or endorsement. The independent-world edition uses original names and shares mechanics/save IDs. No extracted franchise graphics, interface textures, dialogue or audio were added. See [provenance](../public/licenses/art-provenance.md) and [CC0 source credits](../public/licenses/open-pixel-art.md).

![Actual classic touch gameplay](review/mobile/classic-844x390.webp)

## Executed verification

Both complete browser suites below ran after the touch fixes and final production metadata/provenance changes. The default build was restored last.

| Check | Actual result |
| --- | --- |
| Clean install | `npm ci --no-audit --no-fund`: passed, 58 packages |
| Unit/contract suite | **92/92 passed**, eight files; four baseline mechanical snapshots retained unchanged |
| Production-gate unit tests | **15/15 passed** using isolated synthetic fixtures, not genuine approval records |
| Refined/candidate image validation | **926 PNGs** structurally valid: 601 refined-library + 325 candidate-expansion |
| Proposed content validation | 15 graybox maps, 40 quest records, 25 enemies, 50 items passed static validation; **not runtime integration** |
| Default production build | Strict TypeScript + Vite passed; **1,019 precache entries**, `veilbound-5dd3d37249e98c` |
| Default browser suite | **62/62 passed**, zero failures, skips or flaky retries; about 7.1 minutes |
| Original-world production build | Passed; **1,019 precache entries**, `veilbound-7679f8f87e63ce` |
| Original-world browser suite | **62/62 passed**, zero failures, skips or flaky retries; about 7.1 minutes |
| Ordinary production inventory audit | Passed; mapped assets/evidence structurally consistent |
| Production release gate | **Blocked, exit 1 as expected**: zero human-approved requirements |
| Whitespace check | `git diff --check` passed |

The browser suites consist of 10 original gameplay/regression cases, 9 Chapter IV cases, 7 Chapter III cases, **13 dedicated mobile cases**, 5 redesign cases and 18 world/layout cases. [Machine-readable verification summary](review/verification-1.5.0.json) records the actual Playwright stats per edition.

**Environment:** Chromium 158.0.8127.0, software Canvas, one Playwright worker; touch pointers and nonzero CSS safe-area insets are emulated. Standard Playwright Chromium installation previously failed repeatedly on the restricted download path, so an npm-distributed alternate Chromium with local NSS/NSPR libraries was used. It was not added as a game dependency.

These checks do not constitute physical Android/iOS testing, WebGL/FPS/thermal/battery certification, a full human audio-listening pass, a continuous human campaign playthrough, accessibility certification or production art acceptance.

## Classic mobile controls

### Implemented

- Fixed circular eight-direction pad, consistent deadzone, clamped thumb feedback and explicit pointer ownership.
- Large contextual action plus six circular quickslots; valid selected combat takes priority over a nearby interaction. Target cycle, dodge and page switch are separate.
- Initial pages `[0,1,2,3]` and `[4,5,0,1]`, with permanent MP/HP slots. Assignments maintain access to every skill and persist per save-slot/hero-class/member in `veilbound-shortcuts-v1` without changing journey exports.
- Upper-right party stack with portraits, each member's level/HP/MP and selected state; upper-left minimap/menu/quest and accessible journey buttons.
- Auto/Always/Never, desktop bar/shortcuts retained, keyboard button activation, reduced-motion rules and a usable portrait layout.
- Independent movement/action pointers, one skill activation per contact, no recast when holding past cooldown, cancellation/lost capture/blur/modal/party-switch resets. Model tests cover visibility changes, death, party wipe and shrine return.
- Deliberate touch auto-attack can coexist with held movement. Range, cooldown, projectile/hit scheduling and damage remain authoritative. Ordinary desktop movement still cancels desktop chase orders.
- If device storage is unavailable, assignments remain usable in the session and the UI reports that persistence failed.

### Bugs found and fixed in real browser tests

1. The old Chapter II analog trajectory overshot Veyra with the quantized eight-direction pad. The test now travels north-east, then north, and still requires the actual **Talk Veyra** interaction and saved journal outcome. No navigation or interaction assertion was removed.
2. A chapter-completion banner intercepted Journal. It now occupies a separate notice area with a 44px dismiss target; a 320px completion test enters the journal while the banner is visible.
3. The initial damage assertion missed a one-shot kill and waited for a removed HP meter. It now checks the real completed kill objective while movement/action pointers are held.
4. Small portrait safe-area padding brought the boss warning into Target Select. Compact boss typography and relocated utility buttons keep both the danger text and all controls visible.
5. A pointer-down action could open dialogue before pointer-up, allowing its compatibility click to hit a newly mounted choice. A pointer-specific capture-phase guard now suppresses only that contact's click; new contacts and keyboard/assistive clicks remain available. The 320px Naima decision test exercises this exact transition.
6. OS key-repeat from a pre-modal held key could resurrect movement. Keyboard movement now requires a fresh keydown after reset.
7. Duplicate boss/quest announcements could cover the persistent boss/chapter notice. Redundant announcements remain in the live region but do not draw over that persistent information.

The captured-pointer tests explicitly release the ended CDP contact, allow browser capture to settle before forcing capture loss, and verify the minimap position stops. They do not bypass input handlers through a debug game API.

### Actual mobile evidence

| Layout/state | Gameplay evidence |
| --- | --- |
| 844×390 landscape | [HUD](review/mobile/classic-844x390.webp) · [editor](review/mobile/shortcuts-844x390.webp) · [safe areas](review/mobile/safe-area-844x390.webp) |
| 667×375 landscape | [HUD](review/mobile/classic-667x375.webp) · [editor](review/mobile/shortcuts-667x375.webp) |
| 390×844 portrait | [HUD](review/mobile/classic-390x844.webp) · [editor](review/mobile/shortcuts-390x844.webp) |
| 320×568 portrait | [HUD](review/mobile/classic-320x568.webp) · [editor](review/mobile/shortcuts-320x568.webp) · [safe areas](review/mobile/safe-area-320x568.webp) |
| 1024×600 wide | [HUD](review/mobile/classic-1024x600.webp) · [editor](review/mobile/shortcuts-1024x600.webp) |
| Simultaneous input | [moving + pressed skill](review/mobile/moving-pressed-skill.webp) · [moving + attack](review/mobile/moving-contextual-attack.webp) · [post-switch reset](review/mobile/multi-touch-after-switch.webp) |
| No held-skill repeat | [still held after cooldown](review/mobile/held-skill-no-repeat.webp) |
| Boss warning | [320px safe areas](review/mobile/boss-safe-area-320x568.webp) · [844px](review/mobile/boss-safe-area-844x390.webp) |
| Completion/menu reachability | [320px notice](review/mobile/chapter-notice-320x568.webp) |

All audited controls remain at least 44 CSS pixels in these layouts, with nonoverlapping tested bounds and no horizontal page overflow. The smallest safe-area layout reduces the pad diameter rather than shrinking its buttons below the tested target size. Geometry tests are not a substitute for real-device comfort/accessibility review.

## Chapter IV — The Channel's Testament

![The playable Mercy Annex](review/checkpoint-1.5.0/annex.webp)

Three new connected regions are **Aurel Reach**, **Glass Sanctuary** and **The Mercy Annex** (`pilgrim`, `sanctuary`, `annex`). They include admissions records, research letters, conditional entrances, a manual-release circuit, patient rounds, shrines, resources/treasure and the Inquisitor arena. Existing Chapter III choices determine the initial admission route without fabricating a witness.

| Quest | Implemented action/consequence |
| --- | --- |
| `q22` — The Door Without a Roll | Read admissions policy, meet Naima and present the actual northern account. Correct voluntary testimony opens a private witness door; a writ exposes the party to public censors; the service route remains available. |
| `q23` — Letters to Nobody | Compare the first and corrected research letters; hear Lyra refuse a vessel role. No forced recruitment or involuntary sacrifice is substituted for her answer. |
| `q24` — The Mercy Clause | Read the contract and test the feed/return selectors. Ward feed + release return calibrates the circuit, but the player must still explicitly choose relay or sever. |
| `q25` — The Light That Can Refuse | Face the three-phase Radiant Inquisitor; open the patients' manual release and read the sibling's refusal. The mandatory reward is not left to random loot. |
| `q26` — The Hand That Closes the Book | Decide commons versus wardkeeper escrow. Patient identities stay private in both. Working care and accountable countersignatures are evaluated independently of that choice. |
| `side-rounds` — The Last Ordinary Errand | Repair the hand pump and deliver practical help. It provides fallback care and a living countersignature, not merely a checkbox for a preferred final button. |

Relay preserves ordinary wards but needs people to tend it. Sever ends the vessel feed immediately, darkens dependent wards and wakes emergency votives; completed rounds provide fallback care. Unsigned or coerced testimony is not magically upgraded by choosing a public protocol.

Serev has independent `.72/.36` phase thresholds, three actual phase atlases, shared geometric tells and bounded reinforcements. The boss does not spawn before the method is deliberately chosen. Opening the grating does not reset the map or duplicate encounters. Restoration retains incomplete dial selections and derives only access implied by actual completed objectives.

[Admissions](review/checkpoint-1.5.0/testament-admissions.webp) · [Naima](review/checkpoint-1.5.0/testament-naima.webp) · [Corrected research](review/checkpoint-1.5.0/testament-correction.webp) · [Lyra's refusal](review/checkpoint-1.5.0/testament-lyra.webp) · [Calibrated circuit](review/checkpoint-1.5.0/testament-circuit-calibrated.webp) · [Sibling release](review/checkpoint-1.5.0/testament-release.webp)

[Inquisitor I](review/checkpoint-1.5.0/testament-inquisitor.webp) · [II](review/checkpoint-1.5.0/testament-inquisitor-phase-two.webp) · [III](review/checkpoint-1.5.0/testament-inquisitor-phase-three.webp) · [Commons after offline reload](review/checkpoint-1.5.0/testament-complete-commons.webp) · [Escrow after offline reload](review/checkpoint-1.5.0/testament-complete-escrow.webp)

There are thirteen Chapter IV unit scenarios, including six class/route journeys, and nine production browser cases. The two outcomes preserve unique rewards and their differing care/accountability consequences offline. These are local chapter outcomes, **not** the requested three campaign endings.

## Preserved earlier content

I–II narrative, openings, all original mechanics contracts, both Archive approaches, original choices and old-save continuation remain tested. III retains Oren, Veyra's uncompleted commission, evidence versus borrowed memory, the physical oath gate, Hadrik, the independent sibling letter and voluntary versus bound testimony. Detailed earlier narrative/art decisions and baseline screenshots are preserved in [the historical 1.4.0 review](REDESIGN_REVIEW_1.4.0.md).

The protagonist remains independently customizable and central. Kiyan/Eara references remain hypothetical historical leads in implemented content; their full later roles and resolutions have not yet been implemented or declared official canon.

## All fourteen regions and desktop evidence

| Chapter | Actual world captures |
| --- | --- |
| I | [Lumenford](review/checkpoint-1.5.0/village.webp), [Whisperpine](review/checkpoint-1.5.0/road.webp), [Hollowwood](review/checkpoint-1.5.0/forest.webp), [Fallen Spire](review/checkpoint-1.5.0/spire.webp), [Ashen Pass](review/checkpoint-1.5.0/pass.webp) |
| II | [Vesperhold](review/checkpoint-1.5.0/capital.webp), [Drowned Archive](review/checkpoint-1.5.0/archive.webp), [Last Bell vault](review/checkpoint-1.5.0/bellvault.webp) |
| III | [Covenant Outpost](review/checkpoint-1.5.0/covenant.webp), [Quiet Curriculum](review/checkpoint-1.5.0/training.webp), [Shrine of the Unwritten](review/checkpoint-1.5.0/witness.webp) |
| IV | [Aurel Reach](review/checkpoint-1.5.0/pilgrim.webp), [Glass Sanctuary](review/checkpoint-1.5.0/sanctuary.webp), [Mercy Annex](review/checkpoint-1.5.0/annex.webp) |

[1280px title](review/checkpoint-1.5.0/title-1280.webp) · [1920px creation](review/checkpoint-1.5.0/creation-1920.webp) · [Inventory](review/checkpoint-1.5.0/inventory.webp) · [Character](review/checkpoint-1.5.0/character.webp) · [Skillbook](review/checkpoint-1.5.0/skillbook.webp) · [Journal](review/checkpoint-1.5.0/journal.webp) · [Party](review/checkpoint-1.5.0/party.webp) · [Map](review/checkpoint-1.5.0/map.webp)

**Independent edition:** [title](review/original-1.5.0/title-1280.webp), [prologue](review/original-1.5.0/prologue-1280.webp), [Oren's account](review/original-1.5.0/north-edition-original.webp), [Aelia's research](review/original-1.5.0/testament-edition-original.webp).

## Production inventory, not production acceptance

| Library | Status |
| --- | --- |
| Refined local manifest | **601 PNGs:** 304 human appearances, 24 enemy/phase atlases, 14 terrain sheets, 90 props, 72 features, 46 item icons, 36 skill icons, 14 cosmetic effect strips, one optional old UI atlas |
| Expansion pack | **325 unapproved candidates**, selectively imported without overwriting refined artwork or enabling an automatic generator workflow |
| Legacy references | Two static 60×54 indexed south-idle images; **not** completed Kiyan/Eara animations or portraits |
| New touch textures | Eighteen original programmatic UI files, integrated and runtime-verified; human approval pending |
| Governing work order | **1,262 requirements; 827 paths present; 18 runtime-verified; 0 human-approved; 0 complete** |

The production audit rejects duplicate/near-copy cells represented as new motion, copied directional rows and copied final images counted as distinct requirements. It detects 56 motion-blocked present candidates. Structural validity of the other files is **not** aesthetic approval. Native and 2× sheets were inspected by the agent; the manifest deliberately does not claim a human reviewed them.

[Native UI inspection](review/mobile/ui-native-1x.webp) · [2× NEAREST inspection](review/mobile/ui-native-2x.webp) — these two labelled sheets are **not gameplay screenshots**. [Pipeline/schema/gates](PRODUCTION_PIPELINE.md) explains the separate presence, approval and runtime criteria.

The current evidence index contains **200 actual gameplay screenshots** (92 historical, 104 current default-edition, four current original-edition) and **two separately labelled native-art inspection sheets**. Dimensions, edition/build and SHA-256 are recorded in [evidence.json](review/evidence.json). Gameplay images were captured from the production application and converted to WebP only, with no generated mockups or compositing. Prepared save checkpoints are disclosed; the pictures do not pretend to show an uninterrupted human playthrough.

## Campaign-data reconciliation

The later supplied kit conflicts with the already implemented/saved III–IV sequence. **This conflict has been identified, not silently solved by overwriting IDs.**

| Area | Existing 1.5.0 runtime | Supplied proposed kit |
| --- | --- | --- |
| III main quests | `q17`–`q21`, five quests | `q17`–`q22`, six quests |
| IV main quests | `q22`–`q26`, five quests | `q23`–`q28`, six quests |
| III maps | `covenant`, `training`, `witness` | `covenant-road`, `covenant-fort`, `oath-chamber` |
| IV maps | `pilgrim`, `sanctuary`, `annex` | `pilgrim-city`, `crystal-sanctum`, `synod-lab` |
| V entry | Not yet implemented; `q26` is the existing local endpoint | Starts at `q29` after `q28`, with a return link to `synod-lab` |

In particular, importing the kit's `q22` would change an existing Chapter IV admission quest into Chapter III's ending. Renumbering old quest progress or treating aliases as additional completed quests would corrupt saves and inflate coverage.

Before V is implemented, the missing two main episodes, side content and required additional III–IV enemies/items need genuine playable integration under a documented compatibility strategy. Preserve existing IDs and outcomes; use explicit chapter ownership and additive entry/restoration rules rather than fabricated choices/completions. Proposed V/VI/VII starts `q29/q35/q41` and their map/boss gates must be reconciled against that strategy. The supplied fifteen grayboxes repeat layouts and are not acceptable final levels by themselves.

## Compatibility, architecture and source guide

- Phaser/React/TypeScript/Vite/PWA remain the existing engine/application. No replacement game or backend was created.
- The four baseline snapshots are not regenerated to hide art regressions. Six class rules, combat timing, authoritative hit geometry, old item stats and old-map geometry are protected.
- Save version 1/v0 import, IndexedDB `veilbound-chronicles`/`slots`, local keys, three slots and export filenames remain unchanged. q10→q11, q16→q17 and q21→q22 restoration is additive/idempotent; optional choices are never guessed.
- Phaser retains native anchors and NEAREST sampling. Relevant textures are loaded lazily; UI image cache is bounded to 40. Cosmetic VFX do not alter damage scheduling. Refined artwork is not regenerated during builds.
- Source groups: `src/data/chapter{Three,Four}.ts`; `model.ts/save.ts/patterns.ts`; `assetRegistry.ts/assetImages.ts/SceneAssets.ts`; `covenantArt.ts/testamentArt.ts`; `ClassicControls.tsx/pointerClick.ts/shortcuts.ts/classic-touch.css`; the corresponding unit/browser fixtures.
- Full changed-path inventory: [changed-files.txt](review/changed-files.txt). The historical audit and pinned reference provenance are in [REDESIGN_AUDIT.md](REDESIGN_AUDIT.md).

Static Vercel/SPA configuration is preserved, including service-worker revalidation. No remote deployment/promotion, PR, push or branch switch was performed. Local checkpoints on the fixed Arena branch preserve the pinned reference kit (`9748e1b`) and verified four-chapter/touch implementation (`532eb08`). A separate audit/evidence checkpoint records the acceptance gaps; these are not release approvals.

## Remaining release work

1. **Campaign:** reconcile III–IV without changing existing save meaning; implement V, VI and VII sequentially, including distinct regions, real quests/side quests, boss mechanics, companions' resolutions and the autonomous sibling encounter.
2. **Endings:** earn Dawn of Names / Last Watch / Silent Crown through earlier evidence, conduct and consent; persist verdicts before completion; add credits and completed-save free roam. None is currently playable.
3. **Production art:** all catalog entries still need human acceptance, most need additional authored art/integration. Full legacy-character rigs/portraits, equipment layers, distinct boss phases, terrain transitions, 36 bespoke effects and chapter-specific plates remain incomplete. Existing stronger illustrations are retained, not blanket-replaced.
4. **Audio:** Web Audio score/effects are implemented, but the requested full recorded/licensed chapter music, ambience and SFX package and listening review remain outstanding.
5. **Balance/QA:** late-game economy/progression, all difficulties/party combinations, no-grind guarantees, full inventory/backtracking across the future campaign, physical-device input/accessibility and measured performance remain unverified.
6. **Release:** choose the distribution edition, complete human play/art/audio and rights review, then intentionally validate an HTTPS deployment and offline lifecycle. Do not promote this partial checkpoint as a completed production release.

Current `dist/` is approximately **18 MB on disk**; main application JS about **693 KB raw / 221 KB gzip**, deferred Phaser about **1.19 MB raw / 318 KB gzip**. These are build-size observations, not frame-rate measurements. The development server still has the previously documented Vite public-manifest import advisory; production builds/browser checks pass, and the preview serves production output.
