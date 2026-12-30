"""Bring the 2x renders down to print size and lay out the three orders.

    node build-all.js && python3 finish.py

Writes "../printing files/v4": 750 x 1125 px JPEG, 300 DPI, quality 96, 4:4:4.
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
SRC, OUT = HERE / 'out' / 'cards', HERE.parent / 'printing files' / 'v4'
ORDERS = {'deck-': 'agent-deck-60', 'back-deck': 'agent-deck-60', 'whisper-': 'whisper-deck-22',
          'back-whisper': 'whisper-deck-22', 'reference-': 'reference-cards'}

count = {}
for png in sorted(SRC.glob('*.png')):
    folder = next(v for k, v in ORDERS.items() if png.name.startswith(k))
    dest = OUT / folder
    dest.mkdir(parents=True, exist_ok=True)
    image = Image.open(png).convert('RGB').resize((750, 1125), Image.LANCZOS)
    image.save(dest / (png.stem + '.jpg'), quality=96, subsampling=0, dpi=(300, 300))
    count[folder] = count.get(folder, 0) + 1
assert count == {'agent-deck-60': 61, 'whisper-deck-22': 23, 'reference-cards': 2}, count
print(count)
