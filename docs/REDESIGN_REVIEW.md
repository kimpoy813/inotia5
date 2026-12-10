# Eclipse of the Veil — implementation review

**Development checkpoint 1.7.0 · 2026-12-09**

Branch: `arena/b00c90b9-inotia5` · base: `75d115e1ed3c298cc7c45f63e4ce0b7ad22e63f8`

## Delivery boundary

**Chapters I–VI are playable; the seven-chapter request is not complete.** Current content is **40 main quests, 12 side quests, 20 maps, 35 enemy types, 75 items, fourteen recipes, six classes and 36 skills**. Six chapter bosses have three phases. Tarek, Lyra and Veyra remain recruitable, with two active companions.

Chapter VI **Beyond the Memory** is implemented end to end in this increment: three reciprocal regions (`memory-road`, `false-history`, `memory-reliquary`), six main missions `q35`–`q40`, four native enemies with a three-phase Veil Sovereign, seven items, two recipes, three terrain sheets, three item icons and two stored decisions (`ask | preserve` and `names | silence`). Its door leaves the detention vault on the finished verdict (`q34`) rather than on `q35`, which is the same deadlock the V vault door had to avoid. Building the play-through surfaced four genuine content bugs that the earlier contract tests could not see: a missing `to-reliquary` door, a quest gated on itself, a `q36` kill target that named a non-existent enemy, and two objectives with no object on their map. All four are fixed in the chapter's own data, and `tests/chapter-six.test.ts` now asserts the whole route rather than its pieces.

Chapter V **The War of the Two Oaths** remains implemented end to end: three reciprocal regions (`refugee-road`, `siege-citadel`, `crown-prison`), six main missions `q29`–`q34`, two side quests, five native enemies with a three-phase Crown Marshal, ten items, two regional recipes, three terrain sheets and a stored `public | protected` verdict. The chapter's entrance is the annex's southern service road, gated on the completed shift book (`q28`); the vault door answers the yard seal (`q32`), never `q33`, because the marshal who can only be beaten inside the vault must not also be its lock.

This increment does not finish Chapters VI–VII, the three campaign endings, final credits/completed-save free roam, production art or the full recorded-audio library. Test and asset counts are not evidence that those features exist.

The default story is explicitly **unofficial fan continuity**, not canon or endorsement. An independent-world edition shares mechanics/save IDs and uses original names. No extracted franchise graphics, interface textures, dialogue or audio were added. See [provenance](../public/licenses/art-provenance.md) and [CC0 source credits](../public/licenses/open-pixel-art.md).

![Actual 1.5.1 recall decision at 844×390](review/checkpoint-1.5.1/recall-choice-public-844.webp)

## Campaign-data reconciliation

**Existing `q22` remains Chapter IV admission.** No existing quest or map was renamed, reinterpreted or counted twice. The proposed datasets remain unchanged as specifications, not save-parser aliases.

| Chapter | Preserved main missions | Genuinely new sixth mission |
| --- | --- | --- |
| III | `q17`–`q21` | `q27` — **The Order That Outlived Its Author** |
| IV | `q22`–`q26` | `q28` — **The Shift After the Miracle** |

Chapter completion now checks explicit membership, not the highest quest number. The original `q21`→`q22` access contract remains intact. A fresh journey recommends the recall after the testimony; an old in-progress IV journey retains its access and active tracker. Completed older saves acquire unfinished entries, **not invented decisions or completions**. `q29` is not defined or started.

The complete policy, design-map mapping and future gate obligations are in [CAMPAIGN_COMPATIBILITY.md](CAMPAIGN_COMPATIBILITY.md).

### q27 — stop the outstanding commissions

Read the dispatch carbon in the training hall, use the physical countermand press, then return through the outpost courtyard to Veyra. Choose to publish the command with destinations redacted, or send private recalls and retain the original. Dismissing the scene commits nothing.

Veyra answers for her signature and the copies she left running. The player does not become her next commander. The recall does not retroactively change Oren's testimony, evidence quality, sanctuary access or the earlier trust decision. Its immediate effects are a deliberate recall, recurring dialogue, an Echo, the consequence journal and a protected Countermand Docket; the later siege consequences are not implemented yet.

[Public choice](review/checkpoint-1.5.1/recall-choice-public-844.webp) · [Private choice, 320px](review/checkpoint-1.5.1/recall-choice-quiet-320.webp) · [Veyra's undertaking](review/checkpoint-1.5.1/recall-undertaking-public.webp) · [Docket in inventory](review/checkpoint-1.5.1/recall-inventory-public.webp)

### q28 — arrange the care after the release

Read the voluntary shift rota at Aurel Reach, test the ordinary Glass Sanctuary exits, and return to Naima. The successful release and the faulty handle both go in the record. A staffed hospice/small escort needs the shared feed or completed patient rounds. A staffed convoy remains an option; patients may choose city beds instead. The convoy is an agreed future departure, **not a falsely completed transport**.

Late pump repairs can enable a safe handover without rewriting the earlier interrupted-care snapshot. Custody and living countersignatures remain independent consequences. Both plans award the protected Unclosed Shift Book. Three new Echoes and recurring NPC responses make the work visible beyond the final button.

[Ward test](review/checkpoint-1.5.1/handover-ward-test-844.webp) · [Staffed hospice choice](review/checkpoint-1.5.1/handover-choice-stay-844.webp) · [Convoy choice, 320px](review/checkpoint-1.5.1/handover-choice-convoy-320.webp) · [Handover](review/checkpoint-1.5.1/handover-ending-stay.webp) · [Shift book](review/checkpoint-1.5.1/handover-inventory-stay.webp)

### Save and reward protections

- Save version 1/v0 import, three slots, IndexedDB/localStorage keys and export filenames remain unchanged. The earlier q10→q11, q16→q17 and q21→q22 restoration paths remain tested.
- Both new relics are unsellable, undroppable and unconsumable. A full bag leaves a reachable, persistent ground reward. Recovery checks every map before replacing an interrupted award.
- Docket full-bag travel/reload **and actual pickup after making room** are tested, including exactly-once recovery. Both relics' ordinary reload and transaction protections are tested. No separate full-bag shift-book browser scenario was run.
- Three additional frozen contract tests were derived directly from committed source **532eb08dae8005d973c7a584e848ca46ca09edb9**: all **34 old quests, 14 maps and 46 items**. Only the four documented inspect points are projected out of the old map comparison. Existing mechanics hashes and the four older I–II snapshots were not regenerated from the changed runtime.
- The numeric journey helper now rejects requests beyond `q26`; later chapters must use explicit ownership and meaningful simulation steps.

## Optional III–IV testimony and regional supplies

Two additional playable side quests now complete the III–IV work-order scope rather than leaving it as a data-only proposal:

| Quest | Unlock / giver | Real route | Deliberate correction |
| --- | --- | --- | --- |
| **Six Nights Without Supper** | `q17` done; Oren | Training-hall ration issue ledger → refuge pay counter | Count six nights from the issue date; desertion and dismissal are separate visible options |
| **The Number They Wrote as Zero** | `q23` done; Naima | Sanctuary erased ward chart → annex raking-light bench | Use the cool side shutter; the hot beam is refused and the chart can be left sealed |

Neither quest writes a main decision: `covenant-trust`, `covenant-proof`, `covenant-witness`, `testament-method`, `testament-custody`, `testament-safe` and `testament-accountable` are asserted unchanged after both completions. Each wrong reading is a real refusal that persists nothing, and each correct reading is recorded only by the visible confirmation.

Ten authored items, four regional workshop patterns, four native enemy atlases (frost hound, ice wraith, radiant husk, prism guard) with guaranteed material drops, two bespoke workstation features and seven quest-gated spawns per region are integrated. Each region has fixed caches sufficient for both of its patterns; full-bag pickups are atomic and full-bag quest rewards stay on the ground across travel and reload. The Prism Guard's frontal sweep bracing was measured against a rear hit and an unbraced hit.

![Pay counter choices at 844×390](review/checkpoint-1.5.1/supplies-choices-844.webp)

**Known unfinished scope:** Chapter VII, the three endings and the final production-art/audio library remain outstanding. The requested shop/recipe count is now met (fourteen recipes), and the III–IV supply enemies remain ordinary regional encounters rather than additional bosses. Six chapter bosses include a three-phase encounter each; no V or VI asset is human-approved.

## Executed verification

Both full browser suites below ran after the route fix. **The default build was restored and tested last.**

| Check | Actual result |
| --- | --- |
| Clean install | `npm ci --no-audit --no-fund`: passed, 58 packages (1.5.1 checkpoint) |
| Unit/contract suite | **254/254 passed**, thirteen files, four unchanged baseline snapshots, frozen-contract tests, a scripted Chapter V playthrough (annex road → both side quests → marshal → stored verdict → reload) and a scripted Chapter VI playthrough (vault door → both decisions → Sovereign → written roll → reload), plus deadlock guards on both vault doors |
| Production-gate unit tests | **15/15 passed**, using isolated synthetic fixtures, not genuine approval records |
| Image validation | **972 PNGs** structurally valid: 647 runtime-library + 325 candidate-expansion |
| Proposed content validation | 15 graybox maps, 40 quests, 25 enemies and 50 items passed static validation; **not runtime integration** |
| Default build | Strict TypeScript + Vite passed; **1,065 precache entries**, `veilbound-3a21db2f1c07bb` |
| Default full browser suite | **76/76 passed**, zero failures/skips/flaky retries, about 11.7 minutes |
| Original-world build | Passed; **1,065 precache entries**, `veilbound-25d1c8622bf93b` |
| Original-world full browser suite | **76/76 passed**, zero failures/skips/flaky retries, about 11.8 minutes |
| Ordinary production audit | Passed; mapped inventory/evidence structurally consistent |
| Fresh production release gate | **Blocked, exit 1**: 1,262 requirements remain incomplete |
| Preview HTTP smoke | Current HTML/SPA route, manifest, worker, lazy scene chunk and both new PNGs return 200 with expected content types; preview host accepted |
| Disconnected preview smoke | Offline ready → offline New Game → save → refresh → Continue passed, no page errors |
| Evidence integrity | All **236** gameplay/inspection records match their saved SHA-256 hashes |

The 76 browser scenarios comprise four optional-content cases, four aftermath cases, ten original gameplay regressions, nine Chapter IV cases, seven Chapter III cases, fifteen dedicated mobile cases, five redesign cases and **twenty-four world/layout cases** including new captures for all three Chapter V regions and all three Chapter VI regions. The suite grew from 73 to 76 because the new regions were added to the world-layout loop, not because four separate scenarios were written. Exact per-edition stats are in [verification-1.5.1.json](review/verification-1.5.1.json); the 1.6.0 numbers were executed on the previous branch, and the 1.7.0 unit/build numbers were executed on this one; neither is re-exported into that file.

The first full original-world run was **65/66**, not a pass. Its existing desktop travel test stopped at tile `53.6879,20.7571`, just outside the 30px interaction range of the road exit. The test now approaches the exit centre after crossing the bridge. No game radius, collision or assertion was weakened. The scenario passed three consecutive focused reruns, then passed in both complete suites. The earlier recall test route also had to use the actual courtyard arch instead of walking into its south wall.

**Environment:** Chromium 158.0.8127.0, software Canvas, one Playwright worker. The standard Chromium download previously failed repeatedly on the restricted path; the npm-distributed alternate browser and local NSS/NSPR libraries are tooling only, not game dependencies. Phone pointers and safe areas are emulated. No physical Android/iOS, measured FPS, long-session WebGL/thermal/battery, continuous human campaign playthrough or human art/audio acceptance is claimed.

## Mobile and earlier-content regression coverage

The circular eight-direction pad, contextual combat-first action, six configurable circular shortcuts, separate target/dodge/page, party stack, minimap and accessible menus remain intact. Auto/Always/Never, desktop shortcuts, independent captured contacts, one skill per contact, no stale repeats and no modal click-through remain tested. Device-local shortcut settings do not alter journey exports.

The current suites cover **844×390, 667×375, 390×844, 320×568 and 1024×600**, plus **1280×720 and 1920×1080** desktops. New episode choices are at least 44px, on-screen and non-default; actual movement, return routes, item-icon loading and offline continuation run through the production UI. Prepared pre-decision save checkpoints are explicitly disclosed. These are not uninterrupted human playthroughs.

[Current landscape HUD](review/checkpoint-1.5.1/classic-844x390.webp) · [Current 320px HUD](review/checkpoint-1.5.1/classic-320x568.webp) · [Current 320px completion notice](review/checkpoint-1.5.1/chapter-notice-320x568.webp)

The [historical 1.5.0 review](REDESIGN_REVIEW_1.5.0.md) preserves the detailed mobile fixes, Chapter IV circuit/route design, fourteen region captures and original evidence fingerprints. Those pictures are labelled historical rather than being relabelled as new captures. The [1.4.0 review](REDESIGN_REVIEW_1.4.0.md) retains the I–III narrative/art work. All of that gameplay is rerun by the current regression suites.

[Current default title](review/checkpoint-1.5.1/title-1280.webp) · [Current original-world title](review/original-1.5.1/title-1280.webp) · [Current original-world research](review/original-1.5.1/testament-edition-original.webp)

## Production inventory, not production acceptance

| Library | Status |
| --- | --- |
| Runtime-library manifest | **647 PNGs:** 304 human appearances, 33 enemy/phase atlases, 20 terrain sheets, 90 props, 74 features, 75 item icons, 36 skill icons, 14 cosmetic effect strips and one old optional UI atlas |
| Expansion pack | **325 unapproved candidates**, imported without overwriting stronger runtime art or enabling blanket regeneration |
| Legacy references | Two static 60×54 south-idle images; **not** completed Kiyan/Eara action rigs or portraits |
| Touch textures | Twenty-one authored programmatic textures, integrated/runtime-verified, human approval pending |
| Governing work order | **1,262 requirements; 827 present; 18 runtime-verified; 0 human-approved; 0 complete** |

Thirty-one new PNGs were authored across V and VI: five Chapter V enemy atlases, ten 24px item icons, three terrain sheets and three re-refined existing sheets, then for VI three terrain sheets and seven 24px item icons; the earlier 919 runtime and candidate PNGs were not blanket-regenerated. Native/3× agent inspection is not human approval. The production audit still identifies **56 motion-blocked candidates**. Existing files, test counts and generated cells cannot stand in for reviewed art, purposeful motion or approved runtime use. See [pipeline/schema/gates](PRODUCTION_PIPELINE.md).

The cumulative [evidence index](review/evidence.json) contains **228 actual gameplay captures** and **two separate native-art inspection sheets**. Of these, **26 default and two original-world gameplay captures are new for 1.5.1**; the earlier 200 gameplay captures retain their own edition/build records. All screenshots come from the production application, converted to WebP without generated mockups or compositing. Dimensions, edition/build, sources and SHA-256 are recorded.

## Architecture and source guide

Phaser/React/TypeScript/Vite/PWA remain the existing application. No replacement engine, backend or browser-facing localhost service was introduced. Six-class combat, cooldowns, damage geometry, collision, party AI, progression, inventory, crafting, shops and desktop/mobile navigation are preserved. Art retains native anchors, NEAREST sampling, lazy world loading and a 40-image UI cache.

Main additions: `src/data/aftermath.ts`; explicit Chronicle/HUD completion; `model.ts/save.ts` restoration, choices and relic recovery; four inspect points; two item records/icons; `tests/aftermath.*`, frozen 1.5.0 contracts and guarded simulation fixtures. Full cumulative changed paths: [changed-files.txt](review/changed-files.txt).

The local preview serves the default production build on port 5173. Static Vercel SPA/cache configuration is preserved. No remote deployment, promotion, PR, push, main overwrite or branch switch was performed. The runtime checkpoint is `62018d0`. Reviewable local commits are implementation checkpoints, not production release approvals.

## Remaining release work

1. **Campaign:** complete the additional III–IV side/enemy/item/recipe scope; implement VI and VII sequentially with distinct regions, real quests, boss mechanics, companion resolutions and the autonomous sibling encounter. V is implemented and must be extended honestly rather than re-advertised as complete: its verdict is stored, but it is not a campaign ending.
2. **Endings:** earn Dawn of Names / The Last Watch / The Silent Crown through earlier evidence, conduct and consent; persist verdicts; implement credits and completed-save free roam. None is currently playable.
3. **Production art:** full legacy-character rigs/portraits, equipment overlays, direction/action clips, distinct enemies/boss phases, terrain transitions, 36 bespoke effects and story-specific plates remain incomplete. All applicable requirements still need human acceptance. Preserve stronger existing art.
4. **Audio:** the original Web Audio score/effects work, but the full recorded/licensed music, ambience and SFX package and listening acceptance remain outstanding.
5. **Balance/QA:** later economy/progression, every difficulty/party combination, no-grind guarantees, future-campaign full-bag/backtracking, physical-device accessibility/input and measured performance remain unverified.
6. **Release:** select the distribution edition, finish human play/art/audio and rights review, then intentionally validate an HTTPS deployment/offline lifecycle. Do not promote this partial checkpoint as a completed production release.

Current `dist/` is about **18 MB on disk**; application JS **709 KB raw / 227 KB gzip**, deferred Phaser **1.19 MB raw / 318 KB gzip**. These are size observations, not frame-rate measurements. The previously recorded development-only Vite public-manifest advisory remains; production builds and both full browser suites pass.
