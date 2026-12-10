# Starting Chapter VI without corrupting I–V

**Design contract satisfied in 1.7.0 · 2026-12-09.** This note records the entry rules Chapter VI had to satisfy before it could be called playable. **Status: implemented** in `src/data/chapterSix.ts`, `src/data/maps.ts`, `src/game/model.ts`, `src/game/save.ts` and `src/game/memoryArt.ts`; every obligation below is asserted by `tests/chapter-six.test.ts`. The chapter is measured against this contract, not the reverse.

## Why "the next quest number" is still invalid

Chapter V's lesson holds: `q35` is *not* "the first quest after the vault". The chapter owns its six missions explicitly:

| Chapter | Missions | Owner |
| --- | --- | --- |
| V | `q29`–`q34` | `CHAPTER_MAIN_IDS[5]` in `src/data/aftermath.ts` |
| VI | `q35`–`q40` | `CHAPTER_MAIN_IDS[6]` in `src/data/aftermath.ts` |

`CHAPTER_SIX` in `src/data/chapterSix.ts` is the single source for the missions; `QUESTS` spreads it and `chronicle.ts` names `q40` as the chapter's last mission. No test may derive VI membership by slicing a number.

## Entry rule for `q35` — The Memory Road

`q35` is created only when **all** of the following hold:

| Requirement | Source of truth | Failure behaviour |
| --- | --- | --- |
| Chapters I–V complete | explicit membership via `chapterComplete`, never a numeric range | tracker keeps the last unfinished mission |
| V's verdict is a recorded decision | `c5-verdict ∈ {public, protected}` | an imported value outside that set is dropped by the parser, never defaulted |

Both verdicts are valid keys to VI. The chapter does not prefer the public reading, does not require the crown marshal's flag, and does not read `q34`'s tracker.

The physical door matters as much as the rule: `crown-prison` → `memory-road` is gated on **`q34`**, the mission that produced the verdict. Gating it on `q35` would deadlock exactly as the V vault door would have (see `docs/CHAPTER_V_INTEGRATION.md`); `tests/chapter-six.test.ts` pins the requirement to `q34` so the mistake cannot return.

## The two stored decisions

Like V's verdict, VI's decisions are written once and read from the save:

| Flag | Values | Written by | Consumed by |
| --- | --- | --- | --- |
| `c6-memory-ethic` | `ask \| preserve` | `chooseMemoryEthic()`, reachable from Orla while `q37` is live | `q37`'s completion precondition, the household epilogue, and VII |
| `c6-remembrance` | `names \| silence` | `chooseRemembrance()`, at the reading roll once the Sovereign is cleared | `q40`'s completion precondition, Vesper's and Halden's post-chapter lines, and VII |

Rules that hold for both:

- The choice screen never appears twice. Re-opening the feature says the decision is written; it does not offer a second vote.
- `q37` cannot be reported before the ethic is stored, and `q40` cannot be reported before the roll is written. The reporter's dialogue does not even offer the option.
- The parser drops values outside the two stored options. `restoreMemoryState` deletes a decision whose objective progress is impossible, and deletes a flag with no objective behind it. It never invents a missing decision.
- The decision's own objective is `puzzle`, marked by the chooser — never by dialogue lines the player can dismiss.

## Route contract

| From | Feature | Gate | Arrival |
| --- | --- | --- | --- |
| `crown-prison` | `to-memory` | `q34` (the written verdict) | `memory-road` at (5, 20), on open road |
| `memory-road` | `to-history` | `q35` (the chapter's opening mission) | `false-history` at (27, 33), on the south road |
| `false-history` | `to-reliquary` | `q39` (the borrowed host released) | `memory-reliquary` at (23, 29) |
| `false-history` | `to-road` | — | `memory-road` at (49, 22) |
| `memory-road` | `to-prison` | — | `crown-prison` at (43, 19) |
| `memory-reliquary` | `to-history` | — | `false-history` at (27, 5) |

Every exit has a reciprocal return; the suite fails the build if one is missing. Gates name the mission that *unlocks* the door, never the mission the door starts, so no door can require work that lives behind it.

## Objective placement

Each mission's targets must exist **on its own map**, and the map must be the one the objective names:

| Mission | Map | Targets |
| --- | --- | --- |
| `q35` | `memory-road` | the loom, Halden |
| `q36` | `false-history` | the false household roll, unasked copies (wraiths), the writ, Orla |
| `q37` | `false-history` | the copy's own household, the ethic choice, Mirae |
| `q38` | `false-history` | copied recollection (echoes), the borrowed lens, Bren |
| `q39` | `false-history` | borrowed masks (mimics), the borrowed host, Yesra |
| `q40` | `memory-reliquary` | the reliquary, the reading roll, Vesper |

Two rules follow from this table:

1. **No shared object names across maps.** An earlier draft put `c6-household` on the road *and* in the false history; because `mark()` gates only `kill` by map, reading the road's household would have completed the false history's objective. The road object was renamed and each id now belongs to exactly one mission.
2. **Kill objectives must survive collateral deaths.** Copies can die before their mission starts, and dead actors do not respawn in place while the map stays loaded. That is normal play, not a bug: the map is re-entered (the road's doors are always open) and its spawns return. The play-through test re-enters rather than asking the game to resurrect actors.

## The Sovereign

`c6-veil-sovereign` is a real sixth boss, not a reskinned earlier enemy:

- Three phases (`thresholds: [.66, .32]`) with the duplicating ring, the remembered fan and the collapsing archive sweep.
- Summons `c6-memory-wraith` and `c6-memory-echo`, both VI enemies.
- A bounded arena (`y < 13 × 16`) that excludes every chest, NPC, shrine and the reading roll in the reliquary.
- `c6-sovereign-cleared` is written by the boss's own `cleared` rule; `chooseRemembrance()` refuses to open the roll without it.
- Its prize is empty by design: the guaranteed drops are the chapter's own `c6-oathglass`, `c6-mantle` and memory glass, handled by the ordinary loot path.

## Storage safety

- A 1.6.0 save that stopped at `q34` is a valid journey: it receives `q35` as available work, nothing more. No decision flag is created.
- A 1.6.0 save that stopped earlier never receives `q35`, even though `CHAPTER_PLAN` no longer lists VI.
- `c6-entered` is a visited-record, not a decision; it may be set on arrival and is repaired rather than trusted.
- `c6-yesra-freed` is written where `q39` completes and repaired from the quest state; it is never the only proof of anything.
- Reloading a finished VI save preserves both decisions and all progress, and does not replay a choice screen or re-award a quest.

## Test obligations (all asserted in `tests/chapter-six.test.ts`)

1. VI membership comes from `CHAPTER_MAIN_IDS[6]`, never a numeric range; every objective's map exists.
2. Entry requires I–V completion **and** a stored verdict; both verdicts are valid; an unfinished V journey is refused.
3. A finished V save gains `q35` as available work only; no VI decision exists until the player makes it.
4. Stored decisions round-trip through the parser, reject unknown values, and cannot survive without their objective.
5. `restoreMemoryState` repairs only impossible combinations.
6. Every VI exit is reciprocal; the Sovereign stands inside his arena and every other reliquary feature stands outside it.
7. The whole chapter plays end to end — road, copies, ethic, instrument, mask, roll, boss, epilogue — and a reload keeps every outcome.
8. VI enemies drop VI materials; the memory glass is a real material; the two recipes resolve and quest items are never craftable.

## What VI does **not** claim

- Chapter VII, the three full-campaign endings, credits and free roam after the final ending are still unimplemented. `CHAPTER_PLAN` now holds VII alone, and is marked `planned`.
- The production-art gate remains blocked pending human approval (`manifest.human` records the reviewer, not the agent).
- The recorded-audio library is still incomplete; VI's themes are synthesized like every earlier chapter's.
