# Eclipse of the Veil

**Six playable chapters of an offline, single-player action RPG.** You are an adult courier looking for the sibling whose identity was exchanged for your life. Your old order taught you to deliver a commission without reading it. This time, you decide who is allowed to give the order.

The default story is an **explicitly unofficial, imagined continuation inspired by Inotia 4**. The seven-year interval, new dialogue, plot and proposed resolutions are fan inventions—not official canon. This project is not affiliated with or endorsed by Com2uS and uses no extracted franchise art, music, scripts or code. An original-world narrative build is available below.

**Development checkpoint: 1.7.0.** Chapters I–VI are playable. **Chapter VII, the three full-campaign endings, credits/free roam after the final ending, and the final production-art/audio library remain unfinished.** This is not a completed seven-chapter release or a commercial-quality acceptance claim.

![Actual production title screen](docs/review/checkpoint-1.5.1/title-1280.webp)

## Play

Use the **Eclipse of the Veil** Arena preview, or run locally:

```sh
npm ci
npm run dev          # Node.js 22.12+; binds to 0.0.0.0, permits Arena preview hosts
npm run build        # Strict TypeScript, Vite, fingerprinted offline cache
npm run preview      # Production build; use this for offline testing
```

No account, backend, mandatory environment variable or external asset CDN is required.

- **I — The Broken Seal:** New Game → Begin Prologue, or skip to Lumenford. Dispel the spark, investigate the missing patrol and decide whether to conceal the shard or warn the Crown.
- **II — The Bell Below:** continue through Ashen Pass, or choose Chronicle → Start in Chapter II. The separate quick start provides a level-six hero, four learned skills, Tarek, Lyra and the shard, without inventing the earlier moral choice. Investigate Vesperhold's census and Drowned Archive, then release Caldus from his watch.
- **III — The Ashen Covenant:** finish Iona's Chapter II decision, then take the northern road beyond Vesperhold's wardhall. Investigate Veyra's commission, compare Oren's memory with physical evidence, confront Hadrik and decide how testimony is carried. Then stop the duplicate press from issuing his outstanding orders and hear Veyra’s undertaking.
- **IV — The Channel's Testament:** after the northern conclusion, take the eastern pilgrim road to Aurel Reach. Meet Naima, read the corrected research, hear Lyra's refusal, calibrate a patient-controlled release and face Serev in the Mercy Annex. Protocol custody, working wards and living countersignatures are separate consequences. Test the ordinary ward exits and arrange a staffed hospice or a voluntary convoy; a later repair does not erase earlier interrupted care.
- **V — The War of the Two Oaths:** after the shift book is settled, take the annex's southern service road to the road of the displaced. Read the convoy ledger with Ilan, break the siege on the food road, then enter Greyhaven: read the recovered record, hear Sela's testimony, cut the Covenant sappers' water seals and release the rune-sealed yard. Descend into the Crown detention vault, defeat the Marshal, recover the disposition ledger, and decide whether the war's evidence becomes an **open tribunal** or a **witness council**. Neither verdict resurrects the people the wall counted as structure.

IV, V and VI continue an existing journey; none has a separate quick start. Chapter V's entrance is gated on the completed shift book (q28) and its courtyard door answers the yard seal (q32), never the mission that can only be finished inside the vault. Chapter VI's door leaves the detention vault once the verdict is a written record (q34), so neither chapter can deadlock behind a mission it contains.

III and IV continue an existing journey; neither has a separate quick start. An occupied slot requires confirmation. No save is replaced until entering the world, and backing out of the prologue/recap retains the hero draft.

**Older saves:** finished chapters restore `q11` after `q10`, `q17` after `q16`, and `q22` after `q21`, without resetting the slot or inventing optional decisions. The new `q27` (III) and `q28` (IV) missions are restored unfinished; an existing IV or side-quest tracker is preserved. Save version 1, v0 import, three slots, IndexedDB and the localStorage mirror are preserved. Browser saves are origin-specific: use Pause → Export Save and Load Game → Import Save when changing hostnames.

After the production title says **Offline ready**, the five implemented chapters, installed art, fonts and story can start/resume without a connection. Service workers require HTTPS or localhost. After an update, close old tabs before reopening. Supported browsers may offer Install/Add to Home Screen.

Shrines restore the party and set checkpoints. Spend points in Character and Skillbook. Audio begins muted; enable the original synthesized score/effects in Settings. A separate finished recorded-audio library is still outstanding.

## Controls

### Classic touch HUD

![Actual classic touch HUD, 844×390](docs/review/checkpoint-1.5.1/classic-844x390.webp)

- Fixed circular eight-direction pad at lower left, with deadzone and pointer capture.
- Large contextual button at lower right: a valid selected enemy takes priority; otherwise it interacts nearby or acquires an attack target.
- Six circular quickslots: four skills plus permanent mana/health tonics. Two pages initially expose all six skills. Target cycle, dodge and page switch are separate controls.
- Upper-right party portraits show member level, HP/MP and the controlled character; tap to switch. Upper-left minimap, quest tracker and journey menus remain accessible.
- **Pause → Quickslot Assignments** customizes each member's two pages. Preferences are validated, device-local, keyed by save slot/hero class/member, and do not alter save exports. If storage fails, assignments work for the current session and report that they were not saved.
- Movement and action fingers are independent. Cancel/lost capture, blur, modal entry, death and party switching clear stale input. Skills activate once per contact, not repeatedly while held. Pointer-down activation cannot click through into a newly opened dialogue.
- Auto follows the coarse pointer; Always forces touch controls; Never retains the desktop bar. Portrait, reduced motion and keyboard activation remain available. No forced fullscreen/orientation lock.

[320px portrait](docs/review/mobile/classic-320x568.webp) · [Portrait boss warning with emulated safe areas](docs/review/mobile/boss-safe-area-320x568.webp) · [Shortcut editor](docs/review/mobile/shortcuts-844x390.webp)

### Desktop

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move; left/right arrows turn opening pages |
| Left click | Walk, approach an interaction or engage an enemy |
| Tab / F | Cycle visible targets / auto-attack |
| 1–6 | Use learned skills |
| Space | Dodge in movement/facing direction |
| E | Interact; advance dialogue |
| Q / R | Health / mana tonic |
| I / C / K | Inventory / character / skillbook |
| J / M / P | Journal / map / party |
| F1 / F2 / F3 | Control hero / first / second active companion |
| Esc | Leave dialogue, close a panel or pause |

Movement already runs continuously in the simulation; stale OS key-repeat after a modal cannot restart it. Release and press again to resume.

## Implemented content versus the full work order

| Area | Playable now | Full request |
| --- | --- | --- |
| Campaign | I–VI; **40 main + 12 side quests** | Seven chapters; 46 main + 16 side quests |
| Regions | **20 connected maps** | 23 finished regions |
| Encounters | **35 enemy types; six three-phase bosses** | 41 enemy types; seven bosses |
| Items | **75**, including twelve additive III–IV items, ten Chapter V items and seven Chapter VI items | 86 |
| Classes / party | Six classes, 36 skills, Tarek/Lyra/Veyra with two active companions | Preserved; later narrative resolutions unfinished |
| Economy | Original shops, **fourteen recipes** plus four regional patterns, ten equipment slots, enhancement to +3 | Requested shop/recipe count met; full late-game balance still needed |
| Art | 647 refined-library PNGs; twenty-one integrated touch textures; retained stronger illustrations/scenery | 1,262 production requirements; **none fully human-approved** |
| Audio | Original Web Audio music/effects, mobile unlock/settings | Full original/licensed recorded music, ambience and SFX library unfinished |
| Endings | Local chapter conclusions and persistent consequences | Dawn of Names, The Last Watch, The Silent Crown, credits and completed-save free roam unfinished |

The level cap remains 100, but implemented content covers early progression, not level-100 endgame. Local chapter conclusions are not the final campaign endings.

The two III–IV follow-up missions are not final campaign endings. They add a recall docket and a shift book, neither of which can be sold or consumed; full-bag rewards remain on the ground across travel/reload. Both records are consumed by Chapter V: the recall and the handover are read at the citadel, never recomputed there.

**Chapter V — The War of the Two Oaths** is playable end to end: three new regions (the road of the displaced, the siege of Greyhaven and the Crown detention vault), six main missions from the road wardens to the verdict at the altar of two oaths, two side quests, five native enemies with a three-phase Crown Marshal, ten items, two recipes and stored `public | protected` verdict. Its entrance is a real reciprocal exit from the annex, and its yard seal, vault door and marshal arena are gated by explicit quest records rather than a numeric range.

**Chapter VI — Beyond the Memory** is playable end to end: three new regions (the memory road, the false history of Greyhaven and the memory reliquary), six main missions from the archivist's first road to the roll of remembrance, four native enemies with a three-phase Veil Sovereign, seven items, two recipes and two stored decisions — `ask | preserve` for who must be asked, and `names | silence` for how returns are recorded. It is reached from the detention vault through a real reciprocal exit gated on the finished verdict, it accepts both the public and the protected reading, and neither decision can be replayed or silently defaulted on an imported save.

Two optional III–IV testimony quests, **Six Nights Without Supper** and **The Number They Wrote as Zero**, remain playable: ten regional items, four workshop patterns, four native enemy atlases and two authored workshop features. Their corrections require deliberate ordered inspection and preserve the main chapter decisions. The requested shop and recipe count is now met (fourteen recipes); later-chapter enemy variety, VII and the endings remain outstanding.

![The Mercy Annex running in Phaser](docs/review/checkpoint-1.5.0/annex.webp)

[Naima](docs/review/checkpoint-1.5.0/testament-naima.webp) · [Lyra's refusal](docs/review/checkpoint-1.5.0/testament-lyra.webp) · [Inquisitor phase III](docs/review/checkpoint-1.5.0/testament-inquisitor-phase-three.webp) · [All regions, choices, tests and limitations](docs/REDESIGN_REVIEW.md)

## Original-world edition

```sh
VITE_STORY_EDITION=original npm run build
VITE_STORY_EDITION=original npm run test:e2e
npm run preview
```

This changes displayed continuity to **Kael Veyr, Aelia Venn, Veyrholm, the Ashen Covenant and the Dawn Channel**, with an independent-world notice. Mechanics, IDs and saves are shared. Set the variable at build time; unset it for the explicitly unofficial edition. This option is not a claim of legal clearance or official canon.

## Architecture and compatibility

- **Phaser 3.90:** cached terrain chunks, Y-sorted actors, scenery, physical interactions and cosmetic effects—not a single illustration or DOM-actor mockup.
- **TypeScript simulation:** fixed steps, collision/A*, shared telegraph/damage geometry, skills, status effects and persistent quest events. Art does not determine hit timing, range or damage. Normal desktop movement still cancels desktop chase orders; a deliberate touch attack can coexist with a held stick.
- **React 19:** creation, openings, HUD, dialogue, menus and accessible controls. `ClassicControls.tsx`, `pointerClick.ts` and `shortcuts.ts` implement the new touch input boundary.
- `assetRegistry.ts`, `assetImages.ts` and `SceneAssets.ts` load needed appearances lazily with NEAREST sampling and a bounded 40-image UI cache. Missing optional art falls back without a request loop; hundreds of appearances are not preloaded into GPU memory.
- The four original mechanics snapshots are retained unchanged. Tests isolate the old item/quest/map subset; the documented old-map extension is Vesperhold's northern exit. New III–IV maps/content are additive.
- Save/storage/database names, export filenames and existing quest/item/map identities remain intact. **Do not wholesale-import the proposed campaign JSON:** its III–IV quest numbering conflicts with existing saves. [The implemented compatibility policy](docs/CAMPAIGN_COMPATIBILITY.md) preserves every old quest and adds two distinct follow-up missions. Each chapter now has six main quests without treating an alias as extra completed content; VI–VII remain unimplemented.

## Production-art pipeline

The supplied candidates were not automatically accepted as better art. Stronger existing monster silhouettes, portraits and licensed scenery were retained. Native pixel assets are **programmatically drawn**; the cover/class/chapter illustrations are AI-generated project illustrations, not hand-painted commissions.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-redesign.txt
python validate_assets.py
python validate_expansion_content.py
python -m unittest discover -s tests -p 'test_production_audit.py'
python scripts/production-audit.py --write
python scripts/production-audit.py --release  # Currently BLOCKED, intentionally
```

Current inventory: **827/1,262 target or mapped paths present, 18 runtime-verified, 0 human-approved, 0 complete**. Duplicate/near-copy frames cannot count as completed motion, and changing an image invalidates prior hash-bound acceptance. See [the pipeline contract](docs/PRODUCTION_PIPELINE.md) and [art/story provenance](public/licenses/art-provenance.md).

Builds do **not** regenerate artwork. Selective authoring only:

```sh
node scripts/refine-atlases.mjs --only=oren,executioner
python scripts/author-mobile-ui.py
# Inspect ignored draft output first; add --apply only when intentionally replacing it.
```

Do not blanket-regenerate the refined library. Full equipment overlays, richer directional action clips, Kiyan/Eara atlases/portraits, 36 bespoke VFX strips, remaining regions/cinematics and human art acceptance remain outstanding.

### Licensed pixel-art credits

- [Mountain at Dusk Background](https://opengameart.org/content/mountain-at-dusk-background), Luis Zuno (Ansimuz): adapted opening landscapes.
- [Ninja Adventure Asset Pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack), Pixel-Boy and AAA: local foliage, ground/town tiles and watchbook wood.
- [16x16 DungeonTileset II](https://0x72.itch.io/dungeontileset-ii), 0x72 (Robert Norenberg): local dungeon floor tiles.

These packs are CC0; source records remain in [asset credits](public/licenses/open-pixel-art.md) and [third-party notices](public/licenses/). Their licence is not being reassigned to project-specific or generated art.

## Validation

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite serves the production build on port 4317. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for an existing browser, and `VEILBOUND_SOFTWARE_CANVAS=1` if WebGL acceleration is unavailable. In the restricted workspace, the standard Chromium download repeatedly failed; npm-distributed Chromium 158 and local NSS/NSPR libraries were used without adding a game dependency.

The checkpoint contains **254 unit/contract tests** (including a scripted Chapter V playthrough from the annex road to the stored verdict and a scripted Chapter VI playthrough from the vault door to the written roll), **15 Python production-gate tests**, and **76 browser scenarios**, including fifteen dedicated classic-touch cases, the phone/aftermath scenarios, and Chapter V–VI world captures for all six new regions. It also structurally validates the refined PNG library against its manifest. Exact executed results, build fingerprints and evidence are in [the review](docs/REDESIGN_REVIEW.md) and [capture index](docs/review/evidence.json).

Touch checks cover 844×390, 667×375, 390×844, 320×568 and 1024×600; desktop includes 1280×720 and 1920×1080. CDP multipointer input and emulated safe areas are **not physical Android/iOS tests**. No FPS, thermal/battery or long-session WebGL performance claim is made. Screenshots are actual gameplay evidence, not human aesthetic approval or proof of a continuous human campaign playthrough.

## Deployment

`vercel.json` retains the Vite build, `dist/`, SPA fallback and no-cache service-worker policy. Use Node 22 or newer. No backend or browser-facing localhost service was introduced.

This checkpoint does **not** deploy or promote a remote production release. Before release, intentionally deploy the chosen edition to an HTTPS preview and verify New Game, save/Continue, import/export, Offline ready and a disconnected reload. The production-art gate and unfinished campaign work must not be represented as completed.
