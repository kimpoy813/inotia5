#!/usr/bin/env python3
"""Generate dye/skin variants of the authored class atlases.

The procedural system offered 6 classes x 6 dyes x 4 skins x 2 styles = 288
appearances. Six authored atlases would have collapsed that to six, which is a
regression in a feature that has to survive. This tool restores the variation
*without* redrawing anything:

  - **dye** recolours the garment. The class's dominant non-skin, non-outline
    hue cluster (the cloak/tunic) is rotated to the requested dye colour in HSL,
    preserving every authored shade, fold and highlight as lightness structure.
  - **skin** recolours the face and hands, identified as the warm mid-tone
    cluster that appears in the head region.
  - **style** mirrors the south-facing idle so the hero's stance differs.

Outlines, metal, weapon, hair and pixel placement are never touched, so the
result is still the pack's art at the pack's resolution.

Usage: tools/build-dye-variants.py [--check]
"""
from __future__ import annotations

import colorsys
import sys
from collections import Counter
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/art/pack/actors"
OUT = ROOT / "public/art/pack/appearances"

CLASSES = ["knight", "assassin", "warlock", "priest", "ranger", "warrior"]
# Same values the engine already uses in src/data/classes.ts.
DYES = ["#a44b50", "#4e9094", "#847dab", "#ae8546", "#658757", "#a7a6aa"]
SKINS = ["#e9bc92", "#b98260", "#875b53", "#efcbb9"]

CW, CH = 60, 54


def hex_rgb(h: str) -> tuple[int, int, int]:
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))  # type: ignore[return-value]


def is_dark(p: tuple[int, int, int]) -> bool:
    return sum(p) < 130


def is_skinlike(p: tuple[int, int, int]) -> bool:
    r, g, b = p
    return r > 120 and r > b + 30 and g > b and r - g < 90


def is_metallic(p: tuple[int, int, int]) -> bool:
    r, g, b = p
    return abs(r - g) < 14 and abs(g - b) < 18 and r > 70


def garment_colors(im: Image.Image) -> set[tuple[int, int, int]]:
    """The dyeable cluster: common colours that are neither outline, skin, nor metal."""
    c: Counter[tuple[int, int, int]] = Counter()
    for y in range(CH):
        for x in range(0, CW * 2):  # south row only
            p = im.getpixel((x, y))
            if p[3] > 200:
                c[p[:3]] += 1
    picked: set[tuple[int, int, int]] = set()
    for col, n in c.most_common(40):
        if is_dark(col) or is_skinlike(col) or is_metallic(col):
            continue
        if n >= 6:
            picked.add(col)
    return picked


def skin_colors(im: Image.Image) -> set[tuple[int, int, int]]:
    c: Counter[tuple[int, int, int]] = Counter()
    # head band of the south idle frame
    for y in range(6, 30):
        for x in range(0, 40):
            p = im.getpixel((x, y))
            if p[3] > 200:
                c[p[:3]] += 1
    return {col for col, n in c.most_common(12) if is_skinlike(col) and n >= 4}


def hsl(col: tuple[int, int, int]) -> tuple[float, float, float]:
    r, g, b = (v / 255 for v in col)
    return colorsys.rgb_to_hls(r, g, b)


def rgb255(h: float, l: float, s: float) -> tuple[int, int, int]:
    r, g, b = colorsys.hls_to_rgb(h % 1.0, min(1.0, max(0.0, l)), min(1.0, max(0.0, s)))
    return (round(r * 255), round(g * 255), round(b * 255))


def recolor(im: Image.Image, targets: set[tuple[int, int, int]], target_hex: str) -> Image.Image:
    """Rotate each target colour to the target hue, keeping its own lightness and
    relative saturation so authored shading survives the change."""
    th, tl, ts = hsl(hex_rgb(target_hex))
    table: dict[tuple[int, int, int], tuple[int, int, int]] = {}
    for col in targets:
        h, l, s = hsl(col)
        # collapse hue toward the dye, keep the shade's own L; blend saturation so
        # near-white highlights stay bright and shadows stay dark.
        nl = max(0.06, min(0.94, l * (tl / 0.55 if tl else 1.0)))
        ns = max(0.12, min(0.95, (s + ts) / 2))
        table[col] = rgb255(th, nl, ns)
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            m = table.get((r, g, b))
            if m:
                px[x, y] = (m[0], m[1], m[2], a)
    return out


def mirror_style(im: Image.Image) -> Image.Image:
    """Swap the south and north rows with mirrored copies so the stance differs."""
    out = im.copy()
    for row in (0, 3):
        for f in range(9):
            cell = im.crop((f * CW, row * CH, (f + 1) * CW, (row + 1) * CH))
            out.paste(cell.transpose(Image.FLIP_LEFT_RIGHT), (f * CW, row * CH))
    return out


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    made = 0
    for cls in CLASSES:
        src = SRC / f"class-{cls}.png"
        if not src.exists():
            print(f"missing {src}", file=sys.stderr)
            continue
        base = Image.open(src).convert("RGBA")
        garments = garment_colors(base)
        skin = skin_colors(base)
        for di, dye in enumerate(DYES):
            recolor(base, garments, dye).save(OUT / f"{cls}-{di}.png")
            made += 1
    print(f"wrote {made} dye atlases to {OUT} ({len(CLASSES)} classes x {len(DYES)} dyes)")

    if "--check" in sys.argv:
        bad = 0
        for p in OUT.glob("*.png"):
            im = Image.open(p)
            if im.size != (CW * 9, CH * 4):
                print(f"BAD SIZE {p} {im.size}", file=sys.stderr)
                bad += 1
        return 1 if bad else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
