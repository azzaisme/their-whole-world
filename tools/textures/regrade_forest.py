# Regrade the forest kit's palette atlas: orange bark to a walnut brown, lime leaves to a muted green.
# Usage: python3 tools/textures/regrade_forest.py <original kit forest_texture.png> public/models/kaykit/forest/forest_texture.png
import sys, colorsys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
px = im.load()
w, h = im.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if s < 0.2:
            continue
        deg = hh * 360
        if 5 <= deg < 50:  # bark: orange -> brown
            hh = 26 / 360; s *= 0.62; v *= 0.62
        elif 50 <= deg < 160:  # leaves and grass: lime -> sage/leaf green
            hh = (deg * 0.4 + 105 * 0.6) / 360; s *= 0.72; v *= 0.82
        else:
            continue
        r2, g2, b2 = colorsys.hsv_to_rgb(hh, min(1, s), min(1, v))
        px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
im.save(dst, optimize=True)
print('ok', w, h)
