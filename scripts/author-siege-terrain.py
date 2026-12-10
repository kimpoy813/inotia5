#!/usr/bin/env python3
"""Author the three Chapter V terrain atlases.

Same contract as every shipped region sheet: 5 columns x 13 rows of 16px
swatches in GROUND_ROWS order (grass, path, stone, water, bridge, moss, wall,
slate, snow, abyss, cobbles, marble, grate). Deterministic, no external art.
Run from the repository root:

    .venv/bin/python scripts/author-siege-terrain.py
"""
from pathlib import Path
from random import Random

from PIL import Image

ROWS = ['grass', 'path', 'stone', 'water', 'bridge', 'moss', 'wall', 'slate', 'snow', 'abyss', 'cobbles', 'marble', 'grate']
TILE = 16
OUT = Path('public/art/expansion/terrain')

# One restrained palette per region; three families of material each.
PALETTES = {
    'refugee-road': {
        'grass': ['#4b5d3e', '#566a46', '#3f5136'], 'moss': ['#51684a', '#5c7353', '#455b41'],
        'path': ['#7b6d57', '#887a61', '#6d604c'], 'stone': ['#6f6c60', '#7b7869', '#615f54'],
        'water': ['#2f5d63', '#284f57', '#396a6d'], 'bridge': ['#6e5945', '#7d674f', '#5f4c3a'],
        'wall': ['#3a3b33', '#45473d', '#31322c'], 'slate': ['#5a564b', '#666155', '#4d4a41'],
        'snow': ['#b3b7ad', '#c2c6bb', '#a4a89f'], 'abyss': ['#151b20', '#1c232a', '#101519'],
        'cobbles': ['#5f5a51', '#6b655a', '#524e46'], 'marble': ['#77796f', '#83857a', '#6a6c63'],
        'grate': ['#3c4640', '#48534b', '#323a35'],
    },
    'siege-citadel': {
        'grass': ['#4d4e40', '#585a49', '#424436'], 'moss': ['#505647', '#5b6150', '#444a3d'],
        'path': ['#6f675a', '#7b7263', '#615a4e'], 'stone': ['#6b6b62', '#77776d', '#5d5d55'],
        'water': ['#2b4e58', '#23434c', '#345a62'], 'bridge': ['#655240', '#73604a', '#574536'],
        'wall': ['#565349', '#615d52', '#49463e'], 'slate': ['#5f5a50', '#6b665b', '#524d45'],
        'snow': ['#a9ada4', '#b8bcb2', '#9a9e95'], 'abyss': ['#12171c', '#191f25', '#0e1216'],
        'cobbles': ['#625f56', '#6e6a60', '#55534b'], 'marble': ['#7b7d72', '#87897d', '#6e7066'],
        'grate': ['#3b3d39', '#464844', '#31332f'],
    },
    'crown-prison': {
        'grass': ['#3c4041', '#474b4c', '#323637'], 'moss': ['#41474a', '#4c5356', '#373d40'],
        'path': ['#555960', '#60656b', '#4a4e55'], 'stone': ['#5a5d63', '#65686e', '#4f5258'],
        'water': ['#22323f', '#1b2934', '#2a3d4a'], 'bridge': ['#4a4238', '#564d42', '#3e372f'],
        'wall': ['#33363c', '#3e4147', '#2a2d33'], 'slate': ['#4d5159', '#585c64', '#43474e'],
        'snow': ['#9ba0a5', '#aaafb4', '#8c9196'], 'abyss': ['#0f1216', '#161a1f', '#0b0e11'],
        'cobbles': ['#4c4f55', '#575a61', '#42454b'], 'marble': ['#666b70', '#72777c', '#5b6066'],
        'grate': ['#2f353b', '#3a4046', '#272c31'],
    },
}


def rgb(hexv):
    h = hexv.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def shade(hexv, n):
    h = hexv.lstrip('#')
    return '#' + ''.join(f'{max(0, min(255, int(h[i:i + 2], 16) + n)):02x}' for i in (0, 2, 4))


# Per-material structure: joints, cracks, grain density and accent marks.
STRUCTURE = {
    'grass': ('grain', 0.05), 'moss': ('grain', 0.07), 'path': ('grit', 0.06),
    'stone': ('flag', 0), 'cobbles': ('cobble', 0), 'slate': ('flag', 0),
    'marble': ('vein', 0), 'snow': ('drift', 0.03), 'wall': ('brick', 0),
    'bridge': ('plank', 0), 'grate': ('bar', 0), 'water': ('ripple', 0.04),
    'abyss': ('void', 0.02),
}


def swatch(base, alt, dark, seed, ground):
    style, density = STRUCTURE.get(ground, ('grain', 0.05))
    rgba = lambda h: rgb(h)
    img = Image.new('RGBA', (TILE, TILE), rgba(base))
    px = img.load()
    rng = Random(seed)
    light, mid, deep = rgba(alt), rgba(shade(base, 12)), rgba(dark)
    if style in ('grain', 'grit', 'drift', 'ripple', 'void'):
        for y in range(TILE):
            for x in range(TILE):
                n = rng.random()
                if n < density:
                    px[x, y] = light if rng.random() < 0.45 else deep
    elif style == 'flag':
        # Offset ashlar: two courses of block joints with slight chipping.
        for y in range(TILE):
            for x in range(TILE):
                course = y // 8
                joint = y % 8 == 0 or (x + (4 if course else 0)) % 8 == 0
                if joint:
                    px[x, y] = deep
                elif rng.random() < 0.04:
                    px[x, y] = mid
        for _ in range(4):
            x, y = rng.randrange(2, 14), rng.randrange(2, 14)
            px[x, y] = light
            px[x + 1, y] = light
    elif style == 'brick':
        for y in range(TILE):
            for x in range(TILE):
                row = y // 4
                if y % 4 == 0 or (x + (5 if row % 2 else 0)) % 10 == 0:
                    px[x, y] = deep
                elif rng.random() < 0.05:
                    px[x, y] = mid
    elif style == 'cobble':
        centers = [(3, 3), (11, 4), (6, 11), (13, 12), (2, 13)]
        for y in range(TILE):
            for x in range(TILE):
                near = min(abs(x - cx) + abs(y - cy) for cx, cy in centers)
                px[x, y] = deep if near in (0,) else (mid if near > 4 else px[x, y])
                if near == 0:
                    px[x, y] = deep
                elif near == 1:
                    px[x, y] = rgba(base)
                elif rng.random() < 0.05:
                    px[x, y] = mid
    elif style == 'vein':
        for y in range(TILE):
            for x in range(TILE):
                if rng.random() < 0.03:
                    px[x, y] = mid
        x = 3 + rng.randrange(0, 3)
        for y in range(TILE):
            px[x % TILE, y] = light
            if rng.random() < 0.4:
                x += 1 if rng.random() < 0.5 else -1
    elif style == 'plank':
        for y in range(TILE):
            for x in range(TILE):
                if y % 5 == 0:
                    px[x, y] = deep
                elif rng.random() < 0.05:
                    px[x, y] = mid
        for _ in range(2):
            x, y = rng.randrange(1, 15), rng.randrange(1, 15)
            px[x, y] = deep
            px[x + 1, y] = deep
    elif style == 'bar':
        for y in range(TILE):
            for x in range(TILE):
                if y % 4 == 0 or x % 4 == 0:
                    px[x, y] = rgba(alt)
                else:
                    px[x, y] = rgba(dark)
    return img


def sheet(region):
    pal = PALETTES[region]
    out = Image.new('RGBA', (5 * TILE, len(ROWS) * TILE), (0, 0, 0, 0))
    for row, ground in enumerate(ROWS):
        base, alt, dark = pal[ground]
        for variant in range(5):
            out.paste(swatch(base, alt, dark, hash((region, ground, variant)) & 0xFFFF, ground), (variant * TILE, row * TILE))
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for region in PALETTES:
        path = OUT / f'{region}.png'
        sheet(region).save(path, optimize=True)
        print(f'{path} written')


if __name__ == '__main__':
    main()
