"""Bring the 2x renders down to print size and lay out the three orders.

    node build-all.js && python3 finish.py

Writes "../printing files/v3": 900 x 1500 px JPEG, 300 DPI, quality 96, 4:4:4.
The two card backs are unchanged and are copied from v2.
"""
import shutil
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
SRC, FILES = HERE / 'out' / 'cards', HERE.parent / 'printing files'
OUT = FILES / 'v3'
ORDERS = {'deck-': 'agent-deck-60', 'whisper-': 'whisper-deck-22', 'reference-': 'reference-cards'}

count = {}
for png in sorted(SRC.glob('*.png')):
    folder = next(v for k, v in ORDERS.items() if png.name.startswith(k))
    dest = OUT / folder
    dest.mkdir(parents=True, exist_ok=True)
    image = Image.open(png).convert('RGB').resize((900, 1500), Image.LANCZOS)
    image.save(dest / (png.stem + '.jpg'), quality=96, subsampling=0, dpi=(300, 300))
    count[folder] = count.get(folder, 0) + 1
for folder, back in (('agent-deck-60', 'back-deck.jpg'), ('whisper-deck-22', 'back-whisper.jpg')):
    shutil.copy(FILES / 'v2' / folder / back, OUT / folder / back)
assert count == {'agent-deck-60': 60, 'whisper-deck-22': 22, 'reference-cards': 2}, count
print(count)
