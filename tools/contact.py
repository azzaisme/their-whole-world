"""Contact sheet of look-check frames: python3 -I tools/contact.py <dir> <out.jpg> [cols] [names...]

Tiles every PNG in <dir> (or only the named frames, in that order) at half size with its name
underneath, and saves one JPG. Pair a before and an after directory by running it on each.
"""
import os
import sys
from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
names = sys.argv[4:] or sorted(f[:-4] for f in os.listdir(src) if f.endswith('.png'))
W, H, LABEL = 480, 270, 18
rows = (len(names) + cols - 1) // cols
sheet = Image.new('RGB', (cols * W, rows * (H + LABEL)), (40, 40, 40))
draw = ImageDraw.Draw(sheet)
for i, n in enumerate(names):
    x, y = (i % cols) * W, (i // cols) * (H + LABEL)
    p = os.path.join(src, n + '.png')
    if os.path.exists(p):
        sheet.paste(Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS), (x, y))
    draw.text((x + 6, y + H + 3), n, fill=(230, 230, 230))
sheet.save(out, quality=86)
print(out, sheet.size)
