"""The four engravings of the tuck box, one to a kind, in the kinds' own colours.

    python3 make-plates.py        needs Pillow, numpy

Reads ../images, writes plates/. Fools and Assassins are turned to face the title.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageOps

HERE = Path(__file__).resolve().parent
KINDS = {  # paper, ink, and a warmer middle for the Merchants, whose gold otherwise goes green
    'assassins': ('#d4d9df', '#1e2530', None), 'lovers': ('#f1d4cb', '#7c241e', None),
    'merchants': ('#f0e1ba', '#684d0e', '#b98d3c'), 'fools': ('#e3d6e6', '#492851', None)}


def plate(kind, source, box=None, flip=False, gamma=.85):
    m = Image.open(HERE.parent / 'images' / source).convert('L')
    if box:
        m = m.crop(box)
    m = m.resize((m.width * 3, m.height * 3), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 90, 2))
    m = ImageOps.autocontrast(m, cutoff=(.5, .5))
    if flip:
        m = ImageOps.mirror(m)
    rgb = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]
    paper, ink, middle = KINDS[kind]
    stops = [(0, rgb(ink))] + ([(.5, rgb(middle))] if middle else []) + [(1, rgb(paper))]
    a = (np.asarray(m, float) / 255) ** gamma
    out = np.stack([np.interp(a, [s[0] for s in stops], [s[1][c] for s in stops]) for c in range(3)], -1)
    Image.fromarray(out.astype('uint8')).save(HERE / 'plates' / (kind + '.jpg'), quality=93)


(HERE / 'plates').mkdir(exist_ok=True)
plate('fools', 'fools2.PNG', flip=True)
plate('assassins', 'square-back.PNG', (25, 635, 335, 1115), flip=True, gamma=.72)
plate('lovers', 'lovers.PNG', (99, 0, 259, 480))
plate('merchants', 'merchants.PNG', (116, 0, 280, 480))
