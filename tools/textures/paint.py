#!/usr/bin/env python3
"""Paint the game's tiling detail textures with klad.

Each texture is painted stroke by stroke into a .klad drawing, then exported as a PNG to
public/textures/. They are detail maps: near-white, warm-grey marks that multiply over the
game's palette colours, so the palette keeps deciding the hue and the texture adds grain.

Seamless tiling: every stroke that reaches past an edge is painted again shifted by the
canvas size, so marks wrap around from one side to the other.

  python3 tools/textures/paint.py            # all textures
  python3 tools/textures/paint.py wood grass # some

Needs the klad CLI on the path. Deterministic: a fixed seed per texture.
"""

import json
import math
import os
import random
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORK = os.path.join(ROOT, 'tools', 'textures', 'drawings')
OUT = os.path.join(ROOT, 'public', 'textures')
N = 512  # canvas size; textures are square


def hexc(v, tint=(1.0, 0.97, 0.92)):
    """A warm grey of value v (0..1) as #rrggbb."""
    return '#' + ''.join(f'{max(0, min(255, round(255 * v * t))):02x}' for t in tint)


def path_of(points):
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in points)


class Painter:
    def __init__(self, name, background):
        self.name = name
        self.background = background
        self.ops = []

    def stroke(self, points, brush='pencil', size=4, color='#000000', pressure=(0.6, 1, 0.6), taper=None, opacity=None, layer='l1'):
        xs = [p[0] for p in points]
        ys = [p[1] for p in points]
        pad = size * 2
        shifts_x = [0] + ([N] if min(xs) - pad < 0 else []) + ([-N] if max(xs) + pad > N else [])
        shifts_y = [0] + ([N] if min(ys) - pad < 0 else []) + ([-N] if max(ys) + pad > N else [])
        for dx in shifts_x:
            for dy in shifts_y:
                op = {
                    'op': 'stroke',
                    'layer': layer,
                    'brush': brush,
                    'size': size,
                    'color': color,
                    'path': path_of([(x + dx, y + dy) for x, y in points]),
                    'pressure': list(pressure),
                }
                if taper is not None:
                    op['taper'] = list(taper)
                if opacity is not None:
                    op['opacity'] = opacity
                self.ops.append(op)

    def run(self):
        os.makedirs(WORK, exist_ok=True)
        os.makedirs(OUT, exist_ok=True)
        bundle = os.path.join(WORK, f'{self.name}.klad')
        if os.path.exists(bundle):
            subprocess.run(['rm', '-rf', bundle], check=True)
        subprocess.run(['klad', 'new', bundle, '--width', str(N), '--height', str(N), '--background', self.background], check=True, stdout=subprocess.DEVNULL)
        ops = '\n'.join(json.dumps(o) for o in self.ops) + '\n'
        subprocess.run(['klad', 'apply', bundle], input=ops.encode(), check=True, stdout=subprocess.DEVNULL)
        png = os.path.join(OUT, f'{self.name}.png')
        subprocess.run(['klad', 'export', bundle, '--background', '-o', png], check=True, stdout=subprocess.DEVNULL)
        print(f'{self.name}: {len(self.ops)} strokes -> {os.path.relpath(png, ROOT)}')


def wavy(x0, y0, length, angle, amp, freq, phase, steps=24):
    """Points along a gently waving line."""
    ca, sa = math.cos(angle), math.sin(angle)
    pts = []
    for i in range(steps + 1):
        t = i / steps
        d = t * length
        o = amp * math.sin(freq * d + phase)
        pts.append((x0 + ca * d - sa * o, y0 + sa * d + ca * o))
    return pts


def wood():
    """Wood grain running down the texture (along a floor board's length)."""
    rnd = random.Random(11)
    p = Painter('wood', hexc(0.97))
    # Long grain lines, slightly waving, in a few values.
    for i in range(70):
        x = rnd.uniform(0, N)
        p.stroke(wavy(x, -20, N + 40, math.pi / 2, rnd.uniform(2, 7), rnd.uniform(0.01, 0.025), rnd.uniform(0, 6)),
                 brush='pencil', size=rnd.uniform(1.2, 3.2), color=hexc(rnd.uniform(0.78, 0.9)), pressure=(0.4, 0.9, 0.5), taper=(0, 0))
    # Broad soft streaks for colour variation along the board.
    for i in range(14):
        x = rnd.uniform(0, N)
        p.stroke(wavy(x, -30, N + 60, math.pi / 2, 4, 0.012, rnd.uniform(0, 6)), brush='soft', size=rnd.uniform(18, 40),
                 color=hexc(rnd.uniform(0.86, 0.93)), pressure=(0.3, 0.6, 0.3), taper=(0, 0), opacity=0.5)
    # A couple of knots, with the grain bending round them.
    for k in range(2):
        cx, cy = rnd.uniform(60, N - 60), rnd.uniform(60, N - 60)
        for r in (5, 9, 14, 20):
            pts = [(cx + r * 0.7 * math.cos(a), cy + r * 1.6 * math.sin(a)) for a in [j / 20 * 2 * math.pi for j in range(21)]]
            p.stroke(pts, brush='pencil', size=1.6, color=hexc(0.76 + r * 0.004), pressure=(0.7, 0.9, 0.7), taper=(0, 0))
    return p


def wallpaper():
    """A soft nursery wallpaper: paired stripes with small sprigs between them."""
    rnd = random.Random(23)
    p = Painter('wallpaper', hexc(0.98))
    for col in range(4):
        x = col * N / 4
        for dx in (0, 10):
            p.stroke([(x + dx, -10), (x + dx, N + 10)], brush='marker', size=3.5, color=hexc(0.9), pressure=(1, 1, 1), taper=(0, 0))
        # Sprigs: a short stem and three leaves, between the stripes.
        for row in range(4):
            sx = x + N / 8 + 5
            sy = row * N / 4 + (N / 8 if col % 2 else 0) + 20
            p.stroke([(sx, sy + 14), (sx + 2, sy), (sx, sy - 12)], brush='ink', size=2, color=hexc(0.86), pressure=(0.5, 1, 0.4))
            for lx, ly, a in ((-1, 4, -0.9), (1, -2, 0.9), (-1, -8, -0.7)):
                ex, ey = sx + lx * 9, sy + ly - 5 * abs(a)
                p.stroke([(sx, sy + ly), ((sx + ex) / 2 + lx * 2, (sy + ly + ey) / 2 - 2), (ex, ey)], brush='ink', size=4, color=hexc(0.88), pressure=(0.2, 1, 0.1))
            p.stroke([(sx - 1, sy - 15), (sx + 1, sy - 16)], brush='ink', size=5, color=hexc(0.9, (1, 0.9, 0.86)), pressure=(1, 1, 1))
    return p


def weave():
    """Woven rug fabric: short over-under dashes, with a little fluff."""
    rnd = random.Random(37)
    p = Painter('weave', hexc(0.95))
    cell = 16
    for gy in range(N // cell):
        for gx in range(N // cell):
            x, y = gx * cell, gy * cell
            v = rnd.uniform(0.8, 0.9)
            if (gx + gy) % 2 == 0:
                p.stroke([(x + 2, y + cell / 2), (x + cell - 2, y + cell / 2 + rnd.uniform(-1, 1))], brush='chalk', size=8, color=hexc(v), pressure=(0.8, 1, 0.8), taper=(0, 0))
            else:
                p.stroke([(x + cell / 2, y + 2), (x + cell / 2 + rnd.uniform(-1, 1), y + cell - 2)], brush='chalk', size=8, color=hexc(v + 0.04), pressure=(0.8, 1, 0.8), taper=(0, 0))
    for i in range(60):
        x, y = rnd.uniform(0, N), rnd.uniform(0, N)
        a = rnd.uniform(0, math.pi)
        p.stroke([(x, y), (x + 7 * math.cos(a), y + 7 * math.sin(a))], brush='pencil', size=1, color=hexc(0.97), pressure=(0.5, 0.8, 0.3))
    return p


def grass():
    """Lawn: clumps of short blades leaning one way, light and dark."""
    rnd = random.Random(41)
    p = Painter('grass', hexc(0.94, (0.98, 1.0, 0.95)))
    for i in range(26):
        x, y = rnd.uniform(0, N), rnd.uniform(0, N)
        p.stroke([(x - 30, y), (x + 30, y + 5)], brush='soft', size=rnd.uniform(40, 70), color=hexc(rnd.uniform(0.86, 0.92), (0.97, 1.0, 0.93)), pressure=(0.3, 0.5, 0.3), taper=(0, 0), opacity=0.5)
    for i in range(900):
        x, y = rnd.uniform(0, N), rnd.uniform(0, N)
        h = rnd.uniform(7, 15)
        lean = rnd.uniform(1, 5)
        light = rnd.random() < 0.35
        v = rnd.uniform(0.98, 1.0) if light else rnd.uniform(0.78, 0.88)
        p.stroke([(x, y), (x + lean * 0.4, y - h * 0.5), (x + lean, y - h)], brush='ink', size=rnd.uniform(1.6, 2.6), color=hexc(v, (0.96, 1.0, 0.9)), pressure=(1, 0.7, 0.1))
    return p


def stone():
    """Paving: square slabs with soft mottling and fine joints."""
    rnd = random.Random(53)
    p = Painter('stone', hexc(0.95))
    for i in range(40):
        x, y = rnd.uniform(0, N), rnd.uniform(0, N)
        p.stroke([(x, y), (x + rnd.uniform(-20, 20), y + rnd.uniform(-20, 20))], brush='sponge', size=rnd.uniform(30, 60), color=hexc(rnd.uniform(0.86, 0.94)), pressure=(0.4, 0.6, 0.4), opacity=0.6)
    for i in range(150):
        x, y = rnd.uniform(0, N), rnd.uniform(0, N)
        p.stroke([(x, y), (x + 1.5, y + 1)], brush='pencil', size=rnd.uniform(1.5, 3), color=hexc(rnd.uniform(0.75, 0.85)), pressure=(1, 1, 1))
    # Joints: a 2 x 2 grid of slabs, the lines a little uneven.
    for k in range(2):
        c = k * N / 2
        p.stroke(wavy(c, -10, N + 20, math.pi / 2, 1.2, 0.05, k), brush='pencil', size=3, color=hexc(0.7), pressure=(0.8, 1, 0.8), taper=(0, 0))
        p.stroke(wavy(-10, c, N + 20, 0, 1.2, 0.05, k + 2), brush='pencil', size=3, color=hexc(0.7), pressure=(0.8, 1, 0.8), taper=(0, 0))
        p.stroke(wavy(c + 3, -10, N + 20, math.pi / 2, 1.2, 0.05, k), brush='pencil', size=1.5, color=hexc(1.0), pressure=(0.8, 1, 0.8), taper=(0, 0))
        p.stroke(wavy(-10, c + 3, N + 20, 0, 1.2, 0.05, k + 2), brush='pencil', size=1.5, color=hexc(1.0), pressure=(0.8, 1, 0.8), taper=(0, 0))
    return p


TEXTURES = {'wood': wood, 'wallpaper': wallpaper, 'weave': weave, 'grass': grass, 'stone': stone}

if __name__ == '__main__':
    names = sys.argv[1:] or list(TEXTURES)
    for n in names:
        TEXTURES[n]().run()
