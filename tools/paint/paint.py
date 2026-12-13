"""Hand-painted surface textures for the world: a toy set, not a photograph (docs/overhaul/phase-p.md).

usage: python3 -I tools/paint/paint.py [out dir] [names...]
       (default out dir public/textures/painted; default every surface)

Every surface is painted here the way a toy-maker paints a wooden toy town: broad soft brush
tones that settle into gentle plateaus, simple painted motifs (brick courses with soft rounded
mortar, rows of rounded roof tiles, flat staggered shingles, planks with lazy grain swirls, grass dabs, leaf dabs, woven
rugs, a patchwork quilt), a light painted edge on top and soft shade below, and a little honest
wear (pale scuffs, never dirt). No photographs, no grit, no cracks, no stains.

Each surface writes three maps, the same set the world's materials already take:
  <name>_diff.png  colour, sRGB. Grey sets (mean 0.72) take their colour from LOOK; the rugs and
                   the quilt carry their own colours.
  <name>_nor.png   normal map, linear, OpenGL convention (green up), gentle.
  <name>_arm.png   linear: R ambient occlusion, G roughness, B metalness (0).
Everything tiles (all filtering wraps) and is seeded: a rerun writes the same files. The mean of
each roughness map is printed; LOOK.carve.roughMean holds them.
"""
import math
import os
import sys

import numpy as np
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/textures/painted'
ONLY = sys.argv[2:]
LEVEL = 0.72  # mean brightness of every grey set (sRGB), as the old scans had


# ---- Helpers (all periodic, so every map tiles) -------------------------------------------------

def blur(a, sx, sy=None):
    """Gaussian blur with wrap-around, sx/sy in pixels (sy along rows)."""
    sy = sx if sy is None else sy
    h, w = a.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * (math.pi ** 2) * ((fx * sx) ** 2 + (fy * sy) ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def noise(S, sx, seed, sy=None):
    """Smooth periodic noise, zero mean, unit deviation."""
    r = np.random.default_rng(seed)
    n = blur(r.standard_normal((S, S)), sx, sy)
    return (n - n.mean()) / (n.std() + 1e-9)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def plateaus(x, n=4, soft=0.22):
    """Soft posterise: a smooth field settles into n painted tones with soft edges between them."""
    y = x * n
    f = np.floor(y)
    return (f + smoothstep(0.5 - soft, 0.5 + soft, y - f)) / n


def unit(x):
    lo, hi = x.min(), x.max()
    return (x - lo) / (hi - lo + 1e-9)


def dab(canvas, S, cx, cy, L, W, ang, val, shape='ellipse', alpha=1.0, height=None, hval=1.0):
    """Paint one soft dab (an ellipse, a grass blade or a leaf) over canvas, wrapping at the edges.
    val is a number or a function of (u, v) across the dab (u along it, v across, both -1..1)."""
    R = int(math.ceil(max(L, W))) + 2
    ax = np.arange(-R, R + 1)
    X, Y = np.meshgrid(ax + (cx - int(cx)), ax + (cy - int(cy)))
    c, s = math.cos(ang), math.sin(ang)
    u = (X * c + Y * s) / L
    v = (-X * s + Y * c) / W
    if shape == 'blade':  # a tapered blade from its root (u = -1) to its tip (u = 1)
        t = (u + 1) / 2
        half = np.clip(1 - t, 0, 1) ** 0.7
        a = smoothstep(-0.02, 0.08, t) * smoothstep(1.0, 0.9, t) * smoothstep(half + 0.15, half - 0.15, np.abs(v))
    elif shape == 'leaf':  # almond: pointed at both ends
        half = np.sqrt(np.clip(1 - u * u, 0, 1))
        a = smoothstep(half + 0.12, half - 0.12, np.abs(v)) * smoothstep(1.0, 0.92, np.abs(u))
    else:
        d = u * u + v * v
        a = smoothstep(1.0, 0.55, d)
    a = a * alpha
    rows = (int(cy) + ax) % S
    cols = (int(cx) + ax) % S
    ix = np.ix_(rows, cols)
    vv = val(u, v) if callable(val) else val
    canvas[ix] = canvas[ix] * (1 - a) + vv * a
    if height is not None:
        hv = hval(u, v) if callable(hval) else hval
        height[ix] = height[ix] * (1 - a) + hv * a
    return a


def normal_map(h, strength):
    """Normals from a height field (pixels of height per pixel of run x strength), OpenGL: +y up."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / 2  # up the image is +v
    n = np.stack([-dx * strength, -dy * strength, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n


def cavity(h, radius, k):
    """A soft painted occlusion: how far a point lies below its surroundings, gently."""
    c = np.clip(blur(h, radius) - h, 0, None)
    c = c / (c.max() + 1e-9)
    return 1 - k * c


def level(img, mean=LEVEL):
    return img * (mean / img.mean())


def save(name, diff, h, strength, rough, ao=None):
    """Write the three maps. diff is HxW (grey) or HxWx3 (colour), 0..1 sRGB."""
    os.makedirs(OUT, exist_ok=True)
    d = np.clip(diff, 0, 1)
    if d.ndim == 2:
        d = np.repeat(d[..., None], 3, -1)
    Image.fromarray(np.round(d * 255).astype(np.uint8)).save(os.path.join(OUT, f'{name}_diff.png'), optimize=True)
    n = normal_map(h, strength)
    Image.fromarray(np.round((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(os.path.join(OUT, f'{name}_nor.png'), optimize=True)
    S = h.shape[0]
    ao = np.ones((S, S)) if ao is None else ao
    r = np.clip(rough, 0, 1) if np.ndim(rough) else np.full((S, S), rough)
    arm = np.stack([np.clip(ao, 0, 1), r, np.zeros((S, S))], -1)
    Image.fromarray(np.round(arm * 255).astype(np.uint8)).save(os.path.join(OUT, f'{name}_arm.png'), optimize=True)
    lum = d @ np.array([0.2126, 0.7152, 0.0722])
    print(f'{name:8s} {S}px  mean {lum.mean():.3f}  rough mean {r.mean():.2f}  ao min {ao.min():.2f}')


def rng(seed):
    return np.random.default_rng(seed)


# ---- Ground --------------------------------------------------------------------------------------

def lawn():
    """Painted lawn: soft patches of tone, then stylised grass dabs, light and dark, laid over."""
    S, R = 512, rng(101)
    img = 0.72 + 0.045 * (plateaus(unit(noise(S, 50, 1)), 4) - 0.5) * 2
    h = np.zeros((S, S))
    for _ in range(2600):
        tone = R.choice([0.11, 0.05, -0.06, -0.02], p=[0.35, 0.25, 0.25, 0.15])
        x, y = R.uniform(0, S, 2)
        base = img[int(y) % S, int(x) % S]
        ang = -math.pi / 2 + R.normal(0, 0.35)
        L = R.uniform(7, 11)
        # each blade a touch lighter at its tip: a painted highlight
        dab(img, S, x, y, L, R.uniform(1.6, 2.3), ang, lambda u, v, b=base + tone: b + 0.03 * (u + 1) / 2, shape='blade', alpha=0.85, height=h, hval=lambda u, v: 0.5 + 0.5 * (u + 1) / 2)
    img = blur(img, 0.5)
    h = blur(h, 1.2)
    save('lawn', level(img), h, 1.2, 0.86 + 0.04 * noise(S, 20, 3) * 0.5, cavity(h, 3, 0.25))


def asphalt():
    """A quiet toy road: smooth, a broad soft swell of tone and a fine painted stipple. No cracks."""
    S, R = 512, rng(102)
    img = 0.72 + 0.02 * (plateaus(unit(noise(S, 70, 4)), 3) - 0.5) * 2 + 0.009 * noise(S, 0.9, 5)
    h = 0.3 * noise(S, 1.0, 6)
    for _ in range(500):
        x, y = R.uniform(0, S, 2)
        dab(img, S, x, y, R.uniform(1.5, 2.6), R.uniform(1.2, 2.0), R.uniform(0, math.pi), img[int(y), int(x)] + R.choice([0.035, -0.02]), alpha=0.5)
    save('asphalt', level(blur(img, 0.4)), h, 0.6, 0.84, cavity(h, 2, 0.1))


def paving():
    """Pale painted concrete: broad soft brush tones and a few calm trowel sweeps (slabs are geometry)."""
    S, R = 512, rng(103)
    img = 0.72 + 0.03 * (plateaus(unit(noise(S, 45, 7)), 4) - 0.5) * 2 + 0.008 * noise(S, 1.2, 8)
    h = 0.3 * noise(S, 1.5, 9)
    for _ in range(45):
        x, y = R.uniform(0, S, 2)
        dab(img, S, x, y, R.uniform(40, 80), R.uniform(10, 18), R.uniform(0, math.pi), lambda u, v, b=img[int(y), int(x)]: b + 0.02 * (1 - v * v), alpha=0.5)
    save('paving', level(blur(img, 0.6)), h, 0.6, 0.86, cavity(h, 2, 0.08))


def gravel():
    """A painted gravel path: little round pebbles, each lit on its upper side, close together."""
    S, R = 512, rng(104)
    img = np.full((S, S), 0.66)
    h = np.zeros((S, S))
    for _ in range(4200):
        x, y = R.uniform(0, S, 2)
        r = R.uniform(4, 7.5)
        b = R.uniform(0.68, 0.8)
        dab(img, S, x, y, r, r * R.uniform(0.7, 0.95), R.uniform(0, math.pi), lambda u, v, b=b: b + 0.05 * (-v * 0.6 - u * 0.4) * 0.8, height=h, hval=lambda u, v: 1 - 0.6 * (u * u + v * v))
    img = blur(img, 0.6)
    h = blur(h, 1.0)
    save('gravel', level(img), h, 1.0, 0.88, cavity(h, 3, 0.25))


def rock():
    """Painted stone (garden stones, tyres, castors): soft rounded tone patches, no fractures."""
    S, R = 512, rng(105)
    img = 0.72 + 0.06 * (plateaus(unit(noise(S, 22, 10) + 0.5 * noise(S, 60, 11)), 5) - 0.5) * 2
    h = blur(img, 3)
    for _ in range(120):
        x, y = R.uniform(0, S, 2)
        dab(img, S, x, y, R.uniform(10, 24), R.uniform(6, 12), R.uniform(0, math.pi), img[int(y), int(x)] + 0.04, alpha=0.5)
    save('rock', level(blur(img, 0.8)), h, 3.0, 0.82, cavity(h, 6, 0.15))


# ---- Building ------------------------------------------------------------------------------------

def brick():
    """Brick courses painted with soft rounded mortar: each brick lit along its top, gently shaded
    below, a little tone of its own; a few pale scuffs on corners. 14 courses x 5 bricks per tile."""
    S, R = 512, rng(106)
    rows, per = 14, 5
    y, x = np.mgrid[0:S, 0:S].astype(float)
    # a hand-painted wobble in the lines
    x = x + 1.2 * noise(S, 18, 12)
    y = y + 1.0 * noise(S, 18, 13)
    rh, bw = S / rows, S / per
    row = np.floor(y / rh) % rows
    xs = x + (row % 2) * bw / 2
    col = np.floor(xs / bw) % per
    ly = (y / rh) % 1 * rh  # 0 top .. rh
    lx = (xs / bw) % 1 * bw
    mortar = 2.6
    # distance inside the brick from its edge, corners rounded
    dx = np.minimum(lx, bw - lx) - mortar
    dy = np.minimum(ly, rh - ly) - mortar
    rc = 5.0
    inside = np.where((dx < rc) & (dy < rc), rc - np.hypot(np.clip(rc - dx, 0, None), np.clip(rc - dy, 0, None)), np.minimum(dx, dy))
    face = smoothstep(-0.5, 2.5, inside)
    tone = R.uniform(-0.035, 0.035, (rows, per))
    scuff = R.random((rows, per)) < 0.14
    btone = tone[row.astype(int), col.astype(int)]
    brickv = 0.68 + btone + 0.035 * (0.5 - ly / rh) * 2 * 0.6 + 0.012 * noise(S, 5, 14)
    # the painted edge: a light line along each brick's top, soft shade along its foot
    brickv += 0.03 * smoothstep(5, 0, np.abs(ly - mortar - 2.2)) - 0.03 * smoothstep(6, 0, rh - mortar - ly)
    # scuffs: a pale soft spot at a top corner of a few bricks
    sc = scuff[row.astype(int), col.astype(int)]
    corner = np.exp(-((np.minimum(lx, bw - lx) - 4) ** 2 + (ly - 4) ** 2) / 60)
    brickv += 0.06 * corner * sc
    mortarv = 0.86 + 0.01 * noise(S, 3, 15)
    img = mortarv * (1 - face) + brickv * face
    h = blur(face, 1.0)
    save('brick', level(blur(img, 0.5)), h, 2.0, 0.84 - 0.04 * face, cavity(h, 3, 0.3))


def roof():
    """Rows of rounded clay tiles, painted: each tile paler toward its rounded lower edge, a soft
    shadow where it overlaps the row below. 10 rows x 8 tiles per tile of texture, v up the slope."""
    S, R = 512, rng(107)
    rows, per = 10, 8
    y, x = np.mgrid[0:S, 0:S].astype(float)
    x = x + 0.8 * noise(S, 20, 16)
    rh, tw = S / rows, S / per
    row = np.floor(y / rh) % rows
    xs = x + (row % 2) * tw / 2
    col = np.floor(xs / tw) % per
    ly = (y / rh) % 1  # 0 at the top of the row (up the roof) .. 1 at its lower edge
    lx = (xs / tw) % 1
    # the lower edge rounds off at the corners: inside the tile if above the rounded edge
    rc = 0.28
    cx = np.clip(np.abs(lx - 0.5) - (0.5 - rc), 0, None) / rc  # 0 in the middle, 1 at the side
    edge = 1 - 0.32 * (1 - np.sqrt(np.clip(1 - cx * cx, 0, 1)))  # where the tile ends, as ly
    gap = 0.035
    side = smoothstep(gap, gap + 0.03, np.minimum(lx, 1 - lx))
    body = smoothstep(edge, edge - 0.04, ly) * side
    tone = R.uniform(-0.03, 0.03, (rows, per))
    tv = tone[row.astype(int), col.astype(int)]
    tile = 0.64 + tv + 0.13 * ly ** 1.3 + 0.03 * smoothstep(edge - 0.12, edge - 0.04, ly) * smoothstep(edge, edge - 0.03, ly)
    tile += 0.01 * noise(S, 4, 17)
    # under the rounded edge: the next row down, in the tile's soft shadow
    img = tile * body + 0.6 * (1 - body)
    h = body * (0.4 + 0.6 * ly)
    save('roof', level(blur(img, 0.6)), blur(h, 1.0), 3.0, 0.86, cavity(blur(h, 1.0), 3, 0.3))


def shingle():
    """Rows of flat shingles, painted: square-cut tabs staggered half a tab row to row, a narrow
    slot between tabs, each row's lower edge casting a soft shadow on the row below, a faint
    granular stipple and a little tone per tab. 9 rows x 6 tabs per tile of texture, v up the
    slope (as roof). Grey (mean near the others); the roof's colour comes from LOOK."""
    S, R = 512, rng(111)
    rows, per = 9, 6
    y, x = np.mgrid[0:S, 0:S].astype(float)
    x = x + 0.6 * noise(S, 24, 21)
    rh, tw = S / rows, S / per
    row = np.floor(y / rh) % rows
    xs = x + (row % 2) * tw / 2
    col = np.floor(xs / tw) % per
    ly = (y / rh) % 1  # 0 at the top of the row (up the roof) .. 1 at its lower edge
    lx = (xs / tw) % 1
    slot = smoothstep(0.012, 0.03, np.minimum(lx, 1 - lx))  # the narrow cut between tabs
    tone = R.uniform(-0.035, 0.035, (rows, per))
    tv = tone[row.astype(int), col.astype(int)]
    tab = 0.74 + tv + 0.05 * ly  # a touch paler toward the exposed lower edge
    tab -= 0.12 * smoothstep(0.22, 0.0, ly)  # in the shadow of the row above
    tab += 0.04 * smoothstep(0.9, 0.98, ly) * smoothstep(1.0, 0.985, ly)  # the lit cut edge
    tab += 0.012 * noise(S, 1.2, 22) + 0.006 * noise(S, 6, 23)  # granules, soft
    img = tab * slot + 0.5 * (1 - slot)
    h = slot * (0.3 + 0.7 * ly)
    save('shingle', level(blur(img, 0.5)), blur(h, 0.8), 2.2, 0.9, cavity(blur(h, 1.0), 3, 0.3))


def plaster():
    """Soft painted plaster (walls and every smooth painted thing): broad brushed tones in gentle
    plateaus and a few wide trowel sweeps, almost flat."""
    S, R = 512, rng(108)
    img = 0.72 + 0.01 * (plateaus(unit(noise(S, 70, 18)), 4) - 0.5) * 2 + 0.003 * noise(S, 1.5, 19)
    h = 0.4 * noise(S, 10, 20)
    for _ in range(40):
        x, y = R.uniform(0, S, 2)
        dab(img, S, x, y, R.uniform(60, 100), R.uniform(18, 30), R.uniform(0, math.pi), lambda u, v, b=img[int(y), int(x)]: b + 0.006 * (1 - v * v), alpha=0.5)
    save('plaster', level(blur(img, 1.0)), h, 0.25, 0.9)


def lino():
    """The hospital floor: calm painted tiles in two close tones with soft pale grout, a faint sheen
    at each tile's upper corner. 6 x 6 tiles per tile of texture."""
    S = 512
    n = 6
    y, x = np.mgrid[0:S, 0:S].astype(float)
    t = S / n
    i, j = np.floor(x / t), np.floor(y / t)
    lx, ly = (x / t) % 1 * t, (y / t) % 1 * t
    d = np.minimum(np.minimum(lx, t - lx), np.minimum(ly, t - ly))
    face = smoothstep(0.6, 3.0, d)
    chk = ((i + j) % 2)
    tv = 0.715 + 0.03 * (chk - 0.5) + 0.006 * noise(S, 12, 21)
    tv += 0.025 * np.exp(-((lx - t * 0.28) ** 2 + (ly - t * 0.28) ** 2) / (2 * (t * 0.22) ** 2))
    img = tv * face + 0.77 * (1 - face)
    save('lino', level(blur(img, 0.5)), blur(face, 1.0), 1.0, 0.45, cavity(blur(face, 1), 2, 0.08))


# ---- Wood ----------------------------------------------------------------------------------------

def wood(name, seed, period, amp, knots, scuffs, rough, S=512):
    """Painted-toy wood: lazy soft grain lines along v (vertical in the image), swirling round a
    few knots, long soft streaks of tone, pale scuffs where hands and feet have worn it."""
    R = rng(seed)
    y, x = np.mgrid[0:S, 0:S].astype(float)
    xw = x + 9 * noise(S, 22, seed + 1, 110) + 3 * noise(S, 6, seed + 2, 40)
    phase = xw / period
    for _ in range(knots):
        kx, ky = R.uniform(0, S, 2)
        rx, ry = R.uniform(10, 18), R.uniform(26, 44)
        # distance with wrap
        ddx = (x - kx + S / 2) % S - S / 2
        ddy = (y - ky + S / 2) % S - S / 2
        e = (ddx / rx) ** 2 + (ddy / ry) ** 2
        # the lines bow round the knot and close into soft rings at its heart
        phase += 1.6 * np.exp(-e / 3) + 0.9 * np.sqrt(e) * np.exp(-e / 4)
    # the period divides S, so the lines stay periodic across the tile
    line = 0.5 + 0.5 * np.cos(2 * math.pi * phase)
    lines = smoothstep(0.62, 0.95, line)
    img = 0.72 - amp * lines + 0.03 * noise(S, 10, seed + 3, 140) + 0.012 * noise(S, 2, seed + 4, 18)
    img += 0.015 * (plateaus(unit(noise(S, 30, seed + 5, 160)), 3) - 0.5) * 2
    for _ in range(scuffs):
        sx, sy = R.uniform(0, S, 2)
        dab(img, S, sx, sy, R.uniform(30, 60), R.uniform(8, 14), math.pi / 2 + R.normal(0, 0.1), lambda u, v, b=img[int(sy), int(sx)]: b + 0.035 * (1 - u * u), alpha=0.6)
    h = -lines * 0.6 + 0.3 * noise(S, 8, seed + 6, 60)
    save(name, level(blur(img, 0.5)), blur(h, 0.8), 0.9, rough, cavity(blur(h, 0.8), 2, 0.08))


def grain():
    wood('grain', 109, 512 / 18, 0.05, 3, 4, 0.7)


def worn():
    wood('worn', 119, 512 / 14, 0.04, 2, 10, 0.72)


def satin():
    """Small turned and painted pieces (knobs, a saddle, a guitar, picture frames): almost plain."""
    S = 256
    img = 0.72 + 0.012 * noise(S, 20, 130) + 0.01 * (plateaus(unit(noise(S, 6, 131, 40)), 3) - 0.5)
    save('satin', level(blur(img, 0.5)), 0.3 * noise(S, 6, 132), 0.6, 0.6)


def toy():
    """The people: carved wood under a coat of matte toy paint. The grain only whispers through
    (a few long soft streaks), broad soft brush tone, no knots, no scuffs, no sheen map spikes."""
    S = 256
    y, x = np.mgrid[0:S, 0:S].astype(float)
    phase = (x + 6 * noise(S, 18, 141, 90)) / (S / 6)
    lines = smoothstep(0.7, 0.97, 0.5 + 0.5 * np.cos(2 * math.pi * phase))
    img = 0.72 - 0.014 * lines + 0.016 * noise(S, 14, 142, 90) + 0.012 * (plateaus(unit(noise(S, 24, 143, 60)), 3) - 0.5)
    h = -lines * 0.25 + 0.2 * noise(S, 6, 144, 30)
    save('toy', level(blur(img, 0.6)), blur(h, 1.0), 0.5, 0.66)


def bark():
    """Painted bark: long soft vertical strokes in a few tones, gentle grooves, a light ridge here
    and there. v runs up the trunk."""
    S, R = 512, rng(110)
    st = noise(S, 3.5, 140, 50)
    img = 0.72 + 0.05 * (plateaus(unit(st), 5) - 0.5) * 2 + 0.02 * noise(S, 30, 141, 120)
    groove = smoothstep(-1.0, -1.7, st)
    img -= 0.05 * groove
    img += 0.04 * smoothstep(1.2, 1.9, st)
    h = blur(st, 1.5, 4)
    save('bark', level(blur(img, 0.6)), h, 1.4, 0.88, cavity(h, 3, 0.2))


# ---- Leaves --------------------------------------------------------------------------------------

def leaves():
    """Foliage painted as overlapping leaf dabs, each lit on its upper side, in three greens' worth
    of tone (the colour comes from LOOK)."""
    S, R = 512, rng(111)
    img = np.full((S, S), 0.62)
    h = np.zeros((S, S))
    L = np.array([-0.6, -0.8])
    L /= np.linalg.norm(L)
    for _ in range(1500):
        x, y = R.uniform(0, S, 2)
        ang = R.uniform(0, math.pi)
        b = R.choice([0.64, 0.72, 0.8], p=[0.3, 0.4, 0.3])
        c, s = math.cos(ang), math.sin(ang)
        lu, lv = L[0] * c + L[1] * s, -L[0] * s + L[1] * c

        def val(u, v, b=b, lu=lu, lv=lv):
            # a light painted side, a faint pale midrib
            return b + 0.07 * (u * lu + v * lv) * 0.7 + 0.03 * np.exp(-(v / 0.12) ** 2) * (1 - u * u)
        dab(img, S, x, y, R.uniform(16, 24), R.uniform(7, 10), ang, val, shape='leaf', height=h, hval=lambda u, v: 1 - 0.5 * v * v)
    img = blur(img, 0.6)
    h = blur(h, 1.2)
    save('leaves', level(img), h, 1.2, 0.86, cavity(h, 3, 0.25))


def cotton():
    """Tree crowns as soft green cotton: no leaves, just fluff. Broad soft puffs of tone, and over
    them a felt of fine wispy fibres, short and curling every way, a touch paler than the puffs,
    so the surface reads soft and tufted, never leafy or noisy. Nearly flat in relief."""
    S, R = 512, rng(113)
    puffs = blur(noise(S, 26, 114), 4)
    img = 0.72 + 0.06 * (plateaus(unit(puffs), 3, 0.4) - 0.5) * 2
    h = 0.6 * unit(puffs)
    # Tufts: small soft clouds of fluff, paler on top, each raising the surface a little.
    for _ in range(900):
        x, y = R.uniform(0, S, 2)
        b = R.uniform(0.7, 0.82)
        dab(img, S, x, y, R.uniform(9, 16), R.uniform(7, 12), R.uniform(0, math.pi), lambda u, v, b=b: b + 0.04 * (-v), alpha=0.35, height=h, hval=lambda u, v: 0.5 * (1 - u * u) * (1 - v * v))
    # Fibres over them, short and curling every way.
    for _ in range(3200):
        x, y = R.uniform(0, S, 2)
        b = R.uniform(0.66, 0.86)
        dab(img, S, x, y, R.uniform(8, 18), R.uniform(1.0, 1.8), R.uniform(0, math.pi), lambda u, v, b=b: b, alpha=0.35, height=h, hval=0.15)
    img = blur(img, 0.7) + 0.008 * noise(S, 0.8, 115)
    h = blur(h, 1.4)
    save('cotton', level(img), h, 1.4, 0.95, cavity(h, 5, 0.25))


# ---- Cloth ---------------------------------------------------------------------------------------

def weave_field(S, period, seed):
    """A soft plain weave: threads over and under, as a 0..1 height."""
    y, x = np.mgrid[0:S, 0:S].astype(float)
    ix, iy = np.floor(x / period), np.floor(y / period)
    fx, fy = (x / period) % 1, (y / period) % 1
    warp = np.sin(math.pi * fx) ** 0.8
    weft = np.sin(math.pi * fy) ** 0.8
    over = ((ix + iy) % 2) == 0
    return np.where(over, 0.55 + 0.45 * weft * warp ** 0.3, 0.55 + 0.45 * warp * weft ** 0.3)


def weave():
    """Cloth (sheets, curtains, the sofa, a doormat, bags): a gentle painted weave over soft tone."""
    S = 512
    wv = weave_field(S, 8, 150)
    img = 0.72 + 0.05 * (wv - wv.mean()) + 0.02 * (plateaus(unit(noise(S, 40, 151)), 4) - 0.5) * 2
    save('weave', level(blur(img, 0.6)), blur(wv, 0.7), 0.8, 0.9, cavity(blur(wv, 0.7), 2, 0.1))


def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def rug(name, seed, field, border, accents, deep):
    """A woven toy rug, laid once across the whole rug: a cream outer border with a run of little
    diamonds, a field with a big stepped medallion of concentric colours, two half medallions at
    the ends and four small diamonds. Clean, soft-edged, softly woven; no fading and no dirt."""
    S = 1024
    y, x = np.mgrid[0:S, 0:S].astype(float)
    u, v = (x + 0.5) / S * 2 - 1, (y + 0.5) / S * 2 - 1  # -1..1 across the rug
    knot = 2 / 96  # the weaving grid the steps follow
    uq, vq = (np.floor(u / knot) + 0.5) * knot, (np.floor(v / knot) + 0.5) * knot
    img = np.zeros((S, S, 3)) + field
    edge = np.maximum(np.abs(u), np.abs(v))
    eq = np.maximum(np.abs(uq), np.abs(vq))

    def put(mask, col):
        nonlocal img
        m = blur(mask.astype(float), 1.3)[..., None]
        img = img * (1 - m) + np.asarray(col) * m

    put(eq > 0.86, border)
    put((eq > 0.885) & (eq < 0.905), accents[0])
    # little diamonds round the border band
    bu = np.where(np.abs(uq) > np.abs(vq), vq, uq)
    bw = np.where(np.abs(uq) > np.abs(vq), np.abs(uq), np.abs(vq))
    per = 2 / 15
    dd = np.abs(((bu + 1) / per) % 1 - 0.5) * per + np.abs(bw - 0.935)
    put((eq > 0.9) & (eq < 0.97) & (dd < 0.028), accents[1])
    put((eq > 0.9) & (eq < 0.97) & (dd < 0.012), deep)
    put((eq > 0.975), accents[0])
    put((eq > 0.83) & (eq < 0.85), deep)
    # the medallion: concentric stepped diamonds in turn
    def medallion(cu, cv, ru, rv, cols):
        d = np.abs(uq - cu) / ru + np.abs(vq - cv) / rv
        for k, c in enumerate(cols):
            r0 = 1 - k / len(cols)
            put((d < r0) & (eq < 0.83), c)
    ring = [accents[0], deep, accents[1], border, accents[2], deep, border, accents[0]]
    medallion(0, 0, 0.6, 0.76, ring)
    medallion(-0.83, 0, 0.36, 0.5, ring[:6])
    medallion(0.83, 0, 0.36, 0.5, ring[:6])
    for cu in (-0.5, 0.5):
        for cv in (-0.62, 0.62):
            d = np.abs(uq - cu) / 0.09 + np.abs(vq - cv) / 0.11
            put(d < 1, border)
            put(d < 0.6, accents[1])
            put(d < 0.25, deep)
    # a soft woven texture and gentle painted unevenness, no fading or dirt
    wv = weave_field(S, 6, seed)
    img *= (0.95 + 0.07 * (wv - wv.mean()))[..., None]
    img *= (1 + 0.025 * noise(S, 60, seed + 1))[..., None]
    h = blur(wv, 0.8) * 0.8 + 0.4 * blur((eq > 0.86).astype(float), 2)
    save(name, blur3(img, 0.5), h, 0.8, 0.92, cavity(h, 2, 0.1))


def blur3(img, s):
    return np.stack([blur(img[..., k], s) for k in range(3)], -1)


def quilt():
    """A patchwork quilt, 8 x 8 patches per tile: muted toy colours, some plain, some with dots,
    stripes, gingham or a little flower, each patch softly puffed, with pale running stitches."""
    S, R = 1024, rng(160)
    n = 8
    P = S // n
    pal = [hexrgb(c) for c in ('#E2D2B4', '#8EA683', '#88A2B4', '#C98474', '#D3A867', '#C29690', '#A196AE', '#AEBD97')]
    cream = hexrgb('#EDE2CB')
    img = np.zeros((S, S, 3))
    h = np.zeros((S, S))
    yy, xx = np.mgrid[0:P, 0:P].astype(float)
    lx, ly = (xx + 0.5) / P * 2 - 1, (yy + 0.5) / P * 2 - 1
    puff = np.cos(lx * math.pi / 2) ** 0.6 * np.cos(ly * math.pi / 2) ** 0.6
    prev = None
    for j in range(n):
        for i in range(n):
            k = R.integers(len(pal))
            while prev is not None and k == prev:
                k = R.integers(len(pal))
            prev = k
            base = pal[k]
            alt = cream if k != 0 else pal[R.integers(1, len(pal))]
            motif = R.choice(['plain', 'dots', 'stripes', 'gingham', 'flower'], p=[0.25, 0.22, 0.18, 0.17, 0.18])
            m = np.zeros((P, P))
            if motif == 'dots':
                g = 0.25
                du, dv = ((lx + 1) / g) % 1 - 0.5, ((ly + 1) / g) % 1 - 0.5
                odd = np.floor((ly + 1) / g) % 2
                du = ((lx + 1) / g + odd * 0.5) % 1 - 0.5
                m = smoothstep(0.2, 0.14, np.hypot(du, dv))
            elif motif == 'stripes':
                m = smoothstep(0.15, 0.3, np.abs(((lx + ly + 2) / 0.3) % 1 - 0.5)) * 0 + smoothstep(0.32, 0.22, np.abs(((lx + 1) / 0.28) % 1 - 0.5))
            elif motif == 'gingham':
                a = smoothstep(0.3, 0.2, np.abs(((lx + 1) / 0.32) % 1 - 0.5))
                b = smoothstep(0.3, 0.2, np.abs(((ly + 1) / 0.32) % 1 - 0.5))
                m = 0.45 * a + 0.45 * b
            elif motif == 'flower':
                r = np.hypot(lx, ly)
                ang = np.arctan2(ly, lx)
                petal = 0.42 + 0.16 * np.cos(5 * ang)
                m = smoothstep(petal + 0.05, petal - 0.03, r) * 0.85
                centre = smoothstep(0.15, 0.1, r)
            col = base * (1 - m[..., None]) + alt * m[..., None]
            if motif == 'flower':
                col = col * (1 - centre[..., None]) + hexrgb('#D3A867') * centre[..., None]
            col = col * (0.93 + 0.08 * puff)[..., None]
            # pale running stitches just inside the seam
            st = (np.abs(np.maximum(np.abs(lx), np.abs(ly)) - 0.86) < 0.025) & ((((lx + ly + 2) * 9) % 1) < 0.55)
            col = np.where(st[..., None], col * 0.55 + cream * 0.45, col)
            img[j * P:(j + 1) * P, i * P:(i + 1) * P] = col
            h[j * P:(j + 1) * P, i * P:(i + 1) * P] = puff
    # soft seams between the patches (a slightly shaded valley, not a dark line)
    img *= (0.97 + 0.03 * blur(h, 3))[..., None]
    wv = weave_field(S, 5, 161)
    img *= (0.97 + 0.04 * (wv - wv.mean()))[..., None]
    save('quilt', blur3(img, 0.6), blur(h, 2) * 3 + 0.3 * wv, 0.9, 0.92, cavity(blur(h, 2), 6, 0.15))


SETS = {
    'lawn': lawn, 'asphalt': asphalt, 'paving': paving, 'gravel': gravel, 'rock': rock,
    'brick': brick, 'roof': roof, 'shingle': shingle, 'plaster': plaster, 'lino': lino,
    'grain': grain, 'worn': worn, 'satin': satin, 'toy': toy, 'bark': bark, 'leaves': leaves, 'cotton': cotton, 'weave': weave,
    'rug': lambda: rug('rug', 170, hexrgb('#A46A5A'), hexrgb('#DCCBAA'), [hexrgb('#C99A55'), hexrgb('#7E9677'), hexrgb('#6F889A')], hexrgb('#6E4038')),
    'rug2': lambda: rug('rug2', 180, hexrgb('#71869A'), hexrgb('#DCCBAA'), [hexrgb('#C07766'), hexrgb('#C99A55'), hexrgb('#869C78')], hexrgb('#465A6C')),
    'quilt': quilt,
}

if __name__ == '__main__':
    for name, fn in SETS.items():
        if not ONLY or name in ONLY:
            fn()
