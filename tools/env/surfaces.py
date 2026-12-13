"""The one surface scan the game still ships: `fine`, the carved figures' tight grain.

usage: python3 -I tools/env/surfaces.py <poly haven texture dir> <out dir>
       (fetch it first: python3 -I tools/env/fetch_ph.py <dir> 1k tex:oak_wood_planks)

The scan's colour becomes a grey map (mean about 0.72) so a material colour multiplied over it
keeps its hue while the grain still shows; its normal and AO/rough/metal maps are copied. It is
used only by the people (Phase D of docs/visual-overhaul.md) and the menu candle's small parts.
Every other surface of the world is hand-painted by tools/paint/paint.py (Phase P).
"""
import os, sys
from PIL import Image, ImageEnhance, ImageStat

SRC, OUT = sys.argv[1], sys.argv[2]
SIZE = 1024
GREY = {'fine': ('oak_wood_planks', 1.3)}
os.makedirs(OUT, exist_ok=True)


def copy_maps(pid, name):
    d = os.path.join(SRC, pid)
    for key in ('nor_gl', 'arm'):
        Image.open(os.path.join(d, f'{pid}_{key}_1k.jpg')).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, f'{name}_{key.split("_")[0]}.jpg'), quality=90)


def diffuse(pid):
    # Poly Haven names the colour map _diff_ for most scans and _diffuse_ for a few.
    for key in ('diff', 'diffuse'):
        p = os.path.join(SRC, pid, f'{pid}_{key}_1k.jpg')
        if os.path.exists(p):
            return p
    raise FileNotFoundError(pid)


def grey(name, pid, contrast):
    diff = Image.open(diffuse(pid)).convert('L').resize((SIZE, SIZE), Image.LANCZOS)
    diff = ImageEnhance.Contrast(diff).enhance(contrast)
    mean = ImageStat.Stat(diff).mean[0]
    diff.point(lambda v: max(0, min(255, int(v * (0.72 * 255) / mean)))).convert('RGB').save(os.path.join(OUT, f'{name}_diff.jpg'), quality=88)
    copy_maps(pid, name)


if __name__ == '__main__':
    for name, (pid, contrast) in GREY.items():
        grey(name, pid, contrast)
        print('ok', name)
