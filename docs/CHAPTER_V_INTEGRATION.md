# Starting Chapter V without corrupting III–IV

**Design contract for the next implementation increment · 2026-12-09.** Chapter V is not playable in the current build. `q29` is deliberately undefined, unstarted and unshown. This note records the entry rules the data and tests must satisfy, so the chapter cannot be faked with a numeric shortcut.

## Why a numeric rule is invalid

The pinned campaign kit proposes III as `q17`–`q22` and IV as `q23`–`q28`. The shipped game preserves III as `q17`–`q21` plus `q27`, and IV as `q22`–`q26` plus `q28`. Therefore:

- `q22` is the **Chapter IV admission**, not a Chapter III ending.
- `q27` and `q28` are genuine extra missions appended to III and IV; they are not aliases of `q22`/`q23`.
- Any check such as `Number(id.slice(1)) >= 27` would confuse chapters, skip work and mis-read legacy saves.
- Chapter ownership must come from the explicit tables in `src/data/aftermath.ts`. The existing `advanceTo` helper already rejects `last > 26` for this reason.

## Entry rule for `q29` — War of the Two Oaths

`q29` may be created only when **all** of the following are true:

| Requirement | Source of truth | Failure behaviour |
| --- | --- | --- |
| Chapters I–IV complete | explicit membership, not a numeric range | retain the last unfinished mission's tracker; do not fabricate completion |
| IV local conclusion committed | `q26` done with one of `testament-custody = commons \| escrow` | an imported value outside that set is unknown, never defaulted |
| IV handover committed | `q28` done with `testament-handover = stay \| convoy` | waiting at Naima, not an automatic choice |
| III recall committed | `q27` done with `covenant-recall = public \| quiet` | the job board keeps it outstanding; no silent recall |

The genuine v1 save restorations (`q10→q11`, `q16→q17`, `q21→q22`) must remain untouched. A save that has finished IV but not the two additional missions is a **valid older journey**: it receives the unfinished entries, not invented decisions.

## Consequences that must survive into V

These are already stored and must be consumed rather than recomputed at chapter entry:

- `covenant-trust` (`trust | distance`), `covenant-proof` (`verified | borrowed`), `covenant-witness` (`free | sealed`), `witness-backed` (derived).
- `sanctuary-route` (`witness | writ | service`), `testament-method` (`relay | sever`), `testament-custody` (`commons | escrow`), `testament-safe`, `testament-accountable`.
- `covenant-recall` (`public | quiet`) and `covenant-recall` receipts; `testament-handover` (`stay | convoy`) and `handover-ward-ready`, which is a contemporaneous snapshot, not a live recomputation.
- Protected relics `recall-docket` and `handover-book`, which must remain unsellable, undroppable and unconsumable.

Repairing a pump after the handover may change the present situation but must **not** rewrite the earlier care snapshot. The same rule applies to testimony: a later correction does not make a sealed account voluntary.

## Route contract for the first V map

- The proposed `synod-lab` return must be a real reciprocal exit to the shipped `annex`, not a renamed region.
- `q30` (second V map) and `q32` (V boss map) gates need explicit, physical features and tests. Reusing `spawn('inquisitor')`-style placement is not enough; the arrival point must be walkable and the gate must be inspectable.
- The three planned V–VII endings must not be advertised until their choice screens, crediting and completed-save free roam are actually built.
- Every new map must pass the existing reachability validator and its key features must be reachable without a boss gate being prematurely open.

## Test obligations before any V claim

1. A completed IV journey without `q27`/`q28` keeps both outstanding and does not start `q29`.
2. All explicit membership combinations of `q27`/`q28` completion start `q29` exactly once, preserving the active tracker of unrelated side quests.
3. Imported invalid flag values are dropped by the parser, and chapter entry never invents a default decision.
4. Each consequence pair changes visible V dialogue/journal text and a concrete later cost or benefit; assertions must check stored values, not only prose presence.
5. The new maps' features are open, reachable and correctly gated; the entrance and return exits are reciprocal.
6. Both story editions build and run the full browser suite, and the production-art gate remains honestly blocked until real art is approved.

## Deliberately out of scope here

No V map, quest, enemy, item, audio or ending is added by this document. No test may treat this contract as evidence that V exists.
