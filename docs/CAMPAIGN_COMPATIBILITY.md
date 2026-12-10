# Campaign identities and the six-mission reconciliation

**Implemented in 1.5.1, extended in 1.6.0 and 1.7.0 · 2026-12-09.** This is an adaptation of the proposed campaign kit, not a silent replacement of the working game or a claim that Chapter VII is implemented.

## The conflict

The pinned kit at `cebb58ac5231921af2e7979a5a00602106045480` proposes III as `q17`–`q22` and IV as `q23`–`q28`. The playable 1.5.0 game already used III `q17`–`q21` and IV `q22`–`q26`. In particular, **an existing `q22` is the Chapter IV admission quest**, not the proposed Chapter III ending. Renumbering it would corrupt the meaning of a version-one journey.

The source kit remains unchanged under `docs/campaign/`. Its identifiers are specification identifiers, not a second valid runtime save schema. No parser aliases cause two quests to count as completed when only one was played.

## Implemented identity policy

`src/data/aftermath.ts` declares chapter ownership explicitly:

| Chapter | Runtime main quests | Local conclusion |
| --- | --- | --- |
| I | `q1`–`q10` | `q10`, unchanged |
| II | `q11`–`q16` | `q16`, unchanged |
| III | `q17`, `q18`, `q19`, `q20`, `q21`, **`q27`** | The recall and Veyra's undertaking |
| IV | `q22`, `q23`, `q24`, `q25`, `q26`, **`q28`** | The wardkeepers' handover |

The 26 original main quests and eight original side quests retain their objective arrays, end/giver identities, rewards and access gates. The new entries are **two different playable missions**, not aliases, empty completion markers or renamed old objectives. Main quest count is now **28**. Side quests are now **10**: the two optional III–IV testimony episodes described below are playable additions, not aliases of the reconciliation missions.

The original `q21`→`q22` restoration and pilgrim-road gate remain intact. A new playthrough recommends the recall after `q21`, but an old in-progress IV save is not forced backward or stripped of sanctuary access. Newly loaded completed-IV saves acquire the unfinished missions. An existing active side/main tracker is preserved.

`q29` is the actual Chapter V entry, implemented in 1.6.0. Its restoration and reciprocal road consume the recorded milestones above: the chapter becomes available only with chapters I–IV complete, `recallRecorded` (`q27` plus a stored `covenant-recall`) and `testament-custody ∈ {commons, escrow}`, and the annex service road is gated on the finished handover `q28`. No blanket numeric comparison such as `questNumber >= 27` is valid chapter logic; the older 1.5.0 saves that finished IV without `q27`/`q28` still receive the unfinished missions, not invented decisions.

`q35` is the actual Chapter VI entry, implemented in 1.7.0. It is created only when chapters I–V are complete and `c5-verdict ∈ {public, protected}` is stored — both readings are valid keys, and neither is preferred. The vault door that leads onto the memory road answers the *finished* verdict mission `q34`, never `q35`; gating a door on the mission that can only be finished beyond it is the deadlock V had to avoid at the vault. Saves that stopped at the IV ending receive neither `q35` nor any VI decision. The two VI decisions (`c6-memory-ethic = ask | preserve`, `c6-remembrance = names | silence`) are stored once, consumed by `q37`/`q40` and by VII, and never recomputed from quest order.

## q27 — The Order That Outlived Its Author

1. Read the dispatch carbon in the training hall's upper relay office. The duplicate press is still issuing the dead executioner's commissions.
2. Use the physical countermand press. Reading/dismissing the scene commits nothing. Choose either:
   - **Public recall:** publish the command and author, redact destinations. The recall is provable; the Crown is forewarned.
   - **Private recall:** send signed counterorders down the relays and keep the original. Routes are less exposed; receipt/proof remains the party's responsibility.
3. Return through the outpost's real courtyard arch and hear Veyra's undertaking. Her signature remains on the account. She does not become the protagonist, demand forgiveness, or turn the player into her next commander.

The choices are stored as `covenant-recall = public | quiet`. They do not change `covenant-trust`, `covenant-proof`, `covenant-witness`, `witness-backed` or the earlier sanctuary admission. This does **not** retroactively make a sealed or borrowed account voluntary or verified. Present consequences are the committed recall, dialogue and journal; later siege consequences are still future integration work.

The mandatory Countermand Docket is an unsellable, undroppable quest item, with a distinct authored icon. A full bag leaves one persistent, reachable ground copy. Reload checks every map for that copy before recovering an interrupted award; it cannot create a duplicate or a missing choice.

## q28 — The Shift After the Miracle

1. Read the voluntary shift rota in Aurel Reach. It records duties, rest and corrections, not a list of patients to transport by decree.
2. Walk to the Glass Sanctuary and test the ordinary ward exits. The defect and the successful release are both recorded.
3. Return to Naima and choose a handover, or leave it undecided:
   - **Staffed hospice / small escort:** available only with the existing shared feed or completed patient rounds.
   - **Staffed convoy:** available without that local fallback. Patients retain the option of city beds; volunteers agree to accompany those who take the road.

The result is `testament-handover = stay | convoy`. `handover-ward-ready` records the contemporaneous care state without rewriting the earlier `testament-safe` snapshot. Repairing the pump later can make a safe handover possible, but **does not erase earlier interrupted care/relocation**. Protocol custody remains the actual earlier `commons | escrow` decision; an absent imported value is described as unknown, not defaulted.

The Unclosed Shift Book has its own authored icon and the same persistent/full-bag protections as the docket. VII and completed-save final free roam are still unimplemented; these records are not campaign-ending relics or final verdicts.

## Map adaptation and access

| Proposed map | Existing runtime map | Retained access contract |
| --- | --- | --- |
| `covenant-road` | `covenant` | From Vesperhold after `q16` |
| `covenant-fort` | `training` | After `q17`; the private route still depends on the real Veyra decision |
| `oath-chamber` | `witness` | Existing oath decision/latch; boss permission from actual `q20` |
| `pilgrim-city` | `pilgrim` | Existing pilgrim road after `q21` |
| `crystal-sanctum` | `sanctuary` | After `q22`, with actual witness/writ/service routing |
| `synod-lab` | `annex` | After `q23`; inner circuit/method opens the boss gate |

This is a **design mapping**, not a save-parser rename table. The stronger working maps are retained. Four inspect points were added: `dispatch-carbon`, `countermand-press`, `ward-rota`, `ward-exits`. No old tiles, solids, props, enemy spawns, feature coordinates or exits were changed for this increment. The repeated kit grayboxes were not substituted for finished maps.

The proposed `synod-lab` return link was **not** built as written; V instead connects reciprocally to the shipped `annex` through `to-refugee-road`. `q29`, its second map (`q30`) and its boss map (`q32`) now have explicit runtime entries and tests. The `q35` start and the `q36`/`q38` map gates received the same treatment in 1.7.0, and the future `q41` start and its second/boss maps will need it again. The entry rules V satisfies are recorded in [CHAPTER_V_INTEGRATION.md](CHAPTER_V_INTEGRATION.md); VI's are in [CHAPTER_VI_INTEGRATION.md](CHAPTER_VI_INTEGRATION.md).

## Verification and non-regression boundaries

- `tests/fixtures/contracts-1.5.0.json` was derived directly from committed source **532eb08dae8005d973c7a584e848ca46ca09edb9**, not from the modified working tree. Its hashes cover all 34 existing quest mechanical contracts, all 14 existing maps and all 46 existing item identities/statistics. Only the four explicitly added map features are projected out of the map comparison. Quest prose and item descriptions may evolve independently of rules.
- The four original I–II mechanics snapshots remain unchanged. The two genuinely new quest items are explicitly excluded from that older item subset; no old item was removed from the comparison.
- `tests/aftermath.test.ts` exercises both episodes through actual model movement, existing combat, inspection, dialogue, rewards and save parsing for all six classes. It also checks side tracking, missing/invalid choices, no default handover, late preparation, full-bag travel/reload/pickup, interrupted awards and physical reachability.
- `tests/aftermath.spec.ts` exercises both recall methods and both handover plans in production UI at 844×390 and 320×568, with real return routes, 44px choices, loaded item icons, no default choice and offline continuation. Prepared pre-decision checkpoints are disclosed; no debug renderer or game-state injection bypasses the tested decisions.
- Existing III/IV tests now require the two new missions to remain pending after their older local conclusions; they retain every earlier reward, route and consequence assertion. The smallest-phone notice regression now completes the actual handover, not the earlier protocol decision.

For executed totals and build fingerprints, see [the current review](REDESIGN_REVIEW.md). The production-art gate remains independent: two new item icons and passing tests are not human art acceptance, and the full 1,262-requirement release gate is still blocked.

## Optional III–IV testimony and regional supplies

`q17` and `q23` now also unlock ordinary side quests: **Six Nights Without Supper** (Oren, after `q17`) and **The Number They Wrote as Zero** (Naima, after `q23`). They are accepted at the map's usual giver; accepting neither completes nor rewrites a main objective. Existing saves simply see the option once its prerequisite is done.

Each quest has an inspect stage followed by a two-step correction puzzle:

1. **Six Nights Without Supper:** read the ration issue ledger in the training hall, then set the refuge pay counter. The wrong “desertion” reading is kept visible and can be retried or left unchanged.
2. **The Number They Wrote as Zero:** examine the erased ward chart in the sanctuary, then copy it at the annex raking bench. A hot beam is refused explicitly; the cool shutter records “not measured”, keeps the patient's original and removes names from the travelling copy.

Corrections only set flags (`echo:c3-pay-correction`, `echo:chart-copy`) and complete the side quest. They do not modify `covenant-trust`, `covenant-proof`, `covenant-witness`, `witness-backed`, `testament-method`, `testament-custody`, `testament-safe` or `testament-accountable`. Rewards are one-time, protected gloves/ring plus the ordinary experience and gold. Each chapter has seven quest-gated spawns, fixed regional caches with 4 + 3 material units, two ore, two essence and a head/boots cache.

Four regional workshop patterns use the same forge UI as existing recipes: `c3-forge`, `c3-tailor`, `c4-forge`, `c4-tailor`. The forge shows current material counts, prerequisites and regional workshop titles. The fixed material caches in each chapter are verified to fund both its patterns without depending on enemy drops; the regional supply recipes were later filled by the V and VI workshop pairs, so fourteen now exist. The two new enemy encounters are ordinary regional foes, not bosses; **no new chapter, ending or V–VII content is implied.**
