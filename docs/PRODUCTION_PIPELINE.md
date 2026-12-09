# Production asset audit and evidence

**Checkpoint 1.5.0 · 2026-12-09. This pipeline does not certify finished art.**

The governing inventory is `docs/production-assets.json`, pinned to **cebb58ac5231921af2e7979a5a00602106045480**. Its **1,262 requirements** use `group/id` identities: an ID alone is not unique. The earlier expansion data remains proposed content, not evidence of playable chapters.

## Three independent gates

1. **Presence and structure:** a real local file, correct declared dimensions, nonempty alpha/cells, directional coverage and anchors.
2. **Human visual approval:** an identified human reviewer, date, 1× and 2× evidence, rights/source record and the SHA-256 of the exact reviewed file. Agent inspection is recorded separately and cannot satisfy this gate.
3. **Runtime verification:** exact file SHA-256, dated local evidence, actual source consumers and named test cases. A string in CSS, a raw asset count or an available candidate is not enough to claim this was tested.

`complete` requires all three. Re-exporting an image changes its hash and invalidates earlier visual/runtime acceptance. A replacement path or different dimensions needs an explicit `adaptation` rationale. Human/gear rows retain their directional semantics and foot anchor; mappings cannot reduce required frame/directional coverage.

## Commands

```sh
python -m venv .venv
. .venv/bin/activate             # Windows: .venv\Scripts\activate
python -m pip install -r requirements-redesign.txt
python validate_assets.py
python validate_expansion_content.py
python -m unittest discover -s tests -p 'test_production_audit.py'
python scripts/production-audit.py --write
python scripts/production-audit.py --release
```

- `validate_assets.py` inspects **601 refined-library + 325 candidate-expansion PNGs** without regenerating them. It accepts structural validity, not art quality or playable integration.
- `validate_expansion_content.py` validates **15 proposed graybox maps, 40 quest records, 25 enemies and 50 items**. It does not install that data into the runtime.
- `production-audit.py --write` creates `docs/production-status.json`. Missing/unapproved candidates are reported, not silently declared complete.
- `--release` **currently exits 1 deliberately**. An ordinary inventory pass must not be confused with a production-release pass.
- The **15 isolated Python tests** use synthetic fixtures, not genuine human approvals. They cover copied/near-copied motion, copied directions, hidden-RGB tricks, copied files counted twice, stale hashes, missing evidence, unsafe paths/symlinks, metadata regressions and reviewer type.

## Current inventory result

| Gate | Requirements |
| --- | ---: |
| Catalog total | 1,262 |
| Target/mapped file present | 827 |
| Runtime verified | 18 |
| Human approved | 0 |
| Complete | **0** |
| Incomplete | **1,262** |
| Present motion requirements with duplicate/near-copy blockers | 56 |

The eighteen verified mappings are the original mobile UI textures. Their active computed CSS URLs and decoded local images are asserted in the browser suite; screenshots and native inspection sheets are indexed in `docs/review/evidence.json`. **Human acceptance is still pending for all eighteen.**

The 56 motion blockers concern catalog candidates (15 human and 41 enemy entries), not a claim that all other art has passed visual review. Unmapped refined assets are not automatically credited against differently named production requirements. The two Kiyan/Eara south-idle references are indexed static PNGs, not completed atlases.

## Motion is not a file-count exercise

The audit compares visible pixels, ignoring RGB hidden under alpha zero. It reports:

- Exact duplicate cells within a row.
- Near-copy cells with at most 2% of occupied pixels changed.
- Completely copied directional rows for human/gear requirements.
- Identical visible images mapped to more than one distinct final requirement.

These block completion even if an approval field is set. Intended holds should use animation timing/frame references, not extra copies of pixels counted as new motion. The near-copy threshold is conservative: it flags work for revision, not an objective aesthetic score. Passing it cannot establish purposeful gait, anticipation, silhouette quality, aligned equipment, an original composition or professional polish; those remain human-review obligations.

## Manifest record

`public/art/production/manifest.json` is separate from the candidate inventory. Records are keyed by `group/id` and contain:

- `url`, `size` or `metadata`, source/rights and the intended runtime use.
- Optional `adaptation` when mapping a superior existing file instead of the requested path/dimensions.
- `inspection`: agent inspection, its actual evidence and limitations; never substituted for human acceptance.
- `review`: `pending` until a genuine human reviewer supplies the required date, file hash, scales and evidence.
- `runtimeVerification`: `verified` only after the stated source consumers/test cases have actually been exercised, with hash-bound local evidence.

Evidence and consumer paths must be nonempty files inside this repository. Remote links, absolute filesystem paths, traversal and symlink escapes cannot satisfy the gate. Unknown mappings and duplicate catalog keys fail the audit.

## Authoring safety

- Builds do not run art generators.
- `scripts/refine-atlases.mjs` supports `--only` / `--group`; use a small selection and inspect its ignored draft output before explicitly applying it. Do not blanket-regenerate the 601-image library.
- `scripts/author-mobile-ui.py` authors only the eighteen UI frames. Draft output is the default; `--apply` replaces those frames and resets their review records. It must not retain an earlier approval after re-authoring.
- Keep raw drafts, temporary PNG screenshots, downloads, browser caches and build output ignored. Keep only installed artwork, compressed review evidence and its provenance in the patchset.
- Preserve the original-only story edition, stronger existing illustrations/scenery, native anchors, NEAREST sampling and bounded/lazy texture loading.

## Remaining production work

Full Kiyan/Eara animation/portraits, production-quality directional action clips, all equipment overlays, 36 bespoke skill effects, 21 distinct boss phase requirements, 23 complete regional transition sets, remaining portraits/cinematic plates and original audio recordings are **not completed by this pipeline**. Neither existing synthesized audio nor the candidate pack is being described as the requested finished audio/art library. See [the checkpoint review](REDESIGN_REVIEW.md) for the playable boundary and actual QA results.
