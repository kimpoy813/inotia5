"""Validate both local candidate/refined libraries without regenerating artwork.
Structural success is deliberately NOT production-art approval.
"""
from pathlib import Path
import json
from PIL import Image

ROOT = Path(__file__).resolve().parent
GROUPS = ('human', 'enemy', 'terrain', 'props', 'features', 'items', 'skills', 'effects', 'ui', 'portraits', 'cinematics')
MINIMUM = {
    'redesign': {'human':302, 'enemy':16, 'terrain':8, 'props':66, 'features':60, 'items':36, 'skills':36, 'effects':14, 'ui':1},
    'expansion': {'human':15, 'enemy':25, 'terrain':15, 'props':180, 'items':50, 'portraits':15, 'cinematics':10, 'effects':15},
}

def validate_library(library):
    manifest = json.loads((ROOT / f'public/art/{library}/manifest.json').read_text())
    assert manifest['version'] == 1
    for group, minimum in MINIMUM[library].items():
        assert len(manifest[group]) >= minimum, (library, group, 'original catalog missing')
    paths = set()
    count = 0
    for group in GROUPS:
        for key, entry in manifest.get(group, {}).items():
            url = entry['url']
            assert url.startswith(f'/art/{library}/') and '..' not in url
            assert url not in paths, ('duplicate asset path', url)
            paths.add(url)
            with Image.open(ROOT / 'public' / url.lstrip('/')) as im:
                assert im.mode == 'RGBA', (library, group, key, im.mode)
                assert im.getchannel('A').getbbox(), ('empty image', key)
                if 'frames' in entry:
                    w, h = entry['cell']; frames = entry['frames']
                    rows = entry.get('rows', ['effect'])
                    rows = len(rows) if isinstance(rows, list) else rows
                    assert im.size == (w * frames, h * rows), (key, im.size)
                    for row in range(rows):
                        for frame in range(frames):
                            assert im.getchannel('A').crop((frame*w, row*h, (frame+1)*w, (row+1)*h)).getbbox(), (key, row, frame)
                    if group in ('human', 'enemy'):
                        assert frames == 9 and entry['footPad'] == 3
                        assert rows == (4 if group == 'human' else 2)
                elif group == 'terrain':
                    assert im.size == (80, 208), (key, im.size)
                    assert entry['rows'] == ['grass','path','stone','water','bridge','moss','wall','slate','snow','abyss','cobbles','marble','grate']
                elif group == 'ui':
                    assert im.size == (entry['cell'][0]*entry['columns'], entry['cell'][1]*entry['rows'])
                else:
                    assert list(im.size) == entry['size'], (key, im.size)
            count += 1
    print(f'PASS: {library}: {count} PNGs, local paths, dimensions, RGBA and nonempty cells. Art approval not inferred.')
    return count

if __name__ == '__main__':
    print('Total structurally checked:', sum(validate_library(k) for k in MINIMUM))
