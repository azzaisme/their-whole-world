"""Joint audit for the wood grown-ups: poses each body with the game's own skin matrices
(sampled in play by tools/posesample.js) and measures every bend: shoulders, elbows, wrists,
hips, knees, waist, neck and nape.

  python3 -I tools/people/jointaudit.py <posesample log>...
  python3 -I tools/people/jointaudit.py <log>... --show <wood-male|wood-female> <chapter> <time> <who> out.png

Sampling (dev server), per chapter:
  node tools/screenshot.mjs "<url>?skipMenu=1&manualTime=1&chapter=N" out "t3|eval:import('/tools/posesample.js').then(m=>m.start())|eval:import('/tools/autoplay.js').then(m=>m.autoplay()).then(()=>'ok')|eval:import('/tools/posesample.js').then(m=>m.dump())" > psN.log

For every joint, over every sampled frame of every chapter:
  bend   the largest angle it turns from the bind pose (degrees)
  keep   the smallest 5th-percentile share of its bind thickness (the inside of a crease)
  mean   the smallest mean share of its bind thickness; under 0.85 reads as a pinch
  bulge  the largest 95th-percentile share; over 1.25 reads as a bulge
  torn%  share of its edges past 1.6x or under 0.5x their length (stretch and folds)
  rip%   share of its edges past 3x or under 0.25x; over 3% reads as torn skin
A joint out of band (mean, bulge or rip) is marked; --show draws the frame from four sides with
stretched skin red and squeezed skin blue."""
import json
import os
import struct
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
JOINTS = ['hips', 'chest', 'neck', 'head',
          'shoulder-left', 'elbow-left', 'hand-left', 'shoulder-right', 'elbow-right', 'hand-right',
          'leg-left', 'knee-left', 'ankle-left', 'leg-right', 'knee-right', 'ankle-right']
JI = {n: i for i, n in enumerate(JOINTS)}
# The joints audited: each with the bone it bends from (parent) and the bone it moves (child).
AUDIT = {'shoulder-left': ('chest', 'shoulder-left'), 'shoulder-right': ('chest', 'shoulder-right'),
         'elbow-left': ('shoulder-left', 'elbow-left'), 'elbow-right': ('shoulder-right', 'elbow-right'),
         'wrist-left': ('elbow-left', 'hand-left'), 'wrist-right': ('elbow-right', 'hand-right'),
         'hip-left': ('hips', 'leg-left'), 'hip-right': ('hips', 'leg-right'),
         'knee-left': ('leg-left', 'knee-left'), 'knee-right': ('leg-right', 'knee-right'),
         'waist': ('hips', 'chest'), 'neck': ('chest', 'neck'), 'nape': ('neck', 'head')}
STRETCH, SQUEEZE = 1.6, 0.5
MIDS = {'mid-waist': ('hips', 'chest'), 'mid-neck': ('chest', 'neck'), 'mid-head': ('neck', 'head')}
for _s in ('left', 'right'):
    MIDS.update({f'mid-shoulder-{_s}': ('chest', f'shoulder-{_s}'), f'mid-elbow-{_s}': (f'shoulder-{_s}', f'elbow-{_s}'),
                 f'mid-wrist-{_s}': (f'elbow-{_s}', f'hand-{_s}'), f'mid-hip-{_s}': ('hips', f'leg-{_s}'),
                 f'mid-knee-{_s}': (f'leg-{_s}', f'knee-{_s}'), f'mid-ankle-{_s}': (f'knee-{_s}', f'ankle-{_s}')})


def read_glb(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    bin_ = b[20 + n + 8:]

    def acc(i):
        a = j['accessors'][i]
        bv = j['bufferViews'][a['bufferView']]
        k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        out = np.frombuffer(bin_, dtype=dt, count=a['count'] * k, offset=off)
        return out.reshape(-1, k) if k > 1 else out

    V, Jn, W, F, counts = [], [], [], [], []
    base = 0
    for p in [p for m in j['meshes'] for p in m['primitives']]:
        at = p['attributes']
        v = acc(at['POSITION']).astype(np.float64)
        V.append(v)
        Jn.append(acc(at['JOINTS_0']).astype(np.int64))
        W.append(acc(at['WEIGHTS_0']).astype(np.float64))
        F.append(acc(p['indices']).astype(np.int64).reshape(-1, 3) + base)
        counts.append(len(v))
        base += len(v)
    V, Jn, W, F = np.concatenate(V), np.concatenate(Jn), np.concatenate(W), np.concatenate(F)
    # Dense weights, and the welded position of each vertex (material seams split vertices).
    names = [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
    Wd = np.zeros((len(V), len(names)))
    np.add.at(Wd, (np.repeat(np.arange(len(V)), 4), Jn.ravel()), W.ravel())
    Wd /= np.maximum(Wd.sum(1, keepdims=True), 1e-9)
    # A half-joint's share counts half to each of the two bones it joins (as before it was split).
    J0 = len(JOINTS)
    Wb = Wd[:, :J0].copy()
    for i, nm in enumerate(names[J0:]):
        a, b = MIDS[nm]
        Wb[:, JI[a]] += Wd[:, J0 + i] / 2
        Wb[:, JI[b]] += Wd[:, J0 + i] / 2
    return V, Wd, Wb, F, counts


def edges(F):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    e.sort(1)
    return np.unique(e, axis=0)


def pose(V, W, mats):
    M = np.array(mats).reshape(-1, 4, 4).transpose(0, 2, 1)  # column-major -> row-major
    Vh = np.c_[V, np.ones(len(V))]
    A = (W @ M[:, :3, :].reshape(len(M), 12)).reshape(-1, 3, 4)  # each vertex's blended bone
    return np.einsum('vij,vj->vi', A, Vh), M


def render(body, s, out):
    from PIL import Image, ImageDraw
    V, W, F, E, L0 = body['V'], body['W'], body['F'], body['E'], body['L0']
    P, M = pose(V, W, s['mats'])
    k = abs(np.linalg.det(M[0][:3, :3])) ** (1 / 3)
    P = P / k
    # Each face coloured by its worst edge: red stretched past 1.6x (deep past 3x), blue squeezed.
    def ratio(a, b):
        return np.linalg.norm(P[a] - P[b], axis=1) / np.maximum(np.linalg.norm(V[a] - V[b], axis=1), 1e-9)
    rf = np.stack([ratio(F[:, 0], F[:, 1]), ratio(F[:, 1], F[:, 2]), ratio(F[:, 2], F[:, 0])], 1)
    hi, lo = rf.max(1), rf.min(1)
    c = P.mean(0)
    views = []
    for yaw in (0, 90, 180, 270):
        a = np.radians(yaw)
        R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
        Q = (P - c) @ R.T
        views.append(Q)
    S = 360
    img = Image.new('RGB', (S * 4, S), (235, 230, 220))
    d = ImageDraw.Draw(img)
    light = np.array([0.3, 0.5, 0.8]); light /= np.linalg.norm(light)
    for vi, Q in enumerate(views):
        n = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]])
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        order = np.argsort(Q[F].mean(1)[:, 2])
        sc = S * 0.85
        for f in order:
            if n[f, 2] <= 0:
                continue
            sh = 0.35 + 0.65 * max(0, n[f] @ light)
            col = np.array([200, 170, 130]) * sh
            if hi[f] > 3: col = np.array([255, 0, 0])
            elif hi[f] > 1.6: col = np.array([255, 140, 120]) * sh
            if lo[f] < 0.25: col = np.array([0, 0, 255])
            elif lo[f] < 0.5: col = np.array([120, 150, 255]) * sh
            pts = [(vi * S + S / 2 + Q[i, 0] * sc, S * 0.5 - Q[i, 1] * sc) for i in F[f]]
            d.polygon(pts, fill=tuple(int(x) for x in col))
    d.text((6, 4), f"{body['name']} ch{s['ch']} {s['moment']} t{s['t']} {s['who']}", fill=(0, 0, 0))
    img.save(out)


def main():
    args = sys.argv[1:]
    sheet = None
    show = None
    if '--show' in args:  # --show <body> <chapter> <time> <who> out.png: that frame, torn skin coloured
        i = args.index('--show')
        show = args[i + 1:i + 6]
        del args[i:i + 6]
    if '--sheet' in args:
        i = args.index('--sheet')
        sheet = args[i + 1]
        del args[i:i + 2]
    # --dir <folder>: audit the bodies written there (python3 -I tools/people/wood.py --out <folder>)
    # against poses sampled from the game, to try a change of weights without playing again.
    folder = os.path.join(ROOT, 'public/models/people')
    if '--dir' in args:
        i = args.index('--dir')
        folder = os.path.abspath(args[i + 1])
        del args[i:i + 2]
    people = json.load(open(os.path.join(folder, 'people.json')))
    bodies = {}
    for f in ('wood-male', 'wood-female'):
        V, W, Wb, F, counts = read_glb(os.path.join(folder, f'{f}.glb'))
        jid = next(k for k, v in people.items() if v.get('file') == f + '.glb' or v.get('file') == f)
        J = {n: np.array(people[jid]['joints'][n]) for n in JOINTS}
        E = edges(F)
        L0 = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)
        regions = {}
        for name, (a, b) in AUDIT.items():
            wa, wb = Wb[:, JI[a]], Wb[:, JI[b]]
            # The joint's ring: points that both bones share (the skin that bends).
            ring = (wa > 0.1) & (wb > 0.1) & (wa + wb > 0.7)
            ek = ring[E[:, 0]] | ring[E[:, 1]]
            regions[name] = (ring, ek)
        # Only the skin round the joints is measured: pose just those points (and the ends of
        # their edges), not the whole dense figure.
        need = np.zeros(len(V), bool)
        for ring, ek in regions.values():
            need |= ring
            need[E[ek].ravel()] = True
        sub = np.nonzero(need)[0]
        remap = -np.ones(len(V), np.int64)
        remap[sub] = np.arange(len(sub))
        sregions = {}
        for name, (ring, ek) in regions.items():
            sregions[name] = (ring[sub], remap[E[ek]])
        bodies[tuple(counts)] = dict(name=f, V=V, W=W, F=F, E=E, L0=L0, J=J, regions=regions, sub=sub, sregions=sregions)
        print(f, len(V), 'vertices;', ', '.join(f'{k} {int(r[0].sum())}' for k, r in regions.items()))

    def body_of(s):
        """The body a sample is on: named by the sampler, else by its mesh's vertex count."""
        if s.get('body'):
            return next(b for b in bodies.values() if b['name'] == 'wood-' + s['body'])
        return next((b for c, b in bodies.items() if s['verts'] in c), None) or older.get(s['verts'])

    # Samples taken before a rebuild carry the old vertex counts: the committed bodies name them.
    older = {}
    for f in ('wood-male', 'wood-female'):
        import subprocess
        try:
            raw = subprocess.run(['git', '-C', ROOT, 'show', f'HEAD:public/models/people/{f}.glb'], capture_output=True, check=True).stdout
            j = json.loads(raw[20:20 + struct.unpack('<I', raw[12:16])[0]])
            for m in j['meshes']:
                for p in m['primitives']:
                    older[j['accessors'][p['attributes']['POSITION']]['count']] = next(b for b in bodies.values() if b['name'] == f)
        except Exception:
            pass
    if '--only' in args:
        del args[args.index('--only'):args.index('--only') + 2]
    samples = []
    for path in args:
        got, rest = [], []
        for line in open(path):
            if line.startswith('POSES '):
                got = json.loads(line[6:])
            elif line.startswith('RESTS '):
                rest = json.loads(line[6:])
        # Each sample measured against its own figure at rest (every age has its own proportions).
        for s_ in got:
            s_['restMats'] = rest[s_['rest']] if s_.get('rest') is not None and s_['rest'] < len(rest) else None
        samples += got
    print(len(samples), 'samples')
    if show:
        b = next(b for b in bodies.values() if b['name'] == show[0])
        s = next(s for s in samples if body_of(s) is b and s['ch'] == int(show[1]) and abs(s['t'] - float(show[2])) < 0.01 and s['who'] == show[3])
        render(b, s, show[4])
        return
    only = None
    if '--only' in sys.argv:  # --only wood-male: audit one figure (quicker while tuning)
        only = sys.argv[sys.argv.index('--only') + 1]
    worst = {}
    for s in samples:
        body = body_of(s)
        if body is None or (only and body['name'] != only):
            continue
        sub = body['sub']
        V, W = body['V'][sub], body['W'][sub]
        P, M = pose(V, W, s['mats'])
        if s.get('restMats'):
            # Against this figure at rest: the same proportions, unbent.
            V, Mr = pose(V, W, s['restMats'])
            k = 1.0
        else:
            Mr = None
            k = abs(np.linalg.det(M[0][:3, :3])) ** (1 / 3)
        for name, (a, b) in AUDIT.items():
            ring, Ek = body['sregions'][name]
            if not ring.any():
                continue
            # This joint's edges, posed against rest.
            r = (np.linalg.norm(P[Ek[:, 0]] - P[Ek[:, 1]], axis=1) / k) / np.maximum(np.linalg.norm(V[Ek[:, 0]] - V[Ek[:, 1]], axis=1), 1e-9)
            def turn(Mx):
                # A bone's turn, without its scale (an age scales each bone in its own frame).
                u, _, vt = np.linalg.svd(Mx[:3, :3])
                return u @ vt
            if Mr is not None:
                rel = (turn(Mr[JI[a]]).T @ turn(M[JI[a]])).T @ (turn(Mr[JI[b]]).T @ turn(M[JI[b]]))
            else:
                rel = turn(M[JI[a]]).T @ turn(M[JI[b]])
            bend = np.degrees(np.arccos(np.clip((np.trace(rel) - 1) / 2, -1, 1)))
            # Thickness: the ring's distance from the joint centre, posed against rest (or bind).
            cb = body['J'][b if name not in ('waist',) else 'chest']
            c0 = (Mr[JI[b]] @ np.r_[cb, 1])[:3] if Mr is not None else cb
            c1 = (M[JI[b]] @ np.r_[cb, 1])[:3]
            d0 = np.linalg.norm(V[ring] - c0, axis=1)
            d1 = np.linalg.norm(P[ring] - c1, axis=1) / k
            # Points almost on the joint's centre would read a tiny move as a large share.
            far = d0 > 0.4 * np.median(d0)
            keep = float(np.percentile(d1[far] / d0[far], 5))
            bulge = float(np.percentile(d1[far] / d0[far], 95))
            torn = float(((r > STRETCH) | (r < SQUEEZE)).mean())
            mean = float(np.mean(d1) / np.mean(d0))
            rip = float(((r > 3) | (r < 0.25)).mean())
            age = s.get('age') or s['who']
            key = (f"{body['name']}/{age}" if Mr is not None else body['name'], name)
            w = worst.setdefault(key, dict(bend=0, keep=9, bulge=0, torn=0, mean=9, rip=0, at={}))
            for key2, v, better in (('bend', bend, max), ('keep', keep, min), ('bulge', bulge, max), ('torn', torn, max), ('mean', mean, min), ('rip', rip, max)):
                if better(w[key2], v) != w[key2]:
                    w[key2] = v
                    w['at'][key2] = (s['ch'], s['moment'], s['t'], s['who'])
    print(f"{'body':22}{'joint':16}{'bend':>6}{'keep':>7}{'mean':>7}{'bulge':>7}{'torn%':>7}{'rip%':>6}  worst frame")
    bad = 0
    for (b, n), w in sorted(worst.items()):
        flag = ''
        if w['mean'] < 0.85 or w['bulge'] > 1.25 or w['rip'] > 0.03:
            flag = '  <-'
            bad += 1
        at = w['at'].get('rip' if w['rip'] > 0.03 else 'bulge' if w['bulge'] > 1.25 else 'mean')
        print(f"{b:22}{n:16}{w['bend']:6.0f}{w['keep']:7.2f}{w['mean']:7.2f}{w['bulge']:7.2f}{100 * w['torn']:7.1f}{100 * w['rip']:6.1f}  ch{at[0]} {at[1]} t{at[2]} {at[3]}{flag}")
    print('joints out of band:', bad)


if __name__ == '__main__':
    main()
