"""Surface textures for the carved world, from Poly Haven CC0 scans plus woven patterns we paint.

usage: python3 -I tools/env/surfaces.py <poly haven texture dir> <out dir>

Grey sets: the scan's colour becomes a grey map (mean about 0.72) so a material colour multiplied
over it keeps its hue while the grain, cracks and grime still show; the normal and AO/rough/metal
maps are copied. Woven sets (the rug, the quilt) are painted here on a weaving grid, with wobble,
fading, dirt and frayed edges, then multiplied by the hessian weave; they borrow its normal map.
Everything is seeded, so a rerun gives the same files.
"""
import math, os, random, sys
from PIL import Image, ImageEnhance, ImageFilter, ImageStat, ImageChops

SRC, OUT = sys.argv[1], sys.argv[2]
SIZE = 1024
GREY = {
    # name: (poly haven id, contrast)
    'grain': ('rough_wood', 1.5),        # weathered, cracked, open grain: floors and furniture
    'fine': ('oak_wood_planks', 1.3),    # tighter grain: the carved figures
    'worn': ('worn_planks', 1.2),        # dirtier, streaked: old boards
    'weave': ('hessian_230', 1.4),       # coarse cloth: baskets, sacking
    'plaster': ('white_plaster_02', 1.6),  # mottled plaster walls
    'rock': ('rock_face_03', 1.3),       # the earth and rock under the floating floor
    'asphalt': ('asphalt_02', 1.3),      # the street
    'paving': ('concrete_pavement', 1.3),  # sidewalks, the school yard, park paths
    'lino': ('old_linoleum_flooring_01', 0.6),  # the hospital floor
    'lawn': ('leafy_grass', 1.5),        # grass with fallen leaves; the season sets its colour
    'leaves': ('forest_leaves_02', 1.4),  # tree crowns and bushes; the season sets their colour
}
# Colour sets keep the scan's own colour (brightness brought to the same mean), for surfaces whose
# life is in their mixed colours: grass with dry patches, bricks of different firings, moss on tiles.
COLOUR = {
    'brick': ('red_brick_03', 1.1),
    'roof': ('clay_roof_tiles_02', 1.1),
    'bark': ('bark_brown_02', 1.2),
}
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


def colour(name, pid, contrast):
    img = Image.open(diffuse(pid)).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS)
    img = ImageEnhance.Contrast(img).enhance(contrast)
    mean = ImageStat.Stat(img.convert('L')).mean[0]
    k = 0.72 * 255 / mean
    img.point(lambda v: max(0, min(255, int(v * k)))).save(os.path.join(OUT, f'{name}_diff.jpg'), quality=88)
    copy_maps(pid, name)


def noise(w, h, scale, seed):
    """Smooth value noise 0..1 at roughly `scale` pixels per blob."""
    rnd = random.Random(seed)
    gw, gh = max(2, int(w / scale) + 2), max(2, int(h / scale) + 2)
    small = Image.new('L', (gw, gh))
    small.putdata([rnd.randrange(256) for _ in range(gw * gh)])
    return small.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(scale / 4))


def weave_over(img, seed, fade=0.3, dirt=0.3, repeat=5):
    """Multiply the hessian weave in (tiled `repeat` times across), then fade and soil it unevenly."""
    w, h = img.size
    tile = Image.open(os.path.join(OUT, 'weave_diff.jpg')).convert('L').resize((w // repeat, w // repeat), Image.LANCZOS)
    weave = Image.new('L', (w, h))
    for y in range(0, h, tile.size[1]):
        for x in range(0, w, tile.size[0]):
            weave.paste(tile, (x, y))
    weave = weave.point(lambda v: int(150 + (v - 184) * 0.7))  # around 0.6..1.0
    img = ImageChops.multiply(img, Image.merge('RGB', [weave] * 3))
    img = img.point(lambda v: min(255, int(v * 1.45)))
    # Faded where the sun and feet have been; grubby in patches.
    f = noise(w, h, 180, seed).point(lambda v: int(v * fade))
    img = Image.composite(Image.new('RGB', (w, h), (225, 210, 185)), img, f)
    dmask = noise(w, h, 120, seed + 1).point(lambda v: int(max(0, v - 120) * dirt * 2))
    img = Image.composite(Image.new('RGB', (w, h), (70, 55, 40)), img, dmask)
    return img


def kilim(seed=3, field=None):
    """A flat-woven rug: borders, stepped diamonds and hooks on a weaving grid, a little crooked."""
    rnd = random.Random(seed)
    W, H, cell = 256, 160, 4  # knots across and down, pixels per knot
    rust, ochre, cream, slate, brown, rose = (150, 78, 58), (180, 136, 74), (214, 198, 168), (88, 104, 116), (76, 54, 42), (160, 104, 92)
    field = field or rust
    grid = [[cream] * W for _ in range(H)]
    cx, cy = W / 2, H / 2

    def band(d, col):
        for y in range(H):
            for x in range(W):
                if min(x, y, W - 1 - x, H - 1 - y) == d:
                    grid[y][x] = col

    for d, col in [(0, brown), (1, brown), (2, rust), (3, rust), (5, ochre), (8, slate), (9, slate)]:
        band(d, col)
    # A running hook border between rows 10 and 18.
    for y in range(H):
        for x in range(W):
            m = min(x, y, W - 1 - x, H - 1 - y)
            if 11 <= m <= 17:
                t = (x + y) % 14
                grid[y][x] = rust if (t < 4 and m in (12, 13, 14)) or (m == 14) else (cream if m != 11 and m != 17 else ochre)
    # The field: a large stepped medallion and smaller diamonds either side.
    def diamond(x0, y0, r, cols):
        for y in range(H):
            for x in range(W):
                dd = abs(x - x0) / 1.6 + abs(y - y0)
                if dd <= r:
                    k = int(dd // 3) % len(cols)
                    grid[y][x] = cols[k]
    for y in range(19, H - 19):
        for x in range(19, W - 19):
            grid[y][x] = field
    diamond(cx, cy, 52, [cream, slate, ochre, rust, brown, cream, rose])
    for sx in (-1, 1):
        diamond(cx + sx * 88, cy, 26, [ochre, cream, slate, brown])
        for sy in (-1, 1):
            diamond(cx + sx * 70, cy + sy * 40, 10, [cream, slate])
    # Hand-woven: each row drifts a knot or two, and a few knots are a different dye lot.
    img = Image.new('RGB', (W * cell, H * cell))
    px = img.load()
    shift = 0
    for y in range(H):
        if rnd.random() < 0.08:
            shift += rnd.choice((-1, 1))
        shift = max(-2, min(2, shift))
        for x in range(W):
            col = grid[y][(x + shift) % W]
            if rnd.random() < 0.04:
                col = tuple(max(0, min(255, c + rnd.randint(-18, 18))) for c in col)
            for j in range(cell):
                for i in range(cell):
                    px[x * cell + i, y * cell + j] = col
    img = img.resize((SIZE, int(SIZE * H / W)), Image.LANCZOS)
    return weave_over(img, seed)


def quilt(seed=5):
    """A patchwork quilt: squares of faded prints with darker seams."""
    rnd = random.Random(seed)
    n = 8
    s = SIZE // n
    cols = [(214, 196, 160), (184, 104, 84), (118, 140, 152), (206, 168, 96), (168, 128, 150), (226, 214, 190), (132, 150, 110)]
    img = Image.new('RGB', (SIZE, SIZE))
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    for j in range(n):
        for i in range(n):
            c = rnd.choice(cols)
            d.rectangle([i * s, j * s, (i + 1) * s, (j + 1) * s], fill=c)
            # a small print in some patches: dots or stripes
            k = rnd.random()
            c2 = tuple(int(v * 0.8) for v in c)
            if k < 0.35:
                for _ in range(14):
                    x, y = i * s + rnd.randrange(s), j * s + rnd.randrange(s)
                    d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=c2)
            elif k < 0.6:
                for y in range(j * s, (j + 1) * s, 16):
                    d.rectangle([i * s, y, (i + 1) * s, y + 5], fill=c2)
            d.rectangle([i * s, j * s, (i + 1) * s - 1, (j + 1) * s - 1], outline=(90, 70, 58), width=3)
    return weave_over(img, seed, fade=0.3, dirt=0.12)


if __name__ == '__main__':
    for name, (pid, contrast) in GREY.items():
        grey(name, pid, contrast)
        print('ok', name)
    for name, (pid, contrast) in COLOUR.items():
        colour(name, pid, contrast)
        print('ok', name)
    for name, fn in (('rug', kilim), ('rug2', lambda: kilim(seed=9, field=(78, 92, 104))), ('quilt', quilt)):
        fn().save(os.path.join(OUT, f'{name}_diff.jpg'), quality=90)
        for key in ('nor', 'arm'):
            # The weave's normal tiled as finely as its colour (5 across).
            src = Image.open(os.path.join(OUT, f'weave_{key}.jpg')).resize((SIZE // 5, SIZE // 5), Image.LANCZOS)
            t = Image.new('RGB', (SIZE, SIZE))
            for y in range(0, SIZE, SIZE // 5):
                for x in range(0, SIZE, SIZE // 5):
                    t.paste(src, (x, y))
            t.save(os.path.join(OUT, f'{name}_{key}.jpg'), quality=90)
        print('ok', name)
