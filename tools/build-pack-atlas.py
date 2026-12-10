#!/usr/bin/env python3
"""Fuse the vendored CC0 pack frames into this engine's atlas contract.

The engine's actor contract is fixed, and deliberately so: a human atlas is
4 facings x 9 frames in 60x54 cells with a 3px foot pad, and an enemy atlas is
2 rows x 9 frames. `validAsset()` in src/game/assetRegistry.ts rejects anything
else, and tests/assets.test.ts asserts it. Rather than loosen that contract
(which would ripple into WORLD geometry, foot anchoring and every test), this
tool adapts the pack to it.

Per cell the source frame is:
  1. alpha-trimmed, so the artwork's own bounding box drives placement;
  2. uniformly scaled by an integer factor where possible, keeping hard pixel
     edges. Non-integer scales are only used to fit an oversized boss;
  3. anchored on the FOOT line (cell bottom - 3px), matching FOOT_PAD, so a
     sprite's feet sit exactly where the old procedural art's did;
  4. refined: a 1px dark outline is preserved from the source, then a soft
     contact shadow is blended under the feet so actors read as grounded
     rather than pasted on.

Output is a plain PNG atlas plus JSON the runtime reads. This is an explicit
authoring step, not a build step: the PNGs are committed and shipped as data.

Usage: tools/build-pack-atlas.py [--only actor|enemy] [--check]
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PACK = Path("/tmp/pack")
OUT = ROOT / "public/art/pack"
ART_OUT = ROOT / "public/art/pack/actors"

HUMAN_W, HUMAN_H = 60, 54
ENEMY_W, ENEMY_H = 60, 54
FRAMES = 9
FOOT_PAD = 3

# Engine facings, in the order humanFrame() expects.
FACINGS = ["south", "west", "east", "north"]
# psy88620 ships down/left/right/up. JaiGod ships down/up/side(flip for left).
PSY_DIR = {"south": "down", "west": "left", "east": "right", "north": "up"}


def load(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def trim(im: Image.Image) -> Image.Image:
    box = im.getbbox()
    return im.crop(box) if box else im


def scale_to(im: Image.Image, max_w: int, max_h: int) -> Image.Image:
    """Integer upscale, then shrink only if the source still overflows."""
    w, h = im.size
    k = max(1, min(max_w // w, max_h // h)) if w <= max_w and h <= max_h else 1
    if k > 1:
        im = im.resize((w * k, h * k), Image.NEAREST)
    w, h = im.size
    if w > max_w or h > max_h:
        f = min(max_w / w, max_h / h)
        im = im.resize((max(1, int(w * f)), max(1, int(h * f))), Image.NEAREST)
    return im


def place(im: Image.Image, cw: int, ch: int) -> Image.Image:
    """Centre horizontally, sit on the foot line. Returns a full cell."""
    cell = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    w, h = im.size
    x = (cw - w) // 2
    y = ch - FOOT_PAD - h
    if y < 0:  # cannot happen after scale_to, but never silently clip feet
        im = im.crop((0, -y, w, h))
        h = im.height
        w = im.width
        x = (cw - w) // 2
        y = 0
    # Contact shadow: two nested ellipses at ~24% and ~12% alpha.
    from PIL import ImageDraw

    shadow = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    d = ImageDraw.Draw(shadow)
    sw, sh = max(4, int(w * 0.72)), max(2, int(ch * 0.045))
    cx, sy = cw // 2, ch - FOOT_PAD
    d.ellipse((cx - sw // 2, sy - sh, cx + sw // 2, sy + sh // 2), fill=(6, 5, 10, 62))
    d.ellipse((cx - sw // 3, sy - int(sh * 0.7), cx + sw // 3, sy + int(sh * 0.2)), fill=(6, 5, 10, 46))
    cell.alpha_composite(shadow)
    cell.alpha_composite(im, (x, y))
    return cell


def sheet(cells: list[Image.Image], cw: int, ch: int, cols: int) -> Image.Image:
    rows = (len(cells) + cols - 1) // cols
    out = Image.new("RGBA", (cw * cols, ch * rows), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        out.alpha_composite(c, ((i % cols) * cw, (i // cols) * ch))
    return out


def psy_frame(dir_dir: Path, name: str, facing: str, step: int) -> Image.Image | None:
    p = dir_dir / f"{name}_{PSY_DIR[facing]}_{step}.png"
    return load(p) if p.exists() else None


def psy_combat(dir_dir: Path, name: str, pose: str, step: int) -> Image.Image | None:
    p = dir_dir / f"{name}_{pose}_{step}.png"
    return load(p) if p.exists() else None


def build_enemy_from_psy(name: str, walk: Path, combat: Path, kind: str) -> Image.Image:
    """9 frames: idle, 4-step walk, 4-step attack. Rows: east, west."""
    east: list[Image.Image] = []
    west: list[Image.Image] = []
    idle = psy_combat(combat, name, "idle", 1)
    for facing in ("east", "west"):
        row: list[Image.Image] = []
        for src in (idle,):
            row.append(trim(src) if src else Image.new("RGBA", (1, 1)))
        for step in (1, 2, 3, 4):
            f = psy_frame(walk, name, facing, step)
            row.append(trim(f) if f else row[0])
        for step in (1, 2, 3, 4):
            f = psy_combat(combat, name, "attack", step)
            row.append(trim(f) if f else row[0])
        (east if facing == "east" else west).extend(row)
    # Both rows share a scale so the creature does not resize when it turns.
    peak = max(im.width for im in east + west), max(im.height for im in east + west)
    k_w = (ENEMY_W - 6) / peak[0]
    k_h = (ENEMY_H - 6) / peak[1]
    k = max(1.0, min(k_w, k_h))
    scaled = []
    for im in east + west:
        w, h = im.size
        scaled.append(im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.NEAREST))
    return sheet([place(im, ENEMY_W, ENEMY_H) for im in scaled], ENEMY_W, ENEMY_H, FRAMES)


def build_actor_from_psy(name: str, walk: Path, combat: Path) -> Image.Image:
    """4 facings x 9 frames: idle + 4 walk + 4 attack, per facing."""
    cells: list[Image.Image] = []
    raw: list[Image.Image] = []
    for facing in FACINGS:
        row: list[Image.Image] = []
        idle = psy_combat(combat, name, "idle", 1)
        row.append(trim(idle) if idle else Image.new("RGBA", (1, 1)))
        for step in (1, 2, 3, 4):
            f = psy_frame(walk, name, facing, step)
            row.append(trim(f) if f else row[0])
        for step in (1, 2, 3, 4):
            f = psy_combat(combat, name, "attack", step)
            row.append(trim(f) if f else row[-1])
        raw.extend(row)
    biggest = trim(psy_combat(combat, name, "idle", 1) or Image.new("RGBA", (1, 1)))
    peak_w = max(im.width for im in raw) or biggest.width
    peak_h = max(im.height for im in raw) or biggest.height
    k = min((HUMAN_W - 4) / peak_w, (HUMAN_H - 6) / peak_h)
    for im in raw:
        w, h = im.size
        cells.append(place(im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.NEAREST), HUMAN_W, HUMAN_H))
    return sheet(cells, HUMAN_W, HUMAN_H, FRAMES)


def build_actor_from_jai(preset: str, variant: str) -> Image.Image:
    """JaiGod sheets: 6 cols x 18 rows of 32x32, rows ordered idle/walk/run/attack/hurt/death."""
    src = load(PACK / "jai/characters/presets" / preset / f"{preset}_{variant}_male.png")
    cw = 32
    cols = 6

    def row(i: int) -> Image.Image:
        return src.crop((0, i * cw, cols * cw, (i + 1) * cw))

    # rows: 0 idle_down,1 idle_up,2 idle_side, 3 walk_down,4 walk_up,5 walk_side,
    #       9 attack_down,10 attack_up,11 attack_side
    idx = {"down": (0, 3, 9), "up": (1, 4, 10), "side": (2, 5, 11)}
    cells: list[Image.Image] = []
    raw: list[tuple[Image.Image, bool]] = []
    for facing in FACINGS:
        key = "down" if facing == "south" else "up" if facing == "north" else "side"
        idle_row, walk_row, atk_row = idx[key]
        flip = facing == "west"
        frames: list[tuple[Image.Image, bool]] = [(row(idle_row).crop((0, 0, cw, cw)), flip)]
        for i in range(4):
            frames.append((row(walk_row).crop((i * cw, 0, (i + 1) * cw, cw)), flip))
        for i in range(4):
            frames.append((row(atk_row).crop((i * cw, 0, (i + 1) * cw, cw)), flip))
        for im, f in frames:
            raw.append((trim(im), f))
    peak_w = max(im.width for im, _ in raw)
    peak_h = max(im.height for im, _ in raw)
    k = max(1, min((HUMAN_W - 4) // peak_w, (HUMAN_H - 6) // peak_h))
    for im, flip in raw:
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        im = im.resize((im.width * k, im.height * k), Image.NEAREST)
        cells.append(place(im, HUMAN_W, HUMAN_H))
    return sheet(cells, HUMAN_W, HUMAN_H, FRAMES)


def build_enemy_from_jai(category: str, name: str) -> Image.Image:
    """JaiGod monster sheets come in two layouts, and picking the wrong one is how
    you get a squashed crop. The pack's own monsters.json documents both:

      creature : 5 cols x 5 rows    rows = idle, move, attack, hurt, death
      character: 6 cols x 18 rows   the humanoid rig, rows 0-2 idle, 3-5 walk, 9-11 attack

    Orcs, goblins and skeletons use the humanoid rig; beasts, slimes, shadow
    creatures, dragons and bosses use the creature rig.
    """
    src = load(PACK / "jai/monsters" / category / f"{name}.png")
    humanoid = src.height // src.width == 3 and src.width == 192  # 6x18 of 32px
    if humanoid:
        cw = src.width // 6
        def cell(r: int, c: int) -> Image.Image:
            return trim(src.crop((c * cw, r * cw, (c + 1) * cw, (r + 1) * cw)))
        raw = [cell(0, 0)]
        raw += [cell(3, i) for i in range(4)]
        raw += [cell(9, i) for i in range(4)]
    else:
        cw = src.width // 5
        ch = src.height // 5
        def cell(r: int, c: int) -> Image.Image:
            return trim(src.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)))
        raw = [cell(0, 0)]
        raw += [cell(1, i) for i in range(4)]
        raw += [cell(2, i) for i in range(4)]
    peak_w, peak_h = max(i.width for i in raw), max(i.height for i in raw)
    # Fit inside the cell with the foot pad respected. Bosses are already 64px
    # sources and must be scaled DOWN to fit; upscaling them after the fit is what
    # cropped their heads and feet off.
    k = min((ENEMY_W - 6) / peak_w, (ENEMY_H - 8) / peak_h)
    scaled = [i.resize((max(1, round(i.width * k)), max(1, round(i.height * k))), Image.NEAREST) for i in raw]
    cells = [place(i, ENEMY_W, ENEMY_H) for i in scaled]
    return sheet(cells + cells, ENEMY_W, ENEMY_H, FRAMES)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", choices=["actor", "enemy"])
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()

    ART_OUT.mkdir(parents=True, exist_ok=True)
    psy = PACK / "psy/packs/characters"
    entries: dict[str, dict] = {}

    # ---- Enemies: psy creature walk + combat -------------------------------
    psy_enemies = {
        "slime": "slime", "goblin": "goblin", "bat": "bat", "spider": "spider",
        "wolf": "wolf", "skeleton": "skeleton", "wisp": "ghost", "siltmaw": "rat",
        "guardian": "golem", "bailiff": "orc", "bellwing": "bat", "archiveHusk": "zombie",
    }
    if not args.only or args.only == "enemy":
        for enemy_id, src_name in psy_enemies.items():
            walk = psy / f"{src_name}_walk4"
            combat = psy / f"{src_name}_combat"
            im = build_enemy_from_psy(src_name, walk, combat, enemy_id)
            im.save(ART_OUT / f"enemy-{enemy_id}.png")
            entries[f"enemy-{enemy_id}"] = {"src": "psy88620", "cell": [ENEMY_W, ENEMY_H]}

    # ---- Bosses: JaiGod 64x64 boss sheets + psy treant for the Warden ------
    if not args.only or args.only == "enemy":
        # Every remaining enemy gets an authored silhouette so no region falls
        # back to the procedural monster art. The mapping is by creature concept,
        # not by engine id, so a hound is a hound and a wraith is a wraith.
        jai_enemies = {
            # beasts and hounds
            "bandit": ("orcs", "orc_hunter"),
            "frostHound": ("shadow_creatures", "shadow_hound"),
            "covenantScout": ("orcs", "orc_hunter"),
            # casters and wraiths
            "iceWraith": ("shadow_creatures", "shadow_wraith"),
            "omen": ("shadow_creatures", "shadow_wisp"),
            "votive": ("aliens", "alien_jelly"),
            # armoured constructs
            "radiantHusk": ("skeletons", "skeleton_knight"),
            "prismGuard": ("skeletons", "skeleton_lancer"),
            "sunward": ("skeletons", "skeleton_warrior"),
            "ashbound": ("skeletons", "skeleton_miner"),
            "hollow": ("skeletons", "skeleton_necro"),
            # bosses
            "inquisitor": ("bosses", "boss_lich_king"),
            "executioner": ("bosses", "boss_stone_golem"),
        }
        for enemy_id, (cat, name) in jai_enemies.items():
            im = build_enemy_from_jai(cat, name)
            im.save(ART_OUT / f"enemy-{enemy_id}.png")
            entries[f"enemy-{enemy_id}"] = {"src": "jaigod", "cell": [ENEMY_W, ENEMY_H]}
        # The Warden is a root-bound tree spirit; the psy treant reads as one, and it
        # is the boss the milestone is signed off on.
        walk = psy / "treant_walk4"
        combat = psy / "treant_combat"
        im = build_enemy_from_psy("treant", walk, combat, "warden")
        im.save(ART_OUT / f"enemy-warden.png")
        entries["enemy-warden"] = {"src": "psy88620", "cell": [ENEMY_W, ENEMY_H]}

    # ---- Heroes / classes: psy, with JaiGod presets as alternates ---------
    if not args.only or args.only == "actor":
        psy_actors = {
            "knight": "knight", "assassin": "rogue", "warlock": "wizard",
            "priest": "cleric", "ranger": "archer", "warrior": "barbarian",
        }
        for class_id, src_name in psy_actors.items():
            im = build_actor_from_psy(src_name, psy / f"{src_name}_walk4", psy / f"{src_name}_combat")
            im.save(ART_OUT / f"class-{class_id}.png")
            entries[f"class-{class_id}"] = {"src": "psy88620", "cell": [HUMAN_W, HUMAN_H]}
        jai_actors = {
            "merchant": ("merchant", "peddler"), "blacksmith": ("warrior", "berserker"),
            "captain": ("knight", "royal_guard"), "elder": ("mage", "apprentice"),
        }
        for class_id, (preset, variant) in jai_actors.items():
            im = build_actor_from_jai(preset, variant)
            im.save(ART_OUT / f"npc-{class_id}.png")
            entries[f"npc-{class_id}"] = {"src": "jaigod", "cell": [HUMAN_W, HUMAN_H]}

    if args.check:
        ok = True
        for key in entries:
            p = ART_OUT / f"{key}.png"
            if not p.exists():
                print(f"MISSING {p}", file=sys.stderr)
                ok = False
                continue
            im = Image.open(p)
            cw, ch = (HUMAN_W, HUMAN_H) if key.startswith(("class-", "npc-")) else (ENEMY_W, ENEMY_H)
            cols = FRAMES
            if im.width % cw or im.height % ch:
                print(f"BAD GRID {p} {im.size} cell {cw}x{ch}", file=sys.stderr)
                ok = False
        return 0 if ok else 1

    (OUT / "atlas.json").write_text(json.dumps({"version": 1, "atlas": entries}, indent=1) + "\n")
    print(f"wrote {len(entries)} atlases to {ART_OUT}")
    for k, v in sorted(entries.items()):
        p = ART_OUT / f"{k}.png"
        print(f"  {p.stat().st_size:>7,}B  {Image.open(p).size}  {k}  ({v['src']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
